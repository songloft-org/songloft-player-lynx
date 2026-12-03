package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.roundToInt
import org.json.JSONObject

internal class PluginSpatialProfile(
    val side: Float,
    val dry: Float,
    val taps: List<Tap>,
    /** 0..1 light compression; 0 disables the stage. */
    val compression: Float = 0f,
    /** 0..1 vinyl soft-clip mix; 0 disables the stage. */
    val vinyl: Float = 0f,
) {
    class Tap(val milliseconds: Double, val gain: Float)

    companion object {
        /**
         * Parse a full audio-effects profile. New hosts send `compression` and
         * `vinyl` at the top level; older plugin profiles omit them and default
         * to 0. The spatial object keeps the existing shape.
         */
        fun parse(config: JSONObject): PluginSpatialProfile {
            val spatial = config.optJSONObject("spatial")
                ?: throw IllegalArgumentException("missing spatial profile")
            val side = spatial.getDouble("side")
            val dry = spatial.getDouble("dry")
            val values = spatial.getJSONArray("taps")
            require(side in 1.0..2.0 && dry in 0.0..1.0 && values.length() <= 48)
            val taps = List(values.length()) { index ->
                val tap = values.getJSONObject(index)
                val time = tap.getDouble("milliseconds")
                val gain = tap.getDouble("gain")
                require(time in 1.0..1000.0 && gain in -1.0..1.0)
                Tap(time, gain.toFloat())
            }
            require((dry + taps.sumOf { abs(it.gain).toDouble() }) * side <= 1.00001)
            val compression = if (config.isNull("compression")) 0.0 else config.getDouble("compression")
            val vinyl = if (config.isNull("vinyl")) 0.0 else config.getDouble("vinyl")
            require(compression in 0.0..1.0 && vinyl in 0.0..1.0)
            return PluginSpatialProfile(side.toFloat(), dry.toFloat(), taps, compression.toFloat(), vinyl.toFloat())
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
    }

    override fun onReset() {
        channels = 0
        left = FloatArray(0)
        right = FloatArray(0)
    }

    override fun queueInput(input: ByteBuffer) {
        // Media3 can drain with its shared empty buffer before any samples arrive.
        if (!input.hasRemaining()) return
        val output = replaceOutputBuffer(input.remaining())
        val next = profile
        if (next == null || channels == 0 || (channels == 1 && next.taps.isEmpty())) {
            active = null
            output.put(input)
        } else {
            if (next !== active) {
                active = next
                offsets = next.taps.map { (it.milliseconds * inputAudioFormat.sampleRate / 1000).roundToInt() }.toIntArray()
                left.fill(0f)
                right.fill(0f)
                cursor = 0
            }
            while (input.remaining() >= channels * Short.SIZE_BYTES) {
                val l = input.short.toFloat()
                val r = if (channels == 2) input.short.toFloat() else l
                val mid = (l + r) * 0.5f
                val side = (l - r) * (next.side * 0.5f)
                var outL = sample(mid + side, left, next)
                var outR = if (channels == 2) sample(mid - side, right, next) else outL
                if (next.compression > 0f) {
                    outL = compress(outL, next.compression)
                    outR = compress(outR, next.compression)
                }
                if (next.vinyl > 0f) {
                    outL = vinyl(outL, next.vinyl)
                    outR = vinyl(outR, next.vinyl)
                }
                output.putShort(clampShort(outL))
                if (channels == 2) output.putShort(clampShort(outR))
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

    /**
     * Light feed-forward compression in the float domain. `amount` scales the
     * threshold and ratio, mirroring the Web DynamicsCompressor settings and
     * the desktop acompressor graph closely enough to feel the same.
     */
    private fun compress(input: Float, amount: Float): Float {
        val x = input / Short.MAX_VALUE
        val threshold = -0.18f + 0.18f * (1f - amount)
        val ratio = 1f + amount * 6f
        val magnitude = abs(x)
        val compressed = if (magnitude > threshold) {
            Math.copySign(threshold + (magnitude - threshold) / ratio, x)
        } else x
        return compressed * Short.MAX_VALUE
    }

    /** tanh soft-clip mixed with the dry signal, matching fx.js's vinyl curve. */
    private fun vinyl(input: Float, amount: Float): Float {
        val x = input / Short.MAX_VALUE
        val shaped = (Math.tanh(x * 2.2) * 0.85 * amount).toFloat()
        val mixed = x * (1f - amount) + shaped
        return mixed * Short.MAX_VALUE
    }

    private fun clampShort(value: Float): Short =
        value.roundToInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
}
