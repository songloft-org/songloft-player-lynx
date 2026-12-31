import { EQ_CENTER_FREQS } from '../../../native/audio-types.js'

export const REVERB_PRESETS = ['room', 'hall'] as const
export const STEREO_WIDTH_PRESETS = ['subtle', 'wide'] as const
export const DYNAMICS_PRESETS = ['light', 'medium', 'heavy'] as const
export const TEXTURE_PRESETS = ['vinyl', 'tube', 'tape'] as const
export const SURROUND_PRESETS = ['virtual51', 'cinema'] as const

export type ReverbPreset = typeof REVERB_PRESETS[number]
export type StereoWidthPreset = typeof STEREO_WIDTH_PRESETS[number]
export type DynamicsPreset = typeof DYNAMICS_PRESETS[number]
export type TexturePreset = typeof TEXTURE_PRESETS[number]
export type SurroundPreset = typeof SURROUND_PRESETS[number]

/** Time-varying stereo pan. `rateHz` is cycles per second, `depth` is amplitude 0..1. */
export interface RotationConfig {
  rateHz: number
  depth: number
}

export interface DynamicsConfig {
  thresholdDb: number
  ratio: number
  attackMs: number
  releaseMs: number
  makeupDb: number
}

export interface TextureConfig {
  drive: number
  mix: number
  noise: number
}

export interface SurroundConfig {
  delayMs: number
  rearGain: number
  lfeGain: number
}

export const ROTATION_RATE_MIN = 0.05
export const ROTATION_RATE_MAX = 2
export const ROTATION_DEPTH_MAX = 1

export function rotationValid(value: unknown): value is RotationConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  // Extra fields (e.g. `phase`) are silently echoed by the bridge but never
  // reach the native profile. Reject them so the receipt matches the write.
  if (keys.some(key => key !== 'rateHz' && key !== 'depth')) return false
  const { rateHz, depth } = value as Partial<RotationConfig>
  return typeof rateHz === 'number' && Number.isFinite(rateHz) &&
    rateHz >= ROTATION_RATE_MIN && rateHz <= ROTATION_RATE_MAX &&
    typeof depth === 'number' && Number.isFinite(depth) &&
    depth >= 0 && depth <= ROTATION_DEPTH_MAX
}

export const DYNAMICS_CONFIGS: Record<DynamicsPreset, DynamicsConfig> = {
  light: { thresholdDb: -24, ratio: 2, attackMs: 20, releaseMs: 180, makeupDb: 0.5 },
  medium: { thresholdDb: -18, ratio: 4, attackMs: 10, releaseMs: 160, makeupDb: 1 },
  heavy: { thresholdDb: -14, ratio: 8, attackMs: 5, releaseMs: 120, makeupDb: 1.5 },
}

export const TEXTURE_CONFIGS: Record<TexturePreset, TextureConfig> = {
  vinyl: { drive: 1.1, mix: 0.18, noise: 0.012 },
  tube: { drive: 2.2, mix: 0.45, noise: 0 },
  tape: { drive: 1.6, mix: 0.3, noise: 0.004 },
}

/**
 * Short, decorrelated early reflections inside the Haas fusion window. They
 * give width and envelopment without the opposite-polarity comb filtering and
 * slapback echo of the old 23/31 ms delay lines.
 */
export const SURROUND_CONFIGS: Record<SurroundPreset, SurroundConfig> = {
  virtual51: { delayMs: 12, rearGain: 0.18, lfeGain: 0.10 },
  cinema: { delayMs: 16, rearGain: 0.24, lfeGain: 0.14 },
}

function assertPreset<T extends string>(value: T | undefined, presets: readonly T[], name: string): T {
  if (!value || !presets.includes(value)) throw new Error(`unsupported ${name} preset`)
  return value
}

/**
 * A compact early-reflection impulse. The old 48-tap sparse tail had an L1
 * amplitude of 0.38..0.58, forcing the dry signal down to ~0.6 before stereo
 * width was even applied. Twelve decaying taps at a fraction of that L1 keep
 * the room feel while leaving the dry signal nearly intact.
 */
function impulse(preset: ReverbPreset) {
  const room = preset === 'room'
  const taps = Array.from({ length: 12 }, (_, i) => {
    const milliseconds = (room ? 9 : 15) + i * (room ? 6 : 11) + ((i * i * 7) % 5)
    const decay = Math.exp(-i / (room ? 3.6 : 4.8))
    const sign = i % 2 === 0 ? 1 : -1
    return { milliseconds, gain: sign * decay }
  })
  const total = taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  const l1 = room ? 0.14 : 0.20
  return taps.map(({ milliseconds, gain }) => ({ milliseconds, gain: gain * l1 / total }))
}

const reverb = { room: impulse('room'), hall: impulse('hall') }
const sideGain = { subtle: 1.10, wide: 1.25 }

/**
 * Actual composite peak of the ten peaking EQ bands. Overlapping bands are
 * combined by their real one-octave response (amplitude product), not by
 * adding every positive dB gain as if all filters peaked at the same
 * frequency, and without a blanket extra penalty on top.
 */
export function equalizerPeakGain(bands: readonly number[]): number {
  const boosted = bands.flatMap((gain, index) =>
    gain > 0 ? [{ gain, center: EQ_CENTER_FREQS[index] }] : [],
  )
  if (boosted.length === 0) return 1
  let peakDb = 0
  for (let step = 0; step <= 200; step++) {
    const frequency = 20 * 2 ** (step / 20)
    let boostDb = 0
    for (const { gain, center } of boosted) {
      const octaves = Math.log2(frequency / center)
      // One-octave peaking response: 1 at centre, ~0.25 at ±1 octave.
      const shape = Math.exp(-2 * Math.LN2 * octaves * octaves)
      boostDb += gain * shape
    }
    peakDb = Math.max(peakDb, boostDb)
  }
  return 10 ** (peakDb / 20)
}

/**
 * EQ loudness impact on overall level. Local boosts with matching cuts change
 * timbre but not total energy, so only a positive weighted-average boost needs
 * headroom; transient peaks are caught by the processor's soft limiter.
 */
export function equalizerEnergyGain(bands: readonly number[]): number {
  const weights = [0.5, 0.7, 1, 1.2, 1.2, 1.2, 1.1, 1, 0.9, 0.8]
  const total = weights.reduce((sum, w) => sum + w, 0)
  let meanDb = 0
  for (let i = 0; i < bands.length; i++) meanDb += bands[i] * (weights[i] ?? 1)
  meanDb /= total
  return 10 ** (Math.max(0, meanDb) / 20)
}

export function spatialProfile(
  reverbPreset?: ReverbPreset,
  widthPreset?: StereoWidthPreset,
  equalizerBands: readonly number[] = [],
  rotation?: RotationConfig,
  dynamicsPreset?: DynamicsPreset,
  texturePreset?: TexturePreset,
  surroundPreset?: SurroundPreset,
) {
  const dynamics = dynamicsPreset ? DYNAMICS_CONFIGS[assertPreset(dynamicsPreset, DYNAMICS_PRESETS, 'dynamics')] : undefined
  const texture = texturePreset ? TEXTURE_CONFIGS[assertPreset(texturePreset, TEXTURE_PRESETS, texturePreset)] : undefined
  const surround = surroundPreset ? SURROUND_CONFIGS[assertPreset(surroundPreset, SURROUND_PRESETS, 'surround')] : undefined
  const side = widthPreset ? sideGain[widthPreset] : 1
  const taps = reverbPreset ? reverb[reverbPreset] : []
  const dry = taps.length === 0 ? 1 : 0.94

  // Native profiles enforce (dry + Σ|tap|) * side <= 1. Normalise once to that
  // ceiling instead of additionally dividing by width, makeup, texture and
  // surround factors one after another.
  const l1 = dry + taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  const protocolGain = 1 / (l1 * side)

  // Composite peak estimate: decorrelated reflections and rear channels add
  // by energy, while EQ and makeup raise the instantaneous peak.
  const reverbPeak = Math.sqrt(dry * dry + taps.reduce((sum, tap) => sum + tap.gain * tap.gain, 0))
  const widthPeak = Math.sqrt(1 + (side * side - 1) * 0.35)
  const surroundPeak = surround
    ? Math.sqrt(1 + (surround.rearGain ** 2 + surround.lfeGain ** 2) * 0.35) : 1
  const makeup = dynamics ? 10 ** (dynamics.makeupDb / 20) : 1
  const eqGain = equalizerEnergyGain(equalizerBands)
  const combinedPeak = reverbPeak * widthPeak * surroundPeak * makeup * eqGain
  const peakGain = combinedPeak > 1 ? 0.98 / combinedPeak : 1
  const gain = Math.min(protocolGain, peakGain)

  return {
    side, dry: dry * gain, taps: taps.map(tap => ({ ...tap, gain: tap.gain * gain })),
    ...(rotation ? { rotation: { rateHz: rotation.rateHz, depth: rotation.depth } } : {}),
    ...(dynamics ? { dynamics } : {}),
    ...(texture ? { texture } : {}),
    ...(surround ? { surround } : {}),
  }
}
