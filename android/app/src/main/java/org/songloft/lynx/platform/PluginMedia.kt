package org.songloft.lynx.platform

import android.graphics.Bitmap
import android.os.Handler
import android.os.Looper
import org.songloft.lynx.widget.NowPlayingWidget
import java.util.concurrent.Executors
import java.util.concurrent.Future
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import androidx.core.content.ContextCompat
import org.json.JSONObject

/** Holds no audio source. The child page owns playback and confirms each change. */
internal class PluginMedia(
    private val context: Context,
    private val dispatch: (Int, String, Double?) -> Unit,
) {
    private val images = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private var artworkTask: Future<*>? = null
    private var artworkUrl = ""
    private var artwork: Bitmap? = null
    private var snapshot: JSONObject? = null

    fun destroy() {
        clear()
        images.shutdownNow()
    }

    private val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private val channel = "plugin_playback"
    private val notificationId = 661
    private val prefix = context.packageName + ".PLUGIN_MEDIA."
    private var session: MediaSession? = null
    private var owner = 0
    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.getIntExtra("owner", -1) != owner) return
            val action = intent.action?.removePrefix(prefix) ?: return
            dispatch(owner, action, null)
        }
    }

    fun clear() {
        snapshot = null
        artworkTask?.cancel(true)
        artworkUrl = ""
        artwork = null
        session?.let {
            it.isActive = false
            it.release()
            session = null
            context.unregisterReceiver(receiver)
            manager.cancel(notificationId)
        }
    }

    private fun start(id: Int): MediaSession {
        owner = id
        val filter = IntentFilter()
        for (name in listOf("previous", "play", "pause", "next")) filter.addAction(prefix + name)
        ContextCompat.registerReceiver(context, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        return MediaSession(context, "SongloftPlugin").also {
            session = it
            it.setCallback(object : MediaSession.Callback() {
                override fun onPlay() = dispatch(id, "play", null)
                override fun onPause() = dispatch(id, "pause", null)
                override fun onSkipToNext() = dispatch(id, "next", null)
                override fun onSkipToPrevious() = dispatch(id, "previous", null)
                override fun onSeekTo(pos: Long) = dispatch(id, "seek", pos / 1000.0)
            })
        }
    }

    @Suppress("DEPRECATION")
    fun update(data: JSONObject) {
        if (session == null) start(data.getInt("session"))
        snapshot = data
        val url = data.optString("coverUrl")
        if (url != artworkUrl) {
            artworkTask?.cancel(true)
            artworkUrl = url
            artwork = null
            if (url.startsWith("https://")) artworkTask = images.submit {
                val image = NowPlayingWidget.loadArtwork(url) ?: return@submit
                main.post {
                    if (artworkUrl == url) {
                        artwork = image
                        snapshot?.let { publish(it, false) }
                    }
                }
            }
        }
        publish(data, true)
    }

    @Suppress("DEPRECATION")
    private fun publish(data: JSONObject, updateState: Boolean) {
        val media = session ?: return
        val playing = data.getBoolean("playing")
        val duration = (data.getDouble("duration") * 1000).toLong()
        val position = (data.getDouble("position") * 1000).toLong()
        val title = data.getString("title")
        val artist = data.optString("artist", "")
        val metadata = MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, data.optString("album", ""))
        var actions = PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or
            PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS
        if (duration > 0) {
            metadata.putLong(MediaMetadata.METADATA_KEY_DURATION, duration)
            actions = actions or PlaybackState.ACTION_SEEK_TO
        }
        artwork?.let { metadata.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, it) }
        media.setMetadata(metadata.build())
        if (updateState) media.setPlaybackState(PlaybackState.Builder().setActions(actions).setState(
            if (playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED,
            if (duration > 0) position.coerceAtMost(duration) else position,
            if (playing) 1f else 0f,
        ).build())
        media.isActive = true
        val builder = if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(NotificationChannel(channel, "Plugin playback", NotificationManager.IMPORTANCE_LOW))
            Notification.Builder(context, channel)
        } else Notification.Builder(context)
        fun button(name: String, icon: Int) {
            val intent = Intent(prefix + name).setPackage(context.packageName).putExtra("owner", owner)
            val pending = PendingIntent.getBroadcast(context, owner, intent, PendingIntent.FLAG_IMMUTABLE)
            builder.addAction(icon, name, pending)
        }
        button("previous", android.R.drawable.ic_media_previous)
        if (playing) button("pause", android.R.drawable.ic_media_pause) else button("play", android.R.drawable.ic_media_play)
        button("next", android.R.drawable.ic_media_next)
        artwork?.let { builder.setLargeIcon(it) }
        manager.notify(notificationId, builder.setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title).setContentText(artist).setOnlyAlertOnce(true).setOngoing(playing)
            .setStyle(Notification.MediaStyle().setMediaSession(media.sessionToken).setShowActionsInCompactView(0, 1, 2))
            .build())
    }
}
