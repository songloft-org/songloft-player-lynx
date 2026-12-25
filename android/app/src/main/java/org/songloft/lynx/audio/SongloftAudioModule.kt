package org.songloft.lynx.audio

import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.media3.common.util.UnstableApi
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import com.lynx.react.bridge.JavaOnlyArray
import com.lynx.react.bridge.JavaOnlyMap
import com.lynx.react.bridge.Callback
import com.lynx.react.bridge.ReadableArray
import com.lynx.react.bridge.ReadableMap
import com.lynx.react.bridge.ReadableType
import com.lynx.tasm.behavior.LynxContext
import org.songloft.lynx.platform.ClientFileLog

/**
 * Lynx native module `NativeModules.SongloftAudio` — the real Android audio
 * backend (ExoPlayer / androidx.media3), replacing the batch-5 TS mock behind
 * the same facade. Registered in `SongloftApplication` via
 * `LynxEnv.inst().registerModule("SongloftAudio", SongloftAudioModule::class.java)`
 * (the exact pattern from the official "Native Modules" guide).
 *
 * The method + event contract is kept **identical to the TS mock**
 * (`src/native/audio-types.ts`) so the facade switch is clean and the player
 * store is untouched:
 *   methods  load / play / pause / stop / seek / setVolume / setSpeed +
 *            setQueue / next / previous / setRepeatMode / setShuffle (queue is
 *            JS-store-driven, same as the mock — these are minimal no-ops here) +
 *            equalizer stubs.
 *   events   emitted through `LynxContext.sendGlobalEvent` (see
 *            [SongloftAudioEngine]): SongloftAudio.stateChanged / .progress /
 *            .error — names byte-for-byte match the TS `GlobalEventEmitter`
 *            listeners in `native-audio.ts`.
 *
 * `@LynxMethod`s are invoked on the background (BTS) thread; every call marshals
 * onto the main looper inside the engine because ExoPlayer is single-threaded.
 */
@UnstableApi
class SongloftAudioModule(context: Context) : LynxModule(context), AudioEventSink {

    init {
        // Same shared log file the platform module and playback service write;
        // idempotent, whoever gets constructed first wins the context.
        ClientFileLog.init(context)
    }

    private fun androidContext(): Context = (mContext as LynxContext).getContext()

    private fun lynxContext(): LynxContext = mContext as LynxContext

    private fun ensureSink() {
        // Install this module as the engine's event sink (idempotent).
        SongloftAudioEngine.sink = this
    }

    // -- source & transport --

    @LynxMethod
    fun getSourceLoadVersion(callback: Callback) {
        callback.invoke(1)
    }

    @LynxMethod
    fun load(url: String, opts: ReadableMap?) {
        ensureSink()
        val hls = opts != null && opts.hasKey("hls") && opts.getBoolean("hls")
        val headers = opts?.takeIf { it.hasKey("headers") }?.getMap("headers")?.let(::toStringMap)
        val sourceId = opts?.takeIf { it.hasKey("sourceId") }?.getString("sourceId")
        val positionMs = opts?.takeIf { it.hasKey("initialPositionMs") }?.getDouble("initialPositionMs")?.toLong() ?: 0L
        val autoplay = opts?.takeIf { it.hasKey("autoplay") }?.getBoolean("autoplay") ?: false
        val ctx = androidContext()
        // Start the playback service BEFORE loading so the player is created in
        // the service context (required for the media notification to work).
        startPlaybackService(ctx)
        SongloftAudioEngine.runOnMain {
            SongloftAudioEngine.load(ctx, url, hls, headers, sourceId, positionMs, autoplay)
        }
    }

    @LynxMethod
    fun play() {
        ensureSink()
        val ctx = androidContext()
        startPlaybackService(ctx)
        BackgroundPlaybackHelper.maybeRequestBatteryOptimizationExemption(ctx)
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.play(ctx) }
    }

    @LynxMethod
    fun pause() {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.pause() }
    }

    @LynxMethod
    fun stop() {
        ClientFileLog.write('I', "audio-module", "stop requested")
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.stop() }
        stopPlaybackService(androidContext())
    }

    @LynxMethod
    fun seek(positionMs: Double) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.seek(positionMs.toLong()) }
    }

    @LynxMethod
    fun setVolume(volume: Double) {
        val ctx = androidContext()
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setVolume(volume.toFloat(), ctx) }
    }

    /** Cross-fade multiplier for the player only — never the system stream. */
    @LynxMethod
    fun setFadeVolume(multiplier: Double) {
        SongloftAudioEngine.setPlayerVolume(multiplier.toFloat())
    }

    @LynxMethod
    fun getVolume() {
        val ctx = androidContext()
        SongloftAudioEngine.runOnMain {
            val vol = SongloftAudioEngine.getVolume(ctx)
            val params = com.lynx.react.bridge.JavaOnlyArray()
            params.pushMap(toJavaMap(mapOf("volume" to vol.toDouble())))
            lynxContext().sendGlobalEvent(SongloftAudioEngine.EVENT_VOLUME_CHANGED, params)
        }
    }

    @LynxMethod
    fun setSpeed(rate: Double) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setSpeed(rate.toFloat()) }
    }

    // -- queue (JS-store-driven, mirrors the mock) --

    @LynxMethod
    fun setQueue(items: ReadableArray?, startIndex: Double) {
        // The JS player store owns the queue and calls load()/play() per track;
        // the native side plays one item at a time (same behaviour as the mock).
        // We DO capture per-track metadata (title/artist/url) so the media
        // notification / lock-screen has content when a track is loaded.
        val metadata = parseQueueMetadata(items)
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setQueueMetadata(metadata) }
    }

    @LynxMethod
    fun next() {
        // Advancing is decided by the JS store, which then calls load()+play().
    }

    @LynxMethod
    fun previous() {
    }

    @LynxMethod
    fun setRepeatMode(mode: String) {
    }

    @LynxMethod
    fun setShuffle(on: Boolean) {
    }

    // -- media notification --

    @LynxMethod
    fun setFavorite(isFavorite: Boolean) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setFavorite(isFavorite) }
    }

    @LynxMethod
    fun updateNotificationLyric(lyric: String?, inTitle: Boolean) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.updateNotificationLyric(lyric, inTitle) }
    }

    @LynxMethod
    fun updateNotificationLyricWithLayout(lyric: String?, inTitle: Boolean) {
        updateNotificationLyric(lyric, inTitle)
    }

    // -- equalizer --

    @LynxMethod
    fun setEqualizerEnabled(on: Boolean) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setEqualizerEnabled(on) }
    }

    @LynxMethod
    fun setEqualizerBand(index: Double, gainDb: Double) {
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.setEqualizerBand(index.toInt(), gainDb.toFloat()) }
    }

    @LynxMethod
    fun getPluginEqualizerAvailable(callback: Callback) {
        SongloftAudioEngine.runOnMain {
            callback.invoke(SongloftAudioEngine.pluginEqualizerAvailable())
        }
    }

    @LynxMethod
    fun setPluginEqualizer(profile: String, callback: Callback) {
        SongloftAudioEngine.runOnMain {
            val parsed = runCatching { profile.takeIf { it.isNotEmpty() }?.let { PluginEqualizerProfile.parse(it) } }
            if (parsed.isFailure) callback.invoke(false)
            else SongloftAudioEngine.setPluginEqualizer(parsed.getOrNull()) { callback.invoke(it) }
        }
    }

    @LynxMethod
    fun getPluginAudioEffects(callback: Callback) {
        SongloftAudioEngine.runOnMain { callback.invoke(SongloftAudioEngine.pluginAudioEffects()) }
    }

    @LynxMethod
    fun setPluginAudioEffects(profile: String, callback: Callback) {
        SongloftAudioEngine.runOnMain {
            SongloftAudioEngine.setPluginAudioEffects(profile) { callback.invoke(it) }
        }
    }

    // -- background keep-alive --

    @LynxMethod
    fun requestBatteryOptimizationExemption() {
        val ctx = androidContext()
        val alreadyExempt = BackgroundPlaybackHelper.requestBatteryOptimizationExemption(ctx)
        val params = JavaOnlyArray()
        params.pushMap(toJavaMap(mapOf("alreadyExempt" to alreadyExempt)))
        lynxContext().sendGlobalEvent("SongloftAudio.batteryOptimizationResult", params)
    }

    @LynxMethod
    fun getBackgroundPermissionInfo() {
        val ctx = androidContext()
        val isExempt = BackgroundPlaybackHelper.isIgnoringBatteryOptimizations(ctx)
        val info = BackgroundPlaybackHelper.getManufacturerWhitelistInfo()
        val params = JavaOnlyArray()
        params.pushMap(
            toJavaMap(
                mapOf(
                    "isIgnoringBatteryOptimizations" to isExempt,
                    "manufacturer" to (info?.manufacturer ?: "unknown"),
                    "instructions" to (info?.instructions ?: ""),
                ),
            ),
        )
        lynxContext().sendGlobalEvent("SongloftAudio.backgroundPermissionInfo", params)
    }

    @LynxMethod
    fun openManufacturerWhitelist() {
        BackgroundPlaybackHelper.openManufacturerWhitelist(androidContext())
    }

    // -- lifecycle --

    @LynxMethod
    fun dispose() {
        ClientFileLog.write('I', "audio-module", "dispose requested")
        SongloftAudioEngine.runOnMain { SongloftAudioEngine.release() }
        stopPlaybackService(androidContext())
    }

    // -- AudioEventSink: forward engine events to the JS runtime --

    override fun emit(event: String, payload: Map<String, Any?>) {
        val params = JavaOnlyArray()
        params.pushMap(toJavaMap(payload))
        // First arg = event name JS listens for; second = transparent params
        // array delivered to the GlobalEventEmitter listener.
        lynxContext().sendGlobalEvent(event, params)
    }

    // -- helpers --

    /**
     * Start the playback service so the player/session are created inside the
     * service context. This is **critical** for the media notification: media3's
     * `MediaSessionService` only manages the foreground notification when the
     * `MediaSession` was constructed with the service as context.
     *
     * The call is best-effort: if it fails (e.g. background-start restrictions
     * on newer Android when the app is not in the foreground), playback still
     * works via the engine — only the notification is skipped.
     */
    private fun startPlaybackService(context: Context) {
        try {
            val intent = Intent(context, SongloftPlaybackService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
                ClientFileLog.write(
                    'I', "audio-module",
                    "start playback service requested (foreground sdk=${Build.VERSION.SDK_INT})",
                )
            } else {
                context.startService(intent)
                ClientFileLog.write(
                    'I', "audio-module",
                    "start playback service requested (legacy sdk=${Build.VERSION.SDK_INT})",
                )
            }
        } catch (error: Throwable) {
            // e.g. background-start restrictions on newer Android — playback in
            // the module still works; only the notification is skipped.
            ClientFileLog.write(
                'E', "audio-module",
                "start playback service failed (${error.javaClass.simpleName}: ${error.message ?: "no message"})",
            )
        }
    }

    private fun stopPlaybackService(context: Context) {
        try {
            val stopped = context.stopService(Intent(context, SongloftPlaybackService::class.java))
            ClientFileLog.write('I', "audio-module", "stop playback service requested (stopped=$stopped)")
        } catch (error: Throwable) {
            ClientFileLog.write(
                'E', "audio-module",
                "stop playback service failed (${error.javaClass.simpleName}: ${error.message ?: "no message"})",
            )
        }
    }

    private fun toJavaMap(payload: Map<String, Any?>): JavaOnlyMap {
        val map = JavaOnlyMap()
        for ((key, value) in payload) {
            when (value) {
                null -> map.putNull(key)
                is Double -> map.putDouble(key, value)
                is Int -> map.putInt(key, value)
                is Boolean -> map.putBoolean(key, value)
                is String -> map.putString(key, value)
                else -> map.putString(key, value.toString())
            }
        }
        return map
    }

    /** Parse the JS queue (`AudioItem[]`) into notification metadata entries. */
    private fun parseQueueMetadata(items: ReadableArray?): List<QueueMetadata> {
        if (items == null) return emptyList()
        val out = ArrayList<QueueMetadata>(items.size())
        for (i in 0 until items.size()) {
            if (items.getType(i) != ReadableType.Map) continue
            val map = items.getMap(i) ?: continue
            val url = optString(map, "url") ?: continue
            out.add(
                QueueMetadata(
                    url = url,
                    title = optString(map, "title"),
                    artist = optString(map, "artist"),
                    artworkUrl = optString(map, "artworkUrl"),
                ),
            )
        }
        return out
    }

    private fun optString(map: ReadableMap, key: String): String? {
        if (!map.hasKey(key) || map.getType(key) != ReadableType.String) return null
        return map.getString(key)
    }

    private fun toStringMap(readable: ReadableMap): Map<String, String> {
        val out = HashMap<String, String>()
        val it = readable.keySetIterator()
        while (it.hasNextKey()) {
            val key = it.nextKey()
            out[key] = readable.getString(key) ?: ""
        }
        return out
    }
}
