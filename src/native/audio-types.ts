/**
 * SongloftAudio facade types.
 *
 * Interface + event contract ported from the native-module spec
 * (`docs/archive/migration/lynx_native_modules_spec.md#1-songloftaudio`). Batch 5 ships a
 * timer-driven **TS mock** implementation (`mock-audio.ts`); the real
 * per-platform native modules (ExoPlayer / AVPlayer / HTMLAudioElement / libmpv)
 * land in later on-device batches behind the same facade (`createNativeAudio`).
 */

/** Player lifecycle states (spec: `stateChanged.state`). */
export type AudioState =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'completed'
  | 'error'

/** Repeat mode for the native queue (spec: `setRepeatMode`). */
export type RepeatMode = 'off' | 'one' | 'all'

/** A queue entry. `durationMs` lets the mock model progress without decoding. */
export interface AudioItem {
  id: string | number
  url: string
  durationMs?: number
  title?: string
  artist?: string
  /**
   * Fully-resolved cover URL (base + `access_token`) for the media notification
   * and lock screen. Both native modules already read this key off the bridge
   * (`parseQueueMetadata`) — Android feeds it to `MediaMetadata.setArtworkUri`
   * and media3 fetches it asynchronously. Omit rather than pass an empty string
   * when the song has no cover.
   */
  artworkUrl?: string
}

/** Options for `load`. `durationMs` is a mock-only extension (native ignores it). */
export interface AudioLoadOptions {
  hls?: boolean
  headers?: Record<string, string>
  /** Mock extension: total track duration so progress can be simulated. */
  durationMs?: number
  /** Version-1 source-load contract; only send after capability negotiation. */
  sourceId?: string
  initialPositionMs?: number
  autoplay?: boolean
  /**
   * Cross-fade the outgoing source over this many milliseconds before the new
   * source is loaded. Omitted / 0 disables the fade (live streams and casting).
   */
  fadeOutMs?: number
  /** Fade the incoming source in over this many ms after `sourceReady`. */
  fadeInMs?: number
}

/** One equalizer band descriptor (spec: 10 bands, 31Hz–16kHz). */
export interface EqualizerBand {
  centerHz: number
  gainDb: number
}

/** Media-notification intent; play/pause are also applied immediately by the host. */
export type RemoteCommand = 'next' | 'previous' | 'toggleFavorite' | 'stop' | 'play' | 'pause'

/** Discriminated union of events the player emits (spec: `AudioEvent`). */
export type AudioEvent = (
  | { type: 'stateChanged'; state: AudioState }
  | { type: 'progress'; positionMs: number; bufferedMs: number; durationMs: number }
  | { type: 'queueIndexChanged'; index: number }
  | { type: 'error'; code: string; message: string }
  | { type: 'remoteCommand'; command: RemoteCommand }
  | { type: 'remoteCommand'; command: 'seek'; positionMs: number }
  | { type: 'volumeChanged'; volume: number }
  | { type: 'sourceReady'; sourceId: string; positionMs: number }
) & { sourceId?: string }

export type AudioEventType = AudioEvent['type']

/** Narrow an `AudioEvent` to a specific `type`. */
export type AudioEventOf<T extends AudioEventType> = Extract<AudioEvent, { type: T }>

/** Listener for a specific event type. */
export type AudioEventListener<T extends AudioEventType = AudioEventType> = (
  event: AudioEventOf<T>,
) => void

/**
 * The SongloftAudio facade. Source/transport + queue + equalizer placeholders,
 * plus a subscription API (`on` / `off`) the player store bridges to.
 */
export interface SongloftAudio {
  // ── source & transport ──
  load(url: string, opts?: AudioLoadOptions): Promise<void>
  /** Optional for old hosts. Version 1 confirms ready/seek/intent/source events. */
  getSourceLoadVersion?(): Promise<number>
  /** The current source's readiness. Promise identity changes with the source. */
  currentSourceReady?(): Promise<boolean> | null
  play(): Promise<void>
  pause(): Promise<void>
  stop(): Promise<void>
  seek(positionMs: number): Promise<void>
  setVolume(v: number): Promise<void> // 0..1
  setSpeed(rate: number): Promise<void> // 0.5..3.0

  // ── queue ──
  setQueue(items: AudioItem[], startIndex?: number): Promise<void>
  next(): Promise<void>
  previous(): Promise<void>
  setRepeatMode(mode: RepeatMode): Promise<void>
  setShuffle(on: boolean): Promise<void>

  // ── media notification (native-only; mock is a no-op) ──
  /** Push the current track's favorite state so the notification icon matches. */
  setFavorite(isFavorite: boolean): Promise<void>
  /**
   * Push current lyric line to the media notification.
   * @param inTitle When true the notification title shows the lyric and the
   *   song name moves to the subtitle; when false the title stays the song name
   *   and the lyric goes to the subtitle. Mirrors Flutter's
   *   `AudioService.updateNowPlayingLyric(inTitle:)`.
   */
  updateNotificationLyric(lyric: string | null, inTitle?: boolean): Promise<void>
  /** Present when the native host accepts both notification lyric layouts. */
  notificationLyricWriter?: (lyric: string | null, inTitle: boolean) => Promise<void>
  /** Request the native side to emit a volumeChanged event with current system volume. */
  getVolume(): Promise<void>

  // ── equalizer (placeholder; real DSP lands with native audio) ──
  setEqualizerEnabled(on: boolean): Promise<void>
  setEqualizerBand(index: number, gainDb: number): Promise<void>
  getEqualizerBands(): Promise<EqualizerBand[]>

  // ── events ──
  on<T extends AudioEventType>(type: T, cb: AudioEventListener<T>): () => void
  off<T extends AudioEventType>(type: T, cb: AudioEventListener<T>): void

  /** Release timers/resources (mock housekeeping; native releases the player). */
  dispose(): void
}

/** Default duration (ms) the mock assigns when a track has none. */
export const DEFAULT_DURATION_MS = 180_000

/** Standard 10-band EQ center frequencies (31Hz–16kHz), spec §1. */
export const EQ_CENTER_FREQS: readonly number[] = [
  31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000,
]
