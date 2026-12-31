import { describe, test, expect, vi, beforeEach } from 'vitest'

// Offset persistence goes through `getSongloftStorage`; swap it for an
// in-memory map so store writes are observable (same seam as lyric-store).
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

import {
  EMPTY_LYRIC_OFFSETS,
  clampLyricOffset,
  effectiveLyricOffset,
  formatLyricOffset,
  formatLyricOffsetBadge,
  lyricOffsetForScope,
  parseLyricOffsets,
  stepLyricOffset,
  withLyricOffset,
  type LyricOffsets,
} from '../domain/lyric-offset.js'
import { setLyricOffsetContextProvider, useLyricStore } from '../store/lyric-store.js'
import {
  resetLyricOffsetStoreForTests,
  useLyricOffsetStore,
} from '../store/lyric-offset-store.js'

const OFFSETS: LyricOffsets = {
  global: 500,
  playlists: { '12': -1000 },
  songs: { '7:local': 2000 },
}

describe('lyric offset domain', () => {
  test('effective offset prefers song over playlist over global, never adds', () => {
    expect(effectiveLyricOffset(OFFSETS, { songKey: '7:local', playlistId: 12 })).toBe(2000)
    expect(effectiveLyricOffset(OFFSETS, { songKey: '8:local', playlistId: 12 })).toBe(-1000)
    expect(effectiveLyricOffset(OFFSETS, { songKey: '8:local' })).toBe(500)
    expect(effectiveLyricOffset(OFFSETS, {})).toBe(500)
    expect(effectiveLyricOffset(EMPTY_LYRIC_OFFSETS, { songKey: '7:local', playlistId: 12 })).toBe(0)
  })

  test('clamp bounds to ±5s and snaps to the 100ms grid', () => {
    expect(clampLyricOffset(99_999)).toBe(5000)
    expect(clampLyricOffset(-99_999)).toBe(-5000)
    expect(clampLyricOffset(1234)).toBe(1200)
    expect(clampLyricOffset(-1260)).toBe(-1300)
    expect(clampLyricOffset(Number.NaN)).toBe(0)
    expect(stepLyricOffset(4900, 500)).toBe(5000)
    expect(stepLyricOffset(-4900, -500)).toBe(-5000)
    expect(stepLyricOffset(0, -100)).toBe(-100)
  })

  test('withLyricOffset stores only non-zero and does not mutate the input', () => {
    const next = withLyricOffset(OFFSETS, 'song', '9:local', 300)
    expect(next.songs).toEqual({ '7:local': 2000, '9:local': 300 })
    expect(OFFSETS.songs).toEqual({ '7:local': 2000 })

    const cleared = withLyricOffset(next, 'song', '7:local', 0)
    expect(cleared.songs).toEqual({ '9:local': 300 })
    expect(lyricOffsetForScope(cleared, 'song', '7:local')).toBe(0)

    expect(withLyricOffset(OFFSETS, 'global', null, -250).global).toBe(-300)
    expect(withLyricOffset(OFFSETS, 'playlist', null, 100)).toBe(OFFSETS)
  })

  test('format labels carry the sign convention', () => {
    expect(formatLyricOffset(500)).toBe('+0.5s')
    expect(formatLyricOffset(-1200)).toBe('-1.2s')
    expect(formatLyricOffset(0)).toBe('0.0s')
    expect(formatLyricOffsetBadge(500)).toBe('+0.5')
    expect(formatLyricOffsetBadge(-1200)).toBe('-1.2')
  })

  test('parse tolerates malformed persisted data', () => {
    expect(parseLyricOffsets(null)).toEqual(EMPTY_LYRIC_OFFSETS)
    expect(parseLyricOffsets('')).toEqual(EMPTY_LYRIC_OFFSETS)
    expect(parseLyricOffsets('{not json')).toEqual(EMPTY_LYRIC_OFFSETS)
    expect(parseLyricOffsets('[1,2]')).toEqual(EMPTY_LYRIC_OFFSETS)
    expect(parseLyricOffsets('{"global":"500"}')).toEqual(EMPTY_LYRIC_OFFSETS)
    // Intact fields survive; junk entries and zeros are dropped, values clamp.
    expect(parseLyricOffsets(JSON.stringify({
      global: 99_999,
      playlists: { '12': -1000, bad: 'x', zero: 0 },
      songs: 'nope',
    }))).toEqual({ global: 5000, playlists: { '12': -1000 }, songs: {} })
    expect(parseLyricOffsets(JSON.stringify(OFFSETS))).toEqual(OFFSETS)
  })
})

describe('lyric offset store + syncPosition', () => {
  beforeEach(() => {
    mockStorage.clear()
    resetLyricOffsetStoreForTests()
    setLyricOffsetContextProvider(() => ({}))
    useLyricStore.getState().clear()
    useLyricStore.getState().setLyricsFromText(
      '[00:00.000]first\n[00:10.000]second\n[00:20.000]third\n',
    )
  })

  test('positive offset delays line selection, negative advances it', () => {
    const lyric = useLyricStore.getState()
    lyric.syncPosition(12_000)
    expect(useLyricStore.getState().currentIndex).toBe(1)

    // +5s delay: at 12s the lookup runs at 7s, still the first line.
    useLyricOffsetStore.getState().setOffset('global', null, 5000)
    lyric.syncPosition(12_000)
    expect(useLyricStore.getState().currentIndex).toBe(0)

    // −5s advance: at 6s the lookup runs at 11s, already the second line.
    useLyricOffsetStore.getState().setOffset('global', null, -5000)
    lyric.syncPosition(6_000)
    expect(useLyricStore.getState().currentIndex).toBe(1)
  })

  test('song scope beats global through the context provider', () => {
    setLyricOffsetContextProvider(() => ({ songKey: '7:local', playlistId: 12 }))
    useLyricOffsetStore.getState().setOffset('global', null, 5000)
    useLyricOffsetStore.getState().setOffset('playlist', '12', 5000)
    useLyricOffsetStore.getState().setOffset('song', '7:local', -5000)

    useLyricStore.getState().syncPosition(6_000)
    expect(useLyricStore.getState().currentIndex).toBe(1)
  })

  test('setOffset persists one JSON pref with only non-zero scopes', async () => {
    useLyricOffsetStore.getState().setOffset('global', null, 500)
    useLyricOffsetStore.getState().setOffset('song', '7:local', 2000)
    useLyricOffsetStore.getState().setOffset('song', '7:local', 0)
    await Promise.resolve()

    expect(JSON.parse(mockStorage.get('lyric_offsets') ?? '{}')).toEqual({
      global: 500,
      playlists: {},
      songs: {},
    })
  })

  test('load reads persisted offsets once', async () => {
    mockStorage.set('lyric_offsets', JSON.stringify(OFFSETS))
    await useLyricOffsetStore.getState().load()
    expect(useLyricOffsetStore.getState().offsets).toEqual(OFFSETS)
    expect(useLyricOffsetStore.getState().loaded).toBe(true)

    mockStorage.set('lyric_offsets', '{"global":100}')
    await useLyricOffsetStore.getState().load()
    expect(useLyricOffsetStore.getState().offsets).toEqual(OFFSETS)
  })
})
