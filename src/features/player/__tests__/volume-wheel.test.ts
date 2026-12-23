import { describe, expect, test } from 'vitest'

import { VOLUME_WHEEL_STEP, wheelDeltaY, wheelVolumeTarget } from '../domain/volume-wheel.js'

describe('wheelVolumeTarget', () => {
  test('scrolling up raises and scrolling down lowers by one step', () => {
    expect(wheelVolumeTarget(50, -120)).toBe(50 + VOLUME_WHEEL_STEP)
    expect(wheelVolumeTarget(50, 120)).toBe(50 - VOLUME_WHEEL_STEP)
  })

  test('clamps to 0..100', () => {
    expect(wheelVolumeTarget(98, -120)).toBe(100)
    expect(wheelVolumeTarget(2, 120)).toBe(0)
  })

  test('ignores zero or non-finite deltas', () => {
    expect(wheelVolumeTarget(50, 0)).toBe(50)
    expect(wheelVolumeTarget(50, Number.NaN)).toBe(50)
    expect(wheelDeltaY({ deltaY: 120 })).toBe(120)
    expect(Number.isNaN(wheelDeltaY(null))).toBe(true)
  })
})
