/**
 * 客户端维护的「已缓存歌曲 id 集合」，用于按首数限制本地缓存。
 *
 * 原生 SongloftSongCache 只暴露字节数，没有列出已缓存歌曲的接口；
 * indexed 缓存的 listIndexedSongs 只覆盖它自己那一路。这里在偏好层
 * 维护一个 id 集合，缓存成功时加入、删除时移除，作为首数上限的依据。
 *
 * 与原生缓存不是强一致（用户从系统设置里清掉原生缓存时集合不会自动消失），
 * 因此对“超限”的判断是保守的：宁可少缓存，不会误超上限。
 */
import { getSongloftStorage } from '../../../core/storage/index.js'
import { preferenceChanged } from '../../../core/storage/user-preference-events.js'
import type { SongloftStorage } from '../../../core/storage/types.js'

export const PREF_CACHED_SONG_IDS = 'cached_song_ids'

/** 从偏好值解析 id 集合；非法/重复项自动剔除。 */
export function parseCachedSongIds(raw: unknown): Set<number> {
  if (Array.isArray(raw)) {
    const out = new Set<number>()
    for (const v of raw) {
      const n = typeof v === 'number' ? v : Number(v)
      if (Number.isInteger(n) && n > 0) out.add(n)
    }
    return out
  }
  if (typeof raw === 'string') {
    try {
      return parseCachedSongIds(JSON.parse(raw))
    } catch {
      return new Set()
    }
  }
  return new Set()
}

export async function readCachedSongIds(
  storage: SongloftStorage = getSongloftStorage(),
): Promise<Set<number>> {
  try {
    return parseCachedSongIds(await storage.prefs.get(PREF_CACHED_SONG_IDS))
  } catch {
    return new Set()
  }
}

async function writeCachedSongIds(
  ids: Set<number>,
  storage: SongloftStorage = getSongloftStorage(),
): Promise<void> {
  const arr = [...ids]
  preferenceChanged({ cached_song_ids: arr })
  try {
    await storage.prefs.set(PREF_CACHED_SONG_IDS, JSON.stringify(arr))
  } catch {
    // best-effort
  }
}

/** 缓存成功后登记；返回是否发生变更。 */
export async function addCachedSongId(
  songId: number,
  storage?: SongloftStorage,
): Promise<void> {
  const ids = await readCachedSongIds(storage)
  if (ids.has(songId)) return
  ids.add(songId)
  await writeCachedSongIds(ids, storage)
}

/** 删除缓存后移除登记。 */
export async function removeCachedSongId(
  songId: number,
  storage?: SongloftStorage,
): Promise<void> {
  const ids = await readCachedSongIds(storage)
  if (!ids.delete(songId)) return
  await writeCachedSongIds(ids, storage)
}
