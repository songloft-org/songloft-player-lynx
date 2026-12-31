import { create } from 'zustand'

import { logInfo, logWarn } from '../../../core/logging/client-logger.js'
import { apiPrefix } from '../../../core/config/app-config.js'
import { ApiError } from '../../../core/network/http-client.js'
import type { Song } from '../../../models/song.js'
import { getFloatingLyricModule } from '../../../native/floating-lyric.js'
import { isFloatingLyricOverlayEnabled } from '../../settings/domain/floating-lyric-overlay.js'
import {
  findCurrentLine,
  mergeTranslations,
  selectTimedLyric,
  parsePlain,
  parseTranslation,
  type LyricLine,
} from '../domain/lyric-parser.js'
import { defaultLyricFetcher, type LyricFetcher } from '../data/lyric-source.js'
import { cacheLyric, getCachedLyric, removeCachedLyric } from '../data/lyric-cache.js'
import { readNotificationLyricInTitle } from '../../settings/data/settings-prefs.js'
import { cachedSongIdentity } from '../domain/offline-cache.js'
import type { LyricOffsetContext } from '../domain/lyric-offset.js'
import { currentEffectiveLyricOffsetMs, useLyricOffsetStore } from './lyric-offset-store.js'
import { updateHostNotificationLyric } from './plugin-notification-lyric.js'

export interface LyricState {
  lyrics: LyricLine[]
  currentIndex: number
  isLoading: boolean
  loadFailed: boolean
  synced: boolean
  translationMap: Map<number, string>
  romanizationMap: Map<number, string>
  hasTranslation: boolean
  hasRomanization: boolean
  rawLyric: string | null
  /** Raw companion tracks, kept so the timing-adjust page can shift them too. */
  rawTranslatedLyric: string | null
  rawRomanizedLyric: string | null
  rawEnhancedLyric: string | null
  notificationLyricInTitle: boolean

  loadForSong: (
    song: Song | undefined,
    fetcher?: LyricFetcher,
    opts?: { forceRefresh?: boolean },
  ) => Promise<void>
  refetch: (song: Song | undefined) => Promise<void>
  setLyricsFromText: (text: string) => void
  setRawLyric: (text: string) => void
  syncPosition: (positionMs: number) => void
  setNotificationLyricInTitle: (inTitle: boolean) => void
  clear: () => void
}

const EMPTY_MAP = new Map<number, string>()

/**
 * The player registers a "current position" reader here so a finished lyric
 * load can immediately highlight the right line. A static import of the player
 * store would be circular (it already imports this module) and a dynamic one
 * would emit a lazy bundle that never reaches the device.
 */
let positionProvider: ((songId: number) => number | undefined) | undefined
export function setLyricPositionProvider(provider: (songId: number) => number | undefined): void {
  positionProvider = provider
}

/**
 * Same circular-import workaround for the lyric-offset context: the player
 * registers a reader for the current song key / source playlist so
 * `syncPosition` can resolve the effective offset (song > playlist >
 * global) without importing the player store.
 */
let offsetContextProvider: (() => LyricOffsetContext) | undefined
export function setLyricOffsetContextProvider(provider: () => LyricOffsetContext): void {
  offsetContextProvider = provider
}

/** Keep per-line log entries one line long. */
function truncLog(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= 40 ? flat : `${flat.slice(0, 40)}...`
}

const EMPTY = {
  lyrics: [] as LyricLine[],
  currentIndex: -1,
  isLoading: false,
  loadFailed: false,
  synced: true,
  translationMap: EMPTY_MAP,
  romanizationMap: EMPTY_MAP,
  hasTranslation: false,
  hasRomanization: false,
  rawLyric: null as string | null,
  rawTranslatedLyric: null as string | null,
  rawRomanizedLyric: null as string | null,
  rawEnhancedLyric: null as string | null,
}

function parseLyricText(text: string, enhanced?: string): { lyrics: LyricLine[]; synced: boolean } {
  const { lines, fromEnhanced } = selectTimedLyric(text, enhanced)
  const main = fromEnhanced ? enhanced ?? '' : text
  if (lines.length > 0 || !main.trim()) return { lyrics: lines, synced: true }
  return { lyrics: parsePlain(main), synced: false }
}

export const useLyricStore = create<LyricState>((set, get) => {
  let loadToken = 0
  let prefLoaded = false
  let prefSet = false

  return {
    ...EMPTY,
    notificationLyricInTitle: true,

    loadForSong: async (song, fetcher = defaultLyricFetcher, opts) => {
      // Offsets must be in before the first syncPosition picks a line.
      void useLyricOffsetStore.getState().load()
      if (!prefLoaded) {
        prefLoaded = true
        readNotificationLyricInTitle()
          .then((v) => {
            if (!prefSet) set({ notificationLyricInTitle: v })
          })
          .catch(() => {})
      }
      const token = ++loadToken
      // A persisted queue can predate scraping. Re-fetch only supplied the URL
      // to this store, leaving the queued Song unchanged across app restarts.
      // Read the normal endpoint (not refresh=1) to recover the saved payload.
      if (song && !song.lyricUrl && song.type === 'local' && song.id > 0 && !cachedSongIdentity(song)) {
        song = { ...song, lyricUrl: `${apiPrefix}/songs/${song.id}/lyric` }
      }
      if (!song || !song.lyricUrl) {
        // Distinguishing "never had a url" from "load failed" is the first
        // fork in the notification-lyric chain: no url here means the store
        // clears and nothing downstream (syncPosition → notif) ever fires.
        logInfo('lyric', `no lyric url (song=${song?.id ?? 'none'}); lyrics cleared`)
        set({ ...EMPTY })
        return
      }
      logInfo('lyric', `loading song=${song.id}${opts?.forceRefresh ? ' (refresh)' : ''}`)
      set({ ...EMPTY, isLoading: true })
      try {
        // forceRefresh skips the local cache and tells the backend to re-run its
        // lyric search plugins (see `LyricFetchOptions.refresh`).
        // We also invalidate on song.updatedAt drift so backend-side edits
        // (e.g. embedded USLT rewrites) reach the client without a manual
        // cache clear (songloft-org/songloft#477).
        const rawCached = opts?.forceRefresh ? null : await getCachedLyric(song.id)
        if (token !== loadToken) return
        const cached =
          rawCached && rawCached.songUpdatedAt === song.updatedAt ? rawCached : null
        if (rawCached && !cached) {
          logInfo('lyric', `cache stale song=${song.id} (updatedAt changed)`)
        }

        let payload: { lyric?: string; tlyric?: string; rlyric?: string; lxlyric?: string }

        if (cached) {
          payload = cached
          logInfo('lyric', `cache hit song=${song.id}`)
        } else {
          payload = await fetcher(song, { refresh: opts?.forceRefresh })
          if (token !== loadToken) return
          logInfo('lyric', `fetched song=${song.id} bytes=${(payload.lyric ?? '').length}`)
          cacheLyric(song.id, {
            lyric: payload.lyric,
            tlyric: payload.tlyric,
            rlyric: payload.rlyric,
            lxlyric: payload.lxlyric,
            cachedAt: Date.now(),
            songUpdatedAt: song.updatedAt,
          })
        }

        const { lyrics, synced } = parseLyricText(payload.lyric ?? '', payload.lxlyric)
        let translationMap = EMPTY_MAP
        let romanizationMap = EMPTY_MAP
        let hasTranslation = false
        let hasRomanization = false

        if (payload.tlyric && payload.tlyric.trim().length > 0) {
          const tLines = parseTranslation(payload.tlyric)
          if (tLines.length > 0) {
            translationMap = mergeTranslations(lyrics, tLines)
            hasTranslation = translationMap.size > 0
          }
        }

        if (payload.rlyric && payload.rlyric.trim().length > 0) {
          const rLines = parseTranslation(payload.rlyric)
          if (rLines.length > 0) {
            romanizationMap = mergeTranslations(lyrics, rLines)
            hasRomanization = romanizationMap.size > 0
          }
        }

        set({
          lyrics,
          synced,
          currentIndex: -1,
          isLoading: false,
          loadFailed: false,
          translationMap,
          romanizationMap,
          hasTranslation,
          hasRomanization,
          rawLyric: payload.lyric ?? null,
          rawTranslatedLyric: payload.tlyric ?? null,
          rawRomanizedLyric: payload.rlyric ?? null,
          rawEnhancedLyric: payload.lxlyric ?? null,
        })
        // A paused restore (auto-resume off) never drives the audio engine, so no
        // `progress` event fires and currentIndex would stay at -1 until play.
        // Sync against whatever position the player reports now — harmless when
        // it is 0, and correct when a saved position was restored.
        if (synced) {
          const position = positionProvider?.(song.id)
          if (position != null) useLyricStore.getState().syncPosition(position)
        }
        logInfo(
          'lyric',
          `loaded song=${song.id} lines=${lyrics.length} synced=${synced} translation=${hasTranslation}`,
        )
      } catch (e) {
        if (token !== loadToken) return
        if (e instanceof ApiError && e.status === 404) {
          set({ ...EMPTY })
          return
        }
        // The failure was swallowed silently before: an exported log showed a
        // healthy app while the lyric store sat in loadFailed forever.
        logWarn('lyric', `load failed song=${song.id}: ${e instanceof Error ? e.message : String(e)}`)
        set({ ...EMPTY, loadFailed: true })
      }
    },

    setLyricsFromText: (text) => {
      loadToken++
      const { lyrics, synced } = parseLyricText(text)
      set({
        lyrics,
        synced,
        currentIndex: -1,
        isLoading: false,
        loadFailed: false,
        translationMap: EMPTY_MAP,
        romanizationMap: EMPTY_MAP,
        hasTranslation: false,
        hasRomanization: false,
        rawLyric: text,
        rawTranslatedLyric: null,
        rawRomanizedLyric: null,
        rawEnhancedLyric: null,
      })
    },

    setRawLyric: (text) => {
      const { lyrics, synced } = parseLyricText(text)
      set({ rawLyric: text, rawTranslatedLyric: null, rawRomanizedLyric: null,
        rawEnhancedLyric: null, lyrics, synced, currentIndex: -1 })
    },

    /**
     * User-triggered forced re-fetch of the current song's lyrics: evict the
     * local cache, then reload straight from the backend with the refresh flag
     * set (it re-runs the lyric search plugins and replies `no-store`). A local
     * song without a lyric URL gets the endpoint assembled from its id —
     * refreshing is how a local song with no lyrics yet gets its first ones.
     */
    refetch: async (song) => {
      if (!song) return
      let lyricUrl = song.lyricUrl
      if (!lyricUrl && song.type === 'local') {
        lyricUrl = `${apiPrefix}/songs/${song.id}/lyric`
      }
      if (!lyricUrl) return
      await removeCachedLyric(song.id)
      await get().loadForSong({ ...song, lyricUrl }, undefined, { forceRefresh: true })
    },

    syncPosition: (positionMs) => {
      const { lyrics, synced, currentIndex } = get()
      if (!synced || lyrics.length === 0) return
      // Positive offset = lyrics appear later, so the line lookup runs
      // behind the playback position. Notification / floating lyrics follow
      // `currentIndex`, so they inherit the shift for free.
      const offsetMs = currentEffectiveLyricOffsetMs(offsetContextProvider?.() ?? {})
      const next = findCurrentLine(lyrics, positionMs - offsetMs)
      if (next !== currentIndex) {
        set({ currentIndex: next })
        const line = lyrics[next]
        const text = line?.text ?? null
        logInfo('lyric', `line ${next}/${lyrics.length}: ${text ? truncLog(text) : '(gap)'}`)
        // Only fire the floating-overlay update when the overlay is actually
        // on — a `progress` event arrives every 500 ms on Android, and a
        // JSON.stringify + BTS→main RPC + WindowManager touch per line for a
        // user who has never opened the overlay adds up over a session.
        if (text && isFloatingLyricOverlayEnabled()) {
          void getFloatingLyricModule().updateLyric(text, lyrics[next + 1]?.text ?? '')
        }
      }
    },

    setNotificationLyricInTitle: (inTitle) => {
      prefSet = true
      set({ notificationLyricInTitle: inTitle })
    },

    clear: () => {
      loadToken++
      set({ ...EMPTY })
    },
  }
})

useLyricStore.subscribe((state, previous) => {
  const line = state.lyrics[state.currentIndex]?.text ?? null
  const previousLine = previous.lyrics[previous.currentIndex]?.text ?? null
  if (line !== previousLine || state.notificationLyricInTitle !== previous.notificationLyricInTitle)
    updateHostNotificationLyric(line, state.notificationLyricInTitle)
})
