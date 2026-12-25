import { afterEach, describe, expect, test, vi } from 'vitest'

import {
  NATIVE_EVENT,
  NativeSongloftAudio,
  isNativeAudioAvailable,
  mapGlobalEvent,
  type GlobalEventSubscriber,
  type SongloftAudioNativeModule,
} from '../native-audio.js'
import { MockSongloftAudio } from '../mock-audio.js'
import { createNativeAudio, resolveAudio, setAudioForTests } from '../audio-facade.js'
import type { AudioEvent } from '../audio-types.js'

/** A native module test double: every required method is a spy. */
function makeNativeModule(): SongloftAudioNativeModule & Record<string, ReturnType<typeof vi.fn>> {
  return {
    load: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    stop: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    setSpeed: vi.fn(),
    setQueue: vi.fn(),
    next: vi.fn(),
    previous: vi.fn(),
    setRepeatMode: vi.fn(),
    setShuffle: vi.fn(),
    setFavorite: vi.fn(),
    updateNotificationLyric: vi.fn(),
    setEqualizerEnabled: vi.fn(),
    setEqualizerBand: vi.fn(),
    dispose: vi.fn(),
  } as unknown as SongloftAudioNativeModule & Record<string, ReturnType<typeof vi.fn>>
}

/** A GlobalEventEmitter double whose registered listeners we can fire. */
function makeEmitter(): GlobalEventSubscriber & {
  fire(name: string, payload: unknown): void
  count(name: string): number
} {
  const map = new Map<string, Set<(...args: unknown[]) => void>>()
  return {
    addListener(name, listener) {
      let set = map.get(name)
      if (!set) map.set(name, (set = new Set()))
      set.add(listener)
    },
    removeListener(name, listener) {
      map.get(name)?.delete(listener)
    },
    fire(name, payload) {
      for (const l of map.get(name) ?? []) l(payload)
    },
    count(name) {
      return map.get(name)?.size ?? 0
    },
  }
}

afterEach(() => {
  setAudioForTests(null)
  delete (globalThis as { NativeModules?: unknown }).NativeModules
  delete (globalThis as { lynx?: unknown }).lynx
  delete (globalThis as { SystemInfo?: unknown }).SystemInfo
})

describe('isNativeAudioAvailable (probe)', () => {
  test('true only when every required method is present', () => {
    expect(isNativeAudioAvailable(undefined)).toBe(false)
    expect(isNativeAudioAvailable(null)).toBe(false)
    expect(isNativeAudioAvailable({})).toBe(false)
    expect(isNativeAudioAvailable({ SongloftAudio: {} })).toBe(false)
    // Missing one required method (setSpeed) → not usable.
    const partial = makeNativeModule() as unknown as Record<string, unknown>
    delete partial.setSpeed
    expect(isNativeAudioAvailable({ SongloftAudio: partial })).toBe(false)
    expect(isNativeAudioAvailable({ SongloftAudio: makeNativeModule() })).toBe(true)
  })
})

describe('mapGlobalEvent (native → facade decode)', () => {
  test('event names are the exact strings the native module emits', () => {
    expect(NATIVE_EVENT.stateChanged).toBe('SongloftAudio.stateChanged')
    expect(NATIVE_EVENT.progress).toBe('SongloftAudio.progress')
    expect(NATIVE_EVENT.error).toBe('SongloftAudio.error')
    expect(NATIVE_EVENT.remoteCommand).toBe('SongloftAudio.remoteCommand')
  })

  test('decodes stateChanged with a valid state', () => {
    expect(mapGlobalEvent(NATIVE_EVENT.stateChanged, { state: 'playing' })).toEqual({
      type: 'stateChanged',
      state: 'playing',
    })
  })

  test('rejects an unknown / malformed stateChanged', () => {
    expect(mapGlobalEvent(NATIVE_EVENT.stateChanged, { state: 'bogus' })).toBeNull()
    expect(mapGlobalEvent(NATIVE_EVENT.stateChanged, {})).toBeNull()
  })

  test('decodes progress and coerces non-numbers to 0', () => {
    expect(
      mapGlobalEvent(NATIVE_EVENT.progress, {
        positionMs: 1200,
        bufferedMs: 5000,
        durationMs: 180000,
      }),
    ).toEqual({ type: 'progress', positionMs: 1200, bufferedMs: 5000, durationMs: 180000 })
    expect(mapGlobalEvent(NATIVE_EVENT.progress, {})).toEqual({
      type: 'progress',
      positionMs: 0,
      bufferedMs: 0,
      durationMs: 0,
    })
  })

  test('decodes error with fallbacks', () => {
    expect(mapGlobalEvent(NATIVE_EVENT.error, { code: 'IO', message: 'boom' })).toEqual({
      type: 'error',
      code: 'IO',
      message: 'boom',
    })
    expect(mapGlobalEvent(NATIVE_EVENT.error, {})).toEqual({
      type: 'error',
      code: 'error',
      message: 'playback error',
    })
  })

  test('returns null for unrelated events', () => {
    expect(mapGlobalEvent('SomethingElse', { x: 1 })).toBeNull()
  })

  test('decodes a valid remoteCommand and rejects an unknown one', () => {
    for (const command of ['play', 'pause']) {
      expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command })).toEqual({
        type: 'remoteCommand', command,
      })
    }
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'next' })).toEqual({
      type: 'remoteCommand',
      command: 'next',
    })
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'previous' })).toEqual({
      type: 'remoteCommand',
      command: 'previous',
    })
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'toggleFavorite' })).toEqual({
      type: 'remoteCommand',
      command: 'toggleFavorite',
    })
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'stop' })).toEqual({
      type: 'remoteCommand',
      command: 'stop',
    })
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'bogus' })).toBeNull()
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, {})).toBeNull()
  })

  test('decodes only valid system seek targets', () => {
    expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'seek', positionMs: 1234 })).toEqual({
      type: 'remoteCommand', command: 'seek', positionMs: 1234,
    })
    for (const positionMs of [undefined, '1234', NaN, Infinity, -1]) {
      expect(mapGlobalEvent(NATIVE_EVENT.remoteCommand, { command: 'seek', positionMs })).toBeNull()
    }
  })
})

describe('NativeSongloftAudio (delegation + event bridge)', () => {
  test('prefers the new two-argument lyric method without invoking the legacy selector', async () => {
    const native = makeNativeModule()
    const layout = vi.fn()
    native.updateNotificationLyricWithLayout = layout
    const audio = new NativeSongloftAudio(native, null)
    await audio.updateNotificationLyric('歌词')
    await audio.updateNotificationLyric('第二句', false)
    await audio.updateNotificationLyric(null)
    expect(layout.mock.calls).toEqual([
      ['歌词', true], ['第二句', false], [null, true],
    ])
    expect(native.updateNotificationLyric).not.toHaveBeenCalled()
  })

  test('missing or throwing optional lyrics on older shells resolve safely', async () => {
    const native = makeNativeModule()
    delete (native as Partial<SongloftAudioNativeModule>).updateNotificationLyric
    const audio = new NativeSongloftAudio(native, null)
    await expect(audio.updateNotificationLyric('歌词')).resolves.toBeUndefined()
    native.updateNotificationLyric = vi.fn(() => { throw new Error('old shell') })
    await expect(audio.updateNotificationLyric(null)).resolves.toBeUndefined()
  })

  test('the native layout writer propagates bridge errors to plugin callers', async () => {
    const native = makeNativeModule()
    native.updateNotificationLyricWithLayout = vi.fn(() => { throw new Error('lyric bridge failed') })
    const audio = new NativeSongloftAudio(native, null)
    expect(audio.notificationLyricWriter).toBeTypeOf('function')
    await expect(audio.notificationLyricWriter?.('line', true)).rejects.toThrow('lyric bridge failed')
    await expect(audio.updateNotificationLyric('line', true)).resolves.toBeUndefined()
    expect(native.updateNotificationLyric).not.toHaveBeenCalled()
  })

  test('HarmonyOS cannot send DSP operations to its empty EQ methods', async () => {
    ;(globalThis as { SystemInfo?: unknown }).SystemInfo = { platform: 'harmony' }
    const native = makeNativeModule()
    const audio = new NativeSongloftAudio(native, null)
    await audio.setEqualizerEnabled(true)
    await audio.setEqualizerBand(0, 3)
    expect(native.setEqualizerEnabled).not.toHaveBeenCalled()
    expect(native.setEqualizerBand).not.toHaveBeenCalled()
  })

  test('notification lyrics always pass a concrete boolean to the native bridge', async () => {
    const native = makeNativeModule()
    const audio = new NativeSongloftAudio(native, null)
    await audio.updateNotificationLyric('歌词')
    await audio.updateNotificationLyric('歌词', false)
    await audio.updateNotificationLyric(null, true)
    expect(native.updateNotificationLyric).toHaveBeenNthCalledWith(1, '歌词', true)
    expect(native.updateNotificationLyric).toHaveBeenNthCalledWith(2, '歌词', false)
    expect(native.updateNotificationLyric).toHaveBeenNthCalledWith(3, null, true)
  })

  test('methods delegate to the native module', async () => {
    const native = makeNativeModule()
    const audio = new NativeSongloftAudio(native, null)
    await audio.load('http://x/a.m3u8', { hls: true, headers: { A: 'b' } })
    await audio.play()
    await audio.pause()
    await audio.seek(1234)
    await audio.setVolume(0.5)
    await audio.setSpeed(1.5)
    expect(native.load).toHaveBeenCalledWith('http://x/a.m3u8', {
      hls: true,
      headers: { A: 'b' },
    })
    expect(native.play).toHaveBeenCalledTimes(1)
    expect(native.pause).toHaveBeenCalledTimes(1)
    expect(native.seek).toHaveBeenCalledWith(1234)
    expect(native.setVolume).toHaveBeenCalledWith(0.5)
    expect(native.setSpeed).toHaveBeenCalledWith(1.5)
  })

  /**
   * The store's usual call carries only the mock-only `durationMs`, so this is
   * the shape that actually runs on a device. It must still be an **object**:
   * iOS builds its ObjC invocation from the method signature and reports a
   * `LynxError` for every object parameter that arrives nil, so a `null` here
   * would log an engine error on every single track change.
   */
  test('load without native options passes an empty object, never null', async () => {
    const native = makeNativeModule()
    const audio = new NativeSongloftAudio(native, null)
    await audio.load('http://x/a.mp3', { durationMs: 1000 })
    await audio.load('http://x/b.mp3')
    expect(native.load).toHaveBeenNthCalledWith(1, 'http://x/a.mp3', {})
    expect(native.load).toHaveBeenNthCalledWith(2, 'http://x/b.mp3', {})
  })

  test('setFavorite delegates to the native module', async () => {
    const native = makeNativeModule()
    const audio = new NativeSongloftAudio(native, null)
    await audio.setFavorite(true)
    expect(native.setFavorite).toHaveBeenCalledWith(true)
  })

  test('global events re-dispatch to facade listeners', () => {
    const native = makeNativeModule()
    const emitter = makeEmitter()
    const audio = new NativeSongloftAudio(native, emitter)

    const events: AudioEvent[] = []
    audio.on('progress', (e) => events.push(e))
    audio.on('stateChanged', (e) => events.push(e))

    emitter.fire(NATIVE_EVENT.progress, {
      positionMs: 500,
      bufferedMs: 1000,
      durationMs: 10000,
    })
    emitter.fire(NATIVE_EVENT.stateChanged, { state: 'completed' })

    expect(events).toEqual([
      { type: 'progress', positionMs: 500, bufferedMs: 1000, durationMs: 10000 },
      { type: 'stateChanged', state: 'completed' },
    ])
  })

  test('outdated Web samples do not delay the final position or completion', () => {
    const emitter = makeEmitter()
    const slowProgressUpdates = vi.fn()
    const audio = new NativeSongloftAudio({ ...makeNativeModule(), slowProgressUpdates }, emitter)
    const events: string[] = []
    audio.on('progress', (event) => events.push(`progress:${event.positionMs}`))
    audio.on('stateChanged', (event) => events.push(event.state))
    const now = Date.now()

    emitter.fire(NATIVE_EVENT.progress, { positionMs: 1500, sampledAtMs: now - 2000 })
    emitter.fire(NATIVE_EVENT.progress, { positionMs: 2000, sampledAtMs: now - 1800 })
    emitter.fire(NATIVE_EVENT.progress, { positionMs: 3500, sampledAtMs: now })
    emitter.fire(NATIVE_EVENT.progress, { positionMs: 4000 })
    emitter.fire(NATIVE_EVENT.stateChanged, { state: 'completed' })

    expect(events).toEqual(['progress:3500', 'progress:4000', 'completed'])
    expect(slowProgressUpdates).toHaveBeenCalledOnce()
  })

  test('dispose removes global-event listeners and releases native', () => {
    const native = makeNativeModule()
    const emitter = makeEmitter()
    const audio = new NativeSongloftAudio(native, emitter)
    // One listener per native event name is registered up front.
    expect(emitter.count(NATIVE_EVENT.progress)).toBe(1)
    audio.dispose()
    expect(emitter.count(NATIVE_EVENT.progress)).toBe(0)
    expect(native.dispose).toHaveBeenCalledTimes(1)
  })

  test('off removes a facade listener', () => {
    const emitter = makeEmitter()
    const audio = new NativeSongloftAudio(makeNativeModule(), emitter)
    const cb = vi.fn()
    audio.on('progress', cb)
    audio.off('progress', cb)
    emitter.fire(NATIVE_EVENT.progress, { positionMs: 1, bufferedMs: 1, durationMs: 1 })
    expect(cb).not.toHaveBeenCalled()
  })
})

describe('facade selection (native present → native, else mock)', () => {
  test('resolveAudio picks the native binding when the module is complete', () => {
    ;(globalThis as { NativeModules?: unknown }).NativeModules = {
      SongloftAudio: makeNativeModule(),
    }
    ;(globalThis as { lynx?: unknown }).lynx = { getJSModule: () => makeEmitter() }
    const audio = resolveAudio()
    expect(audio).toBeInstanceOf(NativeSongloftAudio)
  })

  test('resolveAudio falls back to the mock when no native module is present', () => {
    const audio = resolveAudio()
    expect(audio).toBeInstanceOf(MockSongloftAudio)
  })

  test('resolveAudio falls back to the mock when the module is incomplete', () => {
    const partial = makeNativeModule() as unknown as Record<string, unknown>
    delete partial.play
    ;(globalThis as { NativeModules?: unknown }).NativeModules = { SongloftAudio: partial }
    expect(resolveAudio()).toBeInstanceOf(MockSongloftAudio)
  })

  test('createNativeAudio throws when no native module is present', () => {
    expect(() => createNativeAudio()).toThrow(/not available/)
  })

  test('native binding works even without a GlobalEventEmitter (controls only)', () => {
    const native = makeNativeModule()
    ;(globalThis as { NativeModules?: unknown }).NativeModules = { SongloftAudio: native }
    // lynx global absent → emitter null; construction must still succeed.
    const audio = resolveAudio()
    expect(audio).toBeInstanceOf(NativeSongloftAudio)
  })
})

describe('cross-fade on track switch', () => {
  function fadeableModule() {
    const native = makeNativeModule()
    const load = vi.fn()
    const setFadeVolume = vi.fn()
    ;(native as Record<string, unknown>).load = load
    ;(native as Record<string, unknown>).setFadeVolume = setFadeVolume
    ;(native as Record<string, unknown>).getSourceLoadVersion =
      (callback: (version: number) => void) => callback(1)
    return { native, load, setFadeVolume, emitter: makeEmitter() }
  }

  test('fades out, loads, then fades in on sourceReady and restores the multiplier', async () => {
    const { native, load, setFadeVolume, emitter } = fadeableModule()
    const audio = new NativeSongloftAudio(native, emitter)
    const loading = audio.load('https://host/next.mp3', { fadeOutMs: 40, fadeInMs: 40 })
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(load).toHaveBeenCalledTimes(1)
    const opts = load.mock.calls[0][1] as { sourceId?: string }
    expect(opts.sourceId).toMatch(/^audio-/)
    const fadeOutCalls = setFadeVolume.mock.calls.map(([value]) => value as number)
    expect(fadeOutCalls.length).toBeGreaterThan(1)
    expect(Math.min(...fadeOutCalls)).toBeLessThan(0.5)

    emitter.fire(NATIVE_EVENT.sourceReady, { sourceId: opts.sourceId, positionMs: 0 })
    await new Promise((resolve) => setTimeout(resolve, 60))
    await loading
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBe(1)
    // The user-facing volume method must never be used as a fade knob.
    expect(native.setVolume).not.toHaveBeenCalled()
    audio.dispose()
  })

  test('play() during an in-flight load is replayed after the new source is handed off', async () => {
    const { native } = fadeableModule()
    const audio = new NativeSongloftAudio(native, makeEmitter())
    const loading = audio.load('https://host/next.mp3', { fadeOutMs: 40, fadeInMs: 40 })
    await audio.play()
    expect(native.play).not.toHaveBeenCalled()
    await loading
    expect(native.play).toHaveBeenCalledTimes(1)
    audio.dispose()
  })

  test('a load without fade options only resets stale multipliers', async () => {
    const { native, setFadeVolume } = fadeableModule()
    const audio = new NativeSongloftAudio(native, makeEmitter())
    await audio.load('https://host/live.m3u8', { hls: true })
    expect(setFadeVolume.mock.calls.every(([value]) => value === 1)).toBe(true)
    audio.dispose()
  })

  test('a thrown load restores the multiplier instead of leaving the player muted', async () => {
    const { native, load, setFadeVolume } = fadeableModule()
    load.mockImplementation(() => { throw new Error('native load failed') })
    const audio = new NativeSongloftAudio(native, makeEmitter())
    await expect(
      audio.load('https://host/broken.mp3', { fadeOutMs: 30, fadeInMs: 30 }),
    ).rejects.toThrow('native load failed')
    const values = setFadeVolume.mock.calls.map(([value]) => value as number)
    expect(Math.min(...values)).toBeLessThan(0.5) // the fade-out really ran
    expect(values.at(-1)).toBe(1)
    audio.dispose()
  })

  test('an error without sourceReady restores the multiplier (no permanent mute)', async () => {
    const { native, load, setFadeVolume, emitter } = fadeableModule()
    const audio = new NativeSongloftAudio(native, emitter)
    const loading = audio.load('https://host/broken.mp3', { fadeOutMs: 30, fadeInMs: 30 })
    await new Promise((resolve) => setTimeout(resolve, 50))
    const opts = load.mock.calls[0][1] as { sourceId?: string }
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBeLessThan(0.5)
    // The web host emits `error` and never `sourceReady` on a media failure.
    emitter.fire(NATIVE_EVENT.error, {
      code: 'MEDIA_ERR', message: 'boom', sourceId: opts.sourceId,
    })
    await loading
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBe(1)
    audio.dispose()
  })

  test('a superseded load settles explicitly and the next track starts normally', async () => {
    const { native, load, setFadeVolume, emitter } = fadeableModule()
    const audio = new NativeSongloftAudio(native, emitter)
    const first = audio.load('https://host/a.mp3', { fadeOutMs: 60, fadeInMs: 60 })
    // Second load lands while the first is still waiting on its fade-out.
    await new Promise((resolve) => setTimeout(resolve, 10))
    const second = audio.load('https://host/b.mp3', { fadeOutMs: 60, fadeInMs: 60 })
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined])
    // The cancelled load must never reach native.load; only b.mp3 is loaded.
    expect(load).toHaveBeenCalledTimes(1)
    expect(load.mock.calls[0][0]).toBe('https://host/b.mp3')
    const optsB = load.mock.calls[0][1] as { sourceId?: string }
    emitter.fire(NATIVE_EVENT.sourceReady, { sourceId: optsB.sourceId, positionMs: 0 })
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBe(1)
    await audio.play()
    expect(native.play).toHaveBeenCalledTimes(1)
    audio.dispose()
  })

  test('stop() settles a pending fade-out load, restores volume, and does not restart', async () => {
    const { native, load, setFadeVolume } = fadeableModule()
    const audio = new NativeSongloftAudio(native, makeEmitter())
    const loading = audio.load('https://host/a.mp3', { fadeOutMs: 80, fadeInMs: 80 })
    await audio.play() // queued behind the in-flight load
    await new Promise((resolve) => setTimeout(resolve, 10))
    await audio.stop()
    await expect(loading).resolves.toBeUndefined()
    expect(load).not.toHaveBeenCalled()
    expect(native.play).not.toHaveBeenCalled()
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBe(1)
    // A later load still works normally.
    await audio.load('https://host/b.mp3', { fadeOutMs: 20, fadeInMs: 20 })
    expect(load).toHaveBeenCalledTimes(1)
    expect(load.mock.calls[0][0]).toBe('https://host/b.mp3')
    audio.dispose()
  })

  test('dispose() settles a pending fade-out load and leaves no dangling timers', async () => {
    const { native, load, setFadeVolume } = fadeableModule()
    const audio = new NativeSongloftAudio(native, makeEmitter())
    const loading = audio.load('https://host/a.mp3', { fadeOutMs: 120, fadeInMs: 120 })
    await new Promise((resolve) => setTimeout(resolve, 10))
    audio.dispose()
    await expect(loading).resolves.toBeUndefined()
    await new Promise((resolve) => setTimeout(resolve, 140))
    expect(load).not.toHaveBeenCalled()
    expect(native.play).not.toHaveBeenCalled()
    expect(setFadeVolume.mock.calls.at(-1)?.[0]).toBe(1)
  })

  test('pause() cancels a queued play from an in-flight load', async () => {
    const { native } = fadeableModule()
    const audio = new NativeSongloftAudio(native, makeEmitter())
    const loading = audio.load('https://host/a.mp3', { fadeOutMs: 30, fadeInMs: 30 })
    await audio.play()
    await audio.pause()
    await loading
    expect(native.play).not.toHaveBeenCalled()
    audio.dispose()
  })
})
