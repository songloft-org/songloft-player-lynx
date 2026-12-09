/**
 * 频谱显示数据与偏好（Lynx）。
 * - 按 song id 拉服务端预生成的 SPC1（base64 JSON），缓存解码结果。
 * - 播放时用 interval 按帧推进，seek/切歌以 player store 的 currentTime 为准。
 * - 偏好存本地 prefs；对 UI 暴露开关与配色。
 */
import { useEffect, useRef, useState } from '@lynx-js/react'

import { getSharedClient } from '../../../core/network/index.js'
import { getSongloftStorage } from '../../../core/storage/index.js'
import { usePlayerStore } from '../store/index.js'
import {
  base64ToBytes,
  parseSpectrum,
  type SpectrumData,
  type SpectrumPalette,
} from './spectrum-codec.js'

const PREF_SPECTRUM_ENABLED = 'spectrum_enabled'
const PREF_SPECTRUM_PALETTE = 'spectrum_palette'

/** 解码后的频谱按 song id 缓存，上限 20 首；超出淘汰最久未用的。 */
const SPECTRUM_CACHE_LIMIT = 20

export function cachePut(map: Map<number, SpectrumData>, id: number, data: SpectrumData) {
  if (map.has(id)) map.delete(id) // 重新插入到末尾=最新
  map.set(id, data)
  if (map.size > SPECTRUM_CACHE_LIMIT) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) map.delete(oldest)
  }
}

export function cacheGet(map: Map<number, SpectrumData>, id: number): SpectrumData | undefined {
  const data = map.get(id)
  if (data) {
    map.delete(id)
    map.set(id, data)
  }
  return data
}

export interface SpectrumPrefs {
  enabled: boolean
  palette: SpectrumPalette
}

export async function readSpectrumPrefs(): Promise<SpectrumPrefs> {
  try {
    const s = getSongloftStorage()
    const enabled = (await s.prefs.get(PREF_SPECTRUM_ENABLED)) === 'true'
    const palette = (await s.prefs.get(PREF_SPECTRUM_PALETTE)) === 'mono' ? 'mono' : 'color'
    return { enabled, palette }
  } catch {
    return { enabled: false, palette: 'color' }
  }
}

export async function writeSpectrumPrefs(prefs: SpectrumPrefs): Promise<void> {
  try {
    const s = getSongloftStorage()
    await s.prefs.set(PREF_SPECTRUM_ENABLED, String(prefs.enabled))
    await s.prefs.set(PREF_SPECTRUM_PALETTE, prefs.palette)
  } catch {
    // best-effort
  }
}

/** 播放页频谱 hook：返回当前帧频段能量与偏好。开关关闭/无数据时 bands=null。 */
export function useSpectrum(): { bands: Uint8Array | null; prefs: SpectrumPrefs } {
  const songId = usePlayerStore((s) => s.currentSong?.id ?? 0)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const storePosition = usePlayerStore((s) => s.currentTime)

  const [prefs, setPrefs] = useState<SpectrumPrefs>({ enabled: false, palette: 'color' })
  const [data, setData] = useState<SpectrumData | null>(null)
  const [frameIndex, setFrameIndex] = useState(-1)
  const cache = useRef<Map<number, SpectrumData>>(new Map())
  const loadedId = useRef(0)
  const localPos = useRef(0)
  const lastStorePos = useRef(0)
  const lastTick = useRef(0)

  // 读偏好
  useEffect(() => {
    let alive = true
    readSpectrumPrefs().then((p) => { if (alive) setPrefs(p) })
    return () => { alive = false }
  }, [])

  // 切歌/seek：以 store 位置为准；拉数据（带缓存）
  useEffect(() => {
    if (!prefs.enabled || songId <= 0) {
      setFrameIndex(-1)
      return
    }
    localPos.current = storePosition
    lastStorePos.current = storePosition

    const cached = cacheGet(cache.current, songId)
    if (cached) {
      loadedId.current = songId
      setData(cached)
      return
    }
    let alive = true
    getSharedClient()
      .get<{ data: string; format: string }>(`/songs/${songId}/spectrum.json`)
      .then((res) => {
        if (!alive || !res.data?.data) return
        const parsed = parseSpectrum(base64ToBytes(res.data.data))
        if (!parsed) return
        cachePut(cache.current, songId, parsed)
        loadedId.current = songId
        setData(parsed)
      })
      .catch(() => { /* 生成失败/网络错误：静默降级 */ })
    return () => { alive = false }
    // storePosition 只在切歌/seek 时作同步基准，不依赖其连续变化
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, prefs.enabled])

  // store 位置跳变（seek）时重置本地进度
  useEffect(() => {
    if (!prefs.enabled) return
    if (Math.abs(storePosition - lastStorePos.current) > 500) {
      localPos.current = storePosition
      lastStorePos.current = storePosition
      lastTick.current = 0
    }
  }, [storePosition, prefs.enabled])

  // 播放中按真实流逝时间推进，interval 仅作 UI 刷新节流；
  // 暂停/切歌时 lastTick 清零，恢复后不把暂停时长算进进度。
  useEffect(() => {
    if (!prefs.enabled || !data || !isPlaying) {
      lastTick.current = 0
      return
    }
    const timer = setInterval(() => {
      const now = Date.now()
      const elapsed = lastTick.current === 0
        ? data.frameMs
        : Math.max(0, now - lastTick.current)
      lastTick.current = now
      localPos.current += elapsed
      const max = data.frames.length * data.frameMs
      if (localPos.current > max) localPos.current = max
      const idx = Math.max(0, Math.min(data.frames.length - 1,
        Math.floor(localPos.current / data.frameMs)))
      setFrameIndex(idx)
    }, data.frameMs)
    return () => clearInterval(timer)
  }, [prefs.enabled, data, isPlaying])

  const bands = prefs.enabled && data && frameIndex >= 0
    ? (data.bandsAt(localPos.current) ?? null)
    : null
  return { bands, prefs }
}
