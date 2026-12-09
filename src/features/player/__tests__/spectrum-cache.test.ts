import { describe, expect, test } from 'vitest'
import { cacheGet, cachePut } from '../data/use-spectrum.js'
import type { SpectrumData } from '../data/spectrum-codec.js'

function fakeData(id: number): SpectrumData {
  return {
    sampleRate: 8000, frameMs: 40, bands: 2, frames: [],
    frameAt: () => null, bandsAt: () => null,
    __id: id,
  } as SpectrumData & { __id: number }
}

describe('spectrum cache LRU', () => {
  test('超过 20 首淘汰最久未用', () => {
    const map = new Map<number, SpectrumData>()
    for (let i = 1; i <= 20; i++) cachePut(map, i, fakeData(i))
    expect(map.size).toBe(20)
    cacheGet(map, 1) // 让 1 变成最新
    cachePut(map, 21, fakeData(21))
    expect(map.size).toBe(20)
    expect(map.has(2)).toBe(false) // 2 变成最久未用被淘汰
    expect(map.has(1)).toBe(true)
    expect(map.has(21)).toBe(true)
  })

  test('重复放入同一 id 不增长', () => {
    const map = new Map<number, SpectrumData>()
    cachePut(map, 1, fakeData(1))
    cachePut(map, 1, fakeData(1))
    expect(map.size).toBe(1)
  })
})
