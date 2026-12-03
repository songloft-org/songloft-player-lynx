package org.songloft.lynx.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import java.nio.ByteBuffer
import java.nio.ByteOrder
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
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
    fun parsesTopLevelCompressionAndVinylWithDefaultsForLegacyProfiles() {
        val modern = JSONObject("""
            {"gains":[0,0,0,0,0,0,0,0,0,0],
             "spatial":{"side":1.65,"dry":0.3,"taps":[]},
             "compression":0.2,"vinyl":0.85}
        """.trimIndent())
        val profile = PluginSpatialProfile.parse(modern)
        assertEquals(1.65f, profile.side, 0.0001f)
        assertEquals(0.2f, profile.compression, 0.0001f)
        assertEquals(0.85f, profile.vinyl, 0.0001f)

        val legacy = JSONObject("""{"spatial":{"side":1,"dry":1,"taps":[]}}""")
        val old = PluginSpatialProfile.parse(legacy)
        assertEquals(0f, old.compression, 0.0001f)
        assertEquals(0f, old.vinyl, 0.0001f)
    }

    @Test
    fun widenedProfilePassesTheTwoHostLimit() {
        val wide = JSONObject("""{"spatial":{"side":2,"dry":0.25,"taps":[]}}""")
        assertEquals(2f, PluginSpatialProfile.parse(wide).side, 0.0001f)
    }

    @Test
    fun compressionAndVinylChangeTheOutput() {
        val processor = PluginSpatialProcessor()
        processor.configure(AudioFormat(48000, 2, C.ENCODING_PCM_16BIT))
        processor.flush()
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList(), compression = 0.5f, vinyl = 0.9f)

        val input = silence(2)
        input.putShort(0, 30000)
        input.putShort(2, 30000)
        processor.queueInput(input)
        val shaped = processor.output.order(ByteOrder.nativeOrder()).getShort(0).toInt()

        processor.flush()
        processor.profile = PluginSpatialProfile(1f, 1f, emptyList())
        processor.queueInput(silence(2).also {
            it.putShort(0, 30000); it.putShort(2, 30000)
        })
        val passthrough = processor.output.order(ByteOrder.nativeOrder()).getShort(0).toInt()
        assertTrue("shaped=$shaped passthrough=$passthrough", shaped != passthrough)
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
