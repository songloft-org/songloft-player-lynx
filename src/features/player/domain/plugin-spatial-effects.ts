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

/**
 * Numeric reverb tuning: `size` 0 = small room .. 1 = large hall, `level`
 * 0..1 wet amount. Supplying `decay`, `damping` or `preDelayMs` switches the
 * native host to a real convolution impulse response (IR), where `decay` is
 * the RT60 tail in seconds, `damping` rolls off highs in the tail and
 * `preDelayMs` is the gap before the reverb onset.
 */
export interface ReverbConfig {
  size: number
  level: number
  decay?: number
  damping?: number
  preDelayMs?: number
}

/** Convolution reverb resolved for the native processor. */
export interface ConvolutionConfig {
  decaySec: number
  damping: number
  preDelayMs: number
  wetGain: number
}

/** Binaural HRTF crossfeed: `strength` wet mix, angles in degrees. */
export interface HrtfConfig {
  strength: number
  azimuthDeg?: number
  elevationDeg?: number
}

/** Numeric stereo width: `width` scales the side channel, `focus` lifts the centre image. */
export interface WidthConfig {
  width: number
  focus?: number
}

export interface DynamicsConfig {
  thresholdDb: number
  ratio: number
  attackMs: number
  releaseMs: number
  makeupDb: number
  kneeDb?: number
  autoMakeup?: boolean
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

/** Low-band module: split below `crossoverHz`, boost, add harmonics, adapt to speaker size. */
export interface BassConfig {
  gainDb: number
  crossoverHz: number
  harmonic: number
  speakerSize: number
  preventClip: boolean
}

/** Presence / air with dynamic de-essing. */
export interface ClarityConfig {
  amountDb: number
  airDb: number
  deEss: number
}

/** Hearing protection, 0 = off .. 1 = strongest. */
export interface ProtectionConfig {
  strength: number
}

/** Final output trim and limiter ceiling. */
export interface OutputConfig {
  gainDb: number
  limiterThresholdDb: number
}

/**
 * Automatic loudness levelling (AGC): track the running level and steer it
 * toward `targetDb` (RMS dBFS) by at most `rangeDb` decibels either way.
 * `speed` 0 = slow/transparent .. 1 = fast.
 */
export interface LoudnessConfig {
  targetDb: number
  rangeDb: number
  speed: number
}

export const ROTATION_RATE_MIN = 0.05
export const ROTATION_RATE_MAX = 2
export const ROTATION_DEPTH_MAX = 1

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key))
}

export function rotationValid(value: unknown): value is RotationConfig {
  if (!isPlainObject(value)) return false
  // Extra fields (e.g. `phase`) are silently echoed by the bridge but never
  // reach the native profile. Reject them so the receipt matches the write.
  if (!onlyKeys(value, ['rateHz', 'depth'])) return false
  const { rateHz, depth } = value
  return within(rateHz, ROTATION_RATE_MIN, ROTATION_RATE_MAX) &&
    within(depth, 0, ROTATION_DEPTH_MAX)
}

export function reverbConfigValid(value: unknown): value is ReverbConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['size', 'level', 'decay', 'damping', 'preDelayMs'])) return false
  const { size, level, decay, damping, preDelayMs } = value
  return within(size, 0, 1) && within(level, 0, 1) &&
    (decay === undefined || within(decay, 0.2, 3)) &&
    (damping === undefined || within(damping, 0, 1)) &&
    (preDelayMs === undefined || within(preDelayMs, 0, 80))
}

/** True when the reverb config asks for convolution IR instead of early taps. */
export function reverbUsesConvolution(config: ReverbConfig): boolean {
  return config.decay !== undefined || config.damping !== undefined || config.preDelayMs !== undefined
}

export function hrtfConfigValid(value: unknown): value is HrtfConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['strength', 'azimuthDeg', 'elevationDeg'])) return false
  const { strength, azimuthDeg, elevationDeg } = value
  return within(strength, 0, 1) &&
    (azimuthDeg === undefined || within(azimuthDeg, -90, 90)) &&
    (elevationDeg === undefined || within(elevationDeg, -45, 45))
}

export function widthConfigValid(value: unknown): value is WidthConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['width', 'focus'])) return false
  const { width, focus } = value
  return within(width, 1.0, 1.5) && (focus === undefined || within(focus, 0, 1))
}

export function dynamicsConfigValid(value: unknown): value is DynamicsConfig {
  if (!isPlainObject(value)) return false
  if (!onlyKeys(value, ['thresholdDb', 'ratio', 'attackMs', 'releaseMs', 'makeupDb', 'kneeDb', 'autoMakeup'])) return false
  const { thresholdDb, ratio, attackMs, releaseMs, makeupDb, kneeDb, autoMakeup } = value
  if (autoMakeup !== undefined && typeof autoMakeup !== 'boolean') return false
  return within(thresholdDb, -40, 0) && within(ratio, 1, 20) &&
    within(attackMs, 1, 200) && within(releaseMs, 20, 1000) && within(makeupDb, 0, 12) &&
    (kneeDb === undefined || within(kneeDb, 0, 24))
}

export function textureConfigValid(value: unknown): value is TextureConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['drive', 'mix', 'noise'])) return false
  const { drive, mix, noise } = value
  return within(drive, 1, 4) && within(mix, 0, 1) && within(noise, 0, 0.05)
}

export function surroundConfigValid(value: unknown): value is SurroundConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['delayMs', 'rearGain', 'lfeGain'])) return false
  const { delayMs, rearGain, lfeGain } = value
  return within(delayMs, 5, 80) && within(rearGain, 0, 0.8) && within(lfeGain, 0, 0.5)
}

export function bassConfigValid(value: unknown): value is BassConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['gainDb', 'crossoverHz', 'harmonic', 'speakerSize', 'preventClip'])) return false
  const { gainDb, crossoverHz, harmonic, speakerSize, preventClip } = value
  return within(gainDb, 0, 12) && within(crossoverHz, 60, 200) &&
    within(harmonic, 0, 1) && within(speakerSize, 0, 1) && typeof preventClip === 'boolean'
}

export function clarityConfigValid(value: unknown): value is ClarityConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['amountDb', 'airDb', 'deEss'])) return false
  const { amountDb, airDb, deEss } = value
  return within(amountDb, 0, 8) && within(airDb, 0, 6) && within(deEss, 0, 1)
}

export function protectionConfigValid(value: unknown): value is ProtectionConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['strength'])) return false
  return within(value.strength, 0, 1)
}

export function outputConfigValid(value: unknown): value is OutputConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['gainDb', 'limiterThresholdDb'])) return false
  const { gainDb, limiterThresholdDb } = value
  return within(gainDb, -12, 12) && within(limiterThresholdDb, -12, 0)
}

export function loudnessConfigValid(value: unknown): value is LoudnessConfig {
  if (!isPlainObject(value) || !onlyKeys(value, ['targetDb', 'rangeDb', 'speed'])) return false
  const { targetDb, rangeDb, speed } = value
  return within(targetDb, -30, -12) && within(rangeDb, 0, 12) && within(speed, 0, 1)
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

export const REVERB_TUNING: Record<ReverbPreset, ReverbConfig> = {
  room: { size: 0, level: 0.5 },
  hall: { size: 0.5, level: 0.2 / 0.28 },
}

export const SIDE_GAIN: Record<StereoWidthPreset, number> = { subtle: 1.10, wide: 1.25 }

function assertPreset<T extends string>(value: T | undefined, presets: readonly T[], name: string): T {
  if (!value || !presets.includes(value)) throw new Error(`unsupported ${name} preset`)
  return value
}

/**
 * Parametric early-reflection impulse. The old fixed `room` / `hall` presets
 * are exactly size 0 / 0.5 with level 0.5 / 0.714, so preset output stays
 * unchanged while the plugin can now sweep room size and wet level.
 */
function impulse(config: ReverbConfig) {
  const { size, level } = config
  const origin = 9 + 12 * size
  const spacing = 6 + 10 * size
  const decay = 3.6 + 2.4 * size
  const taps = Array.from({ length: 12 }, (_, i) => {
    const milliseconds = origin + i * spacing + ((i * i * 7) % 5)
    const amplitude = Math.exp(-i / decay)
    const sign = i % 2 === 0 ? 1 : -1
    return { milliseconds, gain: sign * amplitude }
  })
  const total = taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)
  const l1 = 0.28 * level
  return taps.map(({ milliseconds, gain }) => ({ milliseconds, gain: gain * l1 / total }))
}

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

/** Auto makeup estimate shared with the native compressor. */
export function autoMakeupDb(config: Pick<DynamicsConfig, 'thresholdDb' | 'ratio'>): number {
  return (0 - config.thresholdDb) * (1 - 1 / config.ratio) * 0.6
}

export function effectiveMakeupDb(config: DynamicsConfig): number {
  return config.autoMakeup ? autoMakeupDb(config) : config.makeupDb
}

export type ReverbInput = ReverbPreset | ReverbConfig
export type WidthInput = StereoWidthPreset | WidthConfig
export type DynamicsInput = DynamicsPreset | DynamicsConfig
export type TextureInput = TexturePreset | TextureConfig
export type SurroundInput = SurroundPreset | SurroundConfig

export interface SpatialTuning {
  bass?: BassConfig
  clarity?: ClarityConfig
  protection?: ProtectionConfig
  output?: OutputConfig
  hrtf?: HrtfConfig
  loudness?: LoudnessConfig
  /** Wet/dry blend of the whole spatial chain: 0 = original signal, 1 = full effect. */
  mix?: number
}

export interface SpatialConfig extends SpatialTuning {
  reverb?: ReverbInput
  width?: WidthInput
  equalizerBands?: readonly number[]
  rotation?: RotationConfig
  dynamics?: DynamicsInput
  texture?: TextureInput
  surround?: SurroundInput
}

function resolveReverb(value: ReverbInput | undefined): ReverbConfig | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return REVERB_TUNING[assertPreset(value, REVERB_PRESETS, 'reverb')]
  if (reverbConfigValid(value)) {
    return {
      size: value.size, level: value.level,
      ...(value.decay !== undefined ? { decay: value.decay } : {}),
      ...(value.damping !== undefined ? { damping: value.damping } : {}),
      ...(value.preDelayMs !== undefined ? { preDelayMs: value.preDelayMs } : {}),
    }
  }
  throw new Error('unsupported reverb configuration')
}

function resolveWidth(value: WidthInput | undefined): { side: number; focus: number } {
  if (!value) return { side: 1, focus: 0 }
  if (typeof value === 'string') return { side: SIDE_GAIN[assertPreset(value, STEREO_WIDTH_PRESETS, 'stereoWidth')], focus: 0 }
  if (widthConfigValid(value)) return { side: value.width, focus: value.focus ?? 0 }
  throw new Error('unsupported stereoWidth configuration')
}

function resolveDynamics(value: DynamicsInput | undefined): DynamicsConfig | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return DYNAMICS_CONFIGS[assertPreset(value, DYNAMICS_PRESETS, 'dynamics')]
  if (dynamicsConfigValid(value)) {
    return {
      thresholdDb: value.thresholdDb, ratio: value.ratio, attackMs: value.attackMs,
      releaseMs: value.releaseMs, makeupDb: value.makeupDb,
      ...(value.kneeDb !== undefined ? { kneeDb: value.kneeDb } : {}),
      ...(value.autoMakeup !== undefined ? { autoMakeup: value.autoMakeup } : {}),
    }
  }
  throw new Error('unsupported dynamics configuration')
}

function resolveTexture(value: TextureInput | undefined): TextureConfig | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return TEXTURE_CONFIGS[assertPreset(value, TEXTURE_PRESETS, 'texture')]
  if (textureConfigValid(value)) return { drive: value.drive, mix: value.mix, noise: value.noise }
  throw new Error('unsupported texture configuration')
}

function resolveSurround(value: SurroundInput | undefined): SurroundConfig | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return SURROUND_CONFIGS[assertPreset(value, SURROUND_PRESETS, 'surround')]
  if (surroundConfigValid(value)) return { delayMs: value.delayMs, rearGain: value.rearGain, lfeGain: value.lfeGain }
  throw new Error('unsupported surround configuration')
}

export function spatialProfileFor(config: SpatialConfig) {
  const dynamics = resolveDynamics(config.dynamics)
  const texture = resolveTexture(config.texture)
  const surround = resolveSurround(config.surround)
  const reverbConfig = resolveReverb(config.reverb)
  const { side, focus } = resolveWidth(config.width)
  const midGain = 1 + 0.35 * focus
  const convolution = reverbConfig && reverbUsesConvolution(reverbConfig)
  const taps = reverbConfig && !convolution ? impulse(reverbConfig) : []
  const wetL1 = reverbConfig ? 0.28 * reverbConfig.level : 0
  const dry = reverbConfig ? 0.94 : 1
  const bands = config.equalizerBands ?? []
  const bass = config.bass && bassConfigValid(config.bass) ? config.bass : undefined
  const clarity = config.clarity && clarityConfigValid(config.clarity) ? config.clarity : undefined
  const protection = config.protection && protectionConfigValid(config.protection) ? config.protection : undefined
  const output = config.output && outputConfigValid(config.output) ? config.output : undefined
  const hrtf = config.hrtf && hrtfConfigValid(config.hrtf)
    ? {
      strength: config.hrtf.strength,
      azimuthDeg: config.hrtf.azimuthDeg ?? 0,
      elevationDeg: config.hrtf.elevationDeg ?? 0,
    }
    : undefined
  const loudness = config.loudness && loudnessConfigValid(config.loudness)
    ? { targetDb: config.loudness.targetDb, rangeDb: config.loudness.rangeDb, speed: config.loudness.speed }
    : undefined
  const mix = typeof config.mix === 'number' && Number.isFinite(config.mix)
    ? Math.min(1, Math.max(0, config.mix))
    : 1

  // Native profiles enforce (dry + Σ|tap|) * side <= 1. Normalise once to that
  // ceiling instead of additionally dividing by width, makeup, texture and
  // surround factors one after another.
  const l1 = dry + (convolution ? wetL1 : taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0))
  const protocolGain = 1 / (l1 * side)

  // Composite peak estimate: decorrelated reflections and rear channels add
  // by energy, while EQ and makeup raise the instantaneous peak. Bass and
  // clarity boosts only shape a frequency band, so they use a small energy
  // weight instead of their full linear gain; the processor's limiter
  // catches the rest.
  const reverbPeak = convolution
    ? Math.sqrt(dry * dry + wetL1 * wetL1)
    : Math.sqrt(dry * dry + taps.reduce((sum, tap) => sum + tap.gain * tap.gain, 0))
  const widthPeak = Math.sqrt(1 + (side * side - 1) * 0.35) *
    Math.sqrt(1 + (midGain * midGain - 1) * 0.5)
  const surroundPeak = surround
    ? Math.sqrt(1 + (surround.rearGain ** 2 + surround.lfeGain ** 2) * 0.35) : 1
  const makeup = dynamics ? 10 ** (effectiveMakeupDb(dynamics) / 20) : 1
  const eqGain = equalizerEnergyGain(bands)
  const bassPeak = bass ? Math.sqrt(1 + (10 ** (bass.gainDb / 10) - 1) * 0.15) : 1
  const clarityPeak = clarity ? Math.sqrt(1 + (10 ** (clarity.amountDb / 10) - 1) * 0.15) : 1
  // HRTF crossfeed adds a delayed low-passed copy of the opposite channel;
  // its worst-case peak is the own gain plus the (partly filtered) crossfeed.
  const hrtfPeak = hrtf && hrtf.strength > 0
    ? (1 - 0.18 * hrtf.strength) + (0.28 + 0.4 * hrtf.strength) * 0.7
    : 1
  const combinedPeak = reverbPeak * widthPeak * surroundPeak * makeup * eqGain * bassPeak * clarityPeak * hrtfPeak
  const peakGain = combinedPeak > 1 ? 0.98 / combinedPeak : 1
  const gain = Math.min(protocolGain, peakGain)
  const convolutionProfile: ConvolutionConfig | undefined = convolution && reverbConfig
    ? {
      decaySec: reverbConfig.decay ?? 0.5 + 2 * reverbConfig.size,
      damping: reverbConfig.damping ?? 0.4,
      preDelayMs: reverbConfig.preDelayMs ?? 0,
      wetGain: wetL1 * gain,
    }
    : undefined

  return {
    side, dry: dry * gain, taps: taps.map(tap => ({ ...tap, gain: tap.gain * gain })),
    ...(midGain !== 1 ? { midGain } : {}),
    ...(config.rotation ? { rotation: { rateHz: config.rotation.rateHz, depth: config.rotation.depth } } : {}),
    ...(dynamics ? { dynamics } : {}),
    ...(texture ? { texture } : {}),
    ...(surround ? { surround } : {}),
    ...(convolutionProfile ? { convolution: convolutionProfile } : {}),
    ...(bass ? { bass } : {}),
    ...(clarity ? { clarity } : {}),
    ...(protection ? { protection } : {}),
    ...(output ? { output } : {}),
    ...(hrtf ? { hrtf } : {}),
    ...(loudness ? { loudness } : {}),
    ...(mix !== 1 ? { mix } : {}),
  }
}

export function spatialProfile(
  reverbPreset?: ReverbInput,
  widthPreset?: WidthInput,
  equalizerBands: readonly number[] = [],
  rotation?: RotationConfig,
  dynamicsPreset?: DynamicsInput,
  texturePreset?: TextureInput,
  surroundPreset?: SurroundInput,
  tuning: SpatialTuning = {},
) {
  return spatialProfileFor({
    reverb: reverbPreset,
    width: widthPreset,
    equalizerBands,
    rotation,
    dynamics: dynamicsPreset,
    texture: texturePreset,
    surround: surroundPreset,
    ...tuning,
  })
}
