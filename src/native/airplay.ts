/**
 * AirPlay route-selection facade.
 *
 * Follows `dlna.ts`: the native module (iOS `SongloftAirPlayModule`) is a set of
 * **fire-and-forget writes plus callback-based reads**. Never cast it to a
 * Promise-shaped interface — `presentRoutePicker()` returns `undefined` and a
 * `.then()` on it would throw at runtime. All Promise-ifying happens here.
 *
 * The module is iOS-only. Everywhere else `getAirPlayModule()` returns an inert
 * stub whose `available` is `false`, so callers can hide the entry point
 * instead of offering a dead button.
 */

import { readNativeModules } from './native-modules.js'

/** One active audio output reported by `AVAudioSession.currentRoute`. */
export interface AirPlayRoute {
  portType: string
  portName: string
  uid: string
  isAirPlay: boolean
}

export interface AirPlayRouteInfo {
  isAirPlay: boolean
  outputs: AirPlayRoute[]
  portType: string
  portName: string
}

/** Promise-shaped API used by the app. */
export interface AirPlayModule {
  readonly available: boolean
  /** Open the system route picker (AirPlay / Bluetooth speakers). */
  presentRoutePicker(): Promise<void>
  isAirPlayAvailable(): Promise<boolean>
  getActiveRoute(): Promise<AirPlayRouteInfo | null>
}

/** The native shape: reads answer with a JSON string through a callback. */
interface NativeAirPlayModule {
  presentRoutePicker(): void
  isAirPlayAvailable(callback: (json: string) => void): void
  getActiveRoute(callback: (json: string) => void): void
}

const NATIVE_METHODS = [
  'presentRoutePicker',
  'isAirPlayAvailable',
  'getActiveRoute',
] as const

/** A partial module is worse than none: reads would hang inside a page. */
function readNativeAirPlay(): NativeAirPlayModule | null {
  const mod = readNativeModules()?.SongloftAirPlay as Record<string, unknown> | undefined
  if (!mod) return null
  for (const name of NATIVE_METHODS) {
    if (typeof mod[name] !== 'function') return null
  }
  return mod as unknown as NativeAirPlayModule
}

/** Wrap one callback-style read, with a timeout for a wedged host. */
function invoke<T>(
  run: (callback: (json: string) => void) => void,
  parse: (json: string) => T,
  fallback: T,
  timeoutMs = 3_000,
): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false
    const timer = setTimeout(() => finish(fallback), timeoutMs)
    function finish(value: T) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    try {
      run((json) => finish(parse(json)))
    } catch {
      finish(fallback)
    }
  })
}

function parseBool(json: string): boolean {
  if (typeof json !== 'string') return false
  const text = json.trim()
  if (text === 'true') return true
  if (text === 'false') return false
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value === 'boolean') return value
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const available = (value as { available?: unknown }).available
      if (typeof available === 'boolean') return available
    }
  } catch {
    // Malformed answer from an older shell — treat as unavailable.
  }
  return false
}

function parseRoute(json: string): AirPlayRouteInfo | null {
  if (typeof json !== 'string' || json.length === 0) return null
  try {
    const value: unknown = JSON.parse(json)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    const data = value as Record<string, unknown>
    const outputs: AirPlayRoute[] = []
    if (Array.isArray(data.outputs)) {
      for (const raw of data.outputs) {
        if (!raw || typeof raw !== 'object') continue
        const item = raw as Record<string, unknown>
        if (typeof item.portType !== 'string') continue
        outputs.push({
          portType: item.portType,
          portName: typeof item.portName === 'string' ? item.portName : '',
          uid: typeof item.uid === 'string' ? item.uid : '',
          isAirPlay: item.isAirPlay === true || item.portType === 'airplay',
        })
      }
    }
    return {
      isAirPlay: data.isAirPlay === true || outputs.some((route) => route.isAirPlay),
      outputs,
      portType: typeof data.portType === 'string' ? data.portType : '',
      portName: typeof data.portName === 'string' ? data.portName : '',
    }
  } catch {
    return null
  }
}

function createNativeAdapter(native: NativeAirPlayModule): AirPlayModule {
  return {
    available: true,
    async presentRoutePicker() {
      // Write: fire-and-forget on the native side. UI feedback is the system
      // sheet itself, so there is nothing meaningful to await here.
      try { native.presentRoutePicker() } catch { /* best effort */ }
    },
    async isAirPlayAvailable() {
      return invoke((callback) => native.isAirPlayAvailable(callback), parseBool, false)
    },
    async getActiveRoute() {
      return invoke((callback) => native.getActiveRoute(callback), parseRoute, null)
    },
  }
}

/** Inert stand-in where no native module exists, so callers need no checks. */
function createUnavailableStub(): AirPlayModule {
  return {
    available: false,
    async presentRoutePicker() {},
    async isAirPlayAvailable() { return false },
    async getActiveRoute() { return null },
  }
}

let cached: AirPlayModule | null = null

export function getAirPlayModule(): AirPlayModule {
  if (cached) return cached
  const native = readNativeAirPlay()
  cached = native ? createNativeAdapter(native) : createUnavailableStub()
  return cached
}

/** Test hook: drop the memoized module so a scenario can install its own. */
export function resetAirPlayModuleForTests(): void {
  cached = null
}
