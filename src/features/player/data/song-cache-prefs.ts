import { getSongloftStorage } from '../../../core/storage/index.js'
import { preferenceChanged, preferencesApplied } from '../../../core/storage/user-preference-events.js'
import type { SongloftStorage } from '../../../core/storage/types.js'
import { readCachedSongIds } from './song-cache-count.js'

/**
 * Persistence for the on-device song-cache size cap. Same best-effort pattern as
 * `features/settings/data/settings-prefs.ts`: native storage on device, in-memory
 * fallback elsewhere.
 *
 * The cap guards the *device* cache (the native `SongloftSongCache` module), not the
 * server-side cache. Default is 1 GiB, matching the Flutter build's
 * `local_cache_max_size` default.
 */

/** prefs key for the device song-cache cap in bytes. */
export const PREF_LOCAL_CACHE_MAX_SIZE = 'local_cache_max_size'

/** 1 GiB, the Flutter build's default. */
export const DEFAULT_LOCAL_CACHE_MAX_SIZE = 1073741824

/** prefs key for the device song-cache song-count cap (0 = unlimited). */
export const PREF_LOCAL_CACHE_MAX_SONGS = 'local_cache_max_songs'

/** 0 means unlimited, matching Flutter's default. */
export const DEFAULT_LOCAL_CACHE_MAX_SONGS = 0

function coerceMaxSongs(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_LOCAL_CACHE_MAX_SONGS
}

export async function readLocalCacheMaxSongs(
  storage: SongloftStorage = getSongloftStorage(),
): Promise<number> {
  try {
    return coerceMaxSongs(await storage.prefs.get(PREF_LOCAL_CACHE_MAX_SONGS))
  } catch {
    return DEFAULT_LOCAL_CACHE_MAX_SONGS
  }
}

export async function writeLocalCacheMaxSongs(
  count: number,
  storage: SongloftStorage = getSongloftStorage(),
): Promise<void> {
  const capped = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
  try {
    await storage.prefs.set(PREF_LOCAL_CACHE_MAX_SONGS, String(capped))
  } finally {
    // 该上限是纯本地设置，不进 UserPreferences（不同步到服务端）。
    // 直接通知 UI 刷新，复用和 local_cache_max_size 一样的 applied 通道。
    preferencesApplied()
  }
}

/** 首数上限挡住新缓存（0 = 不限制）。 */
export async function countLimitReached(
  isAlreadyCached: boolean,
  storage?: SongloftStorage,
): Promise<boolean> {
  if (isAlreadyCached) return false
  const [max, ids] = await Promise.all([
    readLocalCacheMaxSongs(storage),
    readCachedSongIds(storage),
  ])
  return max > 0 && ids.size >= max
}

function coerceMaxSize(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_LOCAL_CACHE_MAX_SIZE
}

export async function readLocalCacheMaxSize(
  storage: SongloftStorage = getSongloftStorage(),
): Promise<number> {
  try {
    return coerceMaxSize(await storage.prefs.get(PREF_LOCAL_CACHE_MAX_SIZE))
  } catch {
    return DEFAULT_LOCAL_CACHE_MAX_SIZE
  }
}

export async function writeLocalCacheMaxSize(
  bytes: number,
  storage: SongloftStorage = getSongloftStorage(),
): Promise<void> {
  preferenceChanged({ local_cache_max_size: bytes })
  try {
    // prefs stores strings; `coerceMaxSize` parses it back on read.
    await storage.prefs.set(PREF_LOCAL_CACHE_MAX_SIZE, String(bytes))
  } catch {
    // best-effort
  }
}
