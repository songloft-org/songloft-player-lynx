/**
 * Native SongloftAudio binding.
 *
 * Adapts the Android/iOS native module (`NativeModules.SongloftAudio`, backed by
 * ExoPlayer / AVPlayer — see `docs/archive/migration/lynx_native_modules_spec.md#1-songloftaudio`)
 * to the {@link SongloftAudio} facade the player store consumes. Native methods
 * are fire-and-forget (`void`); native → JS events arrive as Lynx **global
 * events** (`LynxContext.sendGlobalEvent`) which we subscribe to via the BTS
 * `GlobalEventEmitter` and re-dispatch through the facade's own `on`/`off`.
 *
 * The facade contract (methods, event types, state vocabulary) is identical to
 * the TS mock, so swapping native ⇄ mock is transparent to the store.
 *
 * The pure pieces here — {@link isNativeAudioAvailable} (probe) and
 * {@link mapGlobalEvent} (event decode) — are unit-tested without a device.
 */

import {
  EQ_CENTER_FREQS,
  type AudioEvent,
  type AudioEventListener,
  type AudioEventType,
  type AudioItem,
  type AudioLoadOptions,
  type AudioState,
  type EqualizerBand,
  type RepeatMode,
  type SongloftAudio,
} from './audio-types.js'
import { cancelSourceLoad } from './source-load.js'
import { getPlatformTarget } from './platform-target.js'

/** Valid `stateChanged` states (mirrors {@link AudioState}). */
const AUDIO_STATES: readonly AudioState[] = [
  'idle',
  'loading',
  'ready',
  'playing',
  'paused',
  'completed',
  'error',
]

// Periodic Web samples may accrue in transit when the worker is busy. Drop
// outdated samples before they trigger more renders and delay track completion.
const MAX_PROGRESS_SAMPLE_AGE_MS = 1500

/**
 * Global-event names the native module emits (via `sendGlobalEvent`). These
 * strings **must byte-for-byte match** the Kotlin/Swift constants
 * (`SongloftAudioEngine.EVENT_*`) — the single most error-prone seam in the
 * bridge, so they live in one place and are asserted in tests.
 */
export const NATIVE_EVENT = {
  sourceReady: 'SongloftAudio.sourceReady',
  stateChanged: 'SongloftAudio.stateChanged',
  progress: 'SongloftAudio.progress',
  error: 'SongloftAudio.error',
  remoteCommand: 'SongloftAudio.remoteCommand',
  volumeChanged: 'SongloftAudio.volumeChanged',
} as const

/** Native module method names required for the native binding to be usable. */
const REQUIRED_METHODS = [
  'load',
  'play',
  'pause',
  'stop',
  'seek',
  'setVolume',
  'setSpeed',
] as const

/**
 * The native module surface as exposed on `NativeModules.SongloftAudio`.
 * Methods are fire-and-forget; results/state come back over global events.
 */
export interface SongloftAudioNativeModule {
  load(url: string, opts: AudioLoadOptions): void
  getSourceLoadVersion?(callback: (version: number) => void): void
  play(): void
  pause(): void
  stop(): void
  seek(positionMs: number): void
  setVolume(volume: number): void
  /**
   * Cross-fade knob: a temporary 0..1 multiplier applied *on top of* the user's
   * volume. It must never write to the user volume itself (on Android that is
   * the system stream volume, which is a completely different thing). Hosts
   * that have no separate player-volume control may omit it; the facade then
   * skips the fade instead of silently changing the user's level.
   */
  setFadeVolume?(multiplier: number): void
  setSpeed(rate: number): void
  setQueue(items: unknown[], startIndex: number): void
  next(): void
  previous(): void
  setRepeatMode(mode: RepeatMode): void
  setShuffle(on: boolean): void
  setFavorite(isFavorite: boolean): void
  setEqualizerEnabled(on: boolean): void
  setEqualizerBand(index: number, gainDb: number): void
  updateNotificationLyric(lyric: string | null, inTitle?: boolean): void
  updateNotificationLyricWithLayout?(lyric: string | null, inTitle: boolean): void
  getVolume(): void
  dispose(): void
}

interface WebAudioProgressControl {
  slowProgressUpdates?(): void
}

/** Minimal shape of the BTS `GlobalEventEmitter` we depend on. */
export interface GlobalEventSubscriber {
  addListener(eventName: string, listener: (...args: unknown[]) => void): void
  removeListener(eventName: string, listener: (...args: unknown[]) => void): void
}

/**
 * Probe: is a usable native audio module present? Requires the object to exist
 * and every {@link REQUIRED_METHODS} entry to be a function. Pure — the caller
 * injects the (possibly undefined) `NativeModules` bag so it is testable.
 */
export function isNativeAudioAvailable(
  nativeModules: { SongloftAudio?: unknown } | undefined | null,
): boolean {
  const mod = nativeModules?.SongloftAudio as Record<string, unknown> | undefined
  if (!mod) return false
  return REQUIRED_METHODS.every((name) => typeof mod[name] === 'function')
}

/**
 * Decode a native global event (name + first transparent param) into a facade
 * {@link AudioEvent}, or `null` for an unrelated / malformed event. Pure.
 *
 * `sendGlobalEvent(name, [payload])` delivers the array's first element as the
 * listener's first argument, so `payload` is the event's data object.
 */
export function mapGlobalEvent(name: string, payload: unknown): AudioEvent | null {
  const event = decodeGlobalEvent(name, payload)
  const sourceId = (payload as { sourceId?: unknown } | null)?.sourceId
  return event && typeof sourceId === 'string' ? { ...event, sourceId } : event
}

function decodeGlobalEvent(name: string, payload: unknown): AudioEvent | null {
  const data = (payload ?? {}) as Record<string, unknown>
  switch (name) {
    case NATIVE_EVENT.sourceReady:
      return typeof data.sourceId === 'string'
        ? { type: 'sourceReady', sourceId: data.sourceId, positionMs: num(data.positionMs) }
        : null
    case NATIVE_EVENT.stateChanged: {
      const state = data.state
      if (typeof state !== 'string' || !AUDIO_STATES.includes(state as AudioState)) return null
      return { type: 'stateChanged', state: state as AudioState }
    }
    case NATIVE_EVENT.progress:
      return {
        type: 'progress',
        positionMs: num(data.positionMs),
        bufferedMs: num(data.bufferedMs),
        durationMs: num(data.durationMs),
      }
    case NATIVE_EVENT.error:
      return {
        type: 'error',
        code: typeof data.code === 'string' ? data.code : 'error',
        message: typeof data.message === 'string' ? data.message : 'playback error',
      }
    case NATIVE_EVENT.remoteCommand: {
      const command = data.command
      if (command === 'seek') {
        const positionMs = data.positionMs
        return typeof positionMs === 'number' && Number.isFinite(positionMs) && positionMs >= 0
          ? { type: 'remoteCommand', command, positionMs }
          : null
      }
      if (command !== 'next' && command !== 'previous' && command !== 'toggleFavorite' && command !== 'stop' && command !== 'play' && command !== 'pause') {
        return null
      }
      return { type: 'remoteCommand', command }
    }
    case NATIVE_EVENT.volumeChanged:
      return { type: 'volumeChanged', volume: num(data.volume) }
    default:
      return null
  }
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

/**
 * {@link SongloftAudio} implementation delegating to the native module and
 * bridging its global events into facade listeners.
 */
export class NativeSongloftAudio implements SongloftAudio {
  readonly notificationLyricWriter?: SongloftAudio['notificationLyricWriter']
  private loadGeneration = 0
  private sourceId: string | null = null
  private sourceVersion: Promise<number> | null = null
  private negotiatedVersion = 0
  private progressUpdatesSlowed = false
  /** Cross-fade state. Only one fade may be active for a given source. */
  private fadeTimers: ReturnType<typeof setTimeout>[] = []
  /** Resolvers of in-flight fade-out waits; cancelling a load must settle them. */
  private pendingFadeOuts: Array<() => void> = []
  private pendingFadeIn: { generation: number; fadeInMs: number } | null = null
  /** True from the start of `load()` until the native source has been handed off. */
  private loadInFlight = false
  /** `play()` issued while a load/fade was in flight: replay it once handed off. */
  private pendingPlay = false
  private readonly listeners = new Map<AudioEventType, Set<AudioEventListener>>()
  /** Bound global-event handlers kept for removal on dispose. */
  private readonly bridged: Array<[string, (...args: unknown[]) => void]> = []

  constructor(
    private readonly native: SongloftAudioNativeModule & WebAudioProgressControl,
    private readonly emitter: GlobalEventSubscriber | null,
  ) {
    const writeLyric = native.updateNotificationLyricWithLayout
    if (typeof writeLyric === 'function') {
      this.notificationLyricWriter = async (line, inTitle) => {
        writeLyric.call(native, line, inTitle)
      }
    }
    if (emitter) {
      for (const name of Object.values(NATIVE_EVENT)) {
        const handler = (...args: unknown[]) => {
          const payload = args[0]
          if (name === NATIVE_EVENT.progress) {
            const sampledAtMs = (payload as { sampledAtMs?: unknown } | null)?.sampledAtMs
            if (typeof sampledAtMs === 'number' && Date.now() - sampledAtMs > MAX_PROGRESS_SAMPLE_AGE_MS) {
              if (!this.progressUpdatesSlowed && this.native.slowProgressUpdates) {
                this.progressUpdatesSlowed = true
                this.native.slowProgressUpdates()
              }
              return
            }
          }
          const event = mapGlobalEvent(name, payload)
          if (event) {
            const sourceEvent = event.type === 'progress' || event.type === 'stateChanged' || event.type === 'error' || event.type === 'sourceReady'
            if (sourceEvent && this.sourceId !== null && event.sourceId !== this.sourceId) return
            if (sourceEvent && this.sourceId === null && event.sourceId) return
            // A source is audible only once it is ready. Start the fade-in HERE
            // (not in `load`) so a slow network never leaves the track muted or
            // ramps it in while the outgoing source is still buffering.
            if (event.type === 'sourceReady' && this.pendingFadeIn) {
              const { generation: fadeGeneration, fadeInMs } = this.pendingFadeIn
              this.pendingFadeIn = null
              if (fadeGeneration === this.loadGeneration) {
                this.rampFade(0, 1, fadeInMs, fadeGeneration)
              }
            }
            // A failed source never reaches `sourceReady`, so the queued
            // fade-in would never run and the multiplier would stay at 0
            // (permanent silence). Restore it on error instead.
            if (event.type === 'error') this.restoreFadeVolume()
            this.dispatch(event)
          }
        }
        emitter.addListener(name, handler)
        this.bridged.push([name, handler])
      }
    }
  }

  // ── source & transport ──

  getSourceLoadVersion(): Promise<number> {
    if (this.sourceVersion) return this.sourceVersion
    this.sourceVersion = new Promise<number>((resolve) => {
      if (!this.native.getSourceLoadVersion || !this.emitter) { resolve(0); return }
      let settled = false
      const timer = setTimeout(() => { settled = true; resolve(0) }, 2_000)
      try {
        this.native.getSourceLoadVersion((version) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          this.negotiatedVersion = version === 1 ? 1 : 0
          resolve(this.negotiatedVersion)
        })
      } catch {
        settled = true
        clearTimeout(timer)
        resolve(0)
      }
    })
    return this.sourceVersion
  }

  /**
   * Cancel every outstanding fade step; leaves the user's own volume alone.
   * Crucially, settle every pending fade-out wait too: a superseded `load()`
   * (or `stop()` / `dispose()`) clears its timeout, and without resolving the
   * waiter that `load()`'s Promise would hang forever. The resumed load then
   * exits on its generation check without touching the native player.
   */
  private clearFade(): void {
    for (const timer of this.fadeTimers) clearTimeout(timer)
    this.fadeTimers = []
    this.pendingFadeIn = null
    const waiters = this.pendingFadeOuts
    this.pendingFadeOuts = []
    for (const resolve of waiters) resolve()
  }

  /** Abandon a fade and put the multiplier back to 1 (failure paths). */
  private restoreFadeVolume(): void {
    this.clearFade()
    try { this.native.setFadeVolume?.(1) } catch { /* best effort */ }
  }

  /**
   * Move the dedicated player-volume multiplier from `from` to `to` over
   * `durationMs`. Hosts write their *player* volume (never the user / system
   * volume), so restoring 1 leaves the listener's level unchanged. A
   * superseded generation stops the remaining steps.
   */
  private rampFade(from: number, to: number, durationMs: number, generation: number): void {
    const setFadeVolume = this.native.setFadeVolume
    if (typeof setFadeVolume !== 'function' || durationMs <= 0) return
    const steps = Math.max(2, Math.ceil(durationMs / 16))
    const startedAt = Date.now()
    for (let step = 1; step <= steps; step++) {
      const timer = setTimeout(() => {
        if (generation !== this.loadGeneration) return
        // 最后一步强制到终点：定时器可能早于 durationMs 触发，
        // 用真实时间算 ratio 会卡在 <1，淡入结束音量停在 0.98 之类。
        const ratio = step === steps ? 1 : Math.min(1, (Date.now() - startedAt) / durationMs)
        try {
          setFadeVolume.call(this.native, from + (to - from) * ratio)
        } catch {
          // Cosmetic effect: a broken knob must never break a track switch.
        }
      }, Math.max(0, Math.round((durationMs * step) / steps)))
      this.fadeTimers.push(timer)
    }
  }

  async load(url: string, opts?: AudioLoadOptions): Promise<void> {
    const generation = ++this.loadGeneration
    this.clearFade()
    this.loadInFlight = true
    if (!opts?.sourceId) cancelSourceLoad(this)
    const fadeOutMs = Math.max(0, opts?.fadeOutMs ?? 0)
    const fadeInMs = Math.max(0, opts?.fadeInMs ?? 0)
    // Only an explicit opt-in (a normal track switch) fades. Live streams and
    // cast targets omit both durations. Hosts without the dedicated knob just
    // load directly — they must never fall back to changing the user's volume.
    const canFade = fadeOutMs > 0 && fadeInMs > 0 && typeof this.native.setFadeVolume === 'function'
    if (!canFade) {
      try { this.native.setFadeVolume?.(1) } catch { /* best effort */ }
    }
    try {
      if (canFade) {
        this.rampFade(1, 0, fadeOutMs, generation)
        await new Promise<void>((resolve) => {
          const done = () => {
            this.pendingFadeOuts = this.pendingFadeOuts.filter(w => w !== done)
            resolve()
          }
          this.pendingFadeOuts.push(done)
          this.fadeTimers.push(setTimeout(done, fadeOutMs))
        })
      }
      if (generation !== this.loadGeneration) return
      const version = await this.getSourceLoadVersion()
      if (generation !== this.loadGeneration) return
      // Only forward defined keys: passing `undefined` values across the bridge
      // can surface as a present-but-null key, which the native `getBoolean` /
      // `getMap` reads would choke on. `durationMs` is mock-only and dropped here.
      //
      // Always an object, **never `null`** — even though the store's usual call
      // carries no options at all. iOS builds the ObjC invocation from the method
      // signature and reports a `LynxError` for every object parameter that
      // arrives nil (`lynx_module_darwin.mm`: "NativeModule: sub class of
      // NSObject"), so a null here would log an engine error on each track change.
      // An empty map costs nothing and both hosts read it as "no options".
      const nativeOpts: AudioLoadOptions = {}
      if (opts?.hls != null) nativeOpts.hls = opts.hls
      if (opts?.headers != null) nativeOpts.headers = opts.headers
      if (opts?.sourceId != null) {
        if (this.negotiatedVersion !== 1) throw new Error('Source load contract unavailable')
        nativeOpts.sourceId = opts.sourceId
        nativeOpts.initialPositionMs = opts.initialPositionMs ?? 0
        nativeOpts.autoplay = opts.autoplay ?? false
      } else if (version === 1) {
        // Ordinary songs also receive an identity, so their late events cannot
        // overwrite a subsequent track switch (or vice versa).
        nativeOpts.sourceId = `audio-${generation}`
        nativeOpts.initialPositionMs = 0
        nativeOpts.autoplay = false
      }
      this.sourceId = nativeOpts.sourceId ?? null
      this.pendingFadeIn = canFade ? { generation, fadeInMs } : null
      this.native.load(url, nativeOpts)
    } catch (error) {
      // A rejected load never emits `sourceReady`; undo the fade-out before
      // surfacing the error, or the player would stay muted forever.
      if (generation === this.loadGeneration) this.restoreFadeVolume()
      throw error
    } finally {
      // A newer load owns the gate; a superseded one must not release it.
      if (generation === this.loadGeneration) {
        this.loadInFlight = false
        if (this.pendingPlay) {
          this.pendingPlay = false
          try { this.native.play() } catch { /* play is best effort */ }
        }
      }
    }
  }

  async play(): Promise<void> {
    // `load()` is async (fade-out + version negotiation). Without this gate a
    // `play()` issued right after it would start the *outgoing* source.
    if (this.loadInFlight) {
      this.pendingPlay = true
      return
    }
    this.native.play()
  }

  async pause(): Promise<void> {
    // A queued play from an in-flight load must not restart playback after
    // the user explicitly paused.
    this.pendingPlay = false
    this.native.pause()
  }

  async stop(): Promise<void> {
    ++this.loadGeneration
    this.clearFade()
    this.loadInFlight = false
    this.pendingPlay = false
    cancelSourceLoad(this)
    try { this.native.setFadeVolume?.(1) } catch { /* best effort */ }
    this.native.stop()
  }

  async seek(positionMs: number): Promise<void> {
    this.native.seek(positionMs)
  }

  async setVolume(v: number): Promise<void> {
    this.native.setVolume(v)
  }

  async setSpeed(rate: number): Promise<void> {
    this.native.setSpeed(rate)
  }

  // ── queue (JS-store-driven; native plays one item at a time, same as mock) ──

  async setQueue(items: AudioItem[], startIndex = 0): Promise<void> {
    this.native.setQueue(items, startIndex)
  }

  async next(): Promise<void> {
    this.native.next()
  }

  async previous(): Promise<void> {
    this.native.previous()
  }

  async setRepeatMode(mode: RepeatMode): Promise<void> {
    this.native.setRepeatMode(mode)
  }

  async setShuffle(on: boolean): Promise<void> {
    this.native.setShuffle(on)
  }

  async setFavorite(isFavorite: boolean): Promise<void> {
    this.native.setFavorite(isFavorite)
  }

  async updateNotificationLyric(lyric: string | null, inTitle = true): Promise<void> {
    try {
      if (this.notificationLyricWriter) {
        await this.notificationLyricWriter(lyric, inTitle)
      } else if (typeof this.native.updateNotificationLyric === 'function') {
        this.native.updateNotificationLyric(lyric, inTitle)
      }
    } catch { /* Notification lyrics are optional on older shells. */ }
  }

  async getVolume(): Promise<void> {
    if (typeof this.native.getVolume === 'function') {
      this.native.getVolume()
    }
  }

  // ── equalizer (native stub; bands mirror the standard 10-band layout) ──

  async setEqualizerEnabled(on: boolean): Promise<void> {
    if (getPlatformTarget() === 'harmony') return
    this.native.setEqualizerEnabled(on)
  }

  async setEqualizerBand(index: number, gainDb: number): Promise<void> {
    if (getPlatformTarget() === 'harmony') return
    this.native.setEqualizerBand(index, gainDb)
  }

  async getEqualizerBands(): Promise<EqualizerBand[]> {
    return EQ_CENTER_FREQS.map((centerHz) => ({ centerHz, gainDb: 0 }))
  }

  // ── events ──

  on<T extends AudioEventType>(type: T, cb: AudioEventListener<T>): () => void {
    let set = this.listeners.get(type)
    if (!set) {
      set = new Set()
      this.listeners.set(type, set)
    }
    set.add(cb as unknown as AudioEventListener)
    return () => this.off(type, cb)
  }

  off<T extends AudioEventType>(type: T, cb: AudioEventListener<T>): void {
    this.listeners.get(type)?.delete(cb as unknown as AudioEventListener)
  }

  dispose(): void {
    ++this.loadGeneration
    this.clearFade()
    this.loadInFlight = false
    this.pendingPlay = false
    cancelSourceLoad(this)
    try { this.native.setFadeVolume?.(1) } catch { /* best effort */ }
    if (this.emitter) {
      for (const [name, handler] of this.bridged) {
        this.emitter.removeListener(name, handler)
      }
    }
    this.bridged.length = 0
    this.listeners.clear()
    try {
      this.native.dispose()
    } catch {
      // Native dispose is best-effort; never let it break teardown.
    }
  }

  private dispatch(event: AudioEvent): void {
    const set = this.listeners.get(event.type)
    if (!set) return
    for (const cb of [...set]) {
      try {
        ;(cb as AudioEventListener)(event)
      } catch {
        // A misbehaving listener must not break the dispatch loop.
      }
    }
  }
}
