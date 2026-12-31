import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useEqStore } from '../../player/store/eq-store.js'
import { parseSong } from '../../../models/song.js'
import { usePlayerStore } from '../../player/store/index.js'
import { handlePluginHostCall, playerStateToJson, pluginPlayerStateChanged, type PluginHostContext } from '../domain/plugin-host-dispatch.js'
import { createPluginReplyGate } from '../domain/plugin-host-reply.js'
import { pluginHostContext } from '../domain/plugin-host-context.js'
import { getAudio, setAudioForTests } from '../../../native/audio-facade.js'
import { NativeSongloftAudio, type SongloftAudioNativeModule } from '../../../native/native-audio.js'
import { endPluginNotificationLyric } from '../../player/store/plugin-notification-lyric.js'

const h = vi.hoisted(() => ({ playlist: vi.fn(), favorite: vi.fn() }))
vi.mock('../../playlist/api/index.js', () => ({ getPlaylistApi: () => ({
  getPlaylistSongs: h.playlist, touchPlaylist: async () => {},
  getPlaylist: async () => ({ sortBy: 'title', sortOrder: 'desc' }),
}) }))
vi.mock('../../library/data/favorites.js', () => ({
  refreshFavoritesFromPlugin: h.favorite, getFavoriteState: async () => false, toggleFavoriteNonReact: vi.fn(),
}))
vi.mock('../../player/store/lyric-store.js', () => ({
  useLyricStore: { getState: () => ({ loadForSong() {}, clear() {}, syncPosition() {} }) },
}))

const song = (id: number) => parseSong({ id, type: 'remote', title: `Song ${id}`, duration: 60,
  cover_url: `/covers/${id}.png`, lyric_url: `/lyrics/${id}`, is_live: false })
const ctx: PluginHostContext = { platform: 'android', version: 'dev',
  resolveSongs: async ids => ids.filter(id => id !== 404).map(song) }
const call = (method: string, params?: Record<string, unknown>) => handlePluginHostCall({ ns: 'player', method, params }, ctx)
const ids = () => usePlayerStore.getState().playlist.map(s => s.id)

beforeEach(() => { vi.useFakeTimers(); usePlayerStore.getState().reset(); vi.clearAllMocks() })
afterEach(() => { usePlayerStore.getState().reset(); vi.useRealTimers() })

test.each([
  ['win32', 'windows'],
  ['darwin', 'macos'],
] as const)('reports the packaged client version through the %s plugin bridge', async (os, platform) => {
  vi.stubGlobal('lynx', {
    __globalProps: { songloftDesktop: {
      id: 'org.songloft.lynx.desktop.dev',
      token: 'test',
      os,
      build: { version: '2.13.16' },
    } },
  })
  try {
    expect(await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, pluginHostContext))
      .toMatchObject({ ok: true, data: { platform, version: '2.13.16' } })
  } finally {
    vi.unstubAllGlobals()
  }
})

test('all queue SDK operations preserve the playing occurrence and Flutter insertion indices', async () => {
  expect(await call('setQueue', { ids: [1, 404, 2, 3], startIndex: 1, sourcePlaylistId: 7 })).toEqual({ ok: true, data: null })
  await call('addToQueue', { ids: [3, 4] })
  expect(ids()).toEqual([1, 2, 3, 4])
  await call('insertToQueue', { index: 0, id: 2 })
  expect(ids()).toEqual([2, 1, 2, 3, 4])
  expect(usePlayerStore.getState().currentIndex).toBe(2)
  await call('reorderQueue', { oldIndex: 2, newIndex: 5 })
  expect(ids()).toEqual([2, 1, 3, 4, 2])
  expect(usePlayerStore.getState().currentIndex).toBe(4)
  await call('removeFromQueue', { index: 0 })
  expect(usePlayerStore.getState().currentIndex).toBe(3)
  expect(usePlayerStore.getState().sourcePlaylistId).toBe(7)
  await call('clearQueue')
  expect(ids()).toEqual([])
  expect(usePlayerStore.getState().isPlaying).toBe(false)
})

test('play(id) selects or appends without throwing the existing queue away', async () => {
  await call('setQueue', { ids: [1, 2, 3] })
  await call('play', { id: 2 })
  expect(ids()).toEqual([1, 2, 3])
  expect(usePlayerStore.getState().currentIndex).toBe(1)
  await call('play', { id: 4 })
  expect(ids()).toEqual([1, 2, 3, 4])
})

test('controls, seconds, percent volume, and complete snake_case snapshots', async () => {
  await call('setQueue', { ids: [1, 2, 3], sourcePlaylistId: 9 })
  await call('next'); expect(usePlayerStore.getState().currentSong?.id).toBe(2)
  await call('prev'); expect(usePlayerStore.getState().currentSong?.id).toBe(1)
  await call('seek', { seconds: 1.25 }); expect(usePlayerStore.getState().currentTime).toBe(1250)
  await call('setVolume', { volume: 65 }); expect(usePlayerStore.getState().volume).toBe(65)
  await call('pause'); expect(usePlayerStore.getState().isPlaying).toBe(false)
  await call('play'); expect(usePlayerStore.getState().isPlaying).toBe(true)
  await call('togglePlay'); expect(usePlayerStore.getState().isPlaying).toBe(false)
  // Engine duration may differ from the metadata duration.
  usePlayerStore.setState({ duration: 61500 })
  expect(await call('getState')).toMatchObject({ ok: true, data: {
    current_song: { id: 1, type: 'remote', cover_url: '/covers/1.png', lyric_url: '/lyrics/1' },
    current_time: 1.25, duration: 61.5, volume: 65, source_playlist_id: 9,
  } })
  expect(playerStateToJson().queue[0]).toHaveProperty('is_live', false)
})

test('singlePlay stops on completion while manual next and previous still work', async () => {
  await call('setQueue', { ids: [1, 2, 3] })
  expect(await call('setPlayMode', { mode: 'singlePlay' })).toEqual({ ok: true, data: null })
  usePlayerStore.getState()._onCompleted()
  expect(usePlayerStore.getState().currentSong?.id).toBe(1)
  expect(usePlayerStore.getState().isPlaying).toBe(false)
  await call('next'); expect(usePlayerStore.getState().currentSong?.id).toBe(2)
  await call('prev'); expect(usePlayerStore.getState().currentSong?.id).toBe(1)
})

test('playlist id starts the first page, fills remaining songs and returns total; empty/error retain queue', async () => {
  h.playlist.mockResolvedValueOnce({ songs: [song(1), song(2)], total: 3 })
    .mockResolvedValueOnce({ songs: [song(3)], total: 3 })
  expect(await call('playPlaylistById', { playlistId: 8 })).toEqual({ ok: true, data: 3 })
  await vi.advanceTimersByTimeAsync(0)
  expect(ids()).toEqual([1, 2, 3])
  expect(usePlayerStore.getState().sourcePlaylistId).toBe(8)
  expect(h.playlist.mock.calls[1]).toEqual([8, { sort: 'title', order: 'desc' }, { offset: 2, limit: 100 }])
  h.playlist.mockResolvedValueOnce({ songs: [], total: 0 })
  expect(await call('playPlaylistById', { playlistId: 9 })).toEqual({ ok: true, data: 0 })
  h.playlist.mockRejectedValueOnce(new Error('offline'))
  expect(await call('playPlaylistById', { playlistId: 9 })).toEqual({ ok: true, data: -1 })
  expect(ids()).toEqual([1, 2, 3])
})

test('state subscriptions detect volume, source and same-length queue edits, ignoring position ticks', () => {
  const s = usePlayerStore.getState()
  expect(pluginPlayerStateChanged({ ...s, volume: 44 }, s)).toBe(true)
  expect(pluginPlayerStateChanged({ ...s, playlist: [...s.playlist] }, s)).toBe(true)
  expect(pluginPlayerStateChanged({ ...s, sourcePlaylistId: 3 }, s)).toBe(true)
  expect(pluginPlayerStateChanged({ ...s, duration: 12 }, s)).toBe(true)
  expect(pluginPlayerStateChanged({ ...s, currentTime: 1000 }, s)).toBe(false)
})

test('favorite, cookies, host info, null params and explicit errors share one result envelope', async () => {
  expect(await handlePluginHostCall({ ns: 'host', method: 'getInfo', params: null as never }, ctx))
    .toMatchObject({ ok: true, data: { platform: 'android', version: 'dev' } })
  await handlePluginHostCall({ ns: 'favorite', method: 'refresh', params: { songId: 2, isFavorited: false } }, ctx)
  expect(h.favorite).toHaveBeenCalledWith(2, false)
  await handlePluginHostCall({ ns: 'favorite', method: 'refresh' }, ctx)
  expect(h.favorite).toHaveBeenLastCalledWith(undefined, undefined)
  const provider = vi.fn(async () => ({ session: 'a=b' }))
  expect(await handlePluginHostCall({ ns: 'cookies', method: 'get', params: { origin: 'https://example.com' } }, { ...ctx, cookieProvider: provider }))
    .toEqual({ ok: true, data: { session: 'a=b' } })
  expect(await handlePluginHostCall({ ns: 'cookies', method: 'get' }, ctx)).toMatchObject({ ok: false, error: expect.stringContaining('not available') })
  expect(await handlePluginHostCall({ ns: 'cookies', method: 'get', params: { origin: 'invalid' } }, { ...ctx, cookieProvider: provider })).toMatchObject({ ok: false })
  expect(provider).toHaveBeenCalledTimes(1)
  for (const method of ['addToQueue', 'insertToQueue', 'removeFromQueue', 'reorderQueue', 'clearQueue']) {
    expect(await call(method, { index: NaN, oldIndex: NaN, id: 404 })).toMatchObject({ ok: method === 'addToQueue' || method === 'clearQueue' })
  }
  expect(await call('play', { id: 404 })).toMatchObject({ ok: false, error: 'song not found' })
  expect(await call('seek', { seconds: '1' })).toMatchObject({ ok: false })
  expect(await call('missing')).toMatchObject({ ok: false, error: expect.stringContaining('unknown player') })
  expect(await handlePluginHostCall({ ns: 'missing' }, ctx)).toMatchObject({ ok: false })
})

test('spatial presets use the same session as EQ and a failed update preserves the last profile', async () => {
  let mask = 7
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'spatial', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({ supported: {
      reverb: { presets: ['room', 'hall'] },
      stereoWidth: { presets: ['subtle', 'wide'] },
    } })
    const { playbackId } = data as { playbackId: string }
    const effects = {
      equalizer: { preset: 'vocal' }, reverb: { preset: 'hall' }, stereoWidth: { preset: 'wide' },
    }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.gains).toHaveLength(10)
    expect(profile.spatial.taps).toHaveLength(12)
    expect(profile.spatial.side).toBe(1.25)
    expect(await ownedCall('applyAudioEffects', { playbackId, effects: { reverb: { preset: 'invalid' } } }))
      .toMatchObject({ ok: false })
    write.mockImplementationOnce((_, reply) => reply(false))
    expect(await ownedCall('applyAudioEffects', { playbackId, effects: { reverb: { preset: 'room' } } }))
      .toMatchObject({ ok: false })
    await ownedCall('play', { id: 2 })
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { playbackId, applied: effects } })
    mask = 3
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
    expect(write).toHaveBeenCalledTimes(2)
    expect(await ownedCall('clearAudioEffects', { playbackId })).toEqual({ ok: true, data: null })
    expect(write.mock.calls.at(-1)?.[0]).toBe('')
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('numeric tuning and the bass/clarity/protection/output modules reach the native profile', async () => {
  let mask = 1 | 8 | 2 | 4 | 16 | 32 | 64 | 128 | 256 | 512 | 1024 | 2048 | 4096
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (value: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'numeric', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({
      supported: {
        reverb: { presets: ['room', 'hall'], numeric: true },
        bass: { gainDb: [0, 12], preventClip: true },
        clarity: { amountDb: [0, 8], airDb: [0, 6], deEss: [0, 1] },
        protection: { strength: [0, 1] },
        output: { gainDb: [-12, 12], limiterThresholdDb: [-12, 0] },
      },
    })
    const { playbackId } = data as { playbackId: string }
    const effects = {
      equalizer: { preset: 'pop' },
      stereoWidth: { width: 1.3, focus: 0.4 },
      dynamics: {
        thresholdDb: -20, ratio: 3, attackMs: 10, releaseMs: 180,
        makeupDb: 1, kneeDb: 6, autoMakeup: true,
      },
      bass: { gainDb: 6, crossoverHz: 110, harmonic: 0.4, speakerSize: 0.6, preventClip: true },
      clarity: { amountDb: 3, airDb: 2, deEss: 0.5 },
      protection: { strength: 0.4 },
      output: { gainDb: 1, limiterThresholdDb: -2 },
    }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.spatial.side).toBe(1.3)
    expect(profile.spatial.midGain).toBeCloseTo(1 + 0.35 * 0.4)
    expect(profile.spatial.dynamics).toMatchObject({ kneeDb: 6, autoMakeup: true })
    expect(profile.spatial.bass).toEqual(effects.bass)
    expect(profile.spatial.clarity).toEqual(effects.clarity)
    expect(profile.spatial.protection).toEqual(effects.protection)
    expect(profile.spatial.output).toEqual(effects.output)

    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { bass: { ...effects.bass, gainDb: 99 } },
    })).toMatchObject({ ok: false })
    // A host without the numeric-tuning bit must reject numeric overrides.
    mask &= ~4096
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { stereoWidth: { width: 1.3 } },
    })).toMatchObject({ ok: false })
    mask = 0
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { bass: effects.bass },
    })).toMatchObject({ ok: false })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('loudness levelling and the global mix bit gate their profile fields', async () => {
  let mask = 1 | 8 | 2 | 4 | 16 | 32 | 64 | 128 | 256 | 512 | 1024 | 2048 | 4096 | 8192 | 16384 | 32768 | 65536
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (value: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'loudness-mix', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({
      supported: {
        loudness: { targetDb: [-30, -12], rangeDb: [0, 12], speed: [0, 1] },
        mix: { min: 0, max: 1, default: 1 },
      },
    })
    const { playbackId } = data as { playbackId: string }
    const effects = {
      loudness: { targetDb: -20, rangeDb: 8, speed: 0.5 },
      mix: 0.6,
    }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.spatial.loudness).toEqual(effects.loudness)
    expect(profile.spatial.mix).toBe(0.6)

    // Invalid values are rejected before reaching native.
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { mix: 1.5 },
    })).toMatchObject({ ok: false })
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { loudness: { targetDb: -50, rangeDb: 6, speed: 0.5 } },
    })).toMatchObject({ ok: false })

    // Dropping the capability bits makes the host refuse them again.
    mask &= ~65536
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { mix: 0.6 },
    })).toMatchObject({ ok: false })
    mask &= ~32768
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { loudness: effects.loudness },
    })).toMatchObject({ ok: false })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('convolution reverb and HRTF capability bits gate their profile fields', async () => {
  let mask = 1 | 8 | 2 | 4 | 16 | 32 | 64 | 128 | 256 | 512 | 1024 | 2048 | 4096 | 8192 | 16384
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (value: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'conv-hrtf', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({
      supported: {
        reverb: { presets: ['room', 'hall'], numeric: true, ir: true },
        hrtf: { strength: [0, 1], azimuthDeg: [-90, 90], elevationDeg: [-45, 45] },
      },
    })
    const { playbackId } = data as { playbackId: string }
    const effects = {
      reverb: { size: 0.6, level: 0.5, decay: 1.8, damping: 0.45, preDelayMs: 15 },
      hrtf: { strength: 0.5, azimuthDeg: 10, elevationDeg: 5 },
    }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.spatial.taps).toHaveLength(0)
    expect(profile.spatial.convolution).toMatchObject({ decaySec: 1.8, damping: 0.45, preDelayMs: 15 })
    expect(profile.spatial.convolution.wetGain).toBeGreaterThan(0)
    expect(profile.spatial.hrtf).toEqual(effects.hrtf)

    // Plain numeric reverb still works without the IR bit.
    mask &= ~8192
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { reverb: { size: 0.4, level: 0.5 } },
    })).toMatchObject({ ok: true })
    // Convolution fields must be rejected when the host has no IR bit.
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { reverb: effects.reverb },
    })).toMatchObject({ ok: false })
    mask = 0
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { hrtf: effects.hrtf },
    })).toMatchObject({ ok: false })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('a foreground plugin borrows the host playback to add effects without starting its own queue', async () => {
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'effect-only', isPluginActive: () => true,
    })
  try {
    // Host starts ordinary playback — no pluginOwner, so no plugin session exists.
    await call('setQueue', { ids: [1, 2] })
    expect(usePlayerStore.getState().currentSong?.id).toBe(1)
    expect(usePlayerStore.getState().isPlaying).toBe(true)
    await call('pause')
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { playbackId: null } })
    await call('play')

    // With no session of its own, an active effect-only plugin still gets a
    // playbackId by borrowing the host's current playback.
    const { data } = await ownedCall('getAudioEffects')
    const { playbackId } = data as { playbackId: string | null }
    expect(playbackId).toBeTruthy()
    const effects = { reverb: { preset: 'hall' }, stereoWidth: { preset: 'wide' } }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    expect(JSON.parse(write.mock.calls.at(-1)![0]).spatial).toBeTruthy()
    await call('next')
    await call('pause')
    expect(usePlayerStore.getState().currentSong?.id).toBe(2)
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { playbackId, applied: effects } })
    await call('play')

    // Clearing restores the host's audio without stopping playback.
    expect(await ownedCall('clearAudioEffects', { playbackId })).toEqual({ ok: true, data: null })
    expect(write.mock.calls.at(-1)?.[0]).toBe('')
    expect(usePlayerStore.getState().currentSong?.id).toBe(2)

    // A different plugin cannot write to the borrowed session (owner-bound).
    const other = handlePluginHostCall(
      { ns: 'player', method: 'getAudioEffects' },
      { ...ctx, pluginEntryPath: 'other-plugin', isPluginActive: () => true },
    )
    const otherId = ((await other).data as { playbackId: string | null }).playbackId
    expect(otherId).toBeNull()
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('an inactive plugin cannot borrow the host playback', async () => {
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: vi.fn((_: string, reply: (ok: boolean) => void) => reply(true)),
  } })
  const inactiveCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'bg-plugin', isPluginActive: () => false,
    })
  try {
    await call('setQueue', { ids: [1] })
    const { data } = await inactiveCall('getAudioEffects')
    expect((data as { playbackId: string | null }).playbackId).toBeNull()
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('spatial effects keep loudness with the EQ that stays active', async () => {
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: write,
  } })
  const originalEq = useEqStore.getState()
  const call = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'headroom', isPluginActive: () => true,
    })
  try {
    await call('setQueue', { ids: [1] })
    const { data } = await call('getAudioEffects')
    const { playbackId } = data as { playbackId: string }
    const spatial = { reverb: { preset: 'room' }, stereoWidth: { preset: 'wide' } }
    const apply = async (effects: Record<string, unknown>) => {
      expect(await call('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: true })
      return JSON.parse(write.mock.calls.at(-1)![0])
    }
    useEqStore.setState({ enabled: false })
    const withoutEQ = await apply(spatial)
    const bassEQ = await apply({ ...spatial, equalizer: { preset: 'bassBoost' } })
    // Headroom follows the EQ's actual composite loudness, not the sum of all
    // positive bands, so a bass boost no longer collapses the dry signal.
    expect(bassEQ.spatial.dry).toBeGreaterThan(withoutEQ.spatial.dry * 0.9)
    useEqStore.setState({ enabled: true, bands: bassEQ.gains })
    expect(await apply(spatial)).toMatchObject({ gains: null, spatial: bassEQ.spatial })
    expect(await apply({ ...spatial, equalizer: { preset: 'flat' } }))
      .toMatchObject({ spatial: withoutEQ.spatial })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    useEqStore.setState(originalEq)
    vi.unstubAllGlobals()
  }
})

test('clear retries restoration after an unacknowledged first effect write', async () => {
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: write,
  } })
  const call = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'lost-reply', isPluginActive: () => true,
    })
  try {
    await call('setQueue', { ids: [1] })
    const { data } = await call('getAudioEffects')
    const { playbackId } = data as { playbackId: string }
    write
      .mockImplementationOnce(() => { throw new Error('bridge disconnected after dispatch') })
      .mockImplementationOnce((_, reply) => reply(false))
    expect(await call('applyAudioEffects', {
      playbackId, effects: { reverb: { preset: 'room' } },
    })).toMatchObject({ ok: false })
    expect(await call('clearAudioEffects', { playbackId })).toEqual({ ok: true, data: null })
    expect(write).toHaveBeenCalledTimes(3)
    expect(write.mock.calls[2][0]).toBe('')
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('Android effects follow the owning plugin queue, clear without stopping, and reject stale writes', async () => {
  const setPluginEqualizer = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginEqualizerAvailable: (reply: (available: boolean) => void) => reply(true),
    setPluginEqualizer,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>, owner = 'effects') =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: owner, isPluginActive: () => true,
    })
  try {
    expect(await ownedCall('getAudioEffects')).toMatchObject({
      ok: true, data: { playbackId: null, supported: { equalizer: { presets: expect.arrayContaining(['vocal']) } } },
    })
    await ownedCall('setQueue', { ids: [1, 2] })
    const query = await ownedCall('getAudioEffects')
    const { playbackId } = query.data as { playbackId: string }
    expect(playbackId).toEqual(expect.any(String))

    const effects = { equalizer: { preset: 'vocal' } }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects }, 'other')).toMatchObject({ ok: false })
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { ...effects, reverb: { preset: 'hall' } },
    })).toMatchObject({ ok: false })
    expect(setPluginEqualizer).not.toHaveBeenCalled()

    const originalHasOwn = Object.hasOwn
    let applyResult
    try {
      // Lynx Android's JS runtime does not implement the Node host's Object.hasOwn.
      Reflect.deleteProperty(Object, 'hasOwn')
      applyResult = await ownedCall('applyAudioEffects', { playbackId, effects })
    } finally {
      Object.defineProperty(Object, 'hasOwn', {
        value: originalHasOwn, writable: true, configurable: true,
      })
    }
    expect(applyResult).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(setPluginEqualizer.mock.calls[0][0])
    expect(profile.frequencies).toHaveLength(10)
    expect(profile.gains).toContain(4)
    await ownedCall('play', { id: 2 })
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { playbackId, applied: effects } })

    expect(await ownedCall('clearAudioEffects', { playbackId })).toEqual({ ok: true, data: null })
    expect(await ownedCall('clearAudioEffects', { playbackId })).toEqual({ ok: true, data: null })
    expect(usePlayerStore.getState().isPlaying).toBe(true)
    await ownedCall('applyAudioEffects', { playbackId, effects })
    await usePlayerStore.getState().playSong(song(3))
    expect(setPluginEqualizer.mock.calls.at(-1)?.[0]).toBe('')
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
    // The old playbackId is stale, but the host is still playing — an active
    // effect plugin may borrow a fresh session for the new song.
    const afterReselect = await ownedCall('getAudioEffects')
    expect((afterReselect.data as { playbackId: string | null }).playbackId).toEqual(expect.any(String))
    expect((afterReselect.data as { applied: unknown }).applied).toBeNull()
    await ownedCall('play', { id: 1 })
    await ownedCall('setPlayMode', { mode: 'singlePlay' })
    usePlayerStore.getState()._onCompleted()
    expect(usePlayerStore.getState().currentSong?.id).toBe(1)
    expect(usePlayerStore.getState().isPlaying).toBe(false)
    expect((await ownedCall('getAudioEffects')).data).toMatchObject({
      applied: null,
      playbackId: null,
    })
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the external URL call waits for the OS handoff and reports unsupported and invalid URLs', async () => {
  const url = 'https://example.com/search?q=MV'
  let complete!: () => void
  const open = vi.fn(() => new Promise<void>((resolve) => { complete = resolve }))
  const request = (value: string) => ({ ns: 'plugin', method: 'openUrl', params: { url: value } })
  const android = { ...ctx, confirmedPluginOpenUrl: open, isPluginActive: () => true }
  expect(await handlePluginHostCall(request('https:///bad'), android)).toMatchObject({ ok: false })
  expect(await handlePluginHostCall(request('file:///video.mp4'), android)).toMatchObject({ ok: false })
  expect(await handlePluginHostCall(request(url), ctx)).toMatchObject({ ok: false })
  expect(open).not.toHaveBeenCalled()

  const settled = vi.fn()
  const result = handlePluginHostCall(request(url), android).then(settled)
  expect(open).toHaveBeenCalledWith(url)
  expect(settled).not.toHaveBeenCalled()
  complete()
  await result
  expect(settled).toHaveBeenCalledWith({ ok: true, data: null })

  open.mockRejectedValueOnce(new Error('could not open external URL'))
  expect(await handlePluginHostCall(request(url), android))
    .toEqual({ ok: false, error: 'could not open external URL' })
})

test('file save is scoped to the active supported plugin and returns the picker result', async () => {
  const savePluginFile = vi.fn(async () => false)
  const android = { ...ctx, savePluginFile, isPluginActive: () => true }
  const request = (filename: string, base64 = 'AP+AKg==') => ({
    ns: 'plugin', method: 'saveFile', params: { filename, base64 },
  })
  const info = { ns: 'host', method: 'getInfo' }
  expect((await handlePluginHostCall(info, android)).data).toMatchObject({
    capabilities: expect.arrayContaining(['plugin.saveFile']),
  })
  expect((await handlePluginHostCall(info, ctx)).data).toMatchObject({ capabilities: ['player'] })
  expect(await handlePluginHostCall(request('cover.png'), ctx)).toMatchObject({ ok: false })
  expect(await handlePluginHostCall(request('cover.png'), { ...android, isPluginActive: () => false }))
    .toMatchObject({ ok: false })
  expect(await handlePluginHostCall(request('../cover.png'), android)).toMatchObject({ ok: false })
  expect(await handlePluginHostCall(request('cover.png', 'bad!'), android)).toMatchObject({ ok: false })
  expect(savePluginFile).not.toHaveBeenCalled()
  expect(await handlePluginHostCall(request('封面.png'), android)).toEqual({ ok: true, data: false })
  expect(savePluginFile).toHaveBeenCalledWith('AP+AKg==', '封面.png')
  savePluginFile.mockResolvedValueOnce(true)
  expect(await handlePluginHostCall(request('封面.png'), android)).toEqual({ ok: true, data: true })
})

test('clipboard capability and text are scoped to the active HTML WebView', async () => {
  const read = { ns: 'plugin', method: 'readClipboard' }
  const info = { ns: 'host', method: 'getInfo' }
  let active = false
  const readPluginClipboard = vi.fn<() => Promise<string | null>>(async () => 'https://example.com/share')
  const mobileWebView = { ...ctx, readPluginClipboard, isPluginActive: () => active }
  expect((await handlePluginHostCall(info, ctx)).data).toMatchObject({ capabilities: ['player'] })
  expect(await handlePluginHostCall(read, ctx)).toEqual({ ok: true, data: null })
  expect((await handlePluginHostCall(info, mobileWebView)).data).toMatchObject({
    capabilities: ['player', 'plugin.readClipboard'],
  })
  expect(await handlePluginHostCall(read, mobileWebView)).toEqual({ ok: true, data: null })
  expect(readPluginClipboard).not.toHaveBeenCalled()
  active = true
  expect(await handlePluginHostCall(read, mobileWebView)).toEqual({ ok: true, data: 'https://example.com/share' })
  readPluginClipboard.mockResolvedValueOnce(null)
  expect(await handlePluginHostCall(read, mobileWebView)).toEqual({ ok: true, data: null })
  readPluginClipboard.mockImplementationOnce(async () => {
    active = false
    return 'stale clipboard text'
  })
  expect(await handlePluginHostCall(read, mobileWebView)).toEqual({ ok: true, data: null })
})

test('native Lynx frames use URL saves and advertise the capability', async () => {
  const savePluginFileFromUrl = vi.fn(async () => true)
  const native = { ...ctx, savePluginFileFromUrl, isPluginActive: () => true }
  const request = { ns: 'plugin', method: 'saveFile', params: { url: './api/cover', filename: '封面.png' } }
  expect((await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, native)).data).toMatchObject({
    capabilities: expect.arrayContaining(['plugin.saveFile']),
  })
  expect(await handlePluginHostCall(request, native)).toEqual({ ok: true, data: true })
  expect(savePluginFileFromUrl).toHaveBeenCalledWith('./api/cover', '封面.png')
  expect(await handlePluginHostCall({ ...request, params: { filename: 'cover.png', base64: '' } }, native))
    .toMatchObject({ ok: false, error: 'invalid download URL' })
})

test('fullscreen waits for the correlated plugin receipt and preserves the current video position', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  vi.stubGlobal('NativeModules', { SongloftVideo: {} })
  const video = parseSong({
    id: 5, type: 'remote', title: 'MV', is_video: true, format: 'mp4', duration: 60,
    url: '/api/v1/songs/5/play',
  })
  const open = vi.fn(async () => {})
  const resolveSongs = vi.fn(async () => [video])
  const android = {
    ...ctx, pluginEntryPath: 'mv', isPluginActive: () => true, resolveSongs,
    preparePluginVideo: () => ({ isCurrent: () => true, open }),
  }
  const request = { ns: 'player', method: 'openVideo', params: { id: 5, __songloftReplyAck: true } }
  try {
    const store = usePlayerStore.getState()
    await store.playSong(video)
    await store.seek(12300)
    const reply = await handlePluginHostCall(request, android)
    const gate = createPluginReplyGate()
    expect(gate.stage('open-1', reply)).toEqual({ ok: true, data: null, acknowledge: true })
    gate.confirm('open-unknown')
    await Promise.resolve()
    expect(open).not.toHaveBeenCalled()
    gate.confirm('open-1')
    gate.confirm('open-1')
    await Promise.resolve()
    expect(open).toHaveBeenCalledExactlyOnceWith()
    expect(usePlayerStore.getState().currentTime).toBe(12300)

    const obsolete = await handlePluginHostCall(request, {
      ...android, preparePluginVideo: () => ({ isCurrent: () => true, open }),
    })
    gate.stage('open-2', obsolete)
    gate.clear()
    gate.confirm('open-2')
    await Promise.resolve()
    expect(open).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('plugin playback UI opens after the reply, stays on the same queue and rejects an inactive page', async () => {
  let active = true
  const openPlayer = vi.fn(async () => {})
  const host = {
    ...ctx,
    pluginEntryPath: 'music',
    isPluginActive: () => active,
    preparePluginPlayerUi: () => ({ isCurrent: () => active, openPlayer }),
  }
  const invoke = (method: string) => handlePluginHostCall({ ns: 'player', method }, host)
  const gate = createPluginReplyGate()
  expect(await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, host))
    .toMatchObject({ data: { capabilities: expect.arrayContaining([
      'player', 'player.playerBar', 'player.openPlayer', 'player.openQueue',
    ]) } })
  expect(await invoke('openPlayer')).toMatchObject({ ok: false, error: 'no current song' })

  await call('setQueue', { ids: [1, 2] })
  gate.stage('queue', await invoke('openQueue'))
  expect(usePlayerStore.getState().showPlaylistDrawer).toBe(false)
  gate.confirm('queue')
  await Promise.resolve()
  expect(usePlayerStore.getState().showPlaylistDrawer).toBe(true)
  await (await invoke('openQueue')).afterReply?.()
  expect(usePlayerStore.getState().showPlaylistDrawer).toBe(true)
  expect(ids()).toEqual([1, 2])

  const reply = await invoke('openPlayer')
  expect(openPlayer).not.toHaveBeenCalled()
  await reply.afterReply?.()
  expect(openPlayer).toHaveBeenCalledOnce()
  active = false
  await reply.afterReply?.()
  expect(openPlayer).toHaveBeenCalledOnce()
  expect(await invoke('openQueue')).toMatchObject({ ok: false })
})

test('plugin can apply a custom 10-band EQ curve through the native gains channel', async () => {
  let mask = 9 // equalizer + custom bands
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (m: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'custom-eq', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({ supported: { equalizer: {
      presets: expect.arrayContaining(['vocal']),
      bands: { count: 10, min: -12, max: 12 },
    } } })
    const { playbackId } = data as { playbackId: string }
    const curve = [1, -1, 0.5, 2.5, 3, 2, 0, 0, 0, 0]
    const effects = { equalizer: { bands: curve } }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.gains).toEqual(curve)
    expect(profile.spatial).toBe(null)
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { applied: effects } })

    // out-of-range band and wrong length must be rejected before reaching native
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { equalizer: { bands: [...curve.slice(0, 9), 99] } },
    })).toMatchObject({ ok: false })
    expect(await ownedCall('applyAudioEffects', {
      playbackId, effects: { equalizer: { bands: curve.slice(0, 9) } },
    })).toMatchObject({ ok: false })
    expect(write).toHaveBeenCalledTimes(1)

    // capability can be withheld at runtime; a downgrade from custom bands
    // to presets must also disappear from the acknowledgement.
    mask = 1
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { applied: null } })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('plugin can apply time-varying stereo rotation and it is rejected without the capability', async () => {
  let mask = 23 // equalizer(1) + reverb(2) + width(4) + rotation(16)
  let appliedMask: number | undefined
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (supported: number, applied?: number) => void) => reply(mask, appliedMask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'rotation', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({ supported: { rotation: { rate: [0.05, 2], depth: [0, 1] } } })
    const { playbackId } = data as { playbackId: string }
    const effects = { rotation: { rateHz: 0.16, depth: 0.9 } }
    // The query and write can straddle a stereo -> mono change; the write must
    // re-check the capability instead of trusting the earlier `supported`.
    mask = 7
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
    mask = 23
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.spatial.rotation).toEqual({ rateHz: 0.16, depth: 0.9 })

    // invalid rotation configs must be rejected locally
    for (const bad of [
      { rateHz: 0, depth: 0.9 }, { rateHz: 3, depth: 0.5 },
      { rateHz: 0.16, depth: -0.1 }, { rateHz: 0.16, depth: 2 },
      { rateHz: '0.16', depth: 0.9 },
      { rateHz: 1, depth: 0.5, phase: 42 },
    ]) {
      expect(await ownedCall('applyAudioEffects', { playbackId, effects: { rotation: bad } }))
        .toMatchObject({ ok: false })
    }
    expect(write).toHaveBeenCalledTimes(1)

    // Desktop can still support rotation after a failed filter restore.
    appliedMask = 7
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: {
      supported: { rotation: { rate: [0.05, 2], depth: [0, 1] } }, applied: null,
    } })
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    appliedMask = 23
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { applied: effects } })

    mask = 7
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
    // Unsupported effects are hidden from readback even while retained internally.
    expect(await ownedCall('getAudioEffects')).toMatchObject({ data: { applied: null } })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('plugin can apply dynamics, texture and virtual surround as one native profile', async () => {
  let mask = 255
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (m: number) => void) => reply(mask),
    setPluginAudioEffects: write,
  } })
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'full-dsp', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    expect(data).toMatchObject({ supported: {
      dynamics: { presets: ['light', 'medium', 'heavy'] },
      texture: { presets: ['vinyl', 'tube', 'tape'] },
      surround: { presets: ['virtual51', 'cinema'] },
    } })
    const { playbackId } = data as { playbackId: string }
    const effects = {
      dynamics: { preset: 'medium' },
      texture: { preset: 'vinyl' },
      surround: { preset: 'virtual51' },
    }
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toEqual({ ok: true, data: effects })
    const profile = JSON.parse(write.mock.calls[0][0])
    expect(profile.spatial.dynamics).toMatchObject({ thresholdDb: -18, ratio: 4 })
    expect(profile.spatial.texture).toMatchObject({ drive: 1.1, noise: 0.012 })
    expect(profile.spatial.surround).toMatchObject({ delayMs: 12, rearGain: 0.18 })

    for (const bad of [
      { dynamics: { preset: 'extreme' } },
      { texture: { preset: 'cassette' } },
      { surround: { preset: 'surround71' } },
    ]) {
      expect(await ownedCall('applyAudioEffects', { playbackId, effects: bad }))
        .toMatchObject({ ok: false })
    }
    expect(write).toHaveBeenCalledTimes(1)

    mask = 7
    expect(await ownedCall('applyAudioEffects', { playbackId, effects })).toMatchObject({ ok: false })
  } finally {
    usePlayerStore.getState().clearPlaylist()
    vi.unstubAllGlobals()
  }
})

test('a plugin can own the Bluetooth car lyric title and only its owner can clear it', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  const audio = getAudio()
  const write = vi.fn().mockResolvedValue(undefined)
  audio.notificationLyricWriter = write
  const owned = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'car-lyrics', isPluginActive: () => true,
    })
  const other = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'another-plugin', isPluginActive: () => true,
    })
  const inactive = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'car-lyrics', isPluginActive: () => false,
    })
  try {
    await endPluginNotificationLyric()
    write.mockClear()
    expect(await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, ctx))
      .toMatchObject({ data: { capabilities: expect.arrayContaining(['player.notificationLyric']) } })
    expect(await owned('getNotificationLyric'))
      .toMatchObject({ data: { available: true, active: false, line: null } })

    expect(await owned('setNotificationLyric', { line: '  from plugin  ', inTitle: false }))
      .toEqual({ ok: true, data: { line: 'from plugin', inTitle: false } })
    expect(write).toHaveBeenLastCalledWith('from plugin', false)
    expect(await owned('getNotificationLyric'))
      .toMatchObject({ data: { active: true, line: 'from plugin', inTitle: false } })

    expect(await other('getNotificationLyric'))
      .toMatchObject({ data: { active: false, line: null } })
    expect(await other('setNotificationLyric', { line: 'hijack' }))
      .toMatchObject({ ok: false, error: expect.stringContaining('another plugin') })
    expect(await inactive('setNotificationLyric', { line: 'stale' }))
      .toMatchObject({ ok: false })
    expect(await inactive('getNotificationLyric'))
      .toMatchObject({ data: { active: false, line: null } })
    expect(await inactive('clearNotificationLyric')).toMatchObject({ ok: false })
    expect(write).toHaveBeenCalledTimes(1)

    write.mockRejectedValueOnce(new Error('lyric bridge refused restore'))
    expect(await owned('clearNotificationLyric')).toMatchObject({ ok: false, error: 'lyric bridge refused restore' })
    expect(await owned('getNotificationLyric')).toMatchObject({ data: { active: true, line: 'from plugin' } })
    expect(await owned('clearNotificationLyric')).toEqual({ ok: true, data: { cleared: true } })
    expect(write).toHaveBeenLastCalledWith(null, true)
    expect(await owned('getNotificationLyric')).toMatchObject({ data: { active: false, line: null } })
  } finally {
    await endPluginNotificationLyric()
    delete audio.notificationLyricWriter
    vi.unstubAllGlobals()
  }
})

test.each([true, false])('legacy lyric selector present=%s still lacks car title capability', async (legacy) => {
  vi.stubGlobal('SystemInfo', { platform: 'iOS' })
  const original = getAudio()
  const legacyWrite = vi.fn()
  const native = legacy ? { updateNotificationLyric: legacyWrite } : {}
  setAudioForTests(new NativeSongloftAudio(native as unknown as SongloftAudioNativeModule, null))
  const caller = { ...ctx, platform: 'ios', pluginEntryPath: 'car', isPluginActive: () => true }
  try {
    const info = await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, caller)
    expect(info.data).not.toMatchObject({ capabilities: expect.arrayContaining(['player.notificationLyric']) })
    const write = await handlePluginHostCall({ ns: 'player', method: 'setNotificationLyric', params: { line: 'line' } }, caller)
    expect(write).toMatchObject({ ok: false, error: 'notification lyrics are unavailable' })
    expect(await handlePluginHostCall({ ns: 'player', method: 'getNotificationLyric' }, caller))
      .toMatchObject({ data: { available: false, active: false } })
    expect(legacyWrite).not.toHaveBeenCalled()
  } finally {
    await endPluginNotificationLyric()
    setAudioForTests(original)
    vi.unstubAllGlobals()
  }
})

test('a persistent effect is registered for startup only after a successful apply, and cleared on clear', async () => {
  const { getStartupTasks, resetStartupTasksForTests, hydrateStartupTasks } =
    await import('../../player/store/plugin-startup-tasks.js')
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: write,
  } })
  resetStartupTasksForTests()
  void hydrateStartupTasks()
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'persistent-fx', isPluginActive: () => true,
    })
  try {
    // Hosts that carry the effect adapter advertise the startup capability so
    // plugins can show the opt-in switch only where it actually works.
    expect(await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, {
      ...ctx, pluginEntryPath: 'persistent-fx', isPluginActive: () => true,
    })).toMatchObject({ data: { capabilities: expect.arrayContaining(['player.audioEffectsStartup']) } })
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    const { playbackId } = data as { playbackId: string }
    const effects = { reverb: { preset: 'hall' } }

    // Without the flag nothing is remembered.
    await ownedCall('applyAudioEffects', { playbackId, effects })
    expect(getStartupTasks()).toEqual([])

    // A failed native write must never be remembered.
    write.mockImplementationOnce((_, reply) => reply(false))
    await ownedCall('applyAudioEffects', { playbackId, effects, persistent: true })
    expect(getStartupTasks()).toEqual([])

    await ownedCall('applyAudioEffects', { playbackId, effects, persistent: true })
    expect(getStartupTasks()).toMatchObject([{
      owner: 'persistent-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } },
    }])

    // An explicit false (the plugin's switch turned off) drops the task.
    await ownedCall('applyAudioEffects', { playbackId, effects, persistent: false })
    expect(getStartupTasks()).toEqual([])

    await ownedCall('applyAudioEffects', { playbackId, effects, persistent: true })
    expect(getStartupTasks()).toHaveLength(1)
    await ownedCall('clearAudioEffects', { playbackId, persistent: true })
    expect(getStartupTasks()).toEqual([])
  } finally {
    usePlayerStore.getState().clearPlaylist()
    resetStartupTasksForTests()
    vi.unstubAllGlobals()
  }
})

test('turning the switch off with no live playback still cancels the startup task', async () => {
  const { getStartupTasks, resetStartupTasksForTests, hydrateStartupTasks } =
    await import('../../player/store/plugin-startup-tasks.js')
  const { endPluginPlayback } = await import('../../player/store/plugin-audio-effects.js')
  const write = vi.fn((_: string, reply: (ok: boolean) => void) => reply(true))
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: write,
  } })
  resetStartupTasksForTests()
  void hydrateStartupTasks()
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'persistent-fx', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    const { playbackId } = data as { playbackId: string }
    await ownedCall('applyAudioEffects', {
      playbackId, effects: { reverb: { preset: 'hall' } }, persistent: true,
    })
    expect(getStartupTasks()).toHaveLength(1)

    // User leaves the page / playback stops: no live session remains. A native
    // write would now fail, but cancellation must still drop the task.
    endPluginPlayback('persistent-fx')
    const reply = await ownedCall('clearAudioEffects', { playbackId: null, persistent: false })
    expect(reply.ok).toBe(false) // native write rejected without a session
    expect(getStartupTasks()).toEqual([])
  } finally {
    endPluginPlayback()
    usePlayerStore.getState().clearPlaylist()
    resetStartupTasksForTests()
    vi.unstubAllGlobals()
  }
})


test('a slow persistent apply settling after a newer cancel does not resurrect the task', async () => {
  const { getStartupTasks, resetStartupTasksForTests, hydrateStartupTasks } =
    await import('../../player/store/plugin-startup-tasks.js')
  const pending: Array<(ok: boolean) => void> = []
  vi.stubGlobal('NativeModules', { SongloftAudio: {
    getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
    setPluginAudioEffects: (_profile: string, reply: (ok: boolean) => void) => { pending.push(reply) },
  } })
  resetStartupTasksForTests()
  void hydrateStartupTasks()
  const ownedCall = (method: string, params?: Record<string, unknown>) =>
    handlePluginHostCall({ ns: 'player', method, params }, {
      ...ctx, pluginEntryPath: 'persistent-fx', isPluginActive: () => true,
    })
  try {
    await ownedCall('setQueue', { ids: [1, 2] })
    const { data } = await ownedCall('getAudioEffects')
    const { playbackId } = data as { playbackId: string }
    const open = ownedCall('applyAudioEffects', {
      playbackId, effects: { reverb: { preset: 'hall' } }, persistent: true,
    })
    for (let i = 0; i < 20 && pending.length < 1; i++) await Promise.resolve()
    expect(pending).toHaveLength(1)
    const close = ownedCall('applyAudioEffects', {
      playbackId, effects: { reverb: { preset: 'hall' } }, persistent: false,
    })
    pending[0](true)
    for (let i = 0; i < 20 && pending.length < 2; i++) await Promise.resolve()
    expect(pending).toHaveLength(2)
    pending[1](true)
    await Promise.all([open, close])
    expect(getStartupTasks()).toEqual([])
  } finally {
    usePlayerStore.getState().clearPlaylist()
    resetStartupTasksForTests()
    vi.unstubAllGlobals()
  }
})

test('plugin media is negotiated per frame and only active frames can publish', async () => {
  const pluginMedia = vi.fn(async () => {})
  const frame = { ...ctx, pluginMedia, isPluginActive: () => true }
  const info = await handlePluginHostCall({ ns: 'host', method: 'getInfo' }, frame)
  expect(info.data).toMatchObject({ capabilities: expect.arrayContaining(['plugin.nowPlaying']) })
  const request = { ns: 'plugin', method: 'setNowPlaying', params: { title: 'Demo', playing: true } }
  expect((await handlePluginHostCall(request, ctx)).ok).toBe(false)
  expect((await handlePluginHostCall(request, { ...frame, isPluginActive: () => false })).ok).toBe(false)
  expect(pluginMedia).not.toHaveBeenCalled()
  expect((await handlePluginHostCall(request, frame)).ok).toBe(true)
  expect(pluginMedia).toHaveBeenCalledWith(request.params)
  await handlePluginHostCall({ ns: 'plugin', method: 'clearNowPlaying' }, frame)
  expect(pluginMedia).toHaveBeenLastCalledWith(null)
})
