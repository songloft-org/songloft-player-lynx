import { EQ_CENTER_FREQS } from '../../../native/audio-types.js'
import { clampGain } from './eq-presets.js'
import { scaledImpulse } from './plugin-spatial-effects.js'

/**
 * Kugou-style preset sound effects for the user's own playback.
 *
 * The original Web Audio engine (kept in the plugin backup) described each
 * effect with six EQ bands (120/320/1000/3000/8000/12000 Hz) plus four
 * post-processes: mid/side stereo widening (`w`), a short room reverb (`rv`),
 * a low shelf (`bs`) and light compression (`cmp`). The vinyl preset adds a
 * soft-clip waveshaper. None of that can run on the host's own playback, so
 * these presets are expressed in the very same profile the four native hosts
 * already understand: a 10-band EQ plus a `spatial` stage. Widening maps to
 * the mid/side `side` coefficient, reverb to the sparse tap list, compression
 * and the vinyl shaper to two new optional stages the hosts apply after the
 * spatial filters (old hosts ignore them).
 *
 * Kept purely compositional and dependency-free so it can be unit-tested and
 * reused by the store without touching audio.
 */

export const SOUND_EFFECT_NAMES = [
  'original', 'd3', 'bass', 'hifi', 'space', 'concert',
  'gufeng', 'vocal', 'surround', 'rotate', 'vinyl',
] as const

export type SoundEffectName = typeof SOUND_EFFECT_NAMES[number]

/** Six source bands from the original Web Audio effect engine. */
const SOURCE_FREQS = [120, 320, 1000, 3000, 8000, 12000] as const

interface EffectSpec {
  /** Six EQ gains in dB at SOURCE_FREQS. */
  eq: readonly number[]
  /** Mid/side widening factor; 1 = untouched, ~1.5 = wide. */
  width: number
  /** Reverb mix 0..1; scaled into the tap list. */
  reverb: number
  /** Low shelf boost in dB, folded into the two lowest target bands. */
  bass: number
  /** Compression amount 0..1. */
  compression: number
  /** Vinyl soft-clip amount 0..1; only the vinyl preset is non-zero. */
  vinyl: number
}

const SPECS: Record<SoundEffectName, EffectSpec> = {
  original: { eq: [0, 0, 0, 0, 0, 0], width: 1, reverb: 0, bass: 0, compression: 0, vinyl: 0 },
  d3:       { eq: [1, -1, 0.5, 2.5, 3, 2], width: 1.65, reverb: 0.1, bass: 1.5, compression: 0.2, vinyl: 0 },
  bass:     { eq: [5, 1, 0, -0.5, -1, -1], width: 1.05, reverb: 0, bass: 8, compression: 0.3, vinyl: 0 },
  hifi:     { eq: [0.5, 0, 0, 1, 2, 2.5], width: 1.2, reverb: 0.14, bass: 0.5, compression: 0.1, vinyl: 0 },
  space:    { eq: [0, -1, 0, 1.5, 3, 3.5], width: 2, reverb: 0.28, bass: 1, compression: 0.1, vinyl: 0 },
  concert:  { eq: [-1, -1, 1.5, 2, 1, -0.5], width: 1.5, reverb: 0.42, bass: 0.5, compression: 0.25, vinyl: 0 },
  gufeng:   { eq: [0.5, -0.5, 2, 1.5, 0, -1], width: 1.3, reverb: 0.24, bass: 1, compression: 0.15, vinyl: 0 },
  vocal:    { eq: [-2, 0, 3, 4, 1, -1], width: 1.1, reverb: 0.08, bass: 0, compression: 0.35, vinyl: 0 },
  surround: { eq: [0.5, -0.5, 1, 2, 2.5, 1.5], width: 1.8, reverb: 0.18, bass: 1, compression: 0.15, vinyl: 0 },
  rotate:   { eq: [1, -1, 0.5, 2, 2.5, 2], width: 1.4, reverb: 0.12, bass: 1.5, compression: 0.15, vinyl: 0 },
  vinyl:    { eq: [-3, 2, 1, -1, -4, -8], width: 1, reverb: 0.05, bass: 2, compression: 0.3, vinyl: 0.85 },
}

export function isSoundEffectName(value: unknown): value is SoundEffectName {
  return typeof value === 'string' && (SOUND_EFFECT_NAMES as readonly string[]).includes(value)
}

/**
 * Log-frequency linear interpolation of the six source bands onto the host's
 * ten EQ bands. Bands outside the source range clamp to the nearest endpoint,
 * matching how the Web engine left the ends of its graph flat.
 */
export function projectEqBands(eq: readonly number[]): number[] {
  return EQ_CENTER_FREQS.map((target) => {
    let index = 0
    while (index < SOURCE_FREQS.length - 2 && target > SOURCE_FREQS[index + 1]) index++
    const lowFreq = SOURCE_FREQS[index]
    const highFreq = SOURCE_FREQS[index + 1]
    const raw = Math.log(target / lowFreq) / Math.log(highFreq / lowFreq)
    // Bands beyond the source range clamp to the nearest endpoint gain.
    const ratio = Math.max(0, Math.min(1, raw))
    const value = eq[index] + (eq[index + 1] - eq[index]) * ratio
    return clampGain(Math.round(value * 10) / 10)
  })
}

/** Full ten-band curve including the low shelf folded into the bass region. */
export function soundEffectBands(name: SoundEffectName): number[] {
  const spec = SPECS[name]
  const bands = projectEqBands(spec.eq)
  if (spec.bass > 0) {
    // The 31/62 Hz bands carry the shelf; the 125 Hz band gets half so the
    // boost does not end abruptly between the shelf and the first source band.
    bands[0] = clampGain(bands[0] + spec.bass)
    bands[1] = clampGain(bands[1] + spec.bass)
    bands[2] = clampGain(bands[2] + spec.bass * 0.5)
  }
  return bands
}

/** Post-EQ parameters a host can apply; all values are bounded and finite. */
export interface SoundEffectStages {
  width: number
  reverb: number
  compression: number
  vinyl: number
}

export function soundEffectStages(name: SoundEffectName): SoundEffectStages {
  const spec = SPECS[name]
  return {
    width: spec.width,
    reverb: spec.reverb,
    compression: spec.compression,
    vinyl: spec.vinyl,
  }
}

/**
 * The native profile shared by all four hosts. `compression` and `vinyl` are
 * new optional stages; a host that does not understand them simply ignores the
 * extra keys, which keeps the payload backwards-compatible with older builds.
 */
export interface SoundEffectProfile {
  gains: number[]
  frequencies: readonly number[]
  spatial: { side: number; dry: number; taps: { milliseconds: number; gain: number }[] }
  compression: number
  vinyl: number
}

/**
 * Build a complete native profile for a preset.
 *
 * Every host validates `(dry + Σ|tap.gain|) * side <= 1.00001`. Widening above
 * 1.0 multiplies the whole signal, so the wet/dry mix has to be scaled down by
 * the width factor before it is handed over — otherwise wide presets (space,
 * d3) are rejected by the native side.
 */
export function soundEffectProfile(name: SoundEffectName): SoundEffectProfile {
  const gains = soundEffectBands(name)
  const stages = soundEffectStages(name)
  const side = stages.width
  const taps = scaledImpulse(true, stages.reverb)
  // Reserve headroom for the widening gain so the profile passes host checks.
  const peak = 1 + taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  const scale = 1 / (peak * Math.max(1, side))
  const dry = taps.length ? 0.9 * scale : scale
  return {
    gains,
    frequencies: EQ_CENTER_FREQS,
    spatial: {
      side,
      dry,
      taps: taps.map(tap => ({ milliseconds: tap.milliseconds, gain: tap.gain * scale })),
    },
    compression: stages.compression,
    vinyl: stages.vinyl,
  }
}

/** `'original'` clears everything; represented as a flat, passthrough profile. */
export function isOriginalEffect(name: SoundEffectName): boolean {
  return name === 'original'
}
