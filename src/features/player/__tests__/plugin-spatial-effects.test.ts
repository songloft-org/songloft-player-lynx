import { describe, expect, it } from 'vitest'
import {
  DYNAMICS_PRESETS, REVERB_PRESETS, STEREO_WIDTH_PRESETS, SURROUND_CONFIGS,
  SURROUND_PRESETS, TEXTURE_PRESETS, bassConfigValid, clarityConfigValid,
  dynamicsConfigValid, equalizerPeakGain, outputConfigValid, protectionConfigValid,
  hrtfConfigValid, loudnessConfigValid, reverbConfigValid, reverbUsesConvolution, spatialProfile, spatialProfileFor, textureConfigValid,
  widthConfigValid,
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

  it('derives the same reverb impulse from the numeric room/level pair as the presets', () => {
    const preset = spatialProfile('hall', undefined, [])
    const numeric = spatialProfileFor({ reverb: { size: 0.5, level: 0.2 / 0.28 } })
    expect(numeric.taps).toHaveLength(12)
    expect(numeric.dry).toBeCloseTo(preset.dry, 8)
    for (let i = 0; i < 12; i++) {
      expect(numeric.taps[i].milliseconds).toBeCloseTo(preset.taps[i].milliseconds, 8)
      expect(numeric.taps[i].gain).toBeCloseTo(preset.taps[i].gain, 8)
    }
  })

  it('accepts numeric width, dynamics, texture and surround with knee/auto-makeup', () => {
    const profile = spatialProfileFor({
      width: { width: 1.3, focus: 0.5 },
      dynamics: {
        thresholdDb: -20, ratio: 3, attackMs: 15, releaseMs: 200,
        makeupDb: 1, kneeDb: 6, autoMakeup: true,
      },
      texture: { drive: 1.8, mix: 0.25, noise: 0.005 },
      surround: { delayMs: 14, rearGain: 0.2, lfeGain: 0.12 },
    })
    expect(profile.side).toBe(1.3)
    expect(profile.midGain).toBeCloseTo(1 + 0.35 * 0.5)
    expect(profile.dynamics).toMatchObject({ thresholdDb: -20, ratio: 3, kneeDb: 6, autoMakeup: true })
    expect(profile.texture).toEqual({ drive: 1.8, mix: 0.25, noise: 0.005 })
    expect(profile.surround).toEqual({ delayMs: 14, rearGain: 0.2, lfeGain: 0.12 })
  })

  it('carries bass, clarity, protection and output modules behind a small energy headroom', () => {
    const profile = spatialProfileFor({
      bass: { gainDb: 8, crossoverHz: 120, harmonic: 0.5, speakerSize: 0.5, preventClip: true },
      clarity: { amountDb: 4, airDb: 3, deEss: 0.5 },
      protection: { strength: 0.5 },
      output: { gainDb: 3, limiterThresholdDb: -3 },
    })
    expect(profile.bass).toEqual({ gainDb: 8, crossoverHz: 120, harmonic: 0.5, speakerSize: 0.5, preventClip: true })
    expect(profile.clarity).toEqual({ amountDb: 4, airDb: 3, deEss: 0.5 })
    expect(profile.protection).toEqual({ strength: 0.5 })
    expect(profile.output).toEqual({ gainDb: 3, limiterThresholdDb: -3 })
    // Bass + clarity boosts still lower the dry gain a little, but far less
    // than their full linear gain would.
    expect(profile.dry).toBeLessThan(1)
    expect(profile.dry).toBeGreaterThan(0.4)
  })

  it('rejects invalid numeric configurations', () => {
    expect(reverbConfigValid({ size: 2, level: 0.5 })).toBe(false)
    expect(widthConfigValid({ width: 2 })).toBe(false)
    expect(dynamicsConfigValid({ thresholdDb: -20, ratio: 3, attackMs: 10, releaseMs: 100, makeupDb: 1, kneeDb: 30 })).toBe(false)
    expect(textureConfigValid({ drive: 1, mix: 0, noise: 0.1 })).toBe(false)
    expect(bassConfigValid({ gainDb: 20, crossoverHz: 120, harmonic: 0, speakerSize: 0, preventClip: true })).toBe(false)
    expect(clarityConfigValid({ amountDb: 1, airDb: 1, deEss: 2 })).toBe(false)
    expect(protectionConfigValid({ strength: 1.5 })).toBe(false)
    expect(outputConfigValid({ gainDb: 0, limiterThresholdDb: -20 })).toBe(false)
    expect(() => spatialProfileFor({ reverb: { size: 2, level: 1 } })).toThrow()
  })
})

describe('convolution reverb and HRTF modules', () => {
  it('switches to a normalised convolution profile when decay/damping/pre-delay are supplied', () => {
    const legacy = spatialProfileFor({ reverb: { size: 0.5, level: 0.6 } })
    expect(legacy.convolution).toBeUndefined()
    expect(legacy.taps.length).toBe(12)

    const profile = spatialProfileFor({
      reverb: { size: 0.7, level: 0.6, decay: 2.2, damping: 0.5, preDelayMs: 25 },
    })
    expect(profile.taps).toHaveLength(0)
    expect(profile.convolution).toBeDefined()
    expect(profile.convolution!.decaySec).toBe(2.2)
    expect(profile.convolution!.damping).toBe(0.5)
    expect(profile.convolution!.preDelayMs).toBe(25)
    // Wet gain stays under the host's 0.5 ceiling and the dry budget stays safe.
    expect(profile.convolution!.wetGain).toBeGreaterThan(0.05)
    expect(profile.convolution!.wetGain).toBeLessThan(0.2)
    expect(profile.dry).toBeGreaterThan(0.6)
    expect(profile.dry).toBeLessThanOrEqual(0.94)
    // Defaults fill in when only one convolution field is given.
    const partial = spatialProfileFor({ reverb: { size: 0.5, level: 0.5, decay: 1.5 } })
    expect(partial.convolution!.damping).toBeCloseTo(0.4)
    expect(partial.convolution!.preDelayMs).toBe(0)
    // Missing decay falls back to size-derived RT60 within range.
    const sized = spatialProfileFor({ reverb: { size: 1, level: 0.5, damping: 0.3 } })
    expect(sized.convolution!.decaySec).toBeCloseTo(2.5)
    expect(reverbUsesConvolution({ size: 0.5, level: 0.5, preDelayMs: 10 })).toBe(true)
    expect(reverbUsesConvolution({ size: 0.5, level: 0.5 })).toBe(false)
  })

  it('passes HRTF strength and angles through and rejects out-of-range values', () => {
    const profile = spatialProfileFor({
      hrtf: { strength: 0.6, azimuthDeg: -20, elevationDeg: 15 },
    })
    expect(profile.hrtf).toEqual({ strength: 0.6, azimuthDeg: -20, elevationDeg: 15 })
    const defaults = spatialProfileFor({ hrtf: { strength: 0.3 } })
    expect(defaults.hrtf).toEqual({ strength: 0.3, azimuthDeg: 0, elevationDeg: 0 })
    expect(spatialProfileFor({ hrtf: { strength: 0 } }).hrtf).toEqual({ strength: 0, azimuthDeg: 0, elevationDeg: 0 })
    expect(hrtfConfigValid({ strength: 1.2 })).toBe(false)
    expect(hrtfConfigValid({ strength: 0.5, azimuthDeg: 120 })).toBe(false)
    expect(hrtfConfigValid({ strength: 0.5, elevationDeg: -60 })).toBe(false)
    expect(() => spatialProfileFor({ reverb: { size: 0.5, level: 0.5, decay: 0.05 } })).toThrow()
    expect(() => spatialProfileFor({ reverb: { size: 0.5, level: 0.5, preDelayMs: 120 } })).toThrow()
  })
})

describe('loudness levelling, global mix and HRTF headroom', () => {
  it('passes a validated loudness configuration through', () => {
    const profile = spatialProfileFor({ loudness: { targetDb: -20, rangeDb: 8, speed: 0.4 } })
    expect(profile.loudness).toEqual({ targetDb: -20, rangeDb: 8, speed: 0.4 })
    expect(spatialProfileFor({}).loudness).toBeUndefined()
    expect(loudnessConfigValid({ targetDb: -18, rangeDb: 6, speed: 0.5 })).toBe(true)
    expect(loudnessConfigValid({ targetDb: -40, rangeDb: 6, speed: 0.5 })).toBe(false)
    expect(loudnessConfigValid({ targetDb: -18, rangeDb: 13, speed: 0.5 })).toBe(false)
    expect(loudnessConfigValid({ targetDb: -18, rangeDb: 6, speed: 1.5 })).toBe(false)
    // An invalid loudness payload is ignored rather than silently half-applied.
    expect(spatialProfileFor({ loudness: { targetDb: -18, rangeDb: 99, speed: 0.5 } }).loudness).toBeUndefined()
  })

  it('carries the global wet/dry mix only when it is not at full strength', () => {
    const half = spatialProfileFor({ mix: 0.4, reverb: 'room' })
    expect(half.mix).toBe(0.4)
    expect(spatialProfileFor({ mix: 1, reverb: 'room' })).not.toHaveProperty('mix')
    expect(spatialProfileFor({ mix: 0 }).mix).toBe(0)
    expect(spatialProfileFor({ mix: 5 })).not.toHaveProperty('mix')
    expect(spatialProfileFor({ mix: -2 }).mix).toBe(0)
    // The legacy positional entry point forwards the tuning object too.
    const tuned = spatialProfile(undefined, undefined, [], undefined, undefined, undefined, undefined, { mix: 0.5 })
    expect(tuned.mix).toBe(0.5)
  })

  it('reserves headroom for the HRTF crossfeed peak', () => {
    const dryProfile = spatialProfileFor({})
    expect(dryProfile.dry).toBe(1)
    const hrtf = spatialProfileFor({ hrtf: { strength: 0.5 } })
    // own gain + filtered crossfeed = 0.91 + 0.48 * 0.7 = 1.246 -> dry trimmed below 1.
    expect(hrtf.dry).toBeLessThan(0.85)
    expect(hrtf.dry).toBeGreaterThan(0.7)
    const zero = spatialProfileFor({ hrtf: { strength: 0 } })
    expect(zero.dry).toBe(1)
    // Adding HRTF never makes the output peak louder than the same profile without it.
    const eq = { equalizerBands: [3, 2, 1, 0, 0, 0, 0, 1, 2, 3] }
    expect(spatialProfileFor({ ...eq, hrtf: { strength: 0.8 } }).dry)
      .toBeLessThanOrEqual(spatialProfileFor(eq).dry)
  })
})
