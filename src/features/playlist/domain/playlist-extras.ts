import type { Playlist } from '../../../models/playlist.js'
import type { Song } from '../../../models/song.js'

/** Seconds → "m:ss" / "h:mm:ss". Matches club/player duration displays. */
export function formatTotalDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(secs)}`
    : `${minutes}:${pad(secs)}`
}

/** Sum of song durations, in seconds. Songs without a duration count as 0. */
export function totalDurationSeconds(songs: readonly Song[]): number {
  return songs.reduce((sum, song) => sum + (Number(song.duration) || 0), 0)
}

/**
 * Identity used to decide whether two songs in one playlist are duplicates:
 * a case-insensitive, whitespace-trimmed title + artist pair. Null artist
 * matches null. Kept in one place so the UI and the tests agree.
 */
export function songIdentity(song: Pick<Song, 'title' | 'artist'>): string {
  return `${song.title.trim().toLowerCase()}\u0000${(song.artist ?? '').trim().toLowerCase()}`
}

/**
 * Song ids to remove to leave one copy of each song. Keeps the FIRST occurrence
 * (playlist order), so positions of kept songs never move. Returns `null` when
 * there is nothing to remove — callers use that to skip a needless mutation.
 */
export function findDuplicateSongIds(songs: readonly Song[]): number[] | null {
  const seen = new Set<string>()
  const remove: number[] = []
  for (const song of songs) {
    const id = songIdentity(song)
    if (seen.has(id)) remove.push(song.id)
    else seen.add(id)
  }
  return remove.length ? remove : null
}

function idsEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i])
}

/** Sorted ids by song count (descending), name as tiebreak. `null` if unchanged. */
export function sortPlaylistsBySongCount(playlists: readonly Playlist[]): number[] | null {
  const sorted = [...playlists].sort((a, b) => {
    const cmp = b.songCount - a.songCount
    if (cmp !== 0) return cmp
    const la = a.name.toLowerCase()
    const lb = b.name.toLowerCase()
    return la < lb ? -1 : la > lb ? 1 : 0
  })
  const ids = sorted.map((p) => p.id)
  return idsEqual(ids, playlists.map((p) => p.id)) ? null : ids
}

/** Sorted ids by creation time. `ascending` false = newest first. `null` if unchanged. */
export function sortPlaylistsByCreatedAt(
  playlists: readonly Playlist[],
  ascending = false,
): number[] | null {
  const sorted = [...playlists].sort((a, b) => {
    const cmp = a.createdAt.localeCompare(b.createdAt)
    return ascending ? cmp : -cmp
  })
  const ids = sorted.map((p) => p.id)
  return idsEqual(ids, playlists.map((p) => p.id)) ? null : ids
}
