package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.lang.Math.floorMod
import java.nio.ByteBuffer
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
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
    val midGain: Float = 1f,
    val bass: Bass? = null,
    val clarity: Clarity? = null,
    val protection: Protection? = null,
    val output: Output? = null,
    val convolution: Convolution? = null,
    val hrtf: Hrtf? = null,
    val loudness: Loudness? = null,
    /** Wet/dry blend of the whole spatial chain, 0 = original, 1 = full effect. */
    val mix: Float = 1f,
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
        val kneeDb: Float = 0f,
        val autoMakeup: Boolean = false,
    )

    /** Soft saturation with optional low-level texture noise. */
    class Texture(val drive: Float, val mix: Float, val noise: Float)

    /**
     * Low-band module. A crossover isolates the bass region so gain, generated
     * harmonics and small-speaker compensation stay out of the vocal band.
     */
    class Bass(
        val gainDb: Float,
        val crossoverHz: Float,
        val harmonic: Float,
        val speakerSize: Float,
        val preventClip: Boolean,
    )

    /** Presence lift plus air shelf and a dynamic de-esser. */
    class Clarity(val amountDb: Float, val airDb: Float, val deEss: Float)

    /** Hearing protection, 0 = off .. 1 = strongest. */
    class Protection(val strength: Float)

    /** Final output trim and limiter ceiling (dBFS). */
    class Output(val gainDb: Float, val limiterThresholdDb: Float)

    /** Convolution reverb impulse parameters; wetGain already includes host gain. */
    class Convolution(
        val decaySec: Float,
        val damping: Float,
        val preDelayMs: Float,
        val wetGain: Float,
    )

    /** Binaural HRTF crossfeed (ITD, head-shadow low-pass, pinna notch). */
    class Hrtf(val strength: Float, val azimuthDeg: Float, val elevationDeg: Float)

    /** Automatic loudness levelling: target RMS-ish level, +/- range, speed 0..1. */
    class Loudness(val targetDb: Float, val rangeDb: Float, val speed: Float)

    /**
     * Capabilities of the *current* output. A song change can move playback
     * from stereo to mono while a profile is still applied; the engine uses
     * this to reject a write that would silently lose its stereo effects.
     */
    fun supportsChannels(channels: Int): Boolean {
        if (channels <= 0) return false
        if (side != 1f && channels != 2) return false
        if (rotation != null && channels != 2) return false
        if (surround != null && channels != 2) return false
        if (hrtf != null && hrtf.strength > 0f && channels != 2) return false
        return true
    }

    /** Short, decorrelated early reflections plus a low-passed LFE sum, folded to stereo. */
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
            val midGain = json.optDouble("midGain", 1.0)
            require(midGain in 1.0..1.35)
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
                val knee = it.optDouble("kneeDb", 0.0)
                val autoMakeup = it.optBoolean("autoMakeup", false)
                require(threshold in -40.0..0.0 && ratio in 1.0..20.0 &&
                    attack in 1.0..200.0 && release in 20.0..1000.0 &&
                    makeup in 0.0..12.0 && knee in 0.0..24.0)
                Dynamics(
                    threshold.toFloat(), ratio.toFloat(), attack.toFloat(),
                    release.toFloat(), makeup.toFloat(), knee.toFloat(), autoMakeup,
                )
            }
            val texture = json.optJSONObject("texture")?.let {
                val drive = it.getDouble("drive")
                val mix = it.getDouble("mix")
                val noise = it.getDouble("noise")
                require(drive in 1.0..4.0 && mix in 0.0..1.0 && noise in 0.0..0.05)
                Texture(drive.toFloat(), mix.toFloat(), noise.toFloat())
            }
            val surround = json.optJSONObject("surround")?.let {
                val delay = it.getDouble("delayMs")
                val rear = it.getDouble("rearGain")
                val lfe = it.getDouble("lfeGain")
                require(delay in 5.0..80.0 && rear in 0.0..0.8 && lfe in 0.0..0.5)
                Surround(delay.toFloat(), rear.toFloat(), lfe.toFloat())
            }
            val bass = json.optJSONObject("bass")?.let {
                val gain = it.getDouble("gainDb")
                val crossover = it.getDouble("crossoverHz")
                val harmonic = it.getDouble("harmonic")
                val speaker = it.getDouble("speakerSize")
                val prevent = it.getBoolean("preventClip")
                require(gain in 0.0..12.0 && crossover in 60.0..200.0 &&
                    harmonic in 0.0..1.0 && speaker in 0.0..1.0)
                Bass(gain.toFloat(), crossover.toFloat(), harmonic.toFloat(), speaker.toFloat(), prevent)
            }
            val clarity = json.optJSONObject("clarity")?.let {
                val amount = it.getDouble("amountDb")
                val air = it.getDouble("airDb")
                val deEss = it.getDouble("deEss")
                require(amount in 0.0..8.0 && air in 0.0..6.0 && deEss in 0.0..1.0)
                Clarity(amount.toFloat(), air.toFloat(), deEss.toFloat())
            }
            val protection = json.optJSONObject("protection")?.let {
                val strength = it.getDouble("strength")
                require(strength in 0.0..1.0)
                Protection(strength.toFloat())
            }
            val output = json.optJSONObject("output")?.let {
                val gain = it.getDouble("gainDb")
                val limiter = it.getDouble("limiterThresholdDb")
                require(gain in -12.0..12.0 && limiter in -12.0..0.0)
                Output(gain.toFloat(), limiter.toFloat())
            }
            val convolution = json.optJSONObject("convolution")?.let {
                val decaySec = it.getDouble("decaySec")
                val damping = it.getDouble("damping")
                val preDelayMs = it.getDouble("preDelayMs")
                val wetGain = it.getDouble("wetGain")
                require(decaySec in 0.2..3.0 && damping in 0.0..1.0 &&
                    preDelayMs in 0.0..80.0 && wetGain in 0.0..0.5)
                Convolution(decaySec.toFloat(), damping.toFloat(), preDelayMs.toFloat(), wetGain.toFloat())
            }
            val hrtf = json.optJSONObject("hrtf")?.let {
                val strength = it.getDouble("strength")
                val azimuth = it.optDouble("azimuthDeg", 0.0)
                val elevation = it.optDouble("elevationDeg", 0.0)
                require(strength in 0.0..1.0 && azimuth in -90.0..90.0 && elevation in -45.0..45.0)
                Hrtf(strength.toFloat(), azimuth.toFloat(), elevation.toFloat())
            }
            val loudness = json.optJSONObject("loudness")?.let {
                val target = it.getDouble("targetDb")
                val range = it.getDouble("rangeDb")
                val speed = it.getDouble("speed")
                require(target in -30.0..-12.0 && range in 0.0..12.0 && speed in 0.0..1.0)
                Loudness(target.toFloat(), range.toFloat(), speed.toFloat())
            }
            val mix = json.optDouble("mix", 1.0)
            require(mix in 0.0..1.0)
            return PluginSpatialProfile(
                side.toFloat(), dry.toFloat(), taps, rotation, dynamics, texture, surround,
                midGain.toFloat(), bass, clarity, protection, output, convolution, hrtf,
                loudness, mix.toFloat(),
            )
        }
    }
}

/** Transposed direct-form II biquad; coefficients follow the RBJ cookbook. */
private class Biquad {
    private var b0 = 1f
    private var b1 = 0f
    private var b2 = 0f
    private var a1 = 0f
    private var a2 = 0f
    private var z1 = 0f
    private var z2 = 0f

    fun reset() {
        z1 = 0f
        z2 = 0f
    }

    fun lowPass(rate: Int, freq: Float, q: Float = 0.70710678f) {
        val w0 = 2.0 * PI * freq / rate
        val c = cos(w0).toFloat()
        val alpha = (sin(w0) / (2.0 * q)).toFloat()
        val a0 = 1f + alpha
        b0 = ((1f - c) * 0.5f) / a0
        b1 = (1f - c) / a0
        b2 = b0
        a1 = (-2f * c) / a0
        a2 = (1f - alpha) / a0
    }

    fun highPass(rate: Int, freq: Float, q: Float = 0.70710678f) {
        val w0 = 2.0 * PI * freq / rate
        val c = cos(w0).toFloat()
        val alpha = (sin(w0) / (2.0 * q)).toFloat()
        val a0 = 1f + alpha
        b0 = ((1f + c) * 0.5f) / a0
        b1 = -(1f + c) / a0
        b2 = b0
        a1 = (-2f * c) / a0
        a2 = (1f - alpha) / a0
    }

    fun peaking(rate: Int, freq: Float, q: Float, gainDb: Float) {
        val a = 10.0.pow(gainDb / 40.0).toFloat()
        val w0 = 2.0 * PI * freq / rate
        val c = cos(w0).toFloat()
        val alpha = (sin(w0) / (2.0 * q)).toFloat()
        val a0 = 1f + alpha / a
        b0 = (1f + alpha * a) / a0
        b1 = (-2f * c) / a0
        b2 = (1f - alpha * a) / a0
        a1 = (-2f * c) / a0
        a2 = (1f - alpha / a) / a0
    }

    fun highShelf(rate: Int, freq: Float, gainDb: Float) {
        val a = 10.0.pow(gainDb / 40.0).toFloat()
        val w0 = 2.0 * PI * freq / rate
        val c = cos(w0).toFloat()
        val s = sin(w0).toFloat()
        val alpha = s / sqrt(2f)
        val beta = 2f * sqrt(a) * alpha
        val a0 = (a + 1f) - (a - 1f) * c + beta
        b0 = a * ((a + 1f) + (a - 1f) * c + beta) / a0
        b1 = -2f * a * ((a - 1f) + (a + 1f) * c) / a0
        b2 = a * ((a + 1f) + (a - 1f) * c - beta) / a0
        a1 = 2f * ((a - 1f) - (a + 1f) * c) / a0
        a2 = ((a + 1f) - (a - 1f) * c - beta) / a0
    }

    fun process(x: Float): Float {
        val y = b0 * x + z1
        z1 = b1 * x - a1 * y + z2
        z2 = b2 * x - a2 * y
        return y
    }
}

/** Per-channel state for the split-band bass, clarity and protection modules. */
private class ChannelChain {
    val bassLowPass = Biquad()
    val bassSpeakerHighPass = Biquad()
    val bassHarmonicHighPass = Biquad()
    val bassHarmonicLowPass = Biquad()
    val clarityPeak = Biquad()
    val clarityAir = Biquad()
    val clarityDeEssHighPass = Biquad()
    val protectionShelf = Biquad()
    var bassEnvelope = 0f
    var deEssEnvelope = 0f

    fun reset() {
        bassLowPass.reset()
        bassSpeakerHighPass.reset()
        bassHarmonicHighPass.reset()
        bassHarmonicLowPass.reset()
        clarityPeak.reset()
        clarityAir.reset()
        clarityDeEssHighPass.reset()
        protectionShelf.reset()
        bassEnvelope = 0f
        deEssEnvelope = 0f
    }
}

/** In-place radix-2 complex FFT used by the partitioned convolution reverb. */
private class Fft(val size: Int) {
    private val levels = Integer.numberOfTrailingZeros(size)
    private val cosTable = FloatArray(size / 2)
    private val sinTable = FloatArray(size / 2)
    private val reverse = IntArray(size)

    init {
        require(size > 1 && size and (size - 1) == 0) { "FFT size must be a power of two" }
        for (i in 0 until size / 2) {
            cosTable[i] = cos(2.0 * PI * i / size).toFloat()
            sinTable[i] = sin(2.0 * PI * i / size).toFloat()
        }
        for (i in 0 until size) {
            var x = i
            var r = 0
            for (j in 0 until levels) {
                r = (r shl 1) or (x and 1)
                x = x ushr 1
            }
            reverse[i] = r
        }
    }

    fun transform(re: FloatArray, im: FloatArray, inverse: Boolean) {
        for (i in 0 until size) {
            val j = reverse[i]
            if (j > i) {
                val tr = re[i]; re[i] = re[j]; re[j] = tr
                val ti = im[i]; im[i] = im[j]; im[j] = ti
            }
        }
        var len = 2
        while (len <= size) {
            val half = len / 2
            val step = size / len
            for (i in 0 until size step len) {
                var k = 0
                for (j in i until i + half) {
                    val wr = cosTable[k]
                    val wi = if (inverse) sinTable[k] else -sinTable[k]
                    val xr = re[j + half]
                    val xi = im[j + half]
                    val tr = xr * wr - xi * wi
                    val ti = xr * wi + xi * wr
                    re[j + half] = re[j] - tr
                    im[j + half] = im[j] - ti
                    re[j] += tr
                    im[j] += ti
                    k += step
                }
            }
            len = len shl 1
        }
        if (inverse) {
            val scale = 1f / size
            for (i in 0 until size) {
                re[i] *= scale
                im[i] *= scale
            }
        }
    }
}

/**
 * Uniform partitioned FFT convolution (overlap-add). An impulse response of
 * up to 3 s is split into 1024-sample partitions; each block costs one forward
 * FFT, one multiply-accumulate over the partitions and one inverse FFT, which
 * is far cheaper than a 3 s direct FIR while still being exact convolution.
 * Output is delayed by one block (1024 samples, ~21 ms at 48 kHz).
 */
private class BlockConvolver(private val blockSize: Int) {
    private val fftSize = blockSize * 2
    private val fft = Fft(fftSize)
    private var partRe: Array<FloatArray> = emptyArray()
    private var partIm: Array<FloatArray> = emptyArray()
    private var ringRe: Array<FloatArray> = emptyArray()
    private var ringIm: Array<FloatArray> = emptyArray()
    private val inputRe = FloatArray(fftSize)
    private val inputIm = FloatArray(fftSize)
    private val outRe = FloatArray(fftSize)
    private val outIm = FloatArray(fftSize)
    private val inBlock = FloatArray(blockSize)
    private val outBlock = FloatArray(blockSize)
    private val tail = FloatArray(blockSize)
    private var inPos = 0
    private var outPos = 0
    private var parts = 0
    private var newest = 0

    fun setImpulse(impulse: FloatArray) {
        val newParts = max(1, (impulse.size + blockSize - 1) / blockSize)
        if (partRe.size != newParts) {
            partRe = Array(newParts) { FloatArray(fftSize) }
            partIm = Array(newParts) { FloatArray(fftSize) }
            ringRe = Array(newParts) { FloatArray(fftSize) }
            ringIm = Array(newParts) { FloatArray(fftSize) }
        } else {
            for (p in 0 until newParts) {
                partRe[p].fill(0f)
                ringRe[p].fill(0f)
                ringIm[p].fill(0f)
            }
        }
        parts = newParts
        for (p in 0 until parts) {
            val dst = partRe[p]
            val start = p * blockSize
            val end = min(impulse.size, start + blockSize)
            for (i in start until end) dst[i - start] = impulse[i]
            partIm[p].fill(0f)
            fft.transform(dst, partIm[p], false)
        }
        reset()
    }

    fun reset() {
        for (a in ringRe) a.fill(0f)
        for (a in ringIm) a.fill(0f)
        inBlock.fill(0f)
        outBlock.fill(0f)
        tail.fill(0f)
        inPos = 0
        outPos = 0
        newest = 0
    }

    fun process(x: Float): Float {
        if (parts == 0) return 0f
        val y = outBlock[outPos]
        inBlock[inPos++] = x
        outPos++
        if (inPos == blockSize) {
            compute()
            inPos = 0
            outPos = 0
        }
        return y
    }

    private fun compute() {
        inputRe.fill(0f)
        inputIm.fill(0f)
        for (i in 0 until blockSize) inputRe[i] = inBlock[i]
        fft.transform(inputRe, inputIm, false)
        // Ring buffer of past input blocks: newest slot holds the block that
        // just arrived, older blocks are found by walking backwards.
        System.arraycopy(inputRe, 0, ringRe[newest], 0, fftSize)
        System.arraycopy(inputIm, 0, ringIm[newest], 0, fftSize)
        newest = (newest + 1) % parts
        outRe.fill(0f)
        outIm.fill(0f)
        var slot = (newest - 1 + parts) % parts
        for (p in 0 until parts) {
            val hr = partRe[p]
            val hi = partIm[p]
            val xr = ringRe[slot]
            val xi = ringIm[slot]
            for (i in 0 until fftSize) {
                outRe[i] += hr[i] * xr[i] - hi[i] * xi[i]
                outIm[i] += hr[i] * xi[i] + hi[i] * xr[i]
            }
            slot = if (slot == 0) parts - 1 else slot - 1
        }
        fft.transform(outRe, outIm, true)
        for (i in 0 until blockSize) {
            outBlock[i] = outRe[i] + tail[i]
            tail[i] = outRe[i + blockSize]
        }
    }
}

/** Streaming binaural HRTF renderer: ITD, head-shadow low-pass and pinna notch. */
private class HrtfState {
    private val delayLeft = FloatArray(512)
    private val delayRight = FloatArray(512)
    private var writeIndex = 0
    private val pinnaLeft = Biquad()
    private val pinnaRight = Biquad()
    private var crossLpLeft = 0f
    private var crossLpLeft2 = 0f
    private var crossLpRight = 0f
    private var crossLpRight2 = 0f
    private var delayLtoR = 0
    private var delayRtoL = 0
    private var lpCoefficient = 0.2f
    private var ownGain = 1f
    private var crossGain = 0.3f
    var active = false
        private set

    fun configure(config: PluginSpatialProfile.Hrtf?, rate: Int) {
        if (config == null || config.strength <= 0f || rate <= 0) {
            active = false
            reset()
            return
        }
        active = true
        val strength = config.strength
        val base = 0.00062f * rate * (0.65f + 0.35f * strength)
        val azimuth = (config.azimuthDeg / 90f).coerceIn(-1f, 1f)
        delayLtoR = (base * (1f + 0.35f * azimuth)).roundToInt().coerceIn(1, 500)
        delayRtoL = (base * (1f - 0.35f * azimuth)).roundToInt().coerceIn(1, 500)
        val cutoff = max(700f, 2300f - 1000f * strength)
        lpCoefficient = (1 - exp(-2.0 * PI * cutoff / rate)).toFloat()
        ownGain = 1f - 0.18f * strength
        crossGain = 0.28f + 0.4f * strength
        val notch = (5500f + 110f * config.elevationDeg).coerceIn(2200f, min(11000f, rate * 0.45f))
        pinnaLeft.peaking(rate, notch, 3.2f, -6f * strength)
        pinnaRight.peaking(rate, notch, 3.2f, -6f * strength)
    }

    fun reset() {
        delayLeft.fill(0f)
        delayRight.fill(0f)
        writeIndex = 0
        pinnaLeft.reset()
        pinnaRight.reset()
        crossLpLeft = 0f
        crossLpLeft2 = 0f
        crossLpRight = 0f
        crossLpRight2 = 0f
    }

    /** Returns left and right samples after binaural crossfeed. */
    fun process(left: Float, right: Float): Pair<Float, Float> {
        if (!active) return left to right
        val size = delayLeft.size
        val readLeft = (writeIndex - delayLtoR + size) % size
        val readRight = (writeIndex - delayRtoL + size) % size
        val toRightEar = delayLeft[readLeft]
        val toLeftEar = delayRight[readRight]
        delayLeft[writeIndex] = left
        delayRight[writeIndex] = right
        writeIndex = (writeIndex + 1) % size
        // Two cascaded one-pole low-passes model the head shadow with 12 dB/oct
        // roll-off, which keeps the delayed crossfeed from combing the mids.
        crossLpLeft += lpCoefficient * (toLeftEar - crossLpLeft)
        crossLpLeft2 += lpCoefficient * (crossLpLeft - crossLpLeft2)
        crossLpRight += lpCoefficient * (toRightEar - crossLpRight)
        crossLpRight2 += lpCoefficient * (crossLpRight - crossLpRight2)
        val crossLeft = pinnaLeft.process(crossLpLeft2) * crossGain
        val crossRight = pinnaRight.process(crossLpRight2) * crossGain
        return (left * ownGain + crossLeft) to (right * ownGain + crossRight)
    }
}

@UnstableApi
internal class PluginSpatialProcessor : BaseAudioProcessor() {
    @Volatile var profile: PluginSpatialProfile? = null
    @Volatile var channels = 0
        private set

    private var active: PluginSpatialProfile? = null
    private var offsets = IntArray(0)
    private var surroundOffsets = IntArray(2)
    private var left = FloatArray(0)
    private var right = FloatArray(0)
    private var cursor = 0
    private var phase = 0.0
    private var phaseStep = 0.0

    private var dynamicsLeft = DynamicsState()
    private var dynamicsRight = DynamicsState()
    private var protectionLeft = DynamicsState()
    private var protectionRight = DynamicsState()
    private var textureLeft = TextureState()
    private var textureRight = TextureState()
    private var surroundLeft = DelayLine(1)
    private var surroundRight = DelayLine(1)
    private var chainLeft = ChannelChain()
    private var chainRight = ChannelChain()
    private val convolverLeft = BlockConvolver(1024)
    private val convolverRight = BlockConvolver(1024)
    private var convolutionActive = false
    private var convolutionKey = ""
    private var convolutionWet = 0f
    private val hrtfState = HrtfState()
    private var sideLow = 0f
    private var lfeStage1 = 0f
    private var lfeStage2 = 0f
    private var sideCoefficient = 0f
    private var lfeCoefficient = 0f
    private var bassEnvelopeRelease = 0.999f
    private var deEssEnvelopeRelease = 0.999f
    private var limiterCeiling = 0.9f
    private var outputGain = 1f
    private var protectionDynamics: PluginSpatialProfile.Dynamics? = null
    private var loudnessEnvelope = 0f
    private var loudnessGain = 1f
    private var loudnessCoeffLevel = 0.001f
    private var loudnessCoeffGain = 0.001f
    private var loudnessTarget = 0.125f
    private var loudnessMinGain = 1f
    private var loudnessMaxGain = 1f

    // Click-free profile transitions. Presence (1 = effect, 0 = dry) ramps
    // over ~12 ms: enabling fades in from dry, disabling crossfades wet into
    // dry, and switching presets dips through dry instead of stepping gain.
    // Parameter-only updates still apply instantly so live slider tuning and
    // the reverb tail stay continuous.
    private var rampGain = 1f
    private var rampTarget = 1f
    private var rampIncrement = 0f
    private var pendingProfile: PluginSpatialProfile? = null

    private class DynamicsState {
        var envelope = 0f
        private var attackMs = -1f
        private var releaseMs = -1f
        private var sampleRate = 0
        private var attackCoefficient = 0f
        private var releaseCoefficient = 0f

        fun process(value: Float, config: PluginSpatialProfile.Dynamics, rate: Int): Float {
            // The exponential only depends on the profile and the output rate,
            // so compute it once instead of once per sample.
            if (rate != sampleRate || config.attackMs != attackMs || config.releaseMs != releaseMs) {
                sampleRate = rate
                attackMs = config.attackMs
                releaseMs = config.releaseMs
                attackCoefficient = coefficient(config.attackMs, rate)
                releaseCoefficient = coefficient(config.releaseMs, rate)
            }
            val level = abs(value)
            val coefficient = if (level > envelope) attackCoefficient else releaseCoefficient
            envelope += coefficient * (level - envelope)
            val db = 20 * log10(max(envelope, 1e-5f).toDouble()).toFloat()
            val over = db - config.thresholdDb
            val reduction = when {
                config.kneeDb <= 0f -> max(0f, over) * (1 - 1 / config.ratio)
                over <= -config.kneeDb * 0.5f -> 0f
                over >= config.kneeDb * 0.5f -> over * (1 - 1 / config.ratio)
                else -> {
                    val kneePosition = over + config.kneeDb * 0.5f
                    kneePosition * kneePosition / (2 * config.kneeDb) * (1 - 1 / config.ratio)
                }
            }
            val makeup = if (config.autoMakeup)
                (0f - config.thresholdDb) * (1 - 1 / config.ratio) * 0.6f else config.makeupDb
            return value * 10f.pow((makeup - reduction) / 20f)
        }

        private fun coefficient(milliseconds: Float, rate: Int): Float =
            (1 - exp(-1.0 / (milliseconds.toDouble() / 1000.0 * rate))).toFloat()

        private fun Float.pow(exponent: Float): Float = Math.pow(this.toDouble(), exponent.toDouble()).toFloat()
    }

    private class TextureState {
        private var seed = 123456789L
        private var hiss = 0f

        fun process(value: Float, config: PluginSpatialProfile.Texture): Float {
            // Values are normalised to full-scale 1.0. The classic 24-bit
            // LCG delivers a signed -1..1 sample after subtracting the midpoint.
            seed = floorMod(seed * 1664525L + 1013904223L, 4294967296L)
            val noise = (seed ushr 8).toInt().toFloat() / 8388608f - 1f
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
        val size: Int get() = buffer.size
        private var cursor = 0

        fun write(value: Float, offset: Int): Float {
            val past = buffer[cursor]
            buffer[cursor] = value
            cursor = (cursor + 1) % buffer.size
            if (buffer.size < 2) return past
            val safe = offset.coerceIn(1, buffer.lastIndex)
            return if (safe <= cursor) buffer[cursor - safe]
            else buffer[buffer.size + cursor - safe]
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
        // Reuse the delay history when the format did not change: a seek or a
        // profile switch must not allocate a second-sized buffer each time.
        if (left.size != frames) left = FloatArray(frames)
        val rightFrames = if (channels == 2) frames else 0
        if (right.size != rightFrames) right = FloatArray(rightFrames)
        left.fill(0f)
        right.fill(0f)
        active = null
        cursor = 0
        phase = 0.0
        phaseStep = 0.0
        limiterCeiling = 0.9f
        outputGain = 1f
        protectionDynamics = null
        loudnessEnvelope = 0f
        loudnessGain = 1f
        rampGain = 1f
        rampTarget = 1f
        pendingProfile = null
        rampIncrement = 0f
        resetDynamics()
        convolverLeft.reset()
        convolverRight.reset()
        hrtfState.reset()
    }

    override fun onReset() {
        channels = 0
        left = FloatArray(0)
        right = FloatArray(0)
        resetDynamics()
        convolverLeft.reset()
        convolverRight.reset()
        hrtfState.reset()
    }

    private fun resetDynamics() {
        dynamicsLeft = DynamicsState()
        dynamicsRight = DynamicsState()
        protectionLeft = DynamicsState()
        protectionRight = DynamicsState()
        textureLeft.reset()
        textureRight.reset()
        chainLeft.reset()
        chainRight.reset()
        val size = if (channels == 0) 1 else max(1, inputAudioFormat.sampleRate / 4)
        if (surroundLeft.size == size && surroundRight.size == size) {
            surroundLeft.clear()
            surroundRight.clear()
        } else {
            surroundLeft = DelayLine(size)
            surroundRight = DelayLine(size)
        }
        sideLow = 0f
        lfeStage1 = 0f
        lfeStage2 = 0f
    }

    /** Recompute filters and gains for [next] without touching delay history. */
    private fun configure(next: PluginSpatialProfile, rate: Int) {
        // Guards against filter frequencies at or above Nyquist.
        val safety = rate * 0.49f
        next.bass?.let { bass ->
            val crossover = min(bass.crossoverHz, safety).toFloat()
            val speakerCutoff = min(35f + 110f * bass.speakerSize, safety)
            for (chain in arrayOf(chainLeft, chainRight)) {
                chain.bassLowPass.lowPass(rate, crossover)
                chain.bassSpeakerHighPass.highPass(rate, speakerCutoff)
                chain.bassHarmonicHighPass.highPass(rate, 40f)
                chain.bassHarmonicLowPass.lowPass(rate, min(400f, safety))
            }
            bassEnvelopeRelease = exp(-1.0 / (0.03 * rate)).toFloat()
        }
        next.clarity?.let { clarity ->
            for (chain in arrayOf(chainLeft, chainRight)) {
                chain.clarityPeak.peaking(rate, min(3500f, safety), 0.9f, clarity.amountDb)
                chain.clarityAir.highShelf(rate, min(9000f, safety), clarity.airDb)
                chain.clarityDeEssHighPass.highPass(rate, min(5000f, safety))
            }
            deEssEnvelopeRelease = exp(-1.0 / (0.08 * rate)).toFloat()
        }
        next.protection?.let { protection ->
            for (chain in arrayOf(chainLeft, chainRight)) {
                chain.protectionShelf.highShelf(rate, min(6000f, safety), -3f * protection.strength)
            }
            protectionDynamics = if (protection.strength > 0f) PluginSpatialProfile.Dynamics(
                thresholdDb = -12f - 10f * protection.strength,
                ratio = 1f + 3f * protection.strength,
                attackMs = 15f,
                releaseMs = 250f,
                makeupDb = 0f,
                kneeDb = 6f,
            ) else null
        } ?: run { protectionDynamics = null }
        outputGain = next.output?.let { 10.0.pow(it.gainDb / 20.0).toFloat() } ?: 1f
        val outputCeiling = next.output?.let {
            min(0.995f, 10.0.pow(it.limiterThresholdDb / 20.0).toFloat())
        } ?: 0.9f
        val protectionCeiling = next.protection?.let {
            if (it.strength <= 0f) 1f
            else min(1f, 10.0.pow(-(2f + 10f * it.strength) / 20.0).toFloat())
        } ?: 1f
        limiterCeiling = min(outputCeiling, protectionCeiling).coerceIn(0.2f, 0.995f)

        next.loudness?.let { loudness ->
            loudnessTarget = 10.0.pow(loudness.targetDb / 20.0).toFloat()
            val range = 10.0.pow(loudness.rangeDb / 20.0).toFloat()
            loudnessMinGain = 1f / range
            loudnessMaxGain = range
            val levelMs = 1500f - 1400f * loudness.speed
            val gainMs = 1200f - 1100f * loudness.speed
            loudnessCoeffLevel = (1 - exp(-1.0 / (levelMs / 1000.0 * rate))).toFloat()
            loudnessCoeffGain = (1 - exp(-1.0 / (gainMs / 1000.0 * rate))).toFloat()
        } ?: run {
            loudnessTarget = 0.125f
            loudnessMinGain = 1f
            loudnessMaxGain = 1f
        }

        val convolution = next.convolution
        if (convolution == null) {
            convolutionActive = false
            convolutionKey = ""
            convolutionWet = 0f
        } else {
            // Wet gain is applied per sample so dragging the level slider does
            // not rebuild the impulse and cut the reverb tail.
            convolutionWet = convolution.wetGain
            val key = "${convolution.decaySec}|${convolution.damping}|${convolution.preDelayMs}|$rate"
            if (key != convolutionKey) {
                convolutionKey = key
                convolutionActive = true
                convolverLeft.setImpulse(generateImpulse(convolution, 12345L, rate))
                convolverRight.setImpulse(generateImpulse(convolution, 54321L, rate))
            }
        }
        hrtfState.configure(next.hrtf, rate)
    }

    /**
     * Deterministic damped-noise impulse response normalised to the supplied
     * wet gain (L2 norm), with a short fade-in and optional pre-delay.
     */
    private fun generateImpulse(
        config: PluginSpatialProfile.Convolution,
        seed: Long,
        rate: Int,
    ): FloatArray {
        val seconds = config.decaySec.coerceIn(0.2f, 3f)
        val length = (seconds * rate).toInt().coerceAtLeast(64)
        val preDelay = (config.preDelayMs / 1000f * rate).toInt().coerceIn(0, length - 1)
        val impulse = FloatArray(length)
        var state = seed and 0xffffffffL
        val cutoff = max(400f, 9000f * (1f - 0.82f * config.damping.coerceIn(0f, 1f)))
        val lpCoefficient = (1 - exp(-2.0 * PI * cutoff / rate)).toFloat()
        var lowPassed = 0f
        val fadeSamples = max(1, (0.002f * rate).toInt())
        for (i in preDelay until length) {
            state = (state * 1664525L + 1013904223L) and 0xffffffffL
            val noise = ((state ushr 8).toInt().toFloat() / 8388608f) - 1f
            lowPassed += lpCoefficient * (noise - lowPassed)
            val t = (i - preDelay).toDouble() / rate
            val envelope = exp(-6.907755 * t / seconds).toFloat()
            val fade = min(1f, (i - preDelay).toFloat() / fadeSamples)
            impulse[i] = lowPassed * envelope * fade
        }
        var energy = 0.0
        for (v in impulse) energy += v.toDouble() * v
        if (energy > 1e-12) {
            val scale = (1.0 / sqrt(energy)).toFloat()
            for (i in impulse.indices) impulse[i] *= scale
        }
        return impulse
    }

    /** Effects that also apply on mono channels (no taps required). */
    private fun hasMonoEffect(p: PluginSpatialProfile): Boolean =
        p.dynamics != null || p.texture != null || p.bass != null || p.clarity != null ||
            p.loudness != null || p.convolution != null ||
            p.protection != null || p.output != null || p.midGain != 1f

    /** True when a switch needs the delay/convolver histories rebuilt. */
    private fun needsRestart(previous: PluginSpatialProfile?, next: PluginSpatialProfile?): Boolean =
        previous == null || next == null ||
            previous.taps.size != next.taps.size ||
            (previous.surround == null) != (next.surround == null) ||
            (previous.convolution == null) != (next.convolution == null) ||
            (previous.hrtf == null) != (next.hrtf == null) ||
            (previous.bass == null) != (next.bass == null) ||
            (previous.clarity == null) != (next.clarity == null) ||
            (previous.dynamics == null) != (next.dynamics == null) ||
            (previous.loudness == null) != (next.loudness == null) ||
            previous.convolution?.decaySec != next.convolution?.decaySec ||
            previous.convolution?.damping != next.convolution?.damping ||
            previous.convolution?.preDelayMs != next.convolution?.preDelayMs

    /** Linear presence step for a ~12 ms fade at the given sample rate. */
    private fun rampStep(rate: Int): Float =
        1f / max(1f, (rate * 0.012f).roundToInt().toFloat())

    /** Make [next] the applied profile, recomputing offsets, filters and gains. */
    private fun activate(next: PluginSpatialProfile, rate: Int) {
        val previous = active
        active = next
        offsets = next.taps.map { (it.milliseconds * rate / 1000).roundToInt() }.toIntArray()
        val near = (next.surround?.delayMs?.times(rate)?.div(1000f) ?: 0f).roundToInt()
        val far = (next.surround?.delayMs?.times(1.19f)?.times(rate)?.div(1000f) ?: 0f).roundToInt()
        surroundOffsets = intArrayOf(near, far)
        sideCoefficient = (1 - exp(-2.0 * PI * 3500.0 / rate)).toFloat()
        lfeCoefficient = (1 - exp(-2.0 * PI * 180.0 / rate)).toFloat()
        phaseStep = (next.rotation?.rateHz?.toDouble() ?: 0.0) / rate
        configure(next, rate)
        // A parameter-only change keeps reverb history, filter states
        // and envelopes so dragging a slider in live tuning does not
        // click or reset the room tail. Only a structural change clears.
        if (previous == null || previous.taps.size != next.taps.size ||
            (previous.surround == null) != (next.surround == null) ||
            (previous.convolution == null) != (next.convolution == null) ||
            (previous.hrtf == null) != (next.hrtf == null)
        ) {
            left.fill(0f)
            right.fill(0f)
            cursor = 0
            phase = 0.0
            surroundLeft.clear()
            surroundRight.clear()
            sideLow = 0f
            lfeStage1 = 0f
            lfeStage2 = 0f
            convolverLeft.reset()
            convolverRight.reset()
            hrtfState.reset()
        }
    }

    /** Park the effect: bypass with all histories cleared so nothing rings. */
    private fun deactivate() {
        active = null
        left.fill(0f)
        right.fill(0f)
        cursor = 0
        phase = 0.0
        phaseStep = 0.0
        resetDynamics()
        convolverLeft.reset()
        convolverRight.reset()
        hrtfState.reset()
        convolutionActive = false
        convolutionKey = ""
        convolutionWet = 0f
        protectionDynamics = null
        outputGain = 1f
        limiterCeiling = 0.9f
        loudnessEnvelope = 0f
        loudnessGain = 1f
    }

    /** Move the presence one frame; activates the pending profile at zero. */
    private fun advanceRamp(rate: Int) {
        if (rampGain != rampTarget) {
            if (rampIncrement == 0f) rampIncrement = rampStep(rate)
            rampGain = when {
                rampGain < rampTarget -> min(rampTarget, rampGain + rampIncrement)
                else -> max(rampTarget, rampGain - rampIncrement)
            }
        }
        if (rampTarget == 0f && rampGain <= 0f && pendingProfile != null) {
            val next = pendingProfile
            pendingProfile = null
            if (next == null) {
                deactivate()
                rampGain = 1f
                rampTarget = 1f
            } else {
                activate(next, rate)
                rampTarget = 1f
            }
        }
    }

    override fun queueInput(input: ByteBuffer) {
        // Media3 can drain with its shared empty buffer before any samples arrive.
        if (!input.hasRemaining()) return
        val output = replaceOutputBuffer(input.remaining())
        if (channels == 0) {
            output.put(input)
            output.flip()
            return
        }
        val stereoOnly = channels == 2
        val rate = inputAudioFormat.sampleRate
        // A muted mix or a profile without any effect applicable to the current
        // channel layout is equivalent to bypass for transition purposes.
        val requested = profile?.takeIf {
            it.mix > 0f && (stereoOnly || it.taps.isNotEmpty() || hasMonoEffect(it))
        }
        if (requested !== active && pendingProfile == null) {
            if (!needsRestart(active, requested)) {
                // Parameter-only change (live slider tuning): apply instantly,
                // keeping reverb history, filter states and envelopes.
                activate(requested!!, rate)
            } else if (active == null) {
                // Enabling: activate now and fade the presence in from dry so
                // switching the effect on mid-song cannot click.
                activate(requested!!, rate)
                rampGain = 0f
                rampTarget = 1f
                rampIncrement = rampStep(rate)
            } else {
                // Disabling or switching presets: fade the current state out
                // first; the pending profile (or bypass) takes over at zero.
                pendingProfile = requested
                rampTarget = 0f
                rampIncrement = rampStep(rate)
            }
        } else if (pendingProfile != null && requested !== pendingProfile) {
            // The user changed the target mid-fade: keep descending toward the
            // latest request, which activates once the ramp bottoms out.
            pendingProfile = requested
        }
        if (active == null && pendingProfile == null && rampGain == 1f) {
            // Steady bypass: nothing buffered, no transition in flight.
            output.put(input)
            output.flip()
            return
        }
        // DSP below works in full-scale units (1.0 = PCM16 maximum).
        // Converting on input keeps compressor thresholds and tanh drive
        // meaningful at any signal level; writing back rounds and clamps.
        val toUnit = 1f / 32768f
        val frameBytes = channels * Short.SIZE_BYTES
        while (input.remaining() >= frameBytes) {
            // Runs of frames share one active profile; a pending activation
            // swaps exactly on the frame where the presence bottoms out, so
            // every run sees a single consistent profile.
            val act = active
            val bass = act?.bass
            val clarity = act?.clarity
            val protection = act?.protection
            val rotation = if (stereoOnly) act?.rotation else null
            val surround = if (stereoOnly) act?.surround else null
            val mix = act?.mix ?: 1f
            do {
                var l = input.short * toUnit
                var r = if (stereoOnly) input.short * toUnit else l
                val dryL = l
                val dryR = r
                var processedL = l
                var processedR = r
                if (act != null) {
                    if (bass != null) {
                        processedL = processBass(processedL, chainLeft, bass)
                        processedR = if (stereoOnly) processBass(processedR, chainRight, bass) else processedL
                    }

                    val mid = (processedL + processedR) * 0.5f * act.midGain
                    val side = (processedL - processedR) * (act.side * 0.5f)
                    processedL = sample(mid + side, left, act)
                    processedR = if (stereoOnly) sample(mid - side, right, act) else processedL

                    if (surround != null) {
                        val centre = (processedL + processedR) * 0.5f
                        val width = (processedL - processedR) * 0.5f
                        // Same-polarity, low-passed side reflections at slightly
                        // different left/right delays: stable envelopment without
                        // cancelling centre vocals or producing comb filtering.
                        sideLow += (width - sideLow) * sideCoefficient
                        lfeStage1 += (centre - lfeStage1) * lfeCoefficient
                        lfeStage2 += (lfeStage1 - lfeStage2) * lfeCoefficient
                        val rearL = surroundLeft.write(sideLow * surround.rearGain, surroundOffsets[0])
                        val rearR = surroundRight.write(sideLow * surround.rearGain, surroundOffsets[1])
                        processedL += rearR + lfeStage2 * surround.lfeGain
                        processedR += rearL + lfeStage2 * surround.lfeGain
                    }
                    act.dynamics?.let { config ->
                        processedL = dynamicsLeft.process(processedL, config, rate)
                        if (stereoOnly) processedR = dynamicsRight.process(processedR, config, rate)
                    }
                    if (act.loudness != null) {
                        val level = max(abs(processedL), abs(processedR))
                        loudnessEnvelope += loudnessCoeffLevel * (level - loudnessEnvelope)
                        if (loudnessEnvelope > 1e-4f) {
                            val desired = (loudnessTarget / loudnessEnvelope)
                                .coerceIn(loudnessMinGain, loudnessMaxGain)
                            loudnessGain += loudnessCoeffGain * (desired - loudnessGain)
                        } else {
                            loudnessGain += loudnessCoeffGain * (1f - loudnessGain)
                        }
                        processedL *= loudnessGain
                        if (stereoOnly) processedR *= loudnessGain
                    }
                    if (clarity != null) {
                        processedL = processClarity(processedL, chainLeft, clarity)
                        if (stereoOnly) processedR = processClarity(processedR, chainRight, clarity)
                    }
                    act.texture?.let { config ->
                        processedL = textureLeft.process(processedL, config)
                        if (stereoOnly) processedR = textureRight.process(processedR, config)
                    }
                    if (convolutionActive) {
                        processedL += convolverLeft.process(processedL) * convolutionWet
                        if (stereoOnly) processedR += convolverRight.process(processedR) * convolutionWet
                    }
                    if (stereoOnly && hrtfState.active) {
                        val binaural = hrtfState.process(processedL, processedR)
                        processedL = binaural.first
                        processedR = binaural.second
                    }
                    if (protection != null) {
                        processedL = chainLeft.protectionShelf.process(processedL)
                        if (stereoOnly) processedR = chainRight.protectionShelf.process(processedR)
                        protectionDynamics?.let { config ->
                            processedL = protectionLeft.process(processedL, config, rate)
                            if (stereoOnly) processedR = protectionRight.process(processedR, config, rate)
                        }
                    }
                    if (outputGain != 1f) {
                        processedL *= outputGain
                        if (stereoOnly) processedR *= outputGain
                    }
                    val blend = rampGain * mix
                    processedL = dryL + (processedL - dryL) * blend
                    processedR = if (stereoOnly) dryR + (processedR - dryR) * blend else processedL
                    if (rotation == null) {
                        output.putShort(shortOf(processedL, limiterCeiling))
                        if (stereoOnly) output.putShort(shortOf(processedR, limiterCeiling))
                    } else {
                        val (gl, gr) = rotation.gains(phase)
                        output.putShort(shortOf(processedL * gl, limiterCeiling))
                        output.putShort(shortOf(processedR * gr, limiterCeiling))
                        phase = (phase + phaseStep) % 1.0
                    }
                } else {
                    // Fade-out finished mid-block: the remaining frames are dry.
                    output.putShort(shortOf(dryL, limiterCeiling))
                    if (stereoOnly) output.putShort(shortOf(dryR, limiterCeiling))
                }
                cursor = (cursor + 1) % left.size
                advanceRamp(rate)
            } while (input.remaining() >= frameBytes && active === act)
            if (active === act) break
        }
        output.put(input)
        output.flip()
    }

    /**
     * Split the low band below the crossover. Gain and speaker-size compensation
     * act on the isolated band; rectified harmonics add the missing low-end
     * cues that small speakers cannot physically reproduce.
     */
    private fun processBass(input: Float, chain: ChannelChain, config: PluginSpatialProfile.Bass): Float {
        val low = chain.bassLowPass.process(input)
        var band = low
        if (config.speakerSize > 0f) band = chain.bassSpeakerHighPass.process(band)
        val gain = 10.0.pow(config.gainDb / 20.0).toFloat()
        val shaped = band * gain
        var added = shaped - low
        val harmonics = min(1f, config.harmonic + config.speakerSize * 0.45f)
        if (harmonics > 0f) {
            val rectified = if (band >= 0f) band else -band
            val harmonic = chain.bassHarmonicLowPass.process(
                chain.bassHarmonicHighPass.process(rectified),
            )
            added += harmonic * harmonics * 0.4f
        }
        if (config.preventClip) {
            chain.bassEnvelope = max(abs(shaped), chain.bassEnvelope * bassEnvelopeRelease)
            if (chain.bassEnvelope > 0.8f) added *= 0.8f / chain.bassEnvelope
        }
        return input + added
    }

    /** Presence peak and air shelf followed by a dynamic high-band de-esser. */
    private fun processClarity(input: Float, chain: ChannelChain, config: PluginSpatialProfile.Clarity): Float {
        var y = chain.clarityPeak.process(input)
        if (config.airDb > 0f) y = chain.clarityAir.process(y)
        if (config.deEss > 0f) {
            val high = chain.clarityDeEssHighPass.process(y)
            chain.deEssEnvelope = max(abs(high), chain.deEssEnvelope * deEssEnvelopeRelease)
            if (chain.deEssEnvelope > 0.06f) {
                val over = chain.deEssEnvelope - 0.06f
                val reduction = min(0.8f, over / (chain.deEssEnvelope + 1e-4f)) * config.deEss
                y -= high * reduction
            }
        }
        return y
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

    /** Linear up to [threshold]FS, then a smooth shoulder so stacked effects never hard-clip. */
    private fun softLimit(unit: Float, threshold: Float): Float {
        val magnitude = abs(unit)
        if (magnitude <= threshold) return unit
        // Keep the shoulder proportional to the threshold: at 0.9FS this is
        // the original 0.1FS shoulder, while a lower ceiling (output limiter /
        // hearing protection) still bends down quickly instead of letting the
        // signal run all the way to full scale.
        val headroom = min(1f - threshold, threshold * 0.35f + 0.02f)
        val limited = threshold + headroom * tanh((magnitude - threshold) / headroom)
        return if (unit < 0f) -limited else limited
    }

    private fun shortOf(unit: Float, threshold: Float): Short =
        (softLimit(unit, threshold) * 32768f).roundToInt()
            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
}
