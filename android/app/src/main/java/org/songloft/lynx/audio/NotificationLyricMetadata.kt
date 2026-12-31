package org.songloft.lynx.audio

import androidx.media3.common.MediaMetadata

/** Builds each overlay from original song info, never from the previous lyric. */
internal fun buildNotificationLyricMetadata(
    original: MediaMetadata,
    lyric: String?,
    inTitle: Boolean,
): MediaMetadata {
    val line = lyric?.takeIf { it.isNotBlank() } ?: return original
    return original.buildUpon().apply {
        if (inTitle) {
            setTitle(line)
            // DefaultMediaNotificationProvider prefers displayTitle over title.
            setDisplayTitle(line)
            val songName = original.title ?: original.displayTitle
            setArtist(songName)
            // Bluetooth AVRCP sync check compares the queue item's
            // title/artist/album with the session metadata. When displayTitle
            // is set, Media3 derives the queue description's subtitle from
            // metadata.subtitle and ignores artist, so mirror the song name
            // into subtitle or every lyric line waits out the stack's 2s
            // metadata-sync timeout (short lines never reach the car).
            setSubtitle(songName)
        } else {
            // Media3 prefers artist over subtitle for its second line.
            setArtist(line)
            // Same sync check as above: with displayTitle present the queue
            // description subtitle comes from metadata.subtitle, so mirror
            // the lyric line there to keep queue item and metadata aligned.
            setSubtitle(line)
        }
        // The queue description's third field comes from metadata.description
        // while the sync check compares it against albumTitle; align them.
        original.albumTitle?.let { setDescription(it) }
    }.build()
}
