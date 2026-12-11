import { describe, expect, test } from 'vitest'
import { parseCachedSongIds } from '../data/song-cache-count.js'

describe('parseCachedSongIds', () => {
  test('从 JSON 数组解析并去重', () => {
    const ids = parseCachedSongIds('[1, 2, 2, "3", -1, 0, "x"]')
    expect([...ids]).toEqual([1, 2, 3])
  })

  test('接受原生数组', () => {
    const ids = parseCachedSongIds([5, 6])
    expect([...ids]).toEqual([5, 6])
  })

  test('非法输入返回空集合', () => {
    expect(parseCachedSongIds('not json').size).toBe(0)
    expect(parseCachedSongIds(null).size).toBe(0)
    expect(parseCachedSongIds(42).size).toBe(0)
  })
})
