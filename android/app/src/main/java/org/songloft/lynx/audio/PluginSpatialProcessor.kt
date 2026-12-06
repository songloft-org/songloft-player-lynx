package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.lang.Math.floorMod
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.tanh
import org.json.JSONObject

internal class PluginSpatialProfile(
    val side: Float,
    val dry: Float,
    val taps: List<Tap>,
    val rotation: Rotation? = null,
    val dynamics: Dynamics? = null,
    val texture: Texture? = null,
    val surround: Surround? = null,
) {
    class Tap(val milliseconds: Double, val gain: Float)

    /** Equal-power stereo pan: sin/cos gains with a per-frame phase advance. */
    class Rotation(val rateHz: Float, val depth: Float) {
        fun gains(phase: Double): Pair<Float, Float> {
            val angle = 2.0 * Math.PI * phase
            val pan = Math.sin(angle) * depth
            // Equal-power law: centre keeps ~0.707 per channel, extremes keep one channel.
            val left = Math.cos((pan + 1.0) * Math.PI / 4.0).toFloat()
            val right = Math.sin((pan + 1.0) * Math.PI / 4.0).toFloat()
            return left to right
        }
    }

    /** Feed-forward compressor sharing one envelope per channel. */
    class Dynamics(
        val thresholdDb: Float,
        val ratio: Float,
        val attackMs: Float,
        val releaseMs: Float,
        val makeupDb: Float,
    )

    /** Soft saturation with optional low-level texture noise. */
    class Texture(val drive: Float, val mix: Float, val noise: Float, val highpassHz: Float)

    /** Decorrelated rear channels plus a low-passed LFE sum, folded to stereo. */
    class Surround(val delayMs: Float, val rearGain: Float, val lfeGain: Float)

    companion object {
        fun parse(json: JSONObject): PluginSpatialProfile {
            val side = json.getDouble("side")
            val dry = json.getDouble("dry")
            val values = json.getJSONArray("taps")
            require(side in 1.0..1.5 && dry in 0.0..1.0 && values.length() <= 48)
            val taps = List(values.length()) { index ->
                val tap = values.getJSONObject(index)
                val time = tap.getDouble("milliseconds")
                val gain = tap.getDouble("gain")
                require(time in 1.0..1000.0 && gain in -1.0..1.0)
                Tap(time, gain.toFloat())
            }
            require((dry + taps.sumOf { abs(it.gain).toDouble() }) * side <= 1.00001)
            val rotation = json.optJSONObject("rotation")?.let {
                val rate = it.getDouble("rateHz")
                val depth = it.getDouble("depth")
                require(rate in 0.05..2.0 && depth in 0.0..1.0)
                Rotation(rate.toFloat(), depth.toFloat())
            }
            val dynamics = json.optJSONObject("dynamics")?.let {
                val threshold = it.getDouble("thresholdDb")
                val ratio = it.getDouble("ratio")
                val attack = it.getDouble("attackMs")
                val release = it.getDouble("releaseMs")
                val makeup = it.getDouble("makeupDb")
                require(threshold in -40.0..0.0 && ratio in 1.0..20.0 &&
                    attack in 1.0..200.0 && release in 20.0..1000.0 && makeup in 0.0..12.0)
                Dynamics(threshold.toFloat(), ratio.toFloat(), attack.toFloat(), release.toFloat(), makeup.toFloat())
            }
            val texture = json.optJSONObject("texture")?.let {
                val drive = it.getDouble("drive")
                val mix = it.getDouble("mix")
                val noise = it.getDouble("noise")
                val highpass = it.getDouble("highpassHz")
                require(drive in 1.0..4.0 && mix in 0.0..1.0 && noise in 0.0..0.05 && highpass in 0.0..8000.0)
                Texture(drive.toFloat(), mix.toFloat(), noise.toFloat(), highpass.toFloat())
            }
            val surround = json.optJSONObject("surround")?.let {
                val delay = it.getDouble("delayMs")
                val rear = it.getDouble("rearGain")
                val lfe = it.getDouble("lfeGain")
                require(delay in 5.0..80.0 && rear in 0.0..0.8 && lfe in 0.0..0.5)
                Surround(delay.toFloat(), rear.toFloat(), lfe.toFloat())
            }
            return PluginSpatialProfile(side.toFloat(), dry.toFloat(), taps, rotation, dynamics, texture, surround)
        }
    }
}

@UnstableApi
internal class PluginSpatialProcessor : BaseAudioProcessor() {
    @Volatile var profile: PluginSpatialProfile? = null
    @Volatile var channels = 0
        private set

    private var active: PluginSpatialProfile? = null
    private var offsets = IntArray(0)
    private var left = FloatArray(0)
    private var right = FloatArray(0)
    private var cursor = 0
    private var phase = 0.0
    private var phaseStep = 0.0

    private var dynamicsLeft = DynamicsState()
    private var dynamicsRight = DynamicsState()
    private var textureLeft = TextureState()
    private var textureRight = TextureState()
    private var surroundLeft = DelayLine(1)
    private var surroundRight = DelayLine(1)
    private var lfe = 0f

    private class DynamicsState {
        var envelope = 0f

        fun process(value: Float, config: PluginSpatialProfile.Dynamics, sampleRate: Int): Float {
            val level = abs(value)
            val seconds = if (level > envelope) config.attackMs else config.releaseMs
            val coefficient = 1 - exp(-1.0 / (seconds.toDouble() / 1000.0 * sampleRate))
            envelope += coefficient.toFloat() * (level - envelope)
            val db = 20 * log10(max(envelope, 1e-5f).toDouble()).toFloat()
            val reduction = max(0f, db - config.thresholdDb) * (1 - 1 / config.ratio)
            return value * 10f.pow((config.makeupDb - reduction) / 20f)
        }

        private fun Float.pow(exponent: Float): Float = Math.pow(this.toDouble(), exponent.toDouble()).toFloat()
    }

    private class TextureState {
        private var seed = 123456789L
        private var hiss = 0f

        fun process(value: Float, config: PluginSpatialProfile.Texture): Float {
            seed = floorMod(seed * 1664525L + 1013904223L, 4294967296L)
            val noise = (seed ushr 8).toInt().toFloat() / 8388607f - 1f
            hiss += (noise - hiss) * 0.18f
            val wet = tanh(value * config.drive)
            return value * (1 - config.mix) + wet * config.mix + hiss * config.noise
        }

        fun reset() {
            seed = 123456789L
            hiss = 0f
        }
    }

    private class DelayLine(size: Int) {
        private val buffer = FloatArray(size)
        private var cursor = 0

        fun write(value: Float, delayMs: Float, sampleRate: Int): Float {
            val past = buffer[cursor]
            buffer[cursor] = value
            cursor = (cursor + 1) % buffer.size
            if (buffer.size < 2) return past
            val offset = (delayMs * sampleRate / 1000).roundToInt().coerceIn(1, buffer.lastIndex)
            return if (offset <= cursor) buffer[cursor - offset]
            else buffer[buffer.size + cursor - offset]
        }

        fun clear() {
            buffer.fill(0f)
            cursor = 0
        }
    }

    override fun onConfigure(format: AudioFormat): AudioFormat =
        if (format.encoding == C.ENCODING_PCM_16BIT && format.channelCount in 1..2)
            format else AudioFormat.NOT_SET

    override fun onFlush() {
        channels = if (outputAudioFormat == AudioFormat.NOT_SET) 0 else outputAudioFormat.channelCount
        val frames = if (channels == 0) 0 else inputAudioFormat.sampleRate + 1
        left = FloatArray(frames)
        right = FloatArray(if (channels == 2) frames else 0)
        active = null
        cursor = 0
        phase = 0.0
        phaseStep = 0.0
        resetDynamics()
    }

    override fun onReset() {
        channels = 0
        left = FloatArray(0)
        right = FloatArray(0)
        resetDynamics()
    }

    private fun resetDynamics() {
        dynamicsLeft = DynamicsState()
        dynamicsRight = DynamicsState()
        textureLeft.reset()
        textureRight.reset()
        val size = if (channels == 0) 1 else max(1, inputAudioFormat.sampleRate / 4)
        surroundLeft = DelayLine(size)
        surroundRight = DelayLine(size)
        lfe = 0f
    }

    override fun queueInput(input: ByteBuffer) {
        // Media3 can drain with its shared empty buffer before any samples arrive.
        if (!input.hasRemaining()) return
        val output = replaceOutputBuffer(input.remaining())
        val next = profile
        val stereoOnly = channels == 2
        val hasMonoEffect = next?.dynamics != null || next?.texture != null
        if (next == null || channels == 0 || (!stereoOnly && next.taps.isEmpty() && !hasMonoEffect)) {
            active = null
            output.put(input)
        } else {
            if (next !== active) {
                active = next
                offsets = next.taps.map { (it.milliseconds * inputAudioFormat.sampleRate / 1000).roundToInt() }.toIntArray()
                left.fill(0f)
                right.fill(0f)
                cursor = 0
                phase = 0.0
                phaseStep = (next.rotation?.rateHz?.toDouble() ?: 0.0) / inputAudioFormat.sampleRate
                resetDynamics()
            }
            val rotation = if (stereoOnly) next.rotation else null
            val surround = if (stereoOnly) next.surround else null
            while (input.remaining() >= channels * Short.SIZE_BYTES) {
                val l = input.short.toFloat()
                val r = if (stereoOnly) input.short.toFloat() else l
                val mid = (l + r) * 0.5f
                val side = (l - r) * (next.side * 0.5f)
                var processedL = sample(mid + side, left, next)
                var processedR = if (stereoOnly) sample(mid - side, right, next) else processedL

                if (surround != null) {
                    val centre = (processedL + processedR) * 0.5f
                    val width = (processedL - processedR) * 0.5f
                    lfe += (centre - lfe) * 0.06f
                    val rearL = surroundLeft.write(width * surround.rearGain, surround.delayMs, inputAudioFormat.sampleRate)
                    val rearR = surroundRight.write(-width * surround.rearGain,
                        surround.delayMs * 1.27f, inputAudioFormat.sampleRate)
                    processedL += rearR + lfe * surround.lfeGain
                    processedR += rearL + lfe * surround.lfeGain
                }
                next.dynamics?.let { config ->
                    processedL = dynamicsLeft.process(processedL, config, inputAudioFormat.sampleRate)
                    if (stereoOnly) processedR = dynamicsRight.process(processedR, config, inputAudioFormat.sampleRate)
                }
                next.texture?.let { config ->
                    processedL = textureLeft.process(processedL, config)
                    if (stereoOnly) processedR = textureRight.process(processedR, config)
                }
                if (rotation == null) {
                    output.putShort(shortOf(processedL))
                    if (stereoOnly) output.putShort(shortOf(processedR))
                } else {
                    val (gl, gr) = rotation.gains(phase)
                    output.putShort(shortOf(processedL * gl))
                    output.putShort(shortOf(processedR * gr))
                    phase = (phase + phaseStep) % 1.0
                }
                cursor = (cursor + 1) % left.size
            }
            output.put(input)
        }
        output.flip()
    }

    private fun sample(input: Float, history: FloatArray, config: PluginSpatialProfile): Float {
        var output = input * config.dry
        for (i in offsets.indices) {
            val past = cursor - offsets[i]
            output += history[if (past < 0) past + history.size else past] * config.taps[i].gain
        }
        history[cursor] = input
        return output
    }

    private fun shortOf(value: Float): Short =
        value.roundToInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
}
