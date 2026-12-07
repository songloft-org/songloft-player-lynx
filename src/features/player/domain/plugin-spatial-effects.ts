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
  light: { thresholdDb: -24, ratio: 2, attackMs: 20, releaseMs: 180, makeupDb: 1 },
  medium: { thresholdDb: -18, ratio: 4, attackMs: 10, releaseMs: 160, makeupDb: 2 },
  heavy: { thresholdDb: -14, ratio: 8, attackMs: 5, releaseMs: 120, makeupDb: 3 },
}

export const TEXTURE_CONFIGS: Record<TexturePreset, TextureConfig> = {
  vinyl: { drive: 1.1, mix: 0.18, noise: 0.012 },
  tube: { drive: 2.2, mix: 0.45, noise: 0 },
  tape: { drive: 1.6, mix: 0.3, noise: 0.004 },
}

export const SURROUND_CONFIGS: Record<SurroundPreset, SurroundConfig> = {
  virtual51: { delayMs: 23, rearGain: 0.32, lfeGain: 0.18 },
  cinema: { delayMs: 31, rearGain: 0.45, lfeGain: 0.24 },
}

function assertPreset<T extends string>(value: T | undefined, presets: readonly T[], name: string): T {
  if (!value || !presets.includes(value)) throw new Error(`unsupported ${name} preset`)
  return value
}

// The same sparse impulse response is sent to every host. Varying the
// spacing and signs gives a decaying diffuse tail without feeding audio
// back into the player or extending the media timeline.
function impulse(preset: ReverbPreset) {
  const room = preset === 'room'
  const taps = Array.from({ length: 48 }, (_, i) => {
    const milliseconds = (room ? 11 : 23) + i * (room ? 7 : 17) + (i * i * 13 % 17) / 4
    const gain = (i % 4 < 2 ? 1 : -1) * Math.exp(-i / (room ? 10 : 15))
    return { milliseconds, gain }
  })
  const total = taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  return taps.map(({ milliseconds, gain }) => ({
    milliseconds, gain: gain * (room ? 0.38 : 0.58) / total,
  }))
}

const reverb = { room: impulse('room'), hall: impulse('hall') }
const sideGain = { subtle: 1.2, wide: 1.5 }

// Estimate the overlapping boosts from the ten EQ bands. Broad peaks cover
// the one-octave filters and their neighbours. At the ends, allow the full
// shelf boost used by Web. Negative bands do not offset this headroom.
function equalizerHeadroom(bands: readonly number[]) {
  const boosts = bands.flatMap((gain, index) => {
    if (gain <= 0) return []
    const amplitude = 10 ** (gain / 20)
    return [{ gain, index, center: EQ_CENTER_FREQS[index], amplitude }]
  })
  if (boosts.length === 0) return 1

  let peakDb = 0
  for (let step = 0; step <= 132; step++) {
    const frequency = 10 * 2 ** (step / 12)
    let boostDb = 0
    for (const { gain, index, center, amplitude } of boosts) {
      const distance = frequency / center - center / frequency
      const ratio = distance * distance * 0.5
      const peak = 10 * Math.log10((ratio + amplitude) / (ratio + 1 / amplitude))
      const shelf = (index === 0 && frequency <= center * 2) ||
        (index === EQ_CENTER_FREQS.length - 1 && frequency >= center / 2)
      boostDb += shelf ? gain : peak
    }
    peakDb = Math.max(peakDb, boostDb)
  }
  // Leave additional room for transient peaks and platform EQ bandwidths.
  return 10 ** (-(peakDb + 2) / 20)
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
  const texture = texturePreset ? TEXTURE_CONFIGS[assertPreset(texturePreset, TEXTURE_PRESETS, 'texture')] : undefined
  const surround = surroundPreset ? SURROUND_CONFIGS[assertPreset(surroundPreset, SURROUND_PRESETS, 'surround')] : undefined
  const side = widthPreset ? sideGain[widthPreset] : 1
  const taps = reverbPreset ? reverb[reverbPreset] : []
  const dry = taps.length === 0 ? 1 : 0.9
  // Reserve peak headroom for the sum of the dry signal and all reflections.
  // Rotation uses equal-power panning (cos/sin ≤ 1), so it needs no extra gain.
  const peak = dry + taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  const makeup = dynamics ? 10 ** (dynamics.makeupDb / 20) : 1
  const textureGain = texture ? 1 + texture.noise + Math.max(0, texture.drive - 1) * texture.mix : 1
  const surroundGain = surround ? 1 + surround.rearGain + surround.lfeGain : 1
  const gain = equalizerHeadroom(equalizerBands) / (peak * side * makeup * textureGain * surroundGain)
  return {
    side, dry: dry * gain, taps: taps.map(tap => ({ ...tap, gain: tap.gain * gain })),
    ...(rotation ? { rotation: { rateHz: rotation.rateHz, depth: rotation.depth } } : {}),
    ...(dynamics ? { dynamics } : {}),
    ...(texture ? { texture } : {}),
    ...(surround ? { surround } : {}),
  }
}
