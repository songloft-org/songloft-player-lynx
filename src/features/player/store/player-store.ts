import { create } from 'zustand'

import {
  buildCoverUrl,
  buildSongUrl,
  buildVideoHlsUrl,
  buildVideoUrl,
  isFlvRadioPath,
  isHlsPlaylistPath,
} from '../../../core/network/url-helper.js'
import { getTranscodeFormat, normalizeFormat } from '../../../core/network/audio-format.js'
import { resolveVideoSourceKind } from '../../../core/network/video-source.js'
import { readAudioQuality, readAutoResume, readNormalize, readPlaybackSpeed, writePlaybackSpeed } from '../../settings/data/settings-prefs.js'
import { DEFAULT_VIDEO_SCALE_MODE, readVideoScaleMode, writeVideoScaleMode } from '../data/video-prefs.js'
import { clearSavedPlaybackState, loadPlaybackState, savePlaybackState } from '../data/playback-persistence.js'
import { readVolume, writeVolume } from '../data/volume-prefs.js'
import type { Song } from '../../../models/song.js'
import {
  DEFAULT_DURATION_MS,
  getAudio,
  isNativeAudioAvailable,
  safeClearInterval,
  type AudioItem,
} from '../../../native/index.js'
import { readNativeModules } from '../../../native/native-modules.js'
import { getPlatformTarget } from '../../../native/platform-target.js'
import { desktopConfig } from '../../../desktop/client.js'
import { createRadioHlsSession, type RadioHlsSession } from '../data/radio-hls-api.js'
import { getVideoModule, type ScaleMode } from '../../../native/video.js'
import { cancelSourceLoad, loadAudioSource, SourceLoadCancelled } from '../../../native/source-load.js'
import { getFavoriteState, toggleFavoriteNonReact } from '../../library/data/favorites.js'
import { getPlaylistApi } from '../../playlist/api/index.js'
import { getSongsApi } from '../../library/api/index.js'
import { cyclePlayMode, resolveStartIndex, type PlayMode } from '../domain/play-mode.js'
import { playlistIdOf, type PlaybackContext } from '../domain/playback-context.js'
import { queueSongKey, removeAt, scheduleNext } from '../domain/queue.js'
import { QueueNavigation } from '../domain/queue-navigation.js'
import { QueueLoader, type FetchPage } from '../domain/queue-loader.js'
import {
  sleepTimerAfterSongs,
  sleepTimerByDuration,
  sleepTimerOnSongCompleted,
  tickSleepTimer,
  type SleepTimerStatus,
} from '../domain/sleep-timer.js'
import { getCachedPath } from '../data/song-cache.js'
import { indexedSongCacheAvailable, readIndexedSong } from '../data/indexed-song-cache.js'
import { cachedSongIdentity } from '../domain/offline-cache.js'
import type { CacheIdentity } from '../domain/cache-identity.js'
import { currentOfflineOwner } from '../data/offline-identity.js'
import { getSharedTokenStore } from '../../../core/network/api-client.js'
import { getCachedAccessToken } from '../../../core/network/token-cache.js'
import { getIndexedCachedPath } from '../data/cache-context.js'
import type { CacheVariant } from '../domain/cache-identity.js'
import { setLyricOffsetContextProvider, setLyricPositionProvider, useLyricStore } from './lyric-store.js'
import { canLoopSegment, canSeekBy, type AbLoop, type PlayerData } from './derive.js'
import { configureDlnaPlayer, useDlnaStore } from './dlna-store.js'
import { useAppSessionStore } from '../../../store/app-session.js'
import { endPluginPlayback, startPluginPlayback } from './plugin-audio-effects.js'
import { applyStartupTasks, clearStartupTasks, setStartupTasksPlayerReader } from './plugin-startup-tasks.js'
import { resetPluginNotificationLyric } from './plugin-notification-lyric.js'

/** All transient plugin output (DSP + car-kit lyric title) ends together. */
function endTransientPluginState() {
  endPluginPlayback()
  resetPluginNotificationLyric()
}

/**
 * Player state store (zustand), bridging the {@link getAudio} mock to the UI —
 * the Lynx analogue of the Flutter `playerStateProvider` + `PlayerNotifier`.
 *
 * The audio player is the source of truth for `currentTime` / `duration` /
 * `isPlaying` / `isBuffering`: the store subscribes to its events (below) and
 * mirrors them into state, and on `completed` applies play-mode routing. All the
 * decision logic (next/prev index, sleep-timer countdown, queue edits) delegates
 * to the pure functions in `../domain/*` so it is unit-tested without a render.
 */
type AuthorizePlayback = () => Promise<void>
class RemotePlaybackCancelled extends Error {}

export interface PlayerState extends PlayerData {
  confirmedSongId?: number
  queueHydrating?: boolean
  queueFilling?: boolean
  queueLoadIncomplete?: boolean
  queueCompletionPending?: boolean
  markAbLoopStart: () => void
  markAbLoopEnd: () => boolean
  clearAbLoop: () => void
  playlistCompleted?: boolean
  hydratePlaylistQueue: (songs: Song[], complete?: boolean) => void
  // ── playback ──
  playSong: (song: Song, queue?: Song[], options?: { pluginOwner?: string }) => Promise<void>
  /** Schedule once after current, without replacing its queue or context. */
  playSongNext: (song: Song) => Promise<void>
  /** Select from the current queue, preserving context and background fills. */
  playQueueIndex: (index: number) => Promise<void>
  playPlaylist: (
    songs: Song[],
    startIndex?: number,
    context?: PlaybackContext,
    options?: { initialPositionMs?: number; pluginOwner?: string },
  ) => Promise<void>
  /**
   * "播放全部": play `songs` from a start index chosen by the current play mode
   * — a random track in `random` mode, otherwise the first ({@link resolveStartIndex}).
   * Distinct from {@link playPlaylist}, which always plays the exact `startIndex`
   * the caller passes (single-song taps, queue/history jumps, plugin `setQueue`).
   */
  playAll: (songs: Song[], context?: PlaybackContext, options?: { pluginOwner?: string }) => Promise<void>
  togglePlay: (authorize?: AuthorizePlayback) => Promise<void>
  playNext: (authorize?: AuthorizePlayback) => Promise<void>
  playPrev: (authorize?: AuthorizePlayback) => Promise<void>
  seek: (positionMs: number) => Promise<void>
  seekBy: (deltaMs: number) => Promise<void>

  // ── volume ──
  setVolume: (volume: number) => Promise<void>
  toggleMute: () => Promise<void>

  // ── mode ──
  setPlayMode: (mode: PlayMode) => void
  cyclePlayMode: () => void
  setSpeed: (rate: number) => Promise<void>

  // ── queue edits ──
  /**
   * Append to the queue with `(id, type)` dedup (Flutter `PlayQueue.add`
   * parity). Dedup is not cosmetic: a background
   * {@link loadRemainingSongsForCurrentPlaylist} can overlap with pages the
   * user scrolls into the source list while it runs, and without it the queue
   * grows duplicates.
   */
  addToPlaylist: (songs: Song[]) => void
  /**
   * Background-fill the rest of a paginated source into the current playlist
   * (Flutter `loadRemainingSongsForCurrentPlaylist` parity,
   * songloft-player-lynx#9): fetches in batches from `loadedCount` to `total`
   * and appends each batch through {@link addToPlaylist}. Fire-and-forget.
   *
   * The generation is snapshotted at call time, so callers must invoke this
   * right after the play call it completes: the play paths re-base the
   * generation synchronously, and a fill scheduled before the play would see
   * the older generation and silently no-op. `fetch` is injected by the
   * caller (library songs vs playlist songs) so the store never reaches into
   * feature APIs for it.
   */
  loadRemainingSongsForCurrentPlaylist: (params: {
    loadedCount: number
    total: number
    fetch: FetchPage
  }) => void
  insertNextInQueue: (songs: Song[]) => void
  insertToPlaylist: (index: number, song: Song) => void
  /** SDK reorder indices refer to insertion positions before removal (Flutter parity). */
  reorderPlaylist: (oldIndex: number, newIndex: number) => void
  removeLibrarySong: (id: number) => Promise<void>
  removeFromPlaylist: (index: number, deleted?: boolean) => Promise<void>
  clearPlaylist: () => void

  // ── ui ──
  toggleFullPlayer: () => void
  closeFullPlayer: () => void
  togglePlaylistDrawer: () => void
  closePlaylistDrawer: () => void
  clearError: () => void
  showAudioTrackSheet: boolean
  openAudioTrackSheet: () => void
  closeAudioTrackSheet: () => void

  // ── video ──
  /**
   * Set the aspect-fit / zoom mode for the full-screen video surface and
   * persist it. Purely a UI-side pref: it does not touch the native player,
   * only the `<view>` size the FullVideoPage tells the host to paint into.
   */
  setVideoScaleMode: (mode: ScaleMode) => void

  // ── audio track ──
  setAudioTrack: (trackIndex: number | null) => Promise<void>
  /** Re-load the current stream after an audio-quality preference change. */
  reloadForQualityChange: () => Promise<void>

  // ── sleep timer ──
  setSleepTimerByDuration: (durationMs: number) => void
  setSleepTimerAfterSongs: (count: number) => void
  cancelSleepTimer: () => void

  /**
   * Switch the current song to the server-transcoded HLS video stream.
   *
   * Only meaningful for a video song whose container the device cannot demux; for
   * everything else the stream already carries the picture and this is a no-op. The
   * promise resolves once playback resumes, which may be minutes away — the endpoint
   * transcodes the whole file before answering.
   *
   * Answers *what happened* rather than resolving silently, because the two failures
   * are not the same thing to the user: a `'failed'` switch means the server could not
   * re-encode the file and the picture will never arrive, while `'skipped'` means
   * there was nothing to switch. Callers that only care about the picture should use
   * `openCurrentSongVideo()` (data/video-open.ts) instead of reading this.
   */
  enterVideoSource: () => Promise<VideoSourceOutcome>

  // ── test/reset hook ──
  reset: () => void

  /** Internal: route an audio `completed` event (invoked by the audio bridge). */
  _onCompleted: () => void
}

const audio = getAudio()
let _loadGeneration = 0
const playSessionPrefix = Date.now().toString(36) + Math.random().toString(36).slice(2)
let _awaitingPlayback: { song: Song; generation: number } | null = null
// A source retry/switch can happen before the first playing event. Carry its
// pending report across that reload, then consume it once playback starts.
let _playEventPending = false
let _trackPlayIntent: boolean | null = null
let _flvPlayback: {
  songId: number
  useHls: boolean
  playingSince?: number
  controller?: AbortController
  request?: Promise<RadioHlsSession>
  session?: RadioHlsSession
} | null = null

function invalidateSourceLoad(): number {
  ++_loadGeneration
  const flv = _flvPlayback
  _flvPlayback = null
  flv?.controller?.abort()
  void flv?.session?.close().catch(() => {})
  _awaitingPlayback = null
  _playEventPending = false
  cancelSourceLoad(audio)
  _trackPlayIntent = null
  return _loadGeneration
}

/**
 * Generation-guarded background loader shared by every
 * `loadRemainingSongsForCurrentPlaylist` call. Playback-start paths
 * (`playSong`, `playPlaylist`, `clearPlaylist`) bump its generation, which
 * cancels any in-flight fill into a queue the user has since replaced.
 */
const _queueLoader = new QueueLoader()

function invalidateQueueFill(): void {
  _queueLoader.invalidate()
  const state = usePlayerStore.getState()
  if (state.queueFilling || state.queueLoadIncomplete) {
    usePlayerStore.setState({ queueFilling: false, queueLoadIncomplete: false })
  }
}

const _navigation = new QueueNavigation()

function syncNavigation(): void {
  const s = usePlayerStore.getState()
  usePlayerStore.setState({
    hasPriorityNext: _navigation.hasPriority,
    hasHistoryPrevious: _navigation.hasPrevious(s.currentIndex),
    nextQueueIndex: _navigation.peekNext(s.currentIndex, s.playlist.length),
  })
  _prefetchedForIndex = null
}

function markCurrentPlayed(): void {
  usePlayerStore.setState({ confirmedSongId: usePlayerStore.getState().currentSong?.id })
  _navigation.markPlayed(usePlayerStore.getState().currentIndex)
  syncNavigation()
}

/** Countdown interval handle for `duration` sleep timers (module-scoped). */
let sleepIntervalHandle: number | null = null
const SLEEP_TICK_MS = 1_000

// ── volume persistence ──
// A slider drag fires `setVolume` on every step; persist once it settles rather
// than crossing the storage bridge each time.
const VOLUME_WRITE_DEBOUNCE_MS = 400
let volumeWriteTimer: ReturnType<typeof setTimeout> | null = null
/**
 * False until {@link restoreVolume} has applied (or decided there is nothing to
 * apply). Gates the host's `volumeChanged` events: Android reports the media
 * stream and iOS a fresh `AVPlayer` reports 1.0, so a startup event arriving
 * before the saved preference was applied would overwrite it.
 */
let volumeRestored = false

function persistVolume(volume: number): void {
  if (volumeWriteTimer != null) clearTimeout(volumeWriteTimer)
  volumeWriteTimer = setTimeout(() => {
    volumeWriteTimer = null
    void writeVolume(volume)
  }, VOLUME_WRITE_DEBOUNCE_MS)
}

const INITIAL: PlayerData = {
  currentSong: undefined,
  playlist: [],
  currentIndex: -1,
  isPlaying: false,
  volume: 50,
  currentTime: 0,
  duration: 0,
  playMode: 'order',
  hasPriorityNext: false,
  hasHistoryPrevious: false,
  nextQueueIndex: null,
  isBuffering: false,
  showFullPlayer: false,
  showPlaylistDrawer: false,
  sleepTimer: undefined,
  abLoop: undefined,
  previousVolume: undefined,
  errorMessage: undefined,
  playbackContext: undefined,
  sourcePlaylistId: undefined,
  speed: 1,
  audioTrack: null,
  audioTrackPending: undefined,
  isAudioTrackSwitching: false,
  audioTrackError: undefined,
  videoScaleMode: DEFAULT_VIDEO_SCALE_MODE,
}

function durationMsOf(song: Song): number {
  return song.duration > 0 ? song.duration * 1000 : DEFAULT_DURATION_MS
}

/**
 * Duration for the *store* (and therefore the seek bar), where [durationMsOf]'s
 * placeholder fallback would render a total time that is simply wrong. 0 means
 * "unknown" and lets the first host progress event fill it in.
 *
 * Seeding this from the server's metadata is what keeps the total time correct
 * across a track change: the hosts normalise a not-yet-known duration to 0
 * (ExoPlayer's `C.TIME_UNSET`, AVPlayer's `indefinite`), and AVPlayer only resolves
 * the duration of a remote MP3 some way into playback — until then the store would
 * otherwise still be showing the *previous* song's duration.
 */
function stateDurationMsOf(song: Song): number {
  return song.duration > 0 ? song.duration * 1000 : 0
}

let _audioQuality: string | null = null
readAudioQuality().then((q) => { _audioQuality = q === 'original' ? null : q }).catch(() => {})

export function setAudioQualityCache(q: string | null): void {
  _audioQuality = q
}

let _normalize = false
readNormalize().then((v) => { _normalize = v }).catch(() => {})

export function setNormalizeEnabled(enabled: boolean): void {
  _normalize = enabled
}

export function isNormalizeEnabled(): boolean {
  return _normalize
}

export function currentCacheVariant(song: Pick<Song, 'id'>): CacheVariant {
  const state = usePlayerStore.getState()
  const track = state.currentSong?.id === song.id
    ? state.audioTrackPending !== undefined ? state.audioTrackPending : state.audioTrack
    : null
  const quality = _audioQuality === '320' || _audioQuality === '192' || _audioQuality === '128' ? _audioQuality : 'original'
  return { track: track ?? null, quality, normalize: _normalize }
}

/**
 * Playback URL for the native engine.
 *
 * `platform` is not optional in practice: without it `getTranscodeFormat` falls back
 * to `'web'`, the most restrictive format set. On a device that meant two wrong
 * answers at once — `ogg`/`opus` were left untranscoded for AVPlayer, which cannot
 * play them, while every video container was sent `?format=mp3`, which makes the
 * server run `-vn` and drop the picture.
 */
export function songUrl(song: Song): string {
  if (!song.url) return ''
  const state = usePlayerStore.getState()
  const audioTrack = state.currentSong?.id === song.id && state.currentSong?.type === song.type
    ? state.audioTrackPending !== undefined ? state.audioTrackPending : state.audioTrack
    : null
  return buildSongUrl(song.url, {
    songFormat: song.format,
    quality: _audioQuality,
    normalize: _normalize,
    platform: getPlatformTarget(),
    audioTrack,
  })
}

/**
 * The file extension a cached copy of `song` will actually have on disk.
 *
 * It MUST stay in lockstep with {@link songUrl}'s effective container, because the
 * cache downloads exactly what `songUrl` serves and the player relies on the
 * extension to pick a decoder. Mirror `buildSongUrl`'s decision:
 *
 *  - an explicit `?format=<transcode>` wins;
 *  - otherwise, a non-original `quality` still makes the backend transcode to mp3
 *    (a `quality=` without `format=` is documented to default to mp3);
 *  - otherwise the song plays natively, so the file keeps its own container.
 *
 * Video songs and audio-track extraction are not cached (the cache action refuses
 * them / they are edge cases), so they are not modelled here.
 */
export function songCacheExtOf(song: Song): string {
  const transcode = getTranscodeFormat(song.format ?? null, getPlatformTarget())
  if (transcode != null) return transcode
  if (_audioQuality != null) return 'mp3'
  return normalizeFormat((song.format ?? '').toLowerCase()) ?? 'mp3'
}

/**
 * The song whose picture the user asked for, so the transcoded HLS stream survives
 * a retry.
 *
 * Without it, `RETRY_DELAYS_MS`'s reload would quietly fall back to the audio URL
 * and the video would vanish mid-playback — the kind of regression that looks like a
 * server hiccup.
 */
let _videoSourceSongId: number | null = null

/**
 * What `enterVideoSource()` did.
 *
 *  - `'skipped'` — nothing to do: no song, or a container the device plays as-is
 *                  (its stream already carries the picture), or a song already
 *                  switched to the transcoded source.
 *  - `'switched'` — the transcoded stream is loaded and playing.
 *  - `'failed'`   — the server refused or the transcode broke (503 without ffmpeg
 *                  is the usual cause). Playback is left on the audio stream, and
 *                  the picture will not arrive on a retry.
 */
export type VideoSourceOutcome = 'skipped' | 'switched' | 'failed'

/** What the engine should load, and whether it is a playlist rather than a file. */
interface PlaybackSource {
  url: string
  hls: boolean
  /** A device-cache `file://` copy rather than the remote stream. */
  cached: boolean
}

/**
 * Resolve a song to the stream the engine should open.
 *
 * A video song whose container the device can demux is loaded **as video from the
 * start**, not switched over when the user opens the fullscreen player. That is the
 * whole point of reusing the one player instance: attaching a surface to a stream
 * that already carries a video track is instant and cannot interrupt playback, while
 * swapping the source would cost a reload and a seek. It also costs nothing extra in
 * bytes — with no `format=` the server was already sending the original container,
 * video track included.
 *
 * Containers that need re-encoding are the exception: `/video-hls/` blocks until the
 * whole file is transcoded, so it is only used once the user actually asks
 * ({@link enterVideoSource}), never by default.
 */
function playbackSourceFor(song: Song): PlaybackSource {
  if (!song.url) return { url: '', hls: false, cached: false }
  if (song.type === 'radio' && isFlvRadioPath(song.url)) {
    const session = _flvPlayback?.songId === song.id ? _flvPlayback.session : undefined
    return { url: session?.playbackUrl() ?? buildVideoUrl(song.url), hls: session != null, cached: false }
  }
  const state = usePlayerStore.getState()
  const track = state.currentSong?.id === song.id
    ? state.audioTrackPending !== undefined ? state.audioTrackPending : state.audioTrack
    : null
  if (track != null) return { url: songUrl(song), hls: false, cached: false }
  const kind = resolveVideoSourceKind(song, getPlatformTarget())
  if (kind === 'direct') return { url: buildVideoUrl(song.url), hls: isHlsPlaylistPath(song.url), cached: false }
  if (kind === 'hls' && _videoSourceSongId === song.id) {
    return { url: buildVideoHlsUrl(song.id), hls: true, cached: false }
  }
  // HLS radios must be flagged explicitly. The engines also sniff for a `.m3u8`
  // suffix, but `songUrl()` appends `?access_token=…` so that check can never
  // fire — every HLS radio was silently loaded as a progressive source, which
  // cannot play a live playlist. Read the flag off the backend path instead.
  return { url: songUrl(song), hls: isHlsPlaylistPath(song.url), cached: false }
}

/**
 * The stream the engine should open, preferring a locally cached copy.
 *
 * This is the single place that decides a song's *actual* playback URL, and it is
 * async because the cache lookup is a native round-trip. Both the queue metadata
 * ({@link syncQueueWindow}) and the load paths ({@link playAtIndex}, retry,
 * restore) must go through it: the native engines key their media-notification
 * metadata by the exact URL they are asked to load, so if the metadata were built
 * from the remote URL while a cached song loaded a `file://` URL, the lookup would
 * miss and the lock screen would show no title/artist/artwork. Routing everything
 * through one resolver is what keeps the two in agreement.
 */
async function resolvePlaybackSource(song: Song): Promise<PlaybackSource> {
  const local = cachedSongIdentity(song)
  if (local) {
    if (currentOfflineOwner()?.namespace !== local.namespace) throw new Error('cache_identity_unavailable')
    const entry = await readIndexedSong(local)
    if (currentOfflineOwner()?.namespace !== local.namespace || !entry || entry.key !== local.key) throw new Error('cache_file_unavailable')
    return { url: entry.url, hls: false, cached: true }
  }
  const state = usePlayerStore.getState()
  if (song.bypassCache) {
    const source = playbackSourceFor(song)
    if (!source.url) return source
    const separator = source.url.includes('?') ? '&' : '?'
    return { ...source, url: `${source.url}${separator}play_session=${playSessionPrefix}-${_loadGeneration}-${song.id}` }
  }
  if (song.type === 'radio' && isFlvRadioPath(song.url)) return playbackSourceFor(song)
  const indexed = indexedSongCacheAvailable()
  const trackSelected = state.currentSong?.id === song.id && (state.audioTrackPending !== undefined || state.audioTrack != null)
  if (!indexed && (song.mediaRevision || trackSelected)) {
    return playbackSourceFor(song)
  }
  const cached = await (indexed ? getIndexedCachedPath(song, currentCacheVariant(song)) : getCachedPath(song.id)).catch(() => null)
  if (cached) return { url: cached, hls: false, cached: true }
  return playbackSourceFor(song)
}

// Queue metadata can resolve URLs, but only the active playback request may
// allocate a live HLS session.
async function resolveActivePlaybackSource(song: Song, generation: number, authorize?: AuthorizePlayback): Promise<PlaybackSource> {
  const source = await resolvePlaybackSource(song)
  if (generation !== _loadGeneration || source.cached || song.type !== 'radio' || !isFlvRadioPath(song.url)) return source
  const platform = getPlatformTarget()
  const desktop = desktopConfig()
  const playback = _flvPlayback ??= {
    songId: song.id,
    useHls: platform === 'ios' || (platform === 'native' && !!desktop?.videoFormats && !desktop.videoFormats.includes('flv')),
  }
  if (!playback.useHls || playback.session) return source
  if (!playback.request) {
    const controller = playback.controller = new AbortController()
    playback.request = (async () => {
      if (authorize) await authorize()
      if (generation !== _loadGeneration) throw new SourceLoadCancelled()
      await audio.stop()
      if (authorize) await authorize()
      if (generation !== _loadGeneration) throw new SourceLoadCancelled()
      const session = await createRadioHlsSession(song.id, controller.signal)
      if (generation !== _loadGeneration) {
        void session.close().catch(() => {})
        throw new SourceLoadCancelled()
      }
      playback.session = session
      return session
    })()
  }
  const session = await playback.request
  return { url: session.playbackUrl(), hls: true, cached: false }
}

function stopFailedFlvHls(error: unknown): void {
  cancelRetry()
  invalidateSourceLoad()
  _loadedSongId = null
  void audio.stop()
  usePlayerStore.setState({
    isPlaying: false, isBuffering: false,
    errorMessage: error instanceof Error ? error.message : String(error),
  })
}

/**
 * Cover URL for the native media notification, or `undefined` when there is
 * nothing to show. Must be the same fully-resolved form the UI uses
 * (`buildCoverUrl` adds the base URL and the `access_token` the cover endpoint
 * requires) — the native side only does `Uri.parse` on it, no auth of its own.
 */
function artworkUrlOf(song: Song): string | undefined {
  if (!song.coverUrl) return undefined
  return buildCoverUrl(song.coverUrl, song.updatedAt) || undefined
}

function toAudioItem(song: Song, url?: string): AudioItem {
  return {
    id: song.id,
    // Defaults to the remote URL; callers that resolved a cached copy pass it so
    // the metadata key matches what the engine will actually load.
    url: url ?? songUrl(song),
    durationMs: durationMsOf(song),
    title: song.title,
    artist: song.artist,
    artworkUrl: artworkUrlOf(song),
  }
}

const QUEUE_WINDOW = 5

/**
 * Push the media-notification metadata for the window around `index`.
 *
 * Async because each song's URL is resolved cache-aware ({@link resolvePlaybackSource});
 * see that function for why the metadata URL must match the loaded URL. Callers that
 * immediately load a song afterwards should `await` this so the metadata is registered
 * before the engine looks it up.
 */
async function syncQueueWindow(playlist: Song[], index: number): Promise<void> {
  const generation = _loadGeneration
  const start = Math.max(0, index - QUEUE_WINDOW)
  const end = Math.min(playlist.length, index + QUEUE_WINDOW + 1)
  const window = playlist.slice(start, end)
  const items = await Promise.all(
    window.map(async (s) => {
      try { return toAudioItem(s, (await resolvePlaybackSource(s)).url) }
      catch (error) { if (cachedSongIdentity(s)) return null; throw error }
    }),
  )
  const current = usePlayerStore.getState()
  if (generation !== _loadGeneration || current.playlist !== playlist || current.currentIndex !== index) return
  const available = items.filter((item): item is AudioItem => item !== null)
  void audio.setQueue(available, available.findIndex(item => item.id === playlist[index]?.id))
}

/**
 * Push the given song's favorite state to the native media notification so its
 * favorite button icon matches. No-op (and zero network) when no native audio
 * module is present — e.g. in tests, or dev in a plain host — since there is no
 * real notification to sync.
 */
function syncFavoriteToNative(songId: number): void {
  if (!isNativeAudioAvailable(readNativeModules())) return
  getFavoriteState(songId)
    .then((isFavorite) => audio.setFavorite(isFavorite))
    .catch(() => {})
}

/* ------------------------------------------------------ playback error retry */

/**
 * Exponential backoff for a failed load/stream. A remote song behind a flaky
 * gateway (a 502, a dropped connection mid-stream) used to just stop dead.
 *
 * Three deliberate choices, each of which the obvious implementation gets wrong:
 *
 * 1. **The budget resets per song, not on every successful `playing` state.**
 *    Resetting on success reads more natural but lets a *flapping* stream (plays
 *    a second, drops, plays a second, drops) retry forever and hammer the
 *    server. Bound to the song instead: at most three attempts per song, until
 *    the user's next explicit action moves playback somewhere new.
 * 2. **The retry deliberately bypasses `playAtIndex`.** That action calls
 *    `cancelRetry()` — it represents fresh user intent — so routing a retry
 *    through it would zero the counter on every attempt and never terminate.
 * 3. **It re-seeks to where the failure happened.** A mid-stream drop at 2:30
 *    that silently restarts the track from 0 is worse than not retrying at all.
 * Live streams instead reconnect indefinitely at the live edge, with a 10s cap.
 * Their explicit play intent outlives buffering and is cleared by user controls.
 */
const RETRY_DELAYS_MS = [1_000, 3_000, 9_000]
const LIVE_RETRY_DELAYS_MS = [1_000, 3_000, 9_000, 10_000]
const FLV_STABLE_PLAYBACK_MS = 30_000
let _retryCount = 0
let _livePlayIntent = false
let _liveRetryInFlight = false
let _liveRetryNeeded = false
// Guarded `clearTimeout` rather than `safeClearTimeout`: this handle is a
// `setTimeout` return value (a `Timeout` under the Node typings), matching how
// `_saveTimer` below is handled. Lynx's strict `clearTimeout` still never sees a
// nullish argument, which is the crash the helper exists to prevent.
let _retryTimer: ReturnType<typeof setTimeout> | null = null
let _retrySongId: number | null = null
/** Consecutive songs that failed and were skipped; reset on user action. */
let _consecutiveSkips = 0
const MAX_CONSECUTIVE_SKIPS = 3

/**
 * Id of the song currently loaded into the audio engine, or null if the engine
 * holds nothing. This is engine state, not store state — they diverge whenever
 * the store is restored from disk without loading audio (auto-resume off), which
 * is exactly the case `togglePlay` has to detect.
 */
let _loadedSongId: number | null = null
let _completedSongId: number | undefined

/** How the loaded song reached the engine — see `playbackSourceKindOf`. */
export type PlaybackSourceKind = 'cache' | 'stream'

/**
 * Whether the song in the engine came from the device cache or the remote
 * stream, or null while the engine holds nothing. Engine state like
 * `_loadedSongId`, and kept beside it: the store's `currentSong` cannot record
 * this (playback of the same song can start from either side), and the info
 * dialog needs the truth for the track the user is actually listening to.
 */
let _loadedSourceKind: PlaybackSourceKind | null = null

/**
 * How `songId` was actually loaded — `'cache'` / `'stream'` — or null when it
 * is not the track the engine holds. Read once where needed (the song-info
 * dialog's playback-source row); deliberately non-reactive, because playback
 * starting elsewhere must not re-render an open dialog.
 */
export function playbackSourceKindOf(songId: number): PlaybackSourceKind | null {
  return _loadedSongId === songId ? _loadedSourceKind : null
}

/** Test hook: forget what the engine holds (each scenario starts cold). */
export function resetLoadedSongForTests(): void {
  _loadedSongId = null
  _completedSongId = undefined
  _loadedSourceKind = null
  _videoSourceSongId = null
  invalidateSourceLoad()
}

function clearRetryTimer(): void {
  if (_retryTimer != null) clearTimeout(_retryTimer)
  _retryTimer = null
}

/** Drop any pending retry and restore the full budget (new user intent). */
function cancelRetry(): void {
  clearRetryTimer()
  _retryCount = 0
  _retrySongId = null
  _consecutiveSkips = 0
  _livePlayIntent = false
  _liveRetryInFlight = false
  _liveRetryNeeded = false
}

function cancelLivePlayback(): void {
  if (!_livePlayIntent) return
  cancelRetry()
  invalidateSourceLoad()
  _loadedSongId = null
  usePlayerStore.setState({ isPlaying: false, isBuffering: false, errorMessage: undefined })
}

/** Release iOS's execution window without sending invalid terminal commands to other hosts. */
function finishIOSPlaybackGap(): void {
  if (getPlatformTarget() === 'ios') void audio.pause()
}

function scheduleRetry(song: Song, { positionMs, autoplay }: { positionMs: number; autoplay: boolean }): void {
  if (cachedSongIdentity(song)) {
    finishIOSPlaybackGap()
    return
  }
  if (song.isLive) {
    if (!_livePlayIntent || _retryTimer != null) return
    if (_liveRetryInFlight) { _liveRetryNeeded = true; return }
    if (_flvPlayback?.songId === song.id && _flvPlayback.playingSince !== undefined) {
      // A healthy upstream connection can end on a schedule. Back off only
      // when successive connections fail to sustain playback.
      if (Date.now() - _flvPlayback.playingSince >= FLV_STABLE_PLAYBACK_MS) _retryCount = 0
      _flvPlayback.playingSince = undefined
    }
    // Live playback always rejoins the current edge; it has no saved seek position.
    positionMs = 0
    autoplay = true
    usePlayerStore.setState({ isPlaying: true, isBuffering: true, errorMessage: undefined })
  }
  if (_retrySongId !== song.id) {
    _retryCount = 0
    _retrySongId = song.id
  }
  const delay = song.isLive
    ? LIVE_RETRY_DELAYS_MS[Math.min(_retryCount, LIVE_RETRY_DELAYS_MS.length - 1)]
    : RETRY_DELAYS_MS[_retryCount]
  // Finite-song budget exhausted — skip rather than freezing the queue.
  // A single bad track (corrupt file, dead URL) used to leave `errorMessage`
  // standing forever with no way forward except manual intervention. Flutter
  // auto-skips up to 3 consecutive failures; we do the same.
  if (delay === undefined) {
    _consecutiveSkips += 1
    if (_consecutiveSkips > MAX_CONSECUTIVE_SKIPS) {
      finishIOSPlaybackGap()
      return
    }
    // Find the next playable index via the same logic as `playNext`.
    const s = usePlayerStore.getState()
    _navigation.markFailed(s.currentIndex)
    syncNavigation()
    const nextIdx = _navigation.peekNext(s.currentIndex, s.playlist.length)
    if (nextIdx != null && nextIdx !== s.currentIndex) {
      void usePlayerStore.getState().playNext()
    } else {
      finishIOSPlaybackGap()
    }
    return
  }
  _retryCount = song.isLive ? Math.min(_retryCount + 1, LIVE_RETRY_DELAYS_MS.length - 1) : _retryCount + 1

  clearRetryTimer()
  _retryTimer = setTimeout(() => {
    _retryTimer = null
    // The user may have skipped, stopped, or picked another song while we waited;
    // reloading here would yank playback back to a track they left behind.
    if (usePlayerStore.getState().currentSong?.id !== song.id) return
    const generation = _loadGeneration
    if (song.isLive) { _liveRetryInFlight = true; _liveRetryNeeded = false }
    usePlayerStore.setState({ errorMessage: undefined, isBuffering: true })
    void (async () => {
      const retrySource = await resolveActivePlaybackSource(song, generation)
      if (generation !== _loadGeneration) return
      if (retrySource.hls && _flvPlayback?.session) {
        await syncQueueWindow(usePlayerStore.getState().playlist, usePlayerStore.getState().currentIndex)
        if (generation !== _loadGeneration) return
      }
      _loadedSongId = song.id
      _loadedSourceKind = retrySource.cached ? 'cache' : 'stream'
      const load = { durationMs: durationMsOf(song), hls: retrySource.hls }
      if (usePlayerStore.getState().audioTrack != null) {
        await syncQueueWindow(usePlayerStore.getState().playlist, usePlayerStore.getState().currentIndex)
        if (generation !== _loadGeneration) return
        _awaitingPlayback = { song, generation }
        await loadAudioSource(audio, { url: retrySource.url, load: { ...load, initialPositionMs: positionMs, autoplay } })
      } else {
        await audio.load(retrySource.url, load)
        if (generation !== _loadGeneration) return
        if (song.isLive && _liveRetryNeeded) return
        _awaitingPlayback = { song, generation }
        if (positionMs > 0) await audio.seek(positionMs)
        if (autoplay) await audio.play()
      }
    })().catch((error: unknown) => {
      if (generation !== _loadGeneration || error instanceof SourceLoadCancelled) return
      if (_flvPlayback?.useHls && !_flvPlayback.session) {
        stopFailedFlvHls(error)
        return
      }
      if (song.isLive) { _liveRetryNeeded = true; return }
      usePlayerStore.setState({ isPlaying: false, isBuffering: false,
        errorMessage: error instanceof Error ? error.message : String(error) })
      // Native errors already schedule a retry; readiness timeouts do not emit one.
      if (_retryTimer == null) scheduleRetry(song, { positionMs, autoplay })
    }).finally(() => {
      if (!song.isLive || generation !== _loadGeneration) return
      _liveRetryInFlight = false
      if (_liveRetryNeeded) scheduleRetry(song, { positionMs: 0, autoplay: true })
    })
  }, delay)
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  /** Load + play the song at `index` (index/currentSong already computable). */
  async function playAtIndex(index: number, initialPositionMs = 0, authorize?: AuthorizePlayback): Promise<void> {
    const song = get().playlist[index]
    if (!song) return
    _completedSongId = undefined
    const generation = invalidateSourceLoad()
    get().clearAbLoop()
    set({ confirmedSongId: undefined, playlistCompleted: false })
    cancelRetry()
    _livePlayIntent = song.isLive
    try {
      if (!cachedSongIdentity(song) && get().playlist.some(value => cachedSongIdentity(value) !== null) && !getCachedAccessToken()) {
        set({ errorMessage: 'cache_file_unavailable', isPlaying: false, isBuffering: false })
        await audio.stop()
        throw new Error('cache_identity_unavailable')
      }
      if (cachedSongIdentity(song) && useDlnaStore.getState().activeDevice) throw new Error('cache_cast_unavailable')
      set({
        currentIndex: index,
        currentSong: song,
        currentTime: 0,
        duration: stateDurationMsOf(song),
        errorMessage: undefined,
        ...(song.isLive ? { isPlaying: true, isBuffering: true } : {}),
        audioTrack: null,
        audioTrackPending: undefined,
        isAudioTrackSwitching: false,
        audioTrackError: undefined,
      })
      _playEventPending = !cachedSongIdentity(song)
      syncNavigation()
      // Lyrics are loaded by the currentSong subscription below, not here: every
      // path that swaps the song flows through it (see the subscription's notes).
      if (useDlnaStore.getState().activeDevice) {
        await useDlnaStore.getState().castSong(song)
        return
      }
      let source: PlaybackSource
      try { source = await resolveActivePlaybackSource(song, generation, authorize) }
      catch (error) {
        if (generation === _loadGeneration && cachedSongIdentity(song)) {
          await audio.stop()
          set({ errorMessage: 'cache_file_unavailable', isPlaying: false, isBuffering: false })
        }
        throw error
      }
      if (generation !== _loadGeneration) return
      // Refresh the native media-notification window BEFORE loading so the new
      // song's metadata is guaranteed present in the engine's `metadataByUrl`
      // map by the time it looks it up. Otherwise remote next/previous outside
      // the last-pushed window (five songs on either side of the previous
      // current index) leaves the notification stuck on the outgoing song's
      // title/artwork — the "点下一曲偶尔不及时更新" symptom.
      await syncQueueWindow(get().playlist, get().currentIndex)
      if (generation !== _loadGeneration) return
      if (authorize) await authorize()
      if (generation !== _loadGeneration) return
      if (initialPositionMs > 0) {
        _awaitingPlayback = { song, generation }
        await loadAudioSource(audio, { url: source.url, load: {
          durationMs: durationMsOf(song), hls: source.hls, initialPositionMs, autoplay: !authorize,
        } })
      } else {
        await audio.load(source.url, { durationMs: durationMsOf(song), hls: source.hls })
      }
      if (generation !== _loadGeneration) return
      if (song.isLive && _retryTimer != null) return
      _loadedSongId = song.id
      _loadedSourceKind = source.cached ? 'cache' : 'stream'
      if (authorize) await authorize()
      if (generation !== _loadGeneration) return
      _awaitingPlayback = { song, generation }
      await audio.play()
      if (generation !== _loadGeneration) return
      if (cachedSongIdentity(song)) void audio.setFavorite(false)
      else syncFavoriteToNative(song.id)
    } catch (error) {
      if (error instanceof RemotePlaybackCancelled) throw error
      if (generation !== _loadGeneration && song.type === 'radio' && isFlvRadioPath(song.url)) return
      if (generation === _loadGeneration && _flvPlayback?.useHls && !_flvPlayback.session) {
        stopFailedFlvHls(error)
        return
      }
      if (generation === _loadGeneration && song.isLive && _livePlayIntent) {
        scheduleRetry(song, { positionMs: 0, autoplay: true })
        return
      }
      if (generation === _loadGeneration) {
        _awaitingPlayback = null
        const failedIndex = get().playlist.indexOf(song)
        if (failedIndex >= 0) _navigation.markFailed(failedIndex)
        syncNavigation()
      }
      throw error
    }
  }

  function stopSleepInterval(): void {
    sleepIntervalHandle = safeClearInterval(sleepIntervalHandle)
  }

  function startSleepInterval(): void {
    stopSleepInterval()
    sleepIntervalHandle = setInterval(() => {
      const step = tickSleepTimer(get().sleepTimer, SLEEP_TICK_MS)
      set({ sleepTimer: step.status })
      if (step.expired) {
        stopSleepInterval()
        if (useDlnaStore.getState().activeDevice && useDlnaStore.getState().isPlaying) {
          void useDlnaStore.getState().togglePlay().catch(() => {})
        } else {
          cancelLivePlayback()
          void audio.pause()
        }
        set({ isPlaying: false })
      }
    }, SLEEP_TICK_MS) as unknown as number
  }

  /** Route a `completed` event through the current play mode + sleep timer. */
  function onCompleted(): void {
    const s = get()
    if (s.currentSong?.isLive) {
      if (!useDlnaStore.getState().activeDevice) scheduleRetry(s.currentSong, { positionMs: 0, autoplay: true })
      return
    }

    if (s.abLoop?.endMs !== undefined && canLoopSegment(s) && !useDlnaStore.getState().activeDevice) {
      repeatAbLoop(s.abLoop, true)
      return
    }

    if (s.queueHydrating && s.currentIndex >= s.playlist.length - 1) {
      set({ queueCompletionPending: true })
      return
    }
    // afterSongs sleep timer: decrement first; pause if it expires.
    const step = sleepTimerOnSongCompleted(s.sleepTimer)
    if (step.status !== s.sleepTimer) set({ sleepTimer: step.status })
    if (step.expired) {
      void audio.pause()
      set({ isPlaying: false })
      return
    }

    const nextIdx = s.playMode === 'singlePlay' ? null : _navigation.next(s.currentIndex, s.playlist.length)
    if (nextIdx == null) {
      endTransientPluginState()
      // An ended native engine will not restart from its final position on play().
      // The next user play must reload this song at the beginning.
      _loadedSongId = null
      _loadedSourceKind = null
      _completedSongId = s.currentSong?.id
      // Tell the native engine the playback gap is terminal so it can release
      // its finite background execution window immediately.
      finishIOSPlaybackGap()
      set({ isPlaying: false, playlistCompleted: s.playMode === 'order' })
      return
    }
    void playAtIndex(nextIdx).catch((e) => {
      console.error('[player] auto-advance failed:', e)
    })
  }

  return {
    ...INITIAL,
    showAudioTrackSheet: false,

    playSong: async (song, queue, options) => {
      invalidateQueueFill()
      const current = get()
      const existing = current.playlist.findIndex((s) => queueSongKey(s) === queueSongKey(song))
      startPluginPlayback(options?.pluginOwner, !queue?.length && existing >= 0)
      let list: Song[]
      if (queue && queue.length > 0) {
        list = queue
      } else {
        list = existing >= 0 ? current.playlist : [...current.playlist, song]
      }
      const index = Math.max(
        0,
        list.findIndex((s) => queueSongKey(s) === queueSongKey(song)),
      )
      if (queue && queue.length > 0) _navigation.reset(current.playMode)
      // Clears the playback context: a bare single song was not started from a
      // playlist or a facet, so keeping the previous one would record it into
      // whatever the user last played from. A consequence worth keeping in mind
      // — playback started this way is deliberately *not* recorded in any
      // history, which matches the Flutter reference. Do not "fix" that by
      // reinstating a fallback context.
      set({
        playlist: list,
        currentIndex: index,
        currentSong: list[index],
        queueHydrating: false,
        queueCompletionPending: false,
        playbackContext: undefined,
        sourcePlaylistId: undefined,
      })
      await playAtIndex(index)
    },

    playSongNext: async (song) => {
      const s = get()
      if (s.playlist.length === 0) {
        await get().playPlaylist([song])
        return
      }
      const result = scheduleNext(s.playlist, s.currentIndex, song)
      _navigation.remap(result.indices)
      _navigation.prioritize(result.currentIndex + 1)
      set({ playlist: result.playlist, currentIndex: result.currentIndex, currentSong: result.currentSong })
      syncNavigation()
      void syncQueueWindow(result.playlist, result.currentIndex)
    },

    playQueueIndex: async (index) => {
      await playAtIndex(index)
    },

    playPlaylist: async (songs, startIndex = 0, context, options) => {
      if (songs.length === 0) return
      startPluginPlayback(options?.pluginOwner)
      // Re-base the background-load generation before any await: callers
      // snapshot it synchronously right after this call to start their own
      // fill (see `loadRemainingSongsForCurrentPlaylist`), and an in-flight
      // fill from previous playback must die here.
      invalidateQueueFill()
      _navigation.reset(get().playMode)
      const index = Math.min(Math.max(0, startIndex), songs.length - 1)
      const playlistId = playlistIdOf(context)
      set({
        queueHydrating: false,
        confirmedSongId: undefined,
        queueCompletionPending: false,
        playlistCompleted: false,
        playlist: [...songs],
        currentIndex: index,
        currentSong: songs[index],
        playbackContext: context,
        // Derived, not independent: keeps the Home "now playing" highlight and
        // the `source_playlist_id` plugin contract working unchanged.
        sourcePlaylistId: playlistId,
      })
      if (playlistId != null) {
        void getPlaylistApi().touchPlaylist(playlistId).catch(() => {})
      }
      await playAtIndex(index, options?.initialPositionMs)
    },

    playAll: async (songs, context, options) => {
      if (songs.length === 0) return
      // "播放全部" picks its start track from the current play mode: a random
      // song when shuffling instead of always the first (Flutter parity). The
      // resolved index is then handed to `playPlaylist`, which plays it exactly
      // — keeping the randomisation in one place and `playPlaylist` index-pure.
      const startIndex = resolveStartIndex(get().playMode, songs.length)
      await get().playPlaylist(songs, startIndex, context, options)
    },

    /**
     * `audio.play()` alone is not enough to start playback: the native engine
     * needs a media item first, and after a cold start with auto-resume OFF (the
     * default) the store has a `currentSong` that was never handed to the engine
     * — `restorePlaybackState` only writes state in that case. ExoPlayer and
     * AVPlayer both treat `play()` with no item as a silent no-op, so the mini
     * player's play button did nothing at all, not even flip its icon.
     *
     * The mock audio hides this (its `play()` starts ticking without a `load()`),
     * which is why no test caught it. `_loadedSongId` tracks what the engine
     * actually holds so we can load on demand.
     */
    togglePlay: async (authorize) => {
      if (useDlnaStore.getState().activeDevice) {
        await useDlnaStore.getState().togglePlay()
        return
      }
      const s = get()
      if (!s.currentSong) return
      if (s.currentSong.isLive && _livePlayIntent) {
        cancelLivePlayback()
        await audio.pause()
        return
      }
      if (s.isAudioTrackSwitching) {
        _trackPlayIntent = !(_trackPlayIntent ?? s.isPlaying)
        set({ isPlaying: _trackPlayIntent })
        if (_trackPlayIntent) await audio.play()
        else await audio.pause()
        return
      }
      if (s.isPlaying) {
        await audio.pause()
        return
      }
      if (_loadedSongId !== s.currentSong.id) {
        // Cold-start resume with auto-play off: the store shows the restored
        // position but the engine has no media loaded yet. Without passing it
        // through, playAtIndex resets currentTime to 0 and the first play jumps
        // back to the start — the restored progress was cosmetic only.
        // A completed track still displays its final position. Replay starts
        // at zero, independently of whether the whole playlist completed.
        const resumeMs = _completedSongId === s.currentSong.id ? 0 : s.currentTime
        await playAtIndex(s.currentIndex >= 0 ? s.currentIndex : 0, resumeMs, authorize)
        return
      }
      await audio.play()
    },

    playNext: async (authorize) => {
      const s = get()
      if (s.playlist.length === 0) return
      const idx = _navigation.next(s.currentIndex, s.playlist.length, true)
      if (idx == null) return
      await playAtIndex(idx, 0, authorize)
    },

    playPrev: async (authorize) => {
      const s = get()
      const idx = _navigation.previous(s.currentIndex, s.playlist.length, true)
      if (idx == null || idx === s.currentIndex) return
      await playAtIndex(idx, 0, authorize)
    },

    seek: async (positionMs) => {
      updateAbLoopForManualSeek(positionMs)
      if (useDlnaStore.getState().activeDevice) {
        await useDlnaStore.getState().seek(positionMs)
        return
      }
      await audio.seek(positionMs)
    },

    markAbLoopStart: () => {
      const state = get()
      if (!canLoopSegment(state) || useDlnaStore.getState().activeDevice) return
      _abLoopJump = null
      set({ abLoop: { startMs: state.currentTime } })
    },

    markAbLoopEnd: () => {
      const state = get()
      const startMs = state.abLoop?.startMs
      if (startMs === undefined || !canLoopSegment(state) || useDlnaStore.getState().activeDevice) return false
      const endMs = Math.min(state.currentTime, state.duration)
      if (endMs - startMs < 500) return false
      set({ abLoop: { startMs, endMs } })
      return true
    },

    clearAbLoop: () => {
      _abLoopJump = null
      if (get().abLoop) set({ abLoop: undefined })
    },

    seekBy: async (deltaMs) => {
      const s = get()
      if (!canSeekBy(s)) return
      const target = Math.min(s.duration, Math.max(0, s.currentTime + deltaMs))
      await get().seek(target)
    },

    setVolume: async (volume) => {
      const clamped = Math.min(100, Math.max(0, Math.round(volume)))
      if (useDlnaStore.getState().activeDevice) {
        await useDlnaStore.getState().setVolume(clamped)
        set({ volume: clamped })
        return
      }
      set({ volume: clamped })
      // A user action outranks the startup gate: persist it and let subsequent
      // host events (Android's system-stream echo) flow through.
      volumeRestored = true
      persistVolume(clamped)
      await audio.setVolume(clamped / 100)
    },

    toggleMute: async () => {
      const s = get()
      if (s.volume === 0) {
        await get().setVolume(s.previousVolume ?? 50)
      } else {
        set({ previousVolume: s.volume })
        await get().setVolume(0)
      }
    },

    setPlayMode: (mode) => {
      if (get().playMode === mode) return
      const lastPlayed = _navigation.lastPlayedIndex
      _navigation.reset(mode, true)
      set({ playMode: mode })
      if (lastPlayed >= 0) _navigation.markPlayed(lastPlayed)
      syncNavigation()
    },
    cyclePlayMode: () => get().setPlayMode(cyclePlayMode(get().playMode)),
    setSpeed: async (rate) => {
      const clamped = Math.min(3, Math.max(0.25, rate))
      set({ speed: clamped })
      await audio.setSpeed(clamped)
      void writePlaybackSpeed(clamped)
    },

    setVideoScaleMode: (mode) => {
      if (get().videoScaleMode === mode) return
      set({ videoScaleMode: mode })
      void writeVideoScaleMode(mode)
    },

    addToPlaylist: (songs) => {
      if (songs.length === 0) return
      // `(id, type)` dedup against the current queue (and within `songs`
      // itself) — see the interface doc for why this is load-bearing.
      const current = get().playlist
      const seen = new Set(current.map((s) => `${s.id}:${s.type}`))
      const fresh: Song[] = []
      for (const s of songs) {
        const key = `${s.id}:${s.type}`
        if (seen.has(key)) continue
        seen.add(key)
        fresh.push(s)
      }
      if (fresh.length === 0) return
      const list = [...current, ...fresh]
      set({ playlist: list })
      // Append keeps all existing indices stable; discard only the random preview.
      _navigation.remap(new Map(current.map((_, index) => [index, index])))
      syncNavigation()
      void syncQueueWindow(list, get().currentIndex)
    },

    hydratePlaylistQueue: (songs, complete = true) => {
      const s = get()
      const index = songs.findIndex(song => song.id === s.currentSong?.id)
      if (index < 0) return
      const positions = new Map(songs.map((song, i) => [song.id, i]))
      _navigation.remap(new Map(s.playlist.map((song, i) => [i, positions.get(song.id) ?? i])))
      const ordered = songs.slice()
      ordered[index] = s.currentSong!
      const resumeCompletion = s.queueCompletionPending && (complete || index < ordered.length - 1)
      set({ playlist: ordered, currentIndex: index, queueHydrating: !complete, queueLoadIncomplete: false,
        queueCompletionPending: !!s.queueCompletionPending && !resumeCompletion })
      syncNavigation()
      void syncQueueWindow(ordered, index)
      if (resumeCompletion) void Promise.resolve().then(() => {
        if (get().playbackContext === s.playbackContext && get().currentSong === s.currentSong) get()._onCompleted()
      })
    },

    loadRemainingSongsForCurrentPlaylist: ({ loadedCount, total, fetch }) => {
      if (total <= loadedCount || get().queueFilling) return
      const generation = _queueLoader.generation
      set({ queueFilling: true, queueLoadIncomplete: false })
      void _queueLoader.loadRemaining({
        generation,
        totalCount: total,
        alreadyLoaded: loadedCount,
        fetch,
        onBatch: (batch) => {
          // Re-enter through the store action so queue-window metadata and
          // persistence keep following every append. A queue the user cleared
          // or replaced in the meantime cannot receive this batch: both paths
          // bumped the generation, which exits the loop above.
          get().addToPlaylist(batch)
        },
      }).then((complete) => {
        if (!_queueLoader.isSuperseded(generation)) {
          set({ queueFilling: false, queueLoadIncomplete: !complete })
        }
      })
    },

    insertNextInQueue: (songs) => {
      if (songs.length === 0) return
      if (get().playlist.length === 0) { void get().playPlaylist(songs); return }
      for (const song of [...songs].reverse()) void get().playSongNext(song)
    },

    insertToPlaylist: (index, song) => {
      if (!Number.isInteger(index)) return
      const s = get()
      const position = Math.max(0, Math.min(index, s.playlist.length))
      const list = [...s.playlist]
      list.splice(position, 0, song)
      const indices = new Map(s.playlist.map((_, i) => [i, i >= position ? i + 1 : i]))
      _navigation.remap(indices)
      const currentIndex = indices.get(s.currentIndex) ?? s.currentIndex
      set({ playlist: list, currentIndex, currentSong: list[currentIndex] })
      syncNavigation()
      void syncQueueWindow(list, currentIndex)
    },

    reorderPlaylist: (oldIndex, newIndex) => {
      const s = get()
      if (s.queueHydrating) return
      if (!Number.isInteger(oldIndex) || !Number.isInteger(newIndex)
        || oldIndex < 0 || oldIndex >= s.playlist.length
        || newIndex < 0 || newIndex > s.playlist.length) return
      const target = newIndex > oldIndex ? newIndex - 1 : newIndex
      if (target === oldIndex) return
      // Track occurrences by old index: duplicate songs must not steal the current position.
      const entries = s.playlist.map((song, index) => ({ song, index }))
      const [entry] = entries.splice(oldIndex, 1)
      entries.splice(target, 0, entry)
      const indices = new Map(entries.map((value, index) => [value.index, index]))
      const list = entries.map(value => value.song)
      const currentIndex = indices.get(s.currentIndex) ?? s.currentIndex
      _navigation.remap(indices)
      set({ playlist: list, currentIndex, currentSong: list[currentIndex] })
      syncNavigation()
      void syncQueueWindow(list, currentIndex)
    },

    removeLibrarySong: async (id) => {
      const s = get()
      const index = s.playlist.findIndex(song => song.id === id && !cachedSongIdentity(song))
      if (index >= 0) await s.removeFromPlaylist(index, true)
    },

    removeFromPlaylist: async (index, deleted = false) => {
      const s = get()
      if (!Number.isInteger(index) || index < 0 || index >= s.playlist.length) return
      const result = removeAt(s.playlist, s.currentIndex, index)
      const indices = new Map<number, number>()
      s.playlist.forEach((_, oldIndex) => {
        if (oldIndex !== index) indices.set(oldIndex, oldIndex > index ? oldIndex - 1 : oldIndex)
      })
      if (deleted && result.removedCurrent && result.playlist.length) {
        const next = _navigation.next(index, s.playlist.length, true)
        result.currentIndex = next == null ? -1 : indices.get(next) ?? -1
        result.currentSong = result.playlist[result.currentIndex]
        result.shouldStop = !result.currentSong
      }
      _navigation.remap(indices)
      set({
        playlist: result.playlist,
        currentIndex: result.currentIndex,
        currentSong: result.currentSong,
      })
      syncNavigation()
      if (deleted && result.removedCurrent && !result.shouldStop) {
        const generation = invalidateSourceLoad()
        cancelRetry()
        set({ isPlaying: false, currentTime: 0, confirmedSongId: undefined })
        await audio.stop()
        if (generation !== _loadGeneration) return
        await playAtIndex(get().currentIndex)
        return
      }
      if (result.shouldStop) {
        _navigation.reset(get().playMode)
        const generation = invalidateSourceLoad()
        cancelRetry()
        await audio.stop()
        if (generation !== _loadGeneration) return
        set({ isPlaying: false, currentTime: 0, duration: 0, audioTrack: null,
          audioTrackPending: undefined, isAudioTrackSwitching: false, audioTrackError: undefined,
          showAudioTrackSheet: false })
        // No lyric clear here: `currentSong` just became undefined in the set
        // above, and the currentSong subscription resets the lyric store.
        return
      }
      // Start the replacement synchronously so playAtIndex owns the generation
      // before any metadata await; a newer queue must supersede this removal.
      if (result.removedCurrent) await playAtIndex(result.currentIndex)
      else await syncQueueWindow(result.playlist, result.currentIndex)
    },

    clearPlaylist: () => { void stopAndClearPlaylist() },

    toggleFullPlayer: () => set((s) => ({ showFullPlayer: !s.showFullPlayer })),
    closeFullPlayer: () => set({ showFullPlayer: false }),
    togglePlaylistDrawer: () => set((s) => ({ showPlaylistDrawer: !s.showPlaylistDrawer })),
    closePlaylistDrawer: () => set({ showPlaylistDrawer: false }),
    clearError: () => set({ errorMessage: undefined }),
    openAudioTrackSheet: () => set({ showAudioTrackSheet: true }),
    closeAudioTrackSheet: () => set({ showAudioTrackSheet: false }),

    setAudioTrack: async (trackIndex) => {
      if (get().currentSong && cachedSongIdentity(get().currentSong!)) return
      if (trackIndex != null && (!Number.isSafeInteger(trackIndex) || trackIndex < 0)) return
      const state = get()
      const song = state.currentSong
      if (!song?.url || song.isLive || song.type === 'radio' || useDlnaStore.getState().activeDevice) return
      if (!state.audioTrackError && !state.isAudioTrackSwitching && (state.audioTrack ?? null) === trackIndex) return
      const positionMs = state.currentTime
      const intent = _trackPlayIntent ?? state.isPlaying
      const pendingReport = _playEventPending
      const generation = invalidateSourceLoad()
      _playEventPending = pendingReport
      _trackPlayIntent = intent
      cancelRetry()
      set({ audioTrackPending: trackIndex, isAudioTrackSwitching: true, audioTrackError: undefined })
      try {
        const version = await audio.getSourceLoadVersion?.()
        if (generation !== _loadGeneration) return
        if (version !== 1) throw new Error('source_load_unsupported')
        const source = await resolvePlaybackSource(song)
        await syncQueueWindow(get().playlist, get().currentIndex)
        if (generation !== _loadGeneration) return
        _loadedSongId = song.id
        _loadedSourceKind = source.cached ? 'cache' : 'stream'
        _awaitingPlayback = { song, generation }
        const restoredPositionMs = await loadAudioSource(audio, {
          url: source.url,
          load: { durationMs: durationMsOf(song), hls: source.hls,
            initialPositionMs: positionMs, autoplay: _trackPlayIntent ?? intent },
        })
        if (generation !== _loadGeneration) return
        set({ audioTrack: trackIndex, audioTrackPending: undefined, isAudioTrackSwitching: false,
          isBuffering: false, currentTime: restoredPositionMs })
        _trackPlayIntent = null
        syncFavoriteToNative(song.id)
      } catch (error) {
        if (generation !== _loadGeneration || error instanceof SourceLoadCancelled) return
        if (!(error instanceof Error && error.message === 'source_load_unsupported')) await audio.pause()
        if (generation !== _loadGeneration) return
        // The old stream may already be gone. Clear engine identity so play
        // can recover the song, and leave the committed selection unchanged.
        _loadedSongId = null
        _trackPlayIntent = null
        _awaitingPlayback = null
        _navigation.markFailed(get().currentIndex)
        syncNavigation()
        set({ audioTrackPending: undefined, isAudioTrackSwitching: false, isBuffering: false,
          audioTrackError: error instanceof Error ? error.message : String(error) })
      }
    },

    reloadForQualityChange: async () => {
      const song = get().currentSong
      // Local files have no transcoding variant; casting is handled by the TV.
      if (!song?.url || song.isLive || song.type === 'radio' || cachedSongIdentity(song)
        || useDlnaStore.getState().activeDevice) return
      const currentGeneration = _loadGeneration
      const version = await audio.getSourceLoadVersion?.().catch(() => undefined)
      if (version !== 1 || currentGeneration !== _loadGeneration || get().currentSong !== song
        || useDlnaStore.getState().activeDevice) return
      const state = get()
      const audioTrack = state.audioTrackPending === undefined ? state.audioTrack : state.audioTrackPending
      const positionMs = state.currentTime
      const intent = _trackPlayIntent ?? state.isPlaying
      const pendingReport = _playEventPending
      const generation = invalidateSourceLoad()
      _playEventPending = pendingReport
      _trackPlayIntent = intent
      cancelRetry()
      set({ isAudioTrackSwitching: true, audioTrackError: undefined })
      try {
        const source = await resolvePlaybackSource(song)
        await syncQueueWindow(get().playlist, get().currentIndex)
        if (generation !== _loadGeneration) return
        _loadedSongId = song.id
        _loadedSourceKind = source.cached ? 'cache' : 'stream'
        _awaitingPlayback = { song, generation }
        const restoredPositionMs = await loadAudioSource(audio, {
          url: source.url,
          load: { durationMs: durationMsOf(song), hls: source.hls,
            initialPositionMs: positionMs, autoplay: _trackPlayIntent ?? intent },
        })
        if (generation !== _loadGeneration) return
        set({ audioTrack, audioTrackPending: undefined, isAudioTrackSwitching: false,
          isBuffering: false, currentTime: restoredPositionMs })
        _trackPlayIntent = null
        syncFavoriteToNative(song.id)
      } catch (error) {
        if (generation !== _loadGeneration || error instanceof SourceLoadCancelled) return
        await audio.pause().catch(() => {})
        if (generation !== _loadGeneration) return
        _loadedSongId = null
        _trackPlayIntent = null
        _awaitingPlayback = null
        _navigation.markFailed(get().currentIndex)
        syncNavigation()
        set({ audioTrackPending: undefined, isAudioTrackSwitching: false, isBuffering: false,
          audioTrackError: error instanceof Error ? error.message : String(error) })
      }
    },

    setSleepTimerByDuration: (durationMs) => {
      const status = sleepTimerByDuration(durationMs)
      set({ sleepTimer: status })
      if (status) startSleepInterval()
      else stopSleepInterval()
    },

    setSleepTimerAfterSongs: (count) => {
      stopSleepInterval() // afterSongs is event-driven, no countdown
      set({ sleepTimer: sleepTimerAfterSongs(count) })
    },

    cancelSleepTimer: () => {
      stopSleepInterval()
      set({ sleepTimer: undefined })
    },

    enterVideoSource: async (): Promise<VideoSourceOutcome> => {
      const song = get().currentSong
      if (!song) return 'skipped'
      if (resolveVideoSourceKind(song, getPlatformTarget()) !== 'hls') return 'skipped'
      if (_videoSourceSongId === song.id) return 'skipped'

      _videoSourceSongId = song.id
      const positionMs = get().currentTime
      const source = playbackSourceFor(song)
      set({ errorMessage: undefined, isBuffering: true })
      try {
        // The first request to `/video-hls/` returns only once the server has
        // transcoded the whole file, so this await can take minutes on a weak NAS.
        // Callers show a pending state rather than a progress bar — the endpoint
        // reports nothing until it is done.
        await audio.load(source.url, { durationMs: durationMsOf(song), hls: source.hls })
        _loadedSongId = song.id
        // The HLS transcode (or direct video URL) is always the remote stream.
        _loadedSourceKind = 'stream'
        if (positionMs > 0) await audio.seek(positionMs)
        await audio.play()
        return 'switched'
      } catch (e) {
        // 503 means the server has no ffmpeg, or the transcode failed. Fall back to
        // the audio stream so the user keeps listening instead of losing playback.
        _videoSourceSongId = null
        set({ errorMessage: String(e), isBuffering: false })
        return 'failed'
      }
    },

    reset: () => {
      endTransientPluginState()
      invalidateSourceLoad()
      stopSleepInterval()
      cancelRetry()
      get().clearAbLoop()
      // Cancel in-flight background fills too, so a reset (used between tests)
      // cannot leave a stale load appending into the next test's queue.
      invalidateQueueFill()
      _navigation.reset(INITIAL.playMode)
      void audio.stop()
      _videoSourceSongId = null
      _loadedSongId = null
      _loadedSourceKind = null
      _completedSongId = undefined
      set({ ...INITIAL, queueHydrating: false, queueCompletionPending: false, showAudioTrackSheet: false })
    },

    _onCompleted: onCompleted,
  }
})

// ── audio → store bridge ─────────────────────────────────────────────────────
// Subscribe once at module load. The mock emits synchronously; on device the
// native module posts these over the event channel. `completed` drives
// play-mode routing via the store's own actions.
let _prefetchedForIndex: number | null = null
let _abLoopJump: { loop: AbLoop; at: number; seek: Promise<void>; resume: boolean } | null = null

function updateAbLoopForManualSeek(positionMs: number): void {
  const state = usePlayerStore.getState()
  const loop = state.abLoop
  _abLoopJump = null
  if (loop?.endMs !== undefined && (positionMs < loop.startMs || positionMs >= loop.endMs)) {
    state.clearAbLoop()
  }
}

function repeatAbLoop(loop: AbLoop, completed = false): void {
  let jump = _abLoopJump
  if (jump?.loop !== loop) {
    const next = {
      loop,
      at: Date.now(),
      seek: Promise.resolve().then(() => {
        if (_abLoopJump === next) return audio.seek(loop.startMs)
      }),
      resume: false,
    }
    jump = next
    _abLoopJump = next
    void next.seek.catch(() => {
      const state = usePlayerStore.getState()
      if (state.abLoop !== loop) return
      state.clearAbLoop()
      if (next.resume) state._onCompleted()
    })
  }
  if (completed && !jump.resume) {
    jump.resume = true
    void jump.seek.then(() => {
      const state = usePlayerStore.getState()
      if (state.abLoop === loop && state.isPlaying) return audio.play()
    }).catch(() => {
      const state = usePlayerStore.getState()
      if (state.abLoop !== loop) return
      state.clearAbLoop()
      state._onCompleted()
    })
  }
}

audio.on('progress', (e) => {
  if (useDlnaStore.getState().activeDevice) return
  if (usePlayerStore.getState().isAudioTrackSwitching) return
  usePlayerStore.setState((s) => ({
    currentTime: e.positionMs,
    duration: e.durationMs > 0 ? e.durationMs : s.duration,
  }))
  useLyricStore.getState().syncPosition(e.positionMs)

  const s = usePlayerStore.getState()
  const loop = s.abLoop
  if (loop?.endMs !== undefined && canLoopSegment(s)) {
    if (e.positionMs < loop.endMs) {
      _abLoopJump = null
    } else if (s.isPlaying && !s.isBuffering && e.positionMs < s.duration) {
      if (_abLoopJump?.loop === loop && Date.now() - _abLoopJump.at > 2_000) s.clearAbLoop()
      else repeatAbLoop(loop)
    }
  }
  if (
    s.duration > 0 &&
    s.currentSong != null && !cachedSongIdentity(s.currentSong) &&
    e.positionMs > s.duration * 0.8 &&
    _prefetchedForIndex !== s.currentIndex
  ) {
    _prefetchedForIndex = s.currentIndex
    const nextIdx = _navigation.peekNext(s.currentIndex, s.playlist.length)
    const nextSong = nextIdx == null ? undefined : s.playlist[nextIdx]
    if (nextSong && !isFlvRadioPath(nextSong.url) && !cachedSongIdentity(nextSong)) {
      const url = songUrl(nextSong)
      if (url) {
        // Small Range GET rather than HEAD: HEAD/GET are keyed separately in
        // OkHttp's response cache, so the subsequent GET the audio engine
        // fires would never reuse a HEAD entry. A tiny Range (128 KiB) is
        // enough to complete DNS + TLS + TCP handshake and land the file
        // header in the cache, without spending real bandwidth on a track the
        // user might skip.
        //
        // The response body is deliberately consumed (via `arrayBuffer()`) so
        // OkHttp gets to complete-and-cache; an aborted read is discarded.
        void fetch(url, {
          method: 'GET',
          headers: { Range: 'bytes=0-131071' },
        }).then((r) => r.arrayBuffer()).catch(() => {})
      }
    }
  }
})

// Let the startup-task module read live player state without importing this
// file (which would be circular — it is imported here to replay on play).
setStartupTasksPlayerReader(() => usePlayerStore.getState())

audio.on('stateChanged', (e) => {
  if (useDlnaStore.getState().activeDevice) return
  switch (e.state) {
    case 'loading':
      usePlayerStore.setState({ isBuffering: true })
      break
    case 'ready':
      if (_livePlayIntent && _flvPlayback && !_flvPlayback.useHls && getPlatformTarget() === 'web') break
      usePlayerStore.setState({ isBuffering: false })
      break
    case 'playing':
      if (usePlayerStore.getState().currentSong?.isLive && !_livePlayIntent) break
      if (_flvPlayback && !_flvPlayback.useHls && getPlatformTarget() === 'web') {
        _flvPlayback.playingSince = Date.now()
      }
      usePlayerStore.setState({ isPlaying: true, isBuffering: false })
      // Replay a plugin's registered startup work (e.g. a remembered audio-fx
      // preset) now that a local playback is actually running. No-op when the
      // user has no tasks; fire-and-forget so a native delay never holds the
      // play event. A live plugin page still owns its session and wins.
      void applyStartupTasks().catch(() => { })
      // Native load/play promises acknowledge commands, not playback. Commit
      // history only when the current source actually starts; retries do not
      // duplicate the backend play event.
      if (_awaitingPlayback?.generation === _loadGeneration &&
        _awaitingPlayback.song === usePlayerStore.getState().currentSong) {
        const started = _awaitingPlayback
        _awaitingPlayback = null
        markCurrentPlayed()
        if (_playEventPending) {
          _playEventPending = false
          void getSongsApi().recordPlayed(started.song.id, usePlayerStore.getState().playbackContext).catch(() => {})
        }
      }
      break
    case 'paused':
      if (usePlayerStore.getState().currentSong?.isLive && _livePlayIntent) {
        usePlayerStore.setState({ isPlaying: true, isBuffering: true })
      } else usePlayerStore.setState({ isPlaying: false })
      break
    case 'idle':
      if (usePlayerStore.getState().currentSong?.isLive && _livePlayIntent) {
        usePlayerStore.setState({ isPlaying: true, isBuffering: true })
      } else usePlayerStore.setState({ isPlaying: false, isBuffering: false })
      break
    case 'completed':
      // The completion router (play-mode + sleep-timer) lives in the store
      // initializer because it needs the private `playAtIndex`.
      usePlayerStore.getState()._onCompleted()
      break
    case 'error':
      break
  }
})

audio.on('error', (e) => {
  if (useDlnaStore.getState().activeDevice) return
  const { currentSong, currentTime, isPlaying } = usePlayerStore.getState()
  if (currentSong?.isLive) {
    if (_livePlayIntent && _flvPlayback?.songId === currentSong.id) {
      if (e.code === 'flv_playback_unsupported') {
        stopFailedFlvHls(e.message)
        return
      }
      if (!_flvPlayback.useHls && (e.code === 'flv_needs_hls' || e.code === 'ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED')) {
        _flvPlayback.useHls = true
        clearRetryTimer()
        _retryCount = 0
      }
    }
    if (_livePlayIntent) scheduleRetry(currentSong, { positionMs: 0, autoplay: true })
    return
  }
  if (_awaitingPlayback?.generation === _loadGeneration) {
    _awaitingPlayback = null
    _navigation.markFailed(usePlayerStore.getState().currentIndex)
    syncNavigation()
  }
  if (usePlayerStore.getState().isAudioTrackSwitching) {
    finishIOSPlaybackGap()
    usePlayerStore.setState({ isPlaying: false, isBuffering: false })
    return
  }
  usePlayerStore.setState({ isPlaying: false, isBuffering: false, errorMessage: e.message })
  // Retry transparently; `scheduleRetry` is a no-op once the song's budget is spent,
  // so the error state above is what the user is left with after the last attempt.
  if (currentSong) scheduleRetry(currentSong, { positionMs: currentTime, autoplay: isPlaying })
  else finishIOSPlaybackGap()
})

function stopAndClearPlaylist(): Promise<void> {
  endTransientPluginState()
  invalidateSourceLoad()
  invalidateQueueFill()
  _navigation.reset(usePlayerStore.getState().playMode)
  cancelRetry()
  const stopped = audio.stop()
  usePlayerStore.setState({
    playlist: [],
    currentIndex: -1,
    currentSong: undefined,
    queueHydrating: false,
    queueCompletionPending: false,
    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 0,
    hasPriorityNext: false,
    hasHistoryPrevious: false,
    nextQueueIndex: null,
    audioTrack: null,
    audioTrackPending: undefined,
    isAudioTrackSwitching: false,
    audioTrackError: undefined,
  })
  return stopped
}

/** Execute a remote command against this client's own playback queue. */
export async function executeRemotePlaybackAction(
  action: string,
  volume: number | undefined,
  authorize: AuthorizePlayback,
): Promise<'accepted' | 'conflict' | 'unavailable' | 'interaction_required'> {
  const verify = async () => {
    try {
      await authorize()
    } catch {
      throw new RemotePlaybackCancelled()
    }
    if (useDlnaStore.getState().activeDevice) throw new RemotePlaybackCancelled()
  }
  let blocked = false
  const unsubscribe = audio.on('error', event => {
    if (event.code === 'play_blocked') blocked = true
  })
  try {
    await verify()
    const player = usePlayerStore.getState()
    switch (action) {
      case 'play':
        if (!player.currentSong) return 'conflict'
        if (!player.isPlaying) await player.togglePlay(verify)
        break
      case 'pause':
        if (!player.currentSong) return 'conflict'
        cancelLivePlayback()
        if (player.isPlaying || player.isBuffering) await audio.pause()
        break
      case 'stop':
        if (!player.currentSong) return 'conflict'
        await stopAndClearPlaylist()
        break
      case 'next':
      case 'previous':
        if (player.playlist.length < 2) return 'conflict'
        if (action === 'next') {
          if (player.nextQueueIndex == null) return 'conflict'
          await player.playNext(verify)
        } else await player.playPrev(verify)
        break
      case 'set_volume':
        if (typeof volume !== 'number' || volume < 0 || volume > 1) return 'conflict'
        await player.setVolume(Math.round(100 * volume))
        break
      default:
        return 'conflict'
    }
    return blocked ? 'interaction_required' : 'accepted'
  } catch (error) {
    return blocked || (error as Error | null)?.name === 'NotAllowedError'
      ? 'interaction_required'
      : 'unavailable'
  } finally {
    unsubscribe()
  }
}

/**
 * Media-notification remote commands (Android media3 `RemoteCommandForwardingPlayer` /
 * iOS `MPRemoteCommandCenter`, later). `next`/`previous` route through the same
 * play-mode logic as the in-app buttons; `toggleFavorite` goes through the
 * non-React favorites pathway (this runs outside the React tree) and pushes the
 * resulting state back so the notification icon updates.
 */
audio.on('remoteCommand', (e) => {
  switch (e.command) {
    case 'seek':
      updateAbLoopForManualSeek(e.positionMs)
      break
    case 'pause':
      cancelLivePlayback()
      break
    case 'play': {
      const song = usePlayerStore.getState().currentSong
      if (song?.isLive && !_livePlayIntent) {
        _livePlayIntent = true
        scheduleRetry(song, { positionMs: 0, autoplay: true })
      }
      break
    }
    case 'next':
      void usePlayerStore.getState().playNext()
      break
    case 'previous':
      void usePlayerStore.getState().playPrev()
      break
    case 'stop':
      endTransientPluginState()
      // Native already stopped the engine (instant feedback); reset JS state
      // to match. Do NOT call audio.stop() — the engine is already idle and
      // the foreground service is stopping.
      cancelRetry()
      invalidateSourceLoad()
      invalidateQueueFill()
      _navigation.reset(usePlayerStore.getState().playMode)
      usePlayerStore.setState({
        currentSong: undefined,
        isPlaying: false,
        isBuffering: false,
        currentTime: 0,
        duration: 0,
        playlist: [],
        currentIndex: -1,
        queueHydrating: false,
        queueCompletionPending: false,
        playbackContext: undefined,
        sourcePlaylistId: undefined,
        audioTrack: null,
        audioTrackPending: undefined,
        isAudioTrackSwitching: false,
        audioTrackError: undefined,
      })
      syncNavigation()
      break
    case 'toggleFavorite': {
      const song = usePlayerStore.getState().currentSong
      if (!song || cachedSongIdentity(song)) break
      toggleFavoriteNonReact(song.id)
        .then((isFavorite) => audio.setFavorite(isFavorite))
        .catch(() => {})
      break
    }
  }
})

/**
 * Volume sync: when the hardware volume buttons change the media stream (or
 * `restoreVolume` asks the host for its current value), the native side emits
 * `volumeChanged` with the new 0–100 value. Update the store so the UI slider
 * stays in sync, and remember it locally so the next launch starts there.
 */
audio.on('volumeChanged', (e) => {
  if (useDlnaStore.getState().activeDevice) return
  if (!volumeRestored) return
  const volume = Math.min(100, Math.max(0, Math.round(e.volume)))
  usePlayerStore.setState({ volume })
  persistVolume(volume)
})

configureDlnaPlayer({
  async pauseLocal() {
    if (!useDlnaStore.getState().activeDevice) invalidateSourceLoad()
    usePlayerStore.setState({ audioTrackPending: undefined, isAudioTrackSwitching: false })
    cancelRetry()
    await audio.pause()
    _loadedSongId = null
    _loadedSourceKind = null
  },
  onPlayed(song) {
    if (usePlayerStore.getState().currentSong === song) {
      _playEventPending = false
      markCurrentPlayed()
      void getSongsApi().recordPlayed(song.id, usePlayerStore.getState().playbackContext).catch(() => {})
    }
  },
  onCompleted() { usePlayerStore.getState()._onCompleted() },
})

// A song id is meaningful only inside its server/user scope. A late switch
// from the outgoing session must never apply its selection to the new one.
useAppSessionStore.subscribe((session, previous) => {
  if (session.baseUrl === previous.baseUrl && session.username === previous.username) return
  // 登出或切换服务器/账号后，上一位用户的音效开机任务不能留给下一位用
  if (previous.username) clearStartupTasks()
  endTransientPluginState()
  const switching = usePlayerStore.getState().isAudioTrackSwitching
  invalidateSourceLoad()
  cancelRetry()
  _navigation.reset(usePlayerStore.getState().playMode)
  syncNavigation()
  if (switching) void audio.pause()
  usePlayerStore.setState({ audioTrack: null, audioTrackPending: undefined,
    isAudioTrackSwitching: false, audioTrackError: undefined, showAudioTrackSheet: false })
})

useDlnaStore.subscribe((session, previous) => {
  if (session.activeDevice && session.activeDevice !== previous.activeDevice) {
    usePlayerStore.getState().clearAbLoop()
  }
  if (session.activeDevice !== previous.activeDevice) endTransientPluginState()
  // While casting, `setVolume` writes to the TV only (the local engine keeps
  // its pre-cast level). On disconnect the UI still shows the last volume the
  // user picked, so apply that value to the local engine — otherwise the
  // slider reads e.g. 80 while the phone actually plays at the old 50.
  if (previous.activeDevice && !session.activeDevice) {
    const level = usePlayerStore.getState().volume
    void audio.setVolume(level / 100)
    volumeRestored = true
    persistVolume(level)
  }
  if (!session.activeDevice && !previous.activeDevice) return
  usePlayerStore.setState({
    isPlaying: session.isPlaying,
    isBuffering: session.isBusy,
    currentTime: session.positionMs,
    duration: session.durationMs,
    errorMessage: session.error ?? undefined,
  })
  useLyricStore.getState().syncPosition(session.positionMs)
})

usePlayerStore.subscribe((state, previous) => {
  if (!state.currentSong && previous.currentSong) endTransientPluginState()
  if (state.currentSong?.id !== previous.currentSong?.id ||
    state.currentSong?.type !== previous.currentSong?.type) {
    if (state.currentSong) resetPluginNotificationLyric()
    if (state.abLoop) state.clearAbLoop()
  }
})

// ── playback state persistence ───────────────────────────────────────────────
let _saveTimer: ReturnType<typeof setTimeout> | null = null
const SAVE_DEBOUNCE_MS = 2_000
/** Persist at most one position write per this many ms of playback. */
const SAVE_POSITION_STEP_MS = 10_000

/**
 * Mirror the queue and playback position to storage so a cold start can resume.
 *
 * The position trigger used to be `|currentTime - prev.currentTime| > 5000`,
 * which **never fires during playback**: progress arrives every 250ms (mock/web)
 * or 500ms (Android), so consecutive deltas are two orders of magnitude too
 * small. The only jumps big enough were track changes resetting to 0 — so the
 * value on disk was reliably 0 and "resume playback" always restarted the song.
 *
 * Compare bucket indices instead: a write happens once per
 * `SAVE_POSITION_STEP_MS` of progress regardless of tick size, and seeks land in
 * a new bucket immediately.
 */
usePlayerStore.subscribe((state, prev) => {
  const queueChanged = state.playlist !== prev.playlist || state.currentIndex !== prev.currentIndex
  const bucket = Math.floor(state.currentTime / SAVE_POSITION_STEP_MS)
  const prevBucket = Math.floor(prev.currentTime / SAVE_POSITION_STEP_MS)
  if (!queueChanged && bucket === prevBucket) return
  if (_saveTimer != null) clearTimeout(_saveTimer)
  _saveTimer = setTimeout(() => {
    _saveTimer = null
    // Read through the store rather than the captured `state`: this fires up to
    // SAVE_DEBOUNCE_MS later, and the snapshot that scheduled it is stale by then
    // (a debounced write would otherwise persist a position 2s behind reality,
    // or a queue the user has since changed).
    const s = usePlayerStore.getState()
    void savePlaybackState({
      playlist: s.playlist,
      currentIndex: s.currentIndex,
      positionMs: s.currentTime,
      context: s.playbackContext,
    })
  }, SAVE_DEBOUNCE_MS)
})

// Live Activity integration: update iOS lock screen widget on song/state change
import { getLiveActivityModule } from '../../../native/live-activity.js'

let _liveActivityId: string | null = null
/** True while a `start()` is in flight — see the dedup notes below. */
let _liveActivityStarting = false
/** Set once `start()` has answered with an empty id: the feature is off. */
let _liveActivityUnavailable = false

/**
 * Mirror the now-playing song to the iOS lock-screen Live Activity.
 *
 * Two dedup hazards, both caused by treating `_liveActivityId` as the only state:
 *
 * 1. **`start()` is async.** Two rapid song changes (auto-advance immediately
 *    followed by a manual "next") both observe `_liveActivityId === null` and
 *    both call `Activity.request`. The second overwrites native's
 *    `currentActivity`, so the first is never `end()`ed and lingers on the lock
 *    screen until iOS times it out. Hence `_liveActivityStarting`.
 * 2. **Failure returns `''`, which is falsy.** When the user has Live Activities
 *    switched off (or the first request is denied in background), every later
 *    song/state change re-entered the `start()` branch, so it retried forever and
 *    never reached `update()`. An empty answer now latches the feature off.
 */
usePlayerStore.subscribe((state, prev) => {
  const songChanged = state.currentSong !== prev.currentSong
  const playStateChanged = state.isPlaying !== prev.isPlaying
  if (!songChanged && !playStateChanged) return
  if (_liveActivityUnavailable) return
  const la = getLiveActivityModule()
  const song = state.currentSong
  if (!song) {
    if (_liveActivityId) {
      void la.end(_liveActivityId)
      _liveActivityId = null
    }
    return
  }
  if (_liveActivityId) {
    void la.update(_liveActivityId, song.title, song.artist ?? '', state.isPlaying)
    return
  }
  if (_liveActivityStarting) return
  _liveActivityStarting = true
  void la
    .start(song.title, song.artist ?? '')
    .then((id) => {
      if (id) _liveActivityId = id
      // An empty id means the host refused; stop asking on every track change.
      else _liveActivityUnavailable = true
    })
    .catch(() => {
      _liveActivityUnavailable = true
    })
    .then(() => {
      _liveActivityStarting = false
    })
})

/** Test hook: forget Live Activity bookkeeping between scenarios. */
export function resetLiveActivityForTests(): void {
  _liveActivityId = null
  _liveActivityStarting = false
  _liveActivityUnavailable = false
}

/**
 * Lyrics follow the current song, however it changed — the Lynx analogue of
 * Flutter's `lyricStateProvider`, which watches `currentSong?.lyricUrl`.
 *
 * The load used to live only inside `playAtIndex`, so any path that set
 * `currentSong` without playing through it skipped lyrics entirely. The one
 * that mattered: `restorePlaybackState`, which restores the queue (and with
 * auto-resume hands the track straight to the engine, bypassing
 * `playAtIndex`) — a resumed song kept playing over an EMPTY lyric store,
 * i.e. "playing but no lyrics". Loading on the reference change makes every
 * setter — play, restore, queue edits, reset — flow through this one place,
 * and `loadForSong(undefined)` (no song / no lyric URL) is the store's own
 * reset, so the old manual `clear()` calls are subsumed too.
 */
usePlayerStore.subscribe((state, prev) => {
  if (state.currentSong === prev.currentSong) return
  void useLyricStore.getState().loadForSong(state.currentSong)
})

/**
 * A fullscreen video surface belongs to the **player**, not to a song.
 *
 * The host lends the *running* engine a surface (`attachVideoOutput`), so whatever
 * the queue loads next is drawn into it. Auto-advance therefore used to leave the
 * user staring at the last frame of the clip — or at a black rectangle once the
 * engine released the video renderer — while the next song played behind it, with
 * no way out except the system back key. Nothing in JS closed it: the only caller
 * of `close()` was the e2e bridge.
 *
 * Guarded on the *outgoing* song rather than closing unconditionally: `close()` is
 * a bridge round-trip, and a song that could never have been watched cannot have
 * left a surface up.
 */
usePlayerStore.subscribe((state, prev) => {
  if (state.currentSong === prev.currentSong) return
  const outgoing = prev.currentSong
  if (!outgoing) return
  if (resolveVideoSourceKind(outgoing, getPlatformTarget()) === 'none') return
  void getVideoModule().close()
})

/**
 * Apply the locally saved volume before playback can start — `restorePlaybackState`
 * may auto-resume, and on iOS a freshly created `AVPlayer` starts at 1.0.
 *
 * With nothing saved (first launch) adopt whatever the host reports instead. Must
 * run before {@link restorePlaybackState}; the `volumeChanged` handler ignores
 * events until this finishes so a late startup event cannot clobber the preference.
 *
 * Android is deliberately excluded from the saved value: its volume is the
 * OS-owned media stream (persisted by the system, changed with the hardware
 * keys), so re-applying a remembered app value on launch would override a change
 * the user made outside the app. Flutter's mobile build treats it the same way.
 */
export async function restoreVolume(): Promise<void> {
  if (volumeRestored) return
  const systemOwnsVolume = getPlatformTarget() === 'android'
  const saved = systemOwnsVolume ? null : await readVolume().catch(() => null)
  volumeRestored = true
  if (saved != null) {
    usePlayerStore.setState({ volume: saved })
    await audio.setVolume(saved / 100).catch(() => {})
    return
  }
  await audio.getVolume()
}

/** Test hook: forget the restore gate and drop any debounced write. */
export function resetVolumePersistenceForTests(): void {
  if (volumeWriteTimer != null) clearTimeout(volumeWriteTimer)
  volumeWriteTimer = null
  volumeRestored = false
}

export async function restorePlaybackState({ allowAutoResume = true } = {}): Promise<void> {
  // Register lazily: doing this at module scope hits a circular-import TDZ with
  // lyric-store (which player-store already imports). By call time both modules
  // are initialised, so the lyric store can ask for the live position after its
  // async load and highlight the current line even when auto-resume is off.
  setLyricPositionProvider((songId) => {
    const state = usePlayerStore.getState()
    return state.currentSong?.id === songId ? state.currentTime : undefined
  })
  setLyricOffsetContextProvider(() => {
    const state = usePlayerStore.getState()
    return {
      songKey: state.currentSong ? queueSongKey(state.currentSong) : undefined,
      playlistId: state.sourcePlaylistId,
    }
  })
  const restoreGeneration = _loadGeneration
  const [saved, speed, autoResume, videoScaleMode] = await Promise.all([
    loadPlaybackState(), readPlaybackSpeed(), readAutoResume(), readVideoScaleMode(),
  ])
  if (restoreGeneration !== _loadGeneration) return
  if (speed !== 1) {
    usePlayerStore.setState({ speed })
    void audio.setSpeed(speed)
  }
  if (videoScaleMode !== DEFAULT_VIDEO_SCALE_MODE) {
    usePlayerStore.setState({ videoScaleMode })
  }
  if (!saved || saved.playlist.length === 0) return
  const song = saved.playlist[saved.currentIndex]
  if (!song) return
  const local = cachedSongIdentity(song)
  if (local) {
    if (currentOfflineOwner()?.namespace !== local.namespace ||
      saved.playlist.some(value => cachedSongIdentity(value)?.namespace !== local.namespace)) {
      await clearSavedPlaybackState()
      return
    }
    try { await resolvePlaybackSource(song) } catch { await clearSavedPlaybackState(); return }
  } else if (!await getSharedTokenStore().hasTokens().catch(() => false)) {
    await clearSavedPlaybackState()
    return
  }
  if (restoreGeneration !== _loadGeneration) return
  const generation = invalidateSourceLoad()
  _completedSongId = undefined
  invalidateQueueFill()
  usePlayerStore.setState({
    playlist: saved.playlist,
    currentIndex: saved.currentIndex,
    currentSong: song,
    currentTime: saved.positionMs,
    duration: stateDurationMsOf(song),
    playbackContext: saved.context,
    sourcePlaylistId: saved.sourcePlaylistId,
  })
  _navigation.reset(usePlayerStore.getState().playMode)
  syncNavigation()
  if (allowAutoResume && autoResume && (song.url || local)) {
    if (song.type === 'radio' && isFlvRadioPath(song.url)) {
      await usePlayerStore.getState().playQueueIndex(saved.currentIndex)
      return
    }
    // Use the shared `toAudioItem`/`durationMsOf` rather than re-inlining the
    // mapping: this path used to carry its own copy, which silently omitted any
    // field added to the queue item (it missed `artworkUrl` on arrival).
    await syncQueueWindow(saved.playlist, saved.currentIndex)
    if (generation !== _loadGeneration) return
    const restored = await resolvePlaybackSource(song)
    if (generation !== _loadGeneration) return
    await audio.load(restored.url, { durationMs: durationMsOf(song), hls: restored.hls })
    if (generation !== _loadGeneration) return
    // Record what the engine now holds: without this the first `togglePlay`
    // took the `playAtIndex` path and reloaded a media item the engine
    // already had (see the `_loadedSongId` note at `togglePlay`).
    _loadedSongId = song.id
    _loadedSourceKind = restored.cached ? 'cache' : 'stream'
    _awaitingPlayback = { song, generation }
    await audio.seek(saved.positionMs)
    if (generation !== _loadGeneration) return
    await audio.play()
    if (generation !== _loadGeneration) return
  }
}

/** Deleting the playing file stops playback immediately; other queued variants are retained. */
export async function forgetCachedPlayback(identity: CacheIdentity | { namespace: string }): Promise<void> {
  const state = usePlayerStore.getState()
  const matches = (song: Song) => {
    const value = cachedSongIdentity(song)
    return value?.namespace === identity.namespace && (!('key' in identity) || value.key === identity.key)
  }
  if (state.currentSong && matches(state.currentSong)) state.reset()
  else {
    const playlist = state.playlist.filter(song => !matches(song))
    if (playlist.length === state.playlist.length) return
    const indices = new Map<number, number>()
    let index = 0
    state.playlist.forEach((song, oldIndex) => { if (!matches(song)) indices.set(oldIndex, index++) })
    _navigation.remap(indices)
    usePlayerStore.setState({ playlist, currentIndex: indices.get(state.currentIndex) ?? -1 })
    syncNavigation()
  }
  const next = usePlayerStore.getState()
  await savePlaybackState({ playlist: next.playlist, currentIndex: next.currentIndex, positionMs: next.currentTime, context: next.playbackContext })
}
