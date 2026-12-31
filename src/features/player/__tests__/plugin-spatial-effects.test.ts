import { describe, expect, it } from 'vitest'
import {
  DYNAMICS_PRESETS, REVERB_PRESETS, STEREO_WIDTH_PRESETS, SURROUND_CONFIGS,
  SURROUND_PRESETS, TEXTURE_PRESETS, equalizerPeakGain, spatialProfile,
} from '../domain/plugin-spatial-effects.js'
import { EQ_PRESETS } from '../domain/eq-presets.js'

const db = (gain: number) => 20 * Math.log10(gain)

describe('plugin spatial loudness and headroom', () => {
  it('keeps every combined profile inside the native L1 ceiling', () => {
    for (const reverb of [undefined, ...REVERB_PRESETS]) {
      for (const width of [undefined, ...STEREO_WIDTH_PRESETS]) {
        for (const surround of [undefined, ...SURROUND_PRESETS]) {
          const profile = spatialProfile(
            reverb, width, EQ_PRESETS.jazz, undefined,
            'heavy', 'tube', surround,
          )
          const l1 = (profile.dry + profile.taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)) * profile.side
          expect(l1).toBeLessThanOrEqual(1.00001)
        }
      }
    }
  })

  it('does not cut loudness by 8 dB when an effect is enabled', () => {
    // The heaviest stack (hall + wide + cinema + EQ) still stays near -4.6 dB;
    // typical single effects stay above -2 dB. The old engine reached -8..-23 dB.
    for (const reverb of [undefined, ...REVERB_PRESETS]) {
      for (const width of [undefined, ...STEREO_WIDTH_PRESETS]) {
        for (const surround of [undefined, ...SURROUND_PRESETS]) {
          const profile = spatialProfile(
            reverb, width, EQ_PRESETS.jazz, undefined,
            undefined, undefined, surround,
          )
          expect(db(profile.dry)).toBeGreaterThan(-5)
        }
      }
    }
  })

  it('estimates EQ headroom from the real composite peak instead of summing every band', () => {
    expect(equalizerPeakGain(Array(10).fill(0))).toBe(1)
    expect(equalizerPeakGain(Array(10).fill(-3))).toBe(1)
    expect(equalizerPeakGain(EQ_PRESETS.bassBoost)).toBeGreaterThan(1)
    // Widely separated boosts cannot all peak at the same frequency.
    const separated = [12, -12, -12, -12, -12, -12, -12, -12, -12, 12]
    expect(equalizerPeakGain(separated)).toBeLessThan(10 ** (22 / 20))
  })

  it('uses short same-polarity early reflections for virtual surround', () => {
    for (const preset of SURROUND_PRESETS) {
      const config = SURROUND_CONFIGS[preset]
      expect(config.delayMs).toBeGreaterThanOrEqual(5)
      expect(config.delayMs).toBeLessThanOrEqual(20)
      expect(config.rearGain).toBeLessThanOrEqual(0.3)
      expect(config.lfeGain).toBeLessThanOrEqual(0.2)
    }
    expect(DYNAMICS_PRESETS).toHaveLength(3)
    expect(TEXTURE_PRESETS).toHaveLength(3)
  })
})
