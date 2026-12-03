import { describe, expect, test } from 'vitest'
import { DOUBLE_TAP_WINDOW_MS, isDoubleTap } from '../domain/double-tap.js'

describe('isDoubleTap', () => {
  test('no previous tap is never a double tap', () => {
    expect(isDoubleTap(1000, null)).toBe(false)
    expect(isDoubleTap(1000, undefined)).toBe(false)
    expect(isDoubleTap(1000, 0)).toBe(false)
  })

  test('a tap inside the window is a double tap', () => {
    expect(isDoubleTap(1000 + DOUBLE_TAP_WINDOW_MS, 1000)).toBe(true)
    expect(isDoubleTap(1300, 1000)).toBe(true)
  })

  test('outside the window is not a double tap', () => {
    expect(isDoubleTap(1000 + DOUBLE_TAP_WINDOW_MS + 1, 1000)).toBe(false)
    expect(isDoubleTap(5000, 1000)).toBe(false)
  })

  test('a backwards clock never matches', () => {
    expect(isDoubleTap(900, 1000)).toBe(false)
  })
})
