package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import java.nio.ByteBuffer
import java.nio.ByteOrder
import org.junit.Assert.assertEquals
import org.junit.Test

class PluginSpatialProcessorTest {
    @Test
    fun appliesTheStereoMatrixAndSignedReflectionThenFlushesHistory() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(1.5f, 0.4f, listOf(PluginSpatialProfile.Tap(1.0, -0.1f)))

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
        // rateHz high enough that half a buffer covers a full sweep.
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), PluginSpatialProfile.Rotation(8f, 1f))

        // First frame: phase 0, pan = 0 -> equal power, both channels attenuated.
        val first = stereoFrame(16000, 16000)
        processor.queueInput(first)
        val outA = processor.output.order(ByteOrder.nativeOrder())
        val left0 = outA.getShort(0).toInt()
        val right0 = outA.getShort(2).toInt()
        assertEquals(left0, right0)
        assert(left0 in 11000..12000) { "centre should be ~0.707 gain, got $left0" }

        // Advance a quarter cycle (6000 frames at 8Hz/48kHz) -> hard right pan.
        val sweep = stereoFrames(6000, 0, 16000)
        processor.queueInput(sweep)
        val outB = processor.output
        outB.position(0)
        var leftPeak = 0
        var rightPeak = 0
        while (outB.remaining() >= 4) {
            leftPeak = maxOf(leftPeak, kotlin.math.abs(outB.short.toInt()))
            rightPeak = maxOf(rightPeak, kotlin.math.abs(outB.short.toInt()))
        }
        assert(rightPeak > leftPeak * 3) { "right pan should favour right channel: L=$leftPeak R=$rightPeak" }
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
             "texture":{"drive":1.5,"mix":0.3,"noise":0.01,"highpassHz":1200.0},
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
