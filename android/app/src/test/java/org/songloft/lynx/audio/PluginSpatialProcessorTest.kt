package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Test

class PluginSpatialProcessorTest {
    @Test
    fun appliesTheStereoMatrixAndSignedReflectionThenFlushesHistory() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(1.5f, 0.4f, listOf(PluginSpatialProfile.Tap(1.0, -0.1f)))
        // The presence ramp crossfades from dry over ~12 ms; drive it to full
        // presence first so the assertions below see the steady-state matrix.
        processor.queueInput(silence(700))

        val input = silence(49)
        input.putShort(0, 16000)
        processor.queueInput(input)
        val output = processor.output.order(ByteOrder.nativeOrder())
        assertEquals(8000, output.getShort(0).toInt())
        assertEquals(-1600, output.getShort(2).toInt())
        assertEquals(-2000, output.getShort(48 * 4).toInt())
        assertEquals(400, output.getShort(48 * 4 + 2).toInt())

        processor.flush()
        processor.queueInput(silence(49))
        val afterSeek = processor.output
        while (afterSeek.hasRemaining()) assertEquals(0, afterSeek.getShort().toInt())
    }

    @Test
    fun rotationPansTheImageOverTimeWithoutChangingTheSum() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        // 1 Hz is inside the production range (0.05-2 Hz). Both channels start
        // with identical input so a passive stream cannot fake a channel swap.
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), PluginSpatialProfile.Rotation(1f, 1f))

        // First frame: phase 0, pan = 0 -> equal power, both channels attenuated.
        val first = stereoFrame(16000, 16000)
        processor.queueInput(first)
        val outA = processor.output.order(ByteOrder.nativeOrder())
        val left0 = outA.getShort(0).toInt()
        val right0 = outA.getShort(2).toInt()
        assertEquals(left0, right0)
        assert(left0 in 11000..12000) { "centre should be ~0.707 gain, got $left0" }

        // A quarter cycle at 1 Hz / 48 kHz is 12000 frames -> hard right pan.
        val sweep = stereoFrames(12000, 16000, 16000)
        processor.queueInput(sweep)
        val outB = processor.output
        outB.position(0)
        var leftPeak = 0
        var rightPeak = 0
        var frame = 0
        while (outB.remaining() >= 4) {
            val l = kotlin.math.abs(outB.short.toInt())
            val r = kotlin.math.abs(outB.short.toInt())
            if (frame in 11_000..11_999) { leftPeak = maxOf(leftPeak, l); rightPeak = maxOf(rightPeak, r) }
            frame++
        }
        assert(rightPeak > leftPeak * 3) { "right pan should favour right channel: L=$leftPeak R=$rightPeak" }
    }

    @Test
    fun surroundKeepsCentreVocalsWithoutCancellation() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(
            1f, 0.94f, emptyList(), null, null, null,
            PluginSpatialProfile.Surround(12f, 0.18f, 0.10f),
        )
        processor.queueInput(stereoFrames(4800, 12000, 12000))
        val output = processor.output.order(ByteOrder.nativeOrder())
        var minLeft = 32767
        var maxLeft = -32768
        while (output.remaining() >= 4) {
            val left = output.short.toInt()
            output.short
            minLeft = minOf(minLeft, left)
            maxLeft = maxOf(maxLeft, left)
        }
        assert(minLeft >= 11000) { "same-polarity surround must not cancel centre vocals, min=$minLeft" }
        assert(maxLeft in 11000..14000) { "centre loudness must stay near dry 12000, max=$maxLeft" }
    }

    @Test
    fun rejectsInvalidRotationConfiguration() {
        val fast = "{\"side\":1.0,\"dry\":1.0,\"taps\":[],\"rotation\":{\"rateHz\":3.0,\"depth\":0.5}}"
        val deep = "{\"side\":1.0,\"dry\":1.0,\"taps\":[],\"rotation\":{\"rateHz\":0.16,\"depth\":1.5}}"
        assert(runCatching { PluginSpatialProfile.parse(org.json.JSONObject(fast)) }.isFailure)
        assert(runCatching { PluginSpatialProfile.parse(org.json.JSONObject(deep)) }.isFailure)
    }

    @Test
    fun parsesAndProcessesDynamicsTextureAndSurround() {
        val raw = """
            {"side":1.0,"dry":1.0,"taps":[],
             "dynamics":{"thresholdDb":-18.0,"ratio":4.0,"attackMs":10.0,"releaseMs":160.0,"makeupDb":2.0},
             "texture":{"drive":1.5,"mix":0.3,"noise":0.01},
             "surround":{"delayMs":23.0,"rearGain":0.32,"lfeGain":0.18}}
        """.trimIndent()
        val profile = PluginSpatialProfile.parse(org.json.JSONObject(raw))
        assert(profile.dynamics != null && profile.texture != null && profile.surround != null)

        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(
            1f, 0.25f, emptyList(), null, profile.dynamics, profile.texture, profile.surround,
        )
        processor.queueInput(stereoFrames(200, 16000, 16000))
        val output = processor.output
        var changed = false
        while (output.remaining() >= 4) {
            if (output.short.toInt() != 4000) changed = true
            output.short
        }
        assert(changed) { "full DSP profile should modify the PCM stream" }

        val bad = raw.replace("\"ratio\":4.0", "\"ratio\":99.0")
        assert(runCatching { PluginSpatialProfile.parse(org.json.JSONObject(bad)) }.isFailure)
    }


    @Test
    fun pcmNormalisationKeepsCompressorAndTextureWithinRange() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 1, C.ENCODING_PCM_16BIT))
        processor.flush()
        val light = PluginSpatialProfile.Dynamics(-24f, 2f, 20f, 180f, 1f)
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), null, light)
        processor.queueInput(stereoFrames(16000, 16000, 16000))
        val out = processor.output
        var peak = 0
        while (out.remaining() >= 2) peak = maxOf(peak, kotlin.math.abs(out.short.toInt()))
        assert(peak in 8000..32767) { "mono light compression must stay in range, got $peak" }

        val stereo = PluginSpatialProcessor()
        stereo.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        stereo.flush()
        val heavy = PluginSpatialProfile.Dynamics(-14f, 8f, 5f, 120f, 3f)
        val texture = PluginSpatialProfile.Texture(1.5f, 0.3f, 0.01f)
        stereo.profile = PluginSpatialProfile(1f, 1f, emptyList(), null, heavy, texture)
        stereo.queueInput(stereoFrames(16000, 16000, 16000))
        val stereoOut = stereo.output
        var stereoPeak = 0
        while (stereoOut.remaining() >= 4) {
            stereoPeak = maxOf(stereoPeak, kotlin.math.abs(stereoOut.short.toInt()))
            stereoOut.short
        }
        assert(stereoPeak in 8000..32767) { "stereo heavy DSP must stay in range, got $stereoPeak" }

        val silent = PluginSpatialProcessor()
        silent.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        silent.flush()
        silent.profile = PluginSpatialProfile(1f, 1f, emptyList(), null, null, texture)
        silent.queueInput(stereoFrames(16000, 0, 0))
        val noiseOut = silent.output
        var noisePeak = 0
        while (noiseOut.remaining() >= 4) {
            noisePeak = maxOf(noisePeak, kotlin.math.abs(noiseOut.short.toInt()))
            noiseOut.short
        }
        assert(noisePeak > 0 && noisePeak < 2000) { "vinyl hiss must be bounded on silence, got $noisePeak" }
    }

    @Test
    fun writeTimeCapabilityCheckRejectsStereoOnlyEffectsOnMono() {
        val spatial = PluginSpatialProfile(1f, 1f, emptyList(),
            PluginSpatialProfile.Rotation(1f, 1f), null, null,
            PluginSpatialProfile.Surround(23f, 0.32f, 0.18f))
        val stereo = PluginSpatialProfile(1.5f, 0.4f, emptyList())
        val mono = PluginSpatialProfile(1f, 1f, emptyList(), null,
            PluginSpatialProfile.Dynamics(-18f, 4f, 10f, 160f, 2f),
            PluginSpatialProfile.Texture(1.5f, 0.3f, 0.01f))
        assert(spatial.supportsChannels(2))
        assert(!spatial.supportsChannels(1))
        assert(!spatial.supportsChannels(0))
        assert(stereo.supportsChannels(2) && !stereo.supportsChannels(1))
        assert(mono.supportsChannels(1) && mono.supportsChannels(2))
    }

    @Test
    fun stereoOnlyProfileIsSkippedOnMonoAndResumesWhenStereoReturns() {
        val profile = PluginSpatialProfile(1f, 1f, emptyList(),
            PluginSpatialProfile.Rotation(1f, 1f))
        val stereo = PluginSpatialProcessor()
        stereo.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        stereo.flush()
        stereo.profile = profile
        val (stereoLeft, stereoRight) = rotationPeaks(stereo)
        assert(stereoRight > stereoLeft * 3) { "stereo must apply rotation: L=$stereoLeft R=$stereoRight" }

        val mono = PluginSpatialProcessor()
        mono.configure(AudioFormat(48000, 1, C.ENCODING_PCM_16BIT))
        mono.flush()
        mono.profile = profile
        mono.queueInput(monoFrames(1, 16000))
        val monoOut = mono.output.order(ByteOrder.nativeOrder())
        assert(kotlin.math.abs(monoOut.getShort(0).toInt() - 16000) <= 1) {
            "incompatible profile must pass mono through unchanged"
        }

        // The same applied profile keeps working once stereo playback returns.
        val resumed = PluginSpatialProcessor()
        resumed.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        resumed.flush()
        resumed.profile = profile
        val (resumedLeft, resumedRight) = rotationPeaks(resumed)
        assert(resumedRight > resumedLeft * 3) {
            "incompatible profile must resume rotation on stereo: L=$resumedLeft R=$resumedRight"
        }
    }

    private fun rotationPeaks(processor: PluginSpatialProcessor): Pair<Int, Int> {
        // Phase 0 is centre by design; sample near the quarter period (1 Hz / 48 kHz).
        processor.queueInput(stereoFrames(12_000, 16_000, 16_000))
        val output = processor.output.order(ByteOrder.nativeOrder())
        var left = 0
        var right = 0
        var frame = 0
        while (output.remaining() >= 4) {
            val l = kotlin.math.abs(output.short.toInt())
            val r = kotlin.math.abs(output.short.toInt())
            if (frame in 11_000..11_999) {
                left = maxOf(left, l)
                right = maxOf(right, r)
            }
            frame++
        }
        return left to right
    }

    @Test
    fun tubeTextureSoftSaturatesAndSilentNoiseStaysBounded() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        val tube = PluginSpatialProfile.Texture(3f, 1f, 0f)
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), null, null, tube)
        // Fade the presence ramp in first; the assertions measure steady-state
        // saturation, not the 12 ms crossfade from dry.
        processor.queueInput(stereoFrames(700, 8192, 8192))
        // drive=3 lifts 0.25FS to ~0.64FS (tanh), still below clipping.
        processor.queueInput(stereoFrame(8192, 8192))
        val quiet = kotlin.math.abs(processor.output.order(ByteOrder.nativeOrder()).getShort(0).toInt())
        assert(quiet in 8193 until 32768) { "tube must drive 0.25FS without clipping, got $quiet" }
        // A louder input must compress: tanh(0.75*3) ~= 0.98, gain per unit falls.
        processor.queueInput(stereoFrame(24576, 24576))
        val loud = kotlin.math.abs(processor.output.order(ByteOrder.nativeOrder()).getShort(0).toInt())
        assert(loud in quiet until 32768) { "tube must stay bounded below full scale, got $loud" }
        assert(loud / 24576f < quiet / 8192f) {
            "tube must compress louder input: quiet=$quiet loud=$loud"
        }

        val hiss = PluginSpatialProcessor()
        hiss.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        hiss.flush()
        hiss.profile = PluginSpatialProfile(1f, 1f, emptyList(), null, null,
            PluginSpatialProfile.Texture(1.1f, 0.18f, 0.012f))
        hiss.queueInput(monoFrames(4800, 0))
        val hissOut = hiss.output
        var peak = 0
        while (hissOut.remaining() >= 4) {
            peak = maxOf(peak, kotlin.math.abs(hissOut.short.toInt()))
            hissOut.short
        }
        assert(peak > 0 && peak < 2000) { "vinyl hiss must be audible but bounded, got $peak" }
    }

    @Test
    fun parsesExtendedNumericProfile() {
        val raw = """
            {"side":1.0,"dry":0.94,"taps":[],"midGain":1.14,
             "dynamics":{"thresholdDb":-18.0,"ratio":4.0,"attackMs":10.0,"releaseMs":160.0,"makeupDb":1.0,"kneeDb":6.0,"autoMakeup":true},
             "bass":{"gainDb":6.0,"crossoverHz":110.0,"harmonic":0.4,"speakerSize":0.6,"preventClip":true},
             "clarity":{"amountDb":3.0,"airDb":2.0,"deEss":0.5},
             "protection":{"strength":0.4},
             "output":{"gainDb":2.0,"limiterThresholdDb":-3.0}}
        """.trimIndent()
        val profile = PluginSpatialProfile.parse(org.json.JSONObject(raw))
        assert(profile.midGain == 1.14f)
        val dynamics = profile.dynamics!!
        assert(dynamics.kneeDb == 6f && dynamics.autoMakeup)
        assert(profile.bass!!.crossoverHz == 110f && profile.bass!!.preventClip)
        assert(profile.clarity!!.deEss == 0.5f)
        assert(profile.protection!!.strength == 0.4f)
        assert(profile.output!!.limiterThresholdDb == -3f)
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject(raw.replace("\"gainDb\":6.0", "\"gainDb\":60.0")))
        }.isFailure)
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject(raw.replace("1.14", "1.8")))
        }.isFailure)
    }

    @Test
    fun bassModuleBoostsLowBandAndLeavesHighsAlone() {
        fun measure(freq: Float, bass: PluginSpatialProfile.Bass?): Double {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), bass = bass)
            processor.queueInput(sineFrames(24000, 0.15f, freq))
            rmsOf(processor)
            processor.queueInput(sineFrames(24000, 0.15f, freq))
            return rmsOf(processor)
        }
        val bass = PluginSpatialProfile.Bass(10f, 120f, 0.2f, 0f, true)
        val lowDry = measure(80f, null)
        val lowBoost = measure(80f, bass)
        assert(lowBoost > lowDry * 2.0) { "80 Hz should be boosted: dry=$lowDry boost=$lowBoost" }
        val highDry = measure(4000f, null)
        val highBoost = measure(4000f, bass)
        assert(highBoost in highDry * 0.9..highDry * 1.1) { "highs should stay untouched: dry=$highDry boost=$highBoost" }
    }

    @Test
    fun clarityModuleLiftsPresenceAndAirAndDeEssTamesSibilance() {
        fun measure(freq: Float, clarity: PluginSpatialProfile.Clarity?): Double {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), clarity = clarity)
            processor.queueInput(sineFrames(24000, 0.15f, freq))
            rmsOf(processor)
            processor.queueInput(sineFrames(24000, 0.15f, freq))
            return rmsOf(processor)
        }
        val clarity = PluginSpatialProfile.Clarity(6f, 6f, 0f)
        val dry4k = measure(3500f, null)
        val boost4k = measure(3500f, clarity)
        assert(boost4k > dry4k * 1.5) { "presence should lift 3.5 kHz: dry=$dry4k boost=$boost4k" }
        val dry12k = measure(12000f, null)
        val boost12k = measure(12000f, clarity)
        assert(boost12k > dry12k * 1.3) { "air shelf should lift 12 kHz: dry=$dry12k boost=$boost12k" }

        val open = measure(9000f, PluginSpatialProfile.Clarity(0f, 4f, 0f))
        val deEssed = measure(9000f, PluginSpatialProfile.Clarity(0f, 4f, 1f))
        assert(deEssed < open * 0.75) { "de-esser should pull down loud 9 kHz content: open=$open deEssed=$deEssed" }
    }

    @Test
    fun outputGainAndProtectionLimiterStayBounded() {
        val output = PluginSpatialProcessor()
        output.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        output.flush()
        output.profile = PluginSpatialProfile(1f, 1f, emptyList(),
            output = PluginSpatialProfile.Output(6f, -3f))
        output.queueInput(sineFrames(2400, 0.3f, 440f))
        var peak = 0
        val out = output.output.order(ByteOrder.nativeOrder())
        while (out.remaining() >= 4) {
            peak = maxOf(peak, kotlin.math.abs(out.short.toInt())); out.short
        }
        assert(peak in 15000..25000) { "output gain should scale the signal, got peak $peak" }

        val protected = PluginSpatialProcessor()
        protected.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        protected.flush()
        protected.profile = PluginSpatialProfile(1f, 1f, emptyList(),
            protection = PluginSpatialProfile.Protection(1f))
        protected.queueInput(sineFrames(4800, 0.8f, 440f))
        var protectedPeak = 0
        val pout = protected.output.order(ByteOrder.nativeOrder())
        while (pout.remaining() >= 4) {
            protectedPeak = maxOf(protectedPeak, kotlin.math.abs(pout.short.toInt())); pout.short
        }
        assert(protectedPeak in 1..12000) { "hearing protection must hold peaks near its ceiling, got $protectedPeak" }
    }

    @Test
    fun parameterOnlyProfileChangeKeepsReverbHistoryForLiveTuning() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        val tap = listOf(PluginSpatialProfile.Tap(10.0, 0.4f))
        processor.profile = PluginSpatialProfile(1f, 0.5f, tap)
        processor.queueInput(stereoFrame(20000, 20000))
        processor.output
        // New profile object with the same structure (live drag, same tap count).
        processor.profile = PluginSpatialProfile(1f, 0.5f, tap)
        processor.queueInput(stereoFrames(600, 0, 0))
        val out = processor.output.order(ByteOrder.nativeOrder())
        var tailPeak = 0
        while (out.remaining() >= 4) {
            tailPeak = maxOf(tailPeak, kotlin.math.abs(out.short.toInt())); out.short
        }
        assert(tailPeak > 1000) { "10 ms reflection must survive a parameter-only profile swap, got $tailPeak" }
    }


    @Test
    fun parsesConvolutionReverbAndHrtfProfile() {
        val raw = """
            {"side":1.0,"dry":0.94,"taps":[],"convolution":{"decaySec":1.6,"damping":0.5,"preDelayMs":20.0,"wetGain":0.15},
             "hrtf":{"strength":0.6,"azimuthDeg":10.0,"elevationDeg":5.0}}
        """.trimIndent()
        val profile = PluginSpatialProfile.parse(org.json.JSONObject(raw))
        val convolution = profile.convolution!!
        assert(convolution.decaySec == 1.6f && convolution.damping == 0.5f)
        assert(convolution.preDelayMs == 20f && convolution.wetGain == 0.15f)
        val hrtf = profile.hrtf!!
        assert(hrtf.strength == 0.6f && hrtf.azimuthDeg == 10f && hrtf.elevationDeg == 5f)
        // HRTF needs two output channels; convolution alone also works in mono.
        assert(!profile.supportsChannels(1)) { "HRTF must require stereo output" }
        assert(profile.supportsChannels(2))
        val convOnly = PluginSpatialProfile.parse(org.json.JSONObject(
            """{"side":1.0,"dry":0.94,"taps":[],"convolution":{"decaySec":1.0,"damping":0.2,"preDelayMs":0.0,"wetGain":0.1}}""",
        ))
        assert(convOnly.supportsChannels(1))
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject(
                """{"side":1.0,"dry":0.94,"taps":[],"convolution":{"decaySec":9.0,"damping":0.2,"preDelayMs":0.0,"wetGain":0.1}}""",
            ))
        }.isFailure)
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject(
                """{"side":1.0,"dry":0.94,"taps":[],"hrtf":{"strength":1.5}}""",
            ))
        }.isFailure)
    }

    @Test
    fun convolutionReverbAddsADecayingWetTail() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(),
            convolution = PluginSpatialProfile.Convolution(0.5f, 0.2f, 0f, 0.4f))
        val frames = ByteBuffer.allocateDirect(24000 * 4).order(ByteOrder.nativeOrder())
        for (i in 0 until 24000) {
            val value = if (i == 0) 16384 else 0
            frames.putShort(value.toShort())
            frames.putShort(value.toShort())
        }
        frames.flip()
        processor.queueInput(frames)
        val out = processor.output.order(ByteOrder.nativeOrder())
        var firstDry = Int.MAX_VALUE
        var index = 0
        val samples = IntArray(24000)
        while (out.remaining() >= 4) {
            val left = out.short.toInt()
            out.short
            samples[index] = left
            if (index == 0) firstDry = left
            index++
        }
        assert(firstDry == 16384) { "dry impulse must pass through unchanged, got $firstDry" }
        fun rms(from: Int, until: Int): Double {
            var sum = 0.0
            for (i in from until until) sum += samples[i].toDouble() * samples[i]
            return kotlin.math.sqrt(sum / (until - from))
        }
        // Wet output starts after the one-block convolution latency (~1024 frames).
        val early = rms(1200, 6000)
        val late = rms(18000, 23000)
        assert(early > 5.0) { "convolution wet tail must be audible, got early rms $early" }
        assert(late < early * 0.3) { "convolution tail must decay: early=$early late=$late" }
    }

    @Test
    fun hrtfCrossfeedsWithInterauralDelay() {
        fun render(hrtf: PluginSpatialProfile.Hrtf?): IntArray {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), hrtf = hrtf)
            val frames = ByteBuffer.allocateDirect(300 * 4).order(ByteOrder.nativeOrder())
            for (i in 0 until 300) {
                val left = if (i == 0) 16384 else 0
                frames.putShort(left.toShort())
                frames.putShort(0)
            }
            frames.flip()
            processor.queueInput(frames)
            val out = processor.output.order(ByteOrder.nativeOrder())
            val right = IntArray(300)
            var i = 0
            while (out.remaining() >= 4) {
                out.short
                val r = out.short.toInt()
                if (i < 300) right[i] = r
                i++
            }
            return right
        }
        val active = render(PluginSpatialProfile.Hrtf(1f, 0f, 0f))
        val firstRight = active.indexOfFirst { kotlin.math.abs(it) > 0 }
        assert(firstRight in 20..45) { "crossfeed should arrive with ITD ~30 samples, got $firstRight" }
        assert(active[firstRight] > 0) { "crossfeed must keep polarity, got ${active[firstRight]}" }
        val bypass = render(PluginSpatialProfile.Hrtf(0f, 0f, 0f))
        assert(bypass.all { it == 0 }) { "zero-strength HRTF must leave the right channel silent" }
        val dry = render(null)
        assert(dry.all { it == 0 }) { "no HRTF must leave the right channel silent" }
    }

    @Test
    fun parsesLoudnessAndMixProfile() {
        val profile = PluginSpatialProfile.parse(org.json.JSONObject(
            """{"side":1.0,"dry":1.0,"taps":[],"loudness":{"targetDb":-20.0,"rangeDb":8.0,"speed":0.5},"mix":0.6}""",
        ))
        assert(profile.loudness?.targetDb == -20f && profile.loudness?.rangeDb == 8f && profile.loudness?.speed == 0.5f)
        assert(profile.mix == 0.6f) { "mix should parse, got ${profile.mix}" }
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject("""{"side":1.0,"dry":1.0,"taps":[],"mix":1.5}"""))
        }.isFailure)
        assert(runCatching {
            PluginSpatialProfile.parse(org.json.JSONObject(
                """{"side":1.0,"dry":1.0,"taps":[],"loudness":{"targetDb":-40.0,"rangeDb":8.0,"speed":0.5}}""",
            ))
        }.isFailure)
        val plain = PluginSpatialProfile.parse(org.json.JSONObject("""{"side":1.0,"dry":1.0,"taps":[]}"""))
        assert(plain.mix == 1f && plain.loudness == null)
    }

    @Test
    fun loudnessLevellingPullsQuietSignalUpWithinRange() {
        fun render(loudness: PluginSpatialProfile.Loudness?): Double {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), loudness = loudness)
            var lastRms = 0.0
            // 3 seconds of a quiet 1 kHz sine (amplitude 0.05 = -26 dBFS peak).
            for (chunk in 0 until 3) {
                processor.queueInput(sineFrames(48000, 0.05f, 1000f))
                lastRms = rmsOf(processor)
            }
            return lastRms
        }
        val flat = render(null)
        val leveled = render(PluginSpatialProfile.Loudness(-18f, 6f, 1f))
        assert(leveled > flat * 1.7) { "AGC should lift quiet audio, flat=$flat leveled=$leveled" }
        assert(leveled < flat * 2.15) { "AGC must stay within its +-6 dB range, flat=$flat leveled=$leveled" }
        val neutral = render(PluginSpatialProfile.Loudness(-18f, 0f, 1f))
        assert(kotlin.math.abs(neutral - flat) < flat * 0.02) {
            "zero range must leave the level unchanged, flat=$flat neutral=$neutral"
        }
    }

    @Test
    fun globalMixBlendsDryInputWithProcessedSignal() {
        fun render(gainDb: Float, mix: Float): Double {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(
                1f, 1f, emptyList(),
                output = PluginSpatialProfile.Output(gainDb, -0.9f),
                mix = mix,
            )
            processor.queueInput(sineFrames(4800, 0.1f, 1000f))
            return rmsOf(processor)
        }
        val dry = render(0f, 1f)
        val full = render(6f, 1f)
        val half = render(6f, 0.5f)
        assert(full > dry * 1.8) { "output gain must raise the level, dry=$dry full=$full" }
        assert(half > dry * 1.3 && half < full * 0.8) { "half mix should sit between dry and full: dry=$dry half=$half full=$full" }
        val bypass = render(6f, 0f)
        assert(kotlin.math.abs(bypass - dry) < dry * 0.01) { "zero mix must bypass everything: dry=$dry bypass=$bypass" }
    }

    @Test
    fun protectionStrengthZeroDoesNotLowerTheLimiterCeiling() {
        fun peakOf(protection: PluginSpatialProfile.Protection?): Int {
            val processor = PluginSpatialProcessor()
            processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
            processor.flush()
            processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), protection = protection)
            processor.queueInput(sineFrames(4800, 0.99f, 1000f))
            val out = processor.output.order(ByteOrder.nativeOrder())
            var peak = 0
            while (out.remaining() >= 4) {
                val l = kotlin.math.abs(out.short.toInt())
                out.short
                if (l > peak) peak = l
            }
            return peak
        }
        val none = peakOf(null)
        val zero = peakOf(PluginSpatialProfile.Protection(0f))
        assert(kotlin.math.abs(none - zero) <= 2) { "protection 0 must not lower output: none=$none zero=$zero" }
        val strong = peakOf(PluginSpatialProfile.Protection(1f))
        assert(strong < none / 2) { "protection 1 should substantially reduce level: none=$none strong=$strong" }
    }

    @Test
    fun monoConvolutionReverbIsNotBypassed() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 1, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(
            1f, 1f, emptyList(),
            convolution = PluginSpatialProfile.Convolution(0.4f, 0.2f, 0f, 0.5f),
        )
        val buffer = ByteBuffer.allocateDirect(12000 * 2).order(ByteOrder.nativeOrder())
        for (i in 0 until 12000) buffer.putShort((if (i == 0) 16384 else 0).toShort())
        buffer.flip()
        processor.queueInput(buffer)
        val out = processor.output.order(ByteOrder.nativeOrder())
        val samples = IntArray(12000)
        var index = 0
        while (out.remaining() >= 2) {
            val sample = out.short.toInt()
            if (index < 12000) samples[index] = sample
            index++
        }
        assert(samples[0] == 16384) { "mono dry impulse must pass unchanged, got ${samples[0]}" }
        var tailPeak = 0
        for (i in 1100 until 4000) tailPeak = maxOf(tailPeak, kotlin.math.abs(samples[i]))
        assert(tailPeak > 5) { "mono convolution tail must be audible, got $tailPeak" }
    }

    @Test
    fun effectSwitchAndDisableRampInsteadOfStepping() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        // One continuous sine split across feeds, so the sample-to-sample step
        // metric sees no artificial phase restarts at buffer boundaries.
        val stream = sineFrames(6000, 0.3f, 200f)
        fun feed(fromFrame: Int, frames: Int): ShortArray {
            stream.position(fromFrame * 4)
            stream.limit((fromFrame + frames) * 4)
            processor.queueInput(stream)
            val out = processor.output.order(ByteOrder.nativeOrder())
            val values = ArrayList<Int>(frames * 2)
            while (out.hasRemaining()) values.add(out.short.toInt())
            return ShortArray(values.size) { values[it].toShort() }
        }

        fun peakOf(vararg runs: ShortArray): Int =
            runs.maxOf { run -> run.maxOf { kotlin.math.abs(it.toInt()) } }
        fun maxStep(vararg runs: ShortArray): Int {
            var previous = runs[0][0].toInt()
            var worst = 0
            for (run in runs) {
                for (value in run) {
                    worst = maxOf(worst, kotlin.math.abs(value.toInt() - previous))
                    previous = value.toInt()
                }
            }
            return worst
        }

        // The 200 Hz sine sits at the low-pass crossover (-3 dB), so +9 dB of
        // band lands near 0.5FS (16214): a hard cut back to dry 0.3FS (9830)
        // would still step ~6400 counts in one sample.
        val bassPreset = PluginSpatialProfile(
            side = 1f, dry = 1f, taps = emptyList(),
            bass = PluginSpatialProfile.Bass(9f, 200f, 0.2f, 0f, true),
        )
        val enable = run { processor.profile = bassPreset; feed(0, 2000) }
        // Switching to a structurally different preset must ramp through dry.
        val hrtfPreset = PluginSpatialProfile(
            side = 1f, dry = 1f, taps = emptyList(),
            hrtf = PluginSpatialProfile.Hrtf(0.8f, 0f, 0f),
        )
        val switchOut = run { processor.profile = hrtfPreset; feed(2000, 2000) }
        val disable = run { processor.profile = null; feed(4000, 2000) }

        assert(peakOf(enable, switchOut, disable) > 12000) {
            "the effect must actually engage, peak=${peakOf(enable, switchOut, disable)}"
        }
        val step = maxStep(enable, switchOut, disable)
        assert(step < 3000) { "switch/disable must ramp instead of stepping, worst step=$step" }
    }

    private fun sineFrames(count: Int, amplitude: Float, freq: Float, rate: Int = 48000): ByteBuffer {
        val buffer = ByteBuffer.allocateDirect(count * 4).order(ByteOrder.nativeOrder())
        for (i in 0 until count) {
            val value = (amplitude * kotlin.math.sin(2.0 * Math.PI * freq * i / rate) * 32768f)
                .roundToInt().coerceIn(-32768, 32767)
            buffer.putShort(value.toShort())
            buffer.putShort(value.toShort())
        }
        buffer.flip()
        return buffer
    }

    private fun rmsOf(processor: PluginSpatialProcessor): Double {
        val out = processor.output.order(ByteOrder.nativeOrder())
        var sum = 0.0
        var count = 0
        while (out.remaining() >= 4) {
            val left = out.short.toInt()
            out.short
            sum += left.toDouble() * left
            count++
        }
        return if (count == 0) 0.0 else kotlin.math.sqrt(sum / count)
    }

    private fun monoFrames(count: Int, value: Int): ByteBuffer {
        val buffer = ByteBuffer.allocateDirect(count * 2).order(ByteOrder.nativeOrder())
        repeat(count) { buffer.putShort(value.toShort()) }
        buffer.flip()
        return buffer
    }

    private fun stereoFrame(left: Int, right: Int): ByteBuffer =
        stereoFrames(1, left, right)

    private fun stereoFrames(count: Int, left: Int, right: Int): ByteBuffer {
        val buffer = ByteBuffer.allocateDirect(count * 4).order(ByteOrder.nativeOrder())
        repeat(count) {
            buffer.putShort(left.toShort())
            buffer.putShort(right.toShort())
        }
        buffer.flip()
        return buffer
    }

    @Test
    fun acceptsMedia3SharedEmptyBufferBeforeTheFirstSample() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()

        processor.queueInput(AudioProcessor.EMPTY_BUFFER)
        assertEquals(0, processor.output.remaining())
    }

    private fun silence(frames: Int): ByteBuffer =
        ByteBuffer.allocateDirect(frames * 4).order(ByteOrder.nativeOrder())
}
