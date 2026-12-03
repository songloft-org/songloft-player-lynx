import { describe, expect, test } from 'vitest'

import {
  abLoopProgress,
  abLoopShouldClearOnSongChange,
  abLoopTick,
  createAbLoop,
  formatAbPoint,
} from '../domain/ab-loop.js'

describe('createAbLoop', () => {
  test('keeps a valid segment', () => {
    expect(createAbLoop(10_000, 25_000, 200_000)).toEqual({ aMs: 10_000, bMs: 25_000 })
  })

  test('clamps B to the track duration', () => {
    expect(createAbLoop(10_000, 400_000, 200_000)).toEqual({ aMs: 10_000, bMs: 200_000 })
  })

  test('clamps A so the segment stays usable', () => {
    expect(createAbLoop(199_900, 199_950, 200_000)).toEqual({ aMs: 199_500, bMs: 200_000 })
  })

  test('rejects invalid values', () => {
    expect(createAbLoop(Number.NaN, 20_000, 100_000)).toBeUndefined()
    expect(createAbLoop(0, 0, 0)).toBeUndefined()
    expect(createAbLoop(-1, -1, 100_000)).toEqual({ aMs: 0, bMs: 500 })
  })
})

describe('abLoopTick', () => {
  const loop = { aMs: 10_000, bMs: 20_000 }

  test('restarts once when playback crosses B', () => {
    expect(abLoopTick(loop, 20_100, true)).toEqual({ restart: true, armed: false })
    expect(abLoopTick(loop, 20_300, false)).toEqual({ restart: false, armed: false })
  })

  test('re-arms only back near A', () => {
    expect(abLoopTick(loop, 15_000, false)).toEqual({ restart: false, armed: false })
    expect(abLoopTick(loop, 12_400, false)).toEqual({ restart: false, armed: true })
    expect(abLoopTick(loop, 21_000, true)).toEqual({ restart: true, armed: false })
  })

  test('does nothing before A', () => {
    expect(abLoopTick(loop, 5_000, false)).toEqual({ restart: false, armed: true })
    expect(abLoopTick(loop, 9_000, true)).toEqual({ restart: false, armed: true })
  })
})

test('abLoopProgress is clamped', () => {
  const loop = { aMs: 10_000, bMs: 20_000 }
  expect(abLoopProgress(loop, 5_000)).toBe(0)
  expect(abLoopProgress(loop, 15_000)).toBe(0.5)
  expect(abLoopProgress(loop, 30_000)).toBe(1)
})

test('formatAbPoint renders m:ss', () => {
  expect(formatAbPoint(0)).toBe('0:00')
  expect(formatAbPoint(65_400)).toBe('1:05')
})

test('a loop is dropped on track change', () => {
  expect(abLoopShouldClearOnSongChange(1, 1)).toBe(false)
  expect(abLoopShouldClearOnSongChange(1, 2)).toBe(true)
  expect(abLoopShouldClearOnSongChange(undefined, 2)).toBe(true)
})
