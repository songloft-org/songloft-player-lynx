import { describe, test, expect, vi, beforeEach } from 'vitest'

// The store reads/writes the lyric cache through `getSongloftStorage`; swap it
// for a per-test in-memory map so cached-vs-fetched paths are observable.
const mockStorage = new Map<string, string>()
vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({
    prefs: {
      get: (key: string) => Promise.resolve(mockStorage.get(key) ?? null),
      set: (key: string, value: string) => {
        mockStorage.set(key, value)
        return Promise.resolve()
      },
      remove: (key: string) => {
        mockStorage.delete(key)
        return Promise.resolve()
      },
    },
    secure: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
  }),
}))

// `refetch` resolves the production fetcher at call time (no explicit fetcher
// is passed), so the default one is mocked here for the refetch tests.
// `vi.hoisted` because vi.mock factories run before any const initializes.
// The parameter list mirrors `LyricFetcher` (imported types are erased at
// compile time, so the hoisted callback may reference them).
const defaultFetcherMock = vi.hoisted(() =>
  vi.fn(async (
    _song: import('../../../models/song.js').Song,
    _opts?: { refresh?: boolean },
  ): Promise<{
    lyric?: string
    lxlyric?: string
    tlyric?: string
    rlyric?: string
  }> => ({})))
vi.mock('../data/lyric-source.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/lyric-source.js')>()
  return { ...actual, defaultLyricFetcher: defaultFetcherMock }
})

import type { Song } from '../../../models/song.js'
import type { LyricPayload } from '../../library/api/index.js'
import { useLyricStore } from '../store/lyric-store.js'
import { getAudio } from '../../../native/audio-facade.js'
import {
  endPluginNotificationLyric,
  getPluginNotificationLyric,
  resetPluginNotificationLyric,
  setPluginNotificationLyric,
  updateHostNotificationLyric,
} from '../store/plugin-notification-lyric.js'
import { loadPlaybackState, savePlaybackState } from '../data/playback-persistence.js'
import { ApiError } from '../../../core/network/http-client.js'
import { cacheIdentity, cacheNamespace } from '../domain/cache-identity.js'
import { snapshotCachedSong } from '../domain/offline-cache.js'

function song(over: Partial<Song> = {}): Song {
  return {
    id: 7,
    type: 'local',
    title: 'Song',
    artist: 'Artist',
    album: undefined,
    year: 0,
    genre: undefined,
    language: undefined,
    style: undefined,
    duration: 200,
    filePath: '/music/a.mp3',
    url: '/stream/7',
    coverUrl: undefined,
    lyricUrl: '/api/v1/songs/7/lyric',
    lyricRemoteUrl: undefined,
    fileSize: 5000,
    format: 'mp3',
    bitRate: 320,
    sampleRate: 44100,
    sourceUrl: undefined,
    sourceCoverUrl: undefined,
    isLive: false,
    isVideo: false,
    addedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

const PAYLOAD: LyricPayload = {
  lyric: '[00:01.000]first\n[00:02.500]second\n',
}

beforeEach(() => {
  mockStorage.clear()
  defaultFetcherMock.mockReset()
  useLyricStore.getState().clear()
})

describe('loadForSong', () => {
  test('keeps missing lyrics distinct from an unavailable server', async () => {
    await useLyricStore.getState().loadForSong(song({ lyricUrl: undefined }), async () => {
      throw new ApiError(404, 'not found')
    })
    expect(useLyricStore.getState().loadFailed).toBe(false)
    expect(useLyricStore.getState().lyrics).toHaveLength(0)
    await useLyricStore.getState().loadForSong(song({ lyricUrl: undefined }), async () => {
      throw new ApiError(502, 'upstream unavailable')
    })
    expect(useLyricStore.getState().loadFailed).toBe(true)
  })

  test('does not request server lyrics for offline snapshots, radio or invalid IDs', async () => {
    const original = song({ lyricUrl: undefined })
    const identity = cacheIdentity({
      namespace: cacheNamespace({ profile: 'one', server: 'http://server', username: 'alice' }),
      song: original,
      variant: { track: null, quality: 'original', normalize: false },
      format: 'mp3',
    })
    const fetcher = vi.fn(async () => PAYLOAD)
    for (const value of [snapshotCachedSong(original, identity),
      song({ type: 'radio', lyricUrl: undefined }),
      song({ type: 'remote', lyricUrl: undefined }),
      song({ id: 0, lyricUrl: undefined })]) {
      await useLyricStore.getState().loadForSong(value, fetcher)
      expect(useLyricStore.getState().lyrics).toHaveLength(0)
    }
    expect(fetcher).not.toHaveBeenCalled()
  })

  test('loads saved server lyrics after restoring a queue without a lyric URL', async () => {
    const original = song({ lyricUrl: undefined })
    await savePlaybackState({ playlist: [original], currentIndex: 0, positionMs: 1000 })
    const restored = (await loadPlaybackState())!.playlist[0]!
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(restored, fetcher)
    expect(fetcher).toHaveBeenCalledWith(
      expect.objectContaining({ lyricUrl: '/api/v1/songs/7/lyric' }),
      { refresh: undefined },
    )
    expect(useLyricStore.getState().rawLyric).toBe(PAYLOAD.lyric)
    expect(restored.lyricUrl).toBeUndefined()
  })

  test('restores the re-fetched cache even when the saved queue has no lyric URL', async () => {
    const original = song({ lyricUrl: undefined })
    defaultFetcherMock.mockResolvedValue(PAYLOAD)
    await useLyricStore.getState().refetch(original)
    useLyricStore.getState().clear()
    const fetcher = vi.fn(async () => ({}))
    await useLyricStore.getState().loadForSong(original, fetcher)
    expect(fetcher).not.toHaveBeenCalled()
    expect(useLyricStore.getState().rawLyric).toBe(PAYLOAD.lyric)
  })

  test('keeps notification lyric placement across loading, missing lyrics and failures', async () => {
    useLyricStore.getState().setNotificationLyricInTitle(false)
    await useLyricStore.getState().loadForSong(song(), async () => PAYLOAD)
    expect(useLyricStore.getState().notificationLyricInTitle).toBe(false)
    await useLyricStore.getState().loadForSong(song({ lyricUrl: undefined }))
    expect(useLyricStore.getState().notificationLyricInTitle).toBe(false)
    await useLyricStore.getState().loadForSong(song({ id: 8 }), async () => {
      throw new Error('fetch failed')
    })
    expect(useLyricStore.getState().notificationLyricInTitle).toBe(false)
    useLyricStore.getState().clear()
    expect(useLyricStore.getState().notificationLyricInTitle).toBe(false)
  })

  test('parses the fetched payload into synced lines', async () => {
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(song(), fetcher)

    const s = useLyricStore.getState()
    expect(s.lyrics).toHaveLength(2)
    expect(s.synced).toBe(true)
    expect(s.loadFailed).toBe(false)
    expect(s.rawLyric).toBe(PAYLOAD.lyric)
    expect(s.isLoading).toBe(false)
  })

  test('restores inline word timing when lxlyric has no word timing', async () => {
    await useLyricStore.getState().loadForSong(song(), async () => ({
      lyric: '[00:00.000]今[00:00.250]天[00:00.750]\n[00:01.000]明天',
      lxlyric: '[00:00.000]今天',
      tlyric: '[00:00.000]Today',
    }))
    useLyricStore.getState().clear()
    const fetcher = vi.fn(async () => ({}))
    await useLyricStore.getState().loadForSong(song(), fetcher)
    useLyricStore.getState().syncPosition(500)
    const s = useLyricStore.getState()
    expect(fetcher).not.toHaveBeenCalled()
    expect(s.lyrics.map((line) => line.text)).toEqual(['今天', '明天'])
    expect(s.lyrics[s.currentIndex].words?.[1]).toEqual({ text: '天', startMs: 250, endMs: 750 })
    expect(s.translationMap.get(0)).toBe('Today')
  })

  test('plays a word-timed lxlyric payload without a main lyric', async () => {
    await useLyricStore.getState().loadForSong(song(), async () => ({
      lxlyric: '[00:01.000]<0,300>今<300,450>天',
    }))
    expect(useLyricStore.getState().lyrics[0].words?.[1]).toEqual({
      text: '天', startMs: 1300, endMs: 1750,
    })
  })

  test('serves a cached payload without calling the fetcher', async () => {
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(song(), fetcher)

    const fetcher2 = vi.fn(async () => ({ lyric: '[00:09.000]other\n' }))
    await useLyricStore.getState().loadForSong(song(), fetcher2)

    expect(fetcher2).not.toHaveBeenCalled()
    expect(useLyricStore.getState().rawLyric).toBe(PAYLOAD.lyric)
  })

  test('forceRefresh bypasses the cache and forwards refresh to the fetcher', async () => {
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(song(), fetcher)

    const fresh: LyricPayload = { lyric: '[00:03.000]fresh\n' }
    const fetcher2 = vi.fn(async (
      _song: Song,
      _opts?: { refresh?: boolean },
    ) => fresh)
    await useLyricStore.getState().loadForSong(song(), fetcher2, { forceRefresh: true })

    expect(fetcher2).toHaveBeenCalledTimes(1)
    expect(fetcher2.mock.calls[0]![1]).toEqual({ refresh: true })
    expect(useLyricStore.getState().rawLyric).toBe(fresh.lyric)
  })

  test('invalidates cache when song.updatedAt changed (issue #477)', async () => {
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(song(), fetcher)
    expect(fetcher).toHaveBeenCalledTimes(1)

    // Same songId, but the server has since updated the song (embedded USLT rewrite).
    // The cached copy must be invalidated and the fetcher called again.
    const fresh: LyricPayload = { lyric: '[00:05.000]updated\n' }
    const fetcher2 = vi.fn(async () => fresh)
    await useLyricStore.getState().loadForSong(
      song({ updatedAt: '2026-09-21T12:00:00Z' }),
      fetcher2,
    )

    expect(fetcher2).toHaveBeenCalledTimes(1)
    expect(useLyricStore.getState().rawLyric).toBe(fresh.lyric)

    // And the newly written cache entry carries the new songUpdatedAt, so the
    // next load with the same updatedAt is a hit.
    const stored = JSON.parse(mockStorage.get('lyric_7') ?? '{}')
    expect(stored.songUpdatedAt).toBe('2026-09-21T12:00:00Z')
  })

  test('sets loadFailed when the fetch throws', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('network down')
    })
    await useLyricStore.getState().loadForSong(song(), fetcher)

    expect(useLyricStore.getState().loadFailed).toBe(true)
    expect(useLyricStore.getState().lyrics).toHaveLength(0)
  })

  test('clears state for a song without a lyric URL', async () => {
    await useLyricStore.getState().loadForSong(song({ lyricUrl: undefined }))
    expect(useLyricStore.getState().lyrics).toHaveLength(0)
  })
})

describe('refetch', () => {
  test('evicts the cache and reloads from the backend with refresh set', async () => {
    const fetcher = vi.fn(async () => PAYLOAD)
    await useLyricStore.getState().loadForSong(song(), fetcher)
    expect(mockStorage.has('lyric_7')).toBe(true)

    const fresh: LyricPayload = { lyric: '[00:04.000]re-fetched\n' }
    defaultFetcherMock.mockImplementation(async () => fresh)

    await useLyricStore.getState().refetch(song())

    // Old payload gone, fresh payload applied.
    expect(useLyricStore.getState().rawLyric).toBe(fresh.lyric)
    // The refresh flag reached the (default) fetcher.
    expect(defaultFetcherMock.mock.calls[0]![1]).toEqual({ refresh: true })
  })

  test('assembles the lyric endpoint for a local song without lyricUrl', async () => {
    const local = song({ lyricUrl: undefined })
    defaultFetcherMock.mockImplementation(async (_s, opts) => {
      expect(opts?.refresh).toBe(true)
      return PAYLOAD
    })

    await useLyricStore.getState().refetch(local)

    expect(defaultFetcherMock.mock.calls[0]![0]).toMatchObject({
      lyricUrl: '/api/v1/songs/7/lyric',
    })
    expect(useLyricStore.getState().rawLyric).toBe(PAYLOAD.lyric)
  })

  test('does nothing for a remote song without lyricUrl', async () => {
    await useLyricStore.getState().refetch(song({ type: 'remote', lyricUrl: undefined }))
    expect(useLyricStore.getState().lyrics).toHaveLength(0)
  })

  test('does nothing without a song', async () => {
    await expect(useLyricStore.getState().refetch(undefined)).resolves.toBeUndefined()
  })
})

describe('syncPosition', () => {
  test('tracks the current line by position (no offset state anymore)', async () => {
    await useLyricStore.getState().loadForSong(
      song(),
      vi.fn(async () => PAYLOAD),
    )

    useLyricStore.getState().syncPosition(1_200)
    expect(useLyricStore.getState().currentIndex).toBe(0)

    useLyricStore.getState().syncPosition(2_600)
    expect(useLyricStore.getState().currentIndex).toBe(1)
  })

  test('a plugin-owned car title suppresses host writes and restores the latest line', async () => {
    vi.stubGlobal('SystemInfo', { platform: 'Android' })
    useLyricStore.getState().setNotificationLyricInTitle(true)
    const audio = getAudio()
    const write = vi.spyOn(audio, 'updateNotificationLyric').mockResolvedValue()
    audio.notificationLyricWriter = (line, inTitle) => audio.updateNotificationLyric(line, inTitle)
    try {
      await useLyricStore.getState().loadForSong(song(), async () => PAYLOAD)
      useLyricStore.getState().syncPosition(1_200)
      await vi.waitFor(() => expect(write).toHaveBeenCalled())
      expect(write).toHaveBeenLastCalledWith('first', true)

      await setPluginNotificationLyric('car-plugin', 'from plugin', false, () => true)
      expect(write).toHaveBeenLastCalledWith('from plugin', false)
      write.mockClear()

      // The host keeps tracking for the phone UI and for the restore point,
      // but must not overwrite the plugin-owned title on the car kit.
      useLyricStore.getState().syncPosition(2_600)
      expect(useLyricStore.getState().currentIndex).toBe(1)
      expect(write).not.toHaveBeenCalled()

      await endPluginNotificationLyric('car-plugin')
      expect(write).toHaveBeenCalledExactlyOnceWith('second', true)
    } finally {
      await endPluginNotificationLyric()
      delete audio.notificationLyricWriter
      write.mockRestore()
      vi.unstubAllGlobals()
    }
  })

  test('reserves the title before a write and discards a pending claim when its page closes', async () => {
    vi.stubGlobal('SystemInfo', { platform: 'Android' })
    let complete!: () => void
    const writing = new Promise<void>(resolve => { complete = resolve })
    const audio = getAudio()
    const write = vi.fn().mockReturnValueOnce(writing).mockResolvedValue(undefined)
    audio.notificationLyricWriter = write
    const page = Symbol('plugin page')
    try {
      const first = setPluginNotificationLyric('first', 'one', true, () => true, page)
      updateHostNotificationLyric('host', false)
      const interrupted = expect(first).rejects.toThrow('plugin page is no longer active')
      await vi.waitFor(() => expect(write).toHaveBeenCalledWith('one', true))
      await expect(setPluginNotificationLyric('second', 'two', true, () => true))
        .rejects.toThrow('owned by another plugin')
      await expect(endPluginNotificationLyric('first', Symbol('other page'))).resolves.toEqual({ cleared: false })
      const closed = endPluginNotificationLyric('first', page)
      complete()
      await interrupted
      await closed
      expect(getPluginNotificationLyric('first', true, page).active).toBe(false)
      expect(write.mock.calls).toEqual([['one', true], ['host', false]])
    } finally {
      complete()
      await endPluginNotificationLyric()
      delete audio.notificationLyricWriter
      vi.unstubAllGlobals()
    }
  })

  test('a track change supersedes a queued restore of the previous host lyrics', async () => {
    vi.stubGlobal('SystemInfo', { platform: 'Android' })
    const audio = getAudio()
    const write = vi.fn().mockResolvedValue(undefined)
    audio.notificationLyricWriter = write
    try {
      await setPluginNotificationLyric('car', 'plugin', true, () => true)
      updateHostNotificationLyric('old track lyric', true)
      const close = endPluginNotificationLyric('car')
      resetPluginNotificationLyric()
      await close
      expect(write.mock.calls).toEqual([['plugin', true], [null, true]])
    } finally {
      await endPluginNotificationLyric()
      delete audio.notificationLyricWriter
      vi.unstubAllGlobals()
    }
  })

  test('refreshing the current song to empty lyrics clears the restore target', async () => {
    vi.stubGlobal('SystemInfo', { platform: 'Android' })
    const audio = getAudio()
    const write = vi.fn().mockResolvedValue(undefined)
    audio.notificationLyricWriter = write
    try {
      const track = song()
      const store = useLyricStore.getState()
      store.setNotificationLyricInTitle(true)
      await store.loadForSong(track, async () => PAYLOAD)
      store.syncPosition(1_200)
      await setPluginNotificationLyric('car', 'plugin', true, () => true)
      defaultFetcherMock.mockResolvedValue({})
      await store.refetch(track)
      expect(useLyricStore.getState().lyrics).toEqual([])
      expect(write).toHaveBeenCalledExactlyOnceWith('plugin', true)
      await endPluginNotificationLyric('car')
      expect(write.mock.calls).toEqual([['plugin', true], [null, true]])
    } finally {
      await endPluginNotificationLyric()
      delete audio.notificationLyricWriter
      vi.unstubAllGlobals()
    }
  })
})
