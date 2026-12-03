/**
 * Minimal M3U reader/writer, kept pure so it can be unit-tested on every host.
 *
 * Song locations are written as `filePath` when present (local library) and
 * `url`/`sourceUrl` for remote entries. Radio/live streams are skipped on
 * export: re-importing them would create a playlist that never resolves.
 */

import type { Song } from '../../../models/song.js'

export interface M3uEntry {
  title?: string
  artist?: string
  durationSec?: number
  location: string
}

function locationOf(song: Song): string {
  return song.filePath || song.url || song.sourceUrl || ''
}

function isExportable(song: Song): boolean {
  return !(song.isLive || song.type === 'radio') && locationOf(song) !== ''
}

/** `#EXTINF:<seconds>,<artist> - <title>`; unknown duration is -1. */
export function toM3u(songs: readonly Song[], title?: string): string {
  const lines = ['#EXTM3U']
  if (title?.trim()) lines.push(`#PLAYLIST:${title.trim()}`)
  for (const song of songs) {
    const location = locationOf(song)
    if (!isExportable(song)) continue
    const durationSec = song.duration > 0 ? Math.round(song.duration) : -1
    const label = song.artist ? `${song.artist} - ${song.title}` : song.title
    lines.push(`#EXTINF:${durationSec},${label.replace(/[\r\n]/g, ' ')}`)
    lines.push(location.replace(/[\r\n]/g, ' '))
  }
  return `${lines.join('\n')}\n`
}

function parseExtInf(line: string): Omit<M3uEntry, 'location'> {
  const value = line.slice('#EXTINF:'.length)
  const comma = value.indexOf(',')
  if (comma < 0) return {}
  const duration = Number(value.slice(0, comma).split(' ')[0])
  const label = value.slice(comma + 1).trim()
  const split = label.indexOf(' - ')
  return {
    durationSec: Number.isFinite(duration) && duration >= 0 ? duration : undefined,
    artist: split > 0 ? label.slice(0, split) : undefined,
    title: split > 0 ? label.slice(split + 3) : label || undefined,
  }
}

/** Tolerant reader: comments, blank lines and BOM are ignored. */
export function parseM3u(text: string): M3uEntry[] {
  const entries: M3uEntry[] = []
  let pending: Omit<M3uEntry, 'location'> = {}
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#EXTM3U') || line.startsWith('#PLAYLIST:')) continue
    if (line.startsWith('#EXTINF:')) {
      pending = parseExtInf(line)
      continue
    }
    if (line.startsWith('#')) continue
    entries.push({ ...pending, location: line })
    pending = {}
  }
  return entries
}

/** Path comparison that survives Windows' backslashes and a ./ prefix. */
export function normalizeLocation(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase()
}

export function m3uPlaylistTitle(text: string): string | undefined {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.startsWith('#PLAYLIST:'))
  const title = line?.slice('#PLAYLIST:'.length).trim()
  return title || undefined
}

/**
 * Resolve parsed entries against a library page. Matching is by normalized
 * location first, then case-insensitive title (artist must agree when known).
 * Entries that match nothing are reported back so the UI can say how many were
 * skipped instead of silently creating a short playlist.
 */
export function matchM3uEntries(
  entries: readonly M3uEntry[],
  library: readonly Song[],
): { songs: Song[]; missing: M3uEntry[] } {
  const byLocation = new Map<string, Song>()
  for (const song of library) {
    const location = locationOf(song)
    if (location) byLocation.set(normalizeLocation(location), song)
  }
  const songs: Song[] = []
  const missing: M3uEntry[] = []
  const used = new Set<number>()
  for (const entry of entries) {
    const key = normalizeLocation(entry.location)
    let song = byLocation.get(key)
    if (!song && entry.title) {
      const wanted = entry.title.trim().toLowerCase()
      song = library.find((candidate) =>
        candidate.title.trim().toLowerCase() === wanted &&
        (!entry.artist || (candidate.artist ?? '').trim().toLowerCase() === entry.artist.trim().toLowerCase()))
    }
    if (song && !used.has(song.id)) {
      used.add(song.id)
      songs.push(song)
    } else {
      missing.push(entry)
    }
  }
  return { songs, missing }
}
