import { describe, expect, test } from 'vitest'

import { EQ_CENTER_FREQS } from '../../../native/audio-types.js'
import {
  isSoundEffectName, projectEqBands, soundEffectBands, soundEffectProfile,
  SOUND_EFFECT_NAMES,
} from '../domain/sound-effects.js'

function hostValid(profile: ReturnType<typeof soundEffectProfile>): boolean {
  const { side, dry, taps } = profile.spatial
  return side >= 1 && side <= 2 &&
    dry >= 0 && dry <= 1 &&
    taps.length <= 48 &&
    taps.every(t => t.milliseconds >= 1 && t.milliseconds <= 1000 && Math.abs(t.gain) <= 1) &&
    (dry + taps.reduce((sum, t) => sum + Math.abs(t.gain), 0)) * side <= 1.00001
}

describe('sound effects', () => {
  test('all 11 presets are recognized by name', () => {
    expect(SOUND_EFFECT_NAMES).toHaveLength(11)
    expect(isSoundEffectName('d3')).toBe(true)
    expect(isSoundEffectName('nope')).toBe(false)
  })

  test('six source bands interpolate onto all ten host bands', () => {
    const bands = projectEqBands([1, -1, 0.5, 2.5, 3, 2])
    expect(bands).toHaveLength(10)
    // Endpoints clamp to the nearest source band.
    expect(bands[0]).toBe(1)
    expect(bands[9]).toBe(2)
    expect(bands.every(b => Number.isFinite(b) && b >= -12 && b <= 12)).toBe(true)
  })

  test('original is a flat passthrough with no post stages', () => {
    expect(soundEffectBands('original')).toEqual(Array(10).fill(0))
    const profile = soundEffectProfile('original')
    expect(profile.spatial.side).toBe(1)
    expect(profile.spatial.taps).toEqual([])
    expect(profile.compression).toBe(0)
    expect(profile.vinyl).toBe(0)
  })

  test('bass boost folds the low shelf into the bottom bands', () => {
    const bands = soundEffectBands('bass')
    expect(bands[0]).toBeGreaterThan(bands[3])
    expect(bands[0]).toBeLessThanOrEqual(12)
  })

  test('every preset passes the four hosts spatial validation', () => {
    for (const name of SOUND_EFFECT_NAMES) {
      const profile = soundEffectProfile(name)
      expect(profile.gains).toHaveLength(EQ_CENTER_FREQS.length)
      expect(profile.frequencies).toEqual(EQ_CENTER_FREQS)
      expect(hostValid(profile), `${name} spatial profile`).toBe(true)
    }
  })

  test('wide presets get headroom scaled so they are not rejected', () => {
    for (const name of ['d3', 'space', 'surround'] as const) {
      const profile = soundEffectProfile(name)
      expect(profile.spatial.side).toBeGreaterThan(1.5)
      expect(hostValid(profile)).toBe(true)
    }
  })

  test('compression and vinyl stages stay within 0..1', () => {
    for (const name of SOUND_EFFECT_NAMES) {
      const profile = soundEffectProfile(name)
      expect(profile.compression).toBeGreaterThanOrEqual(0)
      expect(profile.compression).toBeLessThanOrEqual(1)
      expect(profile.vinyl).toBeGreaterThanOrEqual(0)
      expect(profile.vinyl).toBeLessThanOrEqual(1)
    }
    expect(soundEffectProfile('vinyl').vinyl).toBeGreaterThan(0.8)
    expect(soundEffectProfile('original').vinyl).toBe(0)
  })
})
