/**
 * Lyric timing offset: a per-device display shift layered over the parsed
 * LRC, compensating output latency (Bluetooth/car head units) or a lyric
 * source that runs consistently early/late. Unlike the lyric-adjust page it
 * never rewrites lyric timestamps — it only moves which line is "current"
 * for a given playback position.
 *
 * Sign convention (the one mature players use): a positive offset delays
 * the lyrics (they appear later), a negative offset advances them. The
 * lookup therefore runs at `positionMs - offsetMs`.
 *
 * Three scopes, each stored independently: `global` (every song),
 * `playlist` (songs played from one playlist) and `song` (one track).
 * The effective offset is the most specific non-zero scope —
 * song > playlist > global — and scopes never add up, so the value the
 * user sees is always the value that applies.
 */

export type LyricOffsetScope = 'global' | 'playlist' | 'song'

export interface LyricOffsets {
  global: number
  playlists: Record<string, number>
  songs: Record<string, number>
}

export interface LyricOffsetContext {
  /** `queueSongKey` of the current song, when one is playing. */
  songKey?: string
  /** Source playlist id of the current queue, when played from a playlist. */
  playlistId?: number
}

/** ±5 s: enough for any output chain, small enough to stay findable. */
export const LYRIC_OFFSET_MAX_MS = 5_000
/** Fine step for the −/+ chips. */
export const LYRIC_OFFSET_STEP_MS = 100
/** Coarse step for the advance/delay chips. */
export const LYRIC_OFFSET_QUICK_MS = 500

export const EMPTY_LYRIC_OFFSETS: LyricOffsets = { global: 0, playlists: {}, songs: {} }

/** Clamp to ±max and snap to the 100 ms grid every control steps on. */
export function clampLyricOffset(ms: number): number {
  if (!Number.isFinite(ms)) return 0
  const snapped = Math.sign(ms) * Math.round(Math.abs(ms) / LYRIC_OFFSET_STEP_MS) * LYRIC_OFFSET_STEP_MS
  return Math.min(LYRIC_OFFSET_MAX_MS, Math.max(-LYRIC_OFFSET_MAX_MS, snapped))
}

/** Move an offset by `deltaMs`, clamped to the supported range. */
export function stepLyricOffset(currentMs: number, deltaMs: number): number {
  return clampLyricOffset(currentMs + deltaMs)
}

function scopeRecord(offsets: LyricOffsets, scope: 'playlist' | 'song'): Record<string, number> {
  return scope === 'playlist' ? offsets.playlists : offsets.songs
}

/** The stored value for one scope (`key` is ignored for `global`). */
export function lyricOffsetForScope(
  offsets: LyricOffsets,
  scope: LyricOffsetScope,
  key: string | null,
): number {
  if (scope === 'global') return offsets.global
  if (key == null) return 0
  return scopeRecord(offsets, scope)[key] ?? 0
}

/**
 * Return a new offsets value with one scope set. Zero removes the entry —
 * only non-zero offsets are stored, which is what makes "non-zero means
 * set" hold for the precedence rule.
 */
export function withLyricOffset(
  offsets: LyricOffsets,
  scope: LyricOffsetScope,
  key: string | null,
  ms: number,
): LyricOffsets {
  const value = clampLyricOffset(ms)
  if (scope === 'global') return { ...offsets, global: value }
  if (key == null) return offsets
  const record = { ...scopeRecord(offsets, scope) }
  if (value === 0) delete record[key]
  else record[key] = value
  return scope === 'playlist'
    ? { ...offsets, playlists: record }
    : { ...offsets, songs: record }
}

/** Most specific non-zero scope wins: song > playlist > global. */
export function effectiveLyricOffset(offsets: LyricOffsets, context: LyricOffsetContext): number {
  if (context.songKey != null) {
    const song = offsets.songs[context.songKey]
    if (song) return song
  }
  if (context.playlistId != null) {
    const playlist = offsets.playlists[String(context.playlistId)]
    if (playlist) return playlist
  }
  return offsets.global
}

function coerceRecord(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const record: Record<string, number> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'number') continue
    const clamped = clampLyricOffset(value)
    if (clamped !== 0) record[key] = clamped
  }
  return record
}

/**
 * Parse the persisted JSON. Any malformed shape falls back to empty (or to
 * the fields that are intact) rather than throwing — a corrupt pref must
 * never take lyric sync down with it.
 */
export function parseLyricOffsets(raw: unknown): LyricOffsets {
  let value: unknown = raw
  if (typeof raw === 'string') {
    if (!raw.trim()) return { ...EMPTY_LYRIC_OFFSETS, playlists: {}, songs: {} }
    try {
      value = JSON.parse(raw)
    } catch {
      return { ...EMPTY_LYRIC_OFFSETS, playlists: {}, songs: {} }
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...EMPTY_LYRIC_OFFSETS, playlists: {}, songs: {} }
  }
  const parsed = value as Record<string, unknown>
  return {
    global: typeof parsed.global === 'number' ? clampLyricOffset(parsed.global) : 0,
    playlists: coerceRecord(parsed.playlists),
    songs: coerceRecord(parsed.songs),
  }
}

/** `+0.5s` / `-1.2s` / `0.0s` — the panel and settings value label. */
export function formatLyricOffset(ms: number): string {
  const seconds = (ms / 1000).toFixed(1)
  return `${ms > 0 ? '+' : ''}${seconds}s`
}

/** `+0.5` / `-1.2` — the compact badge on the floating entry button. */
export function formatLyricOffsetBadge(ms: number): string {
  const seconds = (ms / 1000).toFixed(1)
  return ms > 0 ? `+${seconds}` : seconds
}
