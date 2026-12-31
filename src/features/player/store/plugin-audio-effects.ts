import { readNativeModules } from '../../../native/native-modules.js'
import { desktopPluginAudioEffects } from '../../../desktop/audio.js'
import {
  EQ_BAND_COUNT, EQ_GAIN_MAX, EQ_GAIN_MIN, EQ_PRESET_NAMES, EQ_PRESETS, type EqPresetName,
} from '../domain/eq-presets.js'
import {
  DYNAMICS_PRESETS, REVERB_PRESETS, STEREO_WIDTH_PRESETS, SURROUND_PRESETS,
  TEXTURE_PRESETS, bassConfigValid, clarityConfigValid, dynamicsConfigValid,
  outputConfigValid, protectionConfigValid, reverbConfigValid, reverbUsesConvolution,
  hrtfConfigValid, loudnessConfigValid, rotationValid, spatialProfile, surroundConfigValid,
  textureConfigValid, widthConfigValid,
  type BassConfig, type ClarityConfig, type DynamicsConfig, type DynamicsInput,
  type DynamicsPreset, type HrtfConfig, type LoudnessConfig, type OutputConfig, type ProtectionConfig,
  type ReverbConfig, type ReverbInput, type ReverbPreset, type RotationConfig,
  type StereoWidthPreset, type SurroundConfig, type SurroundInput, type SurroundPreset,
  type TextureConfig, type TextureInput, type TexturePreset, type WidthConfig,
  type WidthInput,
} from '../domain/plugin-spatial-effects.js'
import { EQ_CENTER_FREQS } from '../../../native/audio-types.js'

interface NativePluginEffects {
  getPluginAudioEffects?: (callback: (mask: number, applied?: number) => void) => void
  setPluginAudioEffects?: (profile: string, callback: (applied: boolean) => void) => void
  getPluginEqualizerAvailable?: (callback: (available: boolean) => void) => void
  setPluginEqualizer?: (profile: string, callback: (applied: boolean) => void) => void
}

interface EffectMasks {
  supported: number
  applied?: number
}

/** Preset-only form (legacy plugins) or the numeric form (v2.13.18+ hosts). */
type PresetOr<P, C> = { preset: P } | C

interface AudioEffects {
  equalizer?: { preset: EqPresetName } | { bands: number[] }
  reverb?: PresetOr<ReverbPreset, ReverbConfig>
  stereoWidth?: PresetOr<StereoWidthPreset, WidthConfig>
  rotation?: RotationConfig
  dynamics?: PresetOr<DynamicsPreset, DynamicsConfig>
  texture?: PresetOr<TexturePreset, TextureConfig>
  surround?: PresetOr<SurroundPreset, SurroundConfig>
  bass?: BassConfig
  clarity?: ClarityConfig
  protection?: ProtectionConfig
  output?: OutputConfig
  hrtf?: HrtfConfig
  loudness?: LoudnessConfig
  /** Global wet/dry strength of the spatial chain, 0..1. */
  mix?: number
}

interface PlaybackSession {
  id: string
  owner: string
  applied: AudioEffects | null
  nativeTouched: boolean
}

let session: PlaybackSession | undefined
let generation = 0
let pendingWrite: Promise<void> = Promise.resolve()

function playbackAdapter() {
  const audio = desktopPluginAudioEffects() ??
    (readNativeModules()?.SongloftAudio as NativePluginEffects | undefined)
  if (typeof audio?.getPluginAudioEffects === 'function' && typeof audio.setPluginAudioEffects === 'function') {
    return {
      capabilities: () => nativeResult<EffectMasks>(reply =>
        audio.getPluginAudioEffects!((supported, applied) => reply({ supported, applied }))),
      write: (effects: AudioEffects | null, userEqBands?: readonly number[]) =>
        nativeResult<boolean>(reply => audio.setPluginAudioEffects!(nativeProfile(effects, userEqBands), reply)),
    }
  }
  if (typeof audio?.getPluginEqualizerAvailable === 'function' && typeof audio.setPluginEqualizer === 'function') {
    return {
      capabilities: async () => ({
        supported: (await nativeResult<boolean>(reply => audio.getPluginEqualizerAvailable!(reply))) ? 1 : 0,
      }),
      write: (effects: AudioEffects | null) => {
        const eq = effects?.equalizer
        const preset = eq && 'preset' in eq ? eq.preset : undefined
        return nativeResult<boolean>(reply => audio.setPluginEqualizer!(
          preset ? legacyEqualizer(preset) : '', reply,
        ))
      },
    }
  }
}

function nativeResult<T>(invoke: (callback: (result: T) => void) => void) {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('audio effect request timed out')), 3000)
    try {
      invoke((result) => {
        clearTimeout(timeout)
        resolve(result)
      })
    } catch (error) {
      clearTimeout(timeout)
      reject(error)
    }
  })
}

export function startPluginPlayback(owner?: string, preserveForOwner = false) {
  if (preserveForOwner && owner && session?.owner === owner) return
  endPluginPlayback()
  if (owner && playbackAdapter())
    session = { id: String(++generation), owner, applied: null, nativeTouched: false }
}

export function endPluginPlayback(owner?: string) {
  const current = session
  if (!current || (owner !== undefined && current.owner !== owner)) return
  session = undefined
  if (current.nativeTouched) {
    const audio = playbackAdapter()
    if (audio) pendingWrite = pendingWrite.then(async () => {
      if (!await audio.write(null)) throw new Error('audio effects could not be cleared')
    }).catch(error => { console.warn('Could not restore the user audio settings', error) })
  }
}

/**
 * Let a foreground plugin borrow the host's *current* playback so it can apply
 * effects to the song the user is already listening to, without having to start
 * its own playback first. This is what lets an effect-only plugin drop its
 * "pick a playlist → play it" button.
 *
 * A session is created only when there is no plugin-owned session yet, the host
 * is playing locally (not casting), the calling plugin is active, and a native
 * effect adapter exists. Everything after this — capability checks, the owner /
 * playbackId guard, serial writes, automatic restore on stop — reuses the exact
 * same machinery as plugin-initiated playback. The next host play/queue reset
 * clears the borrowed session just like any other.
 */
export function borrowHostPlayback(
  owner: string | undefined,
  hostPlaying: boolean,
  canWrite: () => boolean,
) {
  if (session !== undefined || !owner || !hostPlaying || !canWrite() || !playbackAdapter()) return
  session = { id: String(++generation), owner, applied: null, nativeTouched: false }
}

export function hasPluginAudioEffects() {
  return playbackAdapter() !== undefined
}

// Bit layout (native side: SongloftAudioEngine.pluginAudioEffects):
// 1 EQ presets, 8 custom EQ bands, 2 reverb, 4 stereo width, 16 rotation,
// 32 dynamics, 64 texture, 128 surround, 256 bass, 512 clarity,
// 1024 protection, 2048 output, 4096 numeric tuning for the five legacy
// spatial modules (reverb/width/dynamics/texture/surround),
// 8192 convolution reverb IR, 16384 HRTF binaural crossfeed.
const NUMERIC_MASK = 4096
const IR_MASK = 8192
const HRTF_MASK = 16384
const LOUDNESS_MASK = 32768
const MIX_MASK = 65536

function effectsForMask(mask: number) {
  const numeric = (mask & NUMERIC_MASK) !== 0
  const tuning = numeric ? { numeric: true } : {}
  const reverbTuning = numeric
    ? { numeric: true, ...(mask & IR_MASK ? { ir: true } : {}) }
    : {}
  return {
    ...(mask & 1 ? {
      equalizer: {
        presets: [...EQ_PRESET_NAMES],
        ...(mask & 8 ? { bands: { count: EQ_BAND_COUNT, min: EQ_GAIN_MIN, max: EQ_GAIN_MAX } } : {}),
      },
    } : {}),
    ...(mask & 2 ? { reverb: { presets: [...REVERB_PRESETS], ...reverbTuning } } : {}),
    ...(mask & 4 ? { stereoWidth: { presets: [...STEREO_WIDTH_PRESETS], ...tuning } } : {}),
    ...(mask & 16 ? { rotation: { rate: [0.05, 2], depth: [0, 1] } } : {}),
    ...(mask & 32 ? { dynamics: { presets: [...DYNAMICS_PRESETS], ...tuning } } : {}),
    ...(mask & 64 ? { texture: { presets: [...TEXTURE_PRESETS], ...tuning } } : {}),
    ...(mask & 128 ? { surround: { presets: [...SURROUND_PRESETS], ...tuning } } : {}),
    ...(mask & 256 ? {
      bass: { gainDb: [0, 12], crossoverHz: [60, 200], harmonic: [0, 1], speakerSize: [0, 1], preventClip: true },
    } : {}),
    ...(mask & 512 ? { clarity: { amountDb: [0, 8], airDb: [0, 6], deEss: [0, 1] } } : {}),
    ...(mask & 1024 ? { protection: { strength: [0, 1] } } : {}),
    ...(mask & 2048 ? { output: { gainDb: [-12, 12], limiterThresholdDb: [-12, 0] } } : {}),
    ...(mask & HRTF_MASK ? { hrtf: { strength: [0, 1], azimuthDeg: [-90, 90], elevationDeg: [-45, 45] } } : {}),
    ...(mask & LOUDNESS_MASK ? { loudness: { targetDb: [-30, -12], rangeDb: [0, 12], speed: [0, 1] } } : {}),
    ...(mask & MIX_MASK ? { mix: { min: 0, max: 1, default: 1 } } : {}),
  }
}

export async function getPluginAudioEffects(owner: string | undefined, localOutput: boolean) {
  const audio = localOutput ? playbackAdapter() : undefined
  const masks = await readEffectMasks(audio)
  const supported = effectsForMask(masks.supported)
  const activeSupport = masks.applied === undefined ? supported : effectsForMask(masks.supported & masks.applied)
  const current = localOutput && owner !== undefined && session?.owner === owner ? session : undefined
  const applied = current?.applied
  // Filter by the effect *variant* that is currently supported: a custom
  // 10-band curve must not be reported as applied when only presets remain.
  const active = applied && Object.fromEntries(
    Object.entries(applied).filter(([key, effect]) => {
      if (!Object.keys(activeSupport).includes(key)) return false
      const eq = activeSupport.equalizer
      if (key === 'equalizer' && effect && 'bands' in effect)
        return Boolean(eq && 'bands' in eq)
      return true
    }),
  )
  return {
    playbackId: current?.id ?? null,
    supported,
    applied: active && Object.keys(active).length ? active : null,
  }
}

async function readEffectMasks(audio: ReturnType<typeof playbackAdapter>): Promise<EffectMasks> {
  return await audio?.capabilities().catch(() => ({ supported: 0 })) ?? { supported: 0 }
}

type SupportedEffects = ReturnType<typeof effectsForMask>

function parseEffects(value: unknown): AudioEffects | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('effects must be an object')
  const entries = Object.entries(value)
  if (entries.length === 0) return null
  for (const [key, effect] of entries) {
    if (key === 'rotation') {
      if (!rotationValid(effect)) throw new Error('unsupported rotation configuration')
      continue
    }
    if (key === 'mix') {
      if (typeof effect !== 'number' || !Number.isFinite(effect) || effect < 0 || effect > 1)
        throw new Error('unsupported mix configuration')
      continue
    }
    if (key === 'bass' || key === 'clarity' || key === 'protection' || key === 'output' ||
        key === 'hrtf' || key === 'loudness') {
      const valid = key === 'bass' ? bassConfigValid(effect)
        : key === 'clarity' ? clarityConfigValid(effect)
        : key === 'protection' ? protectionConfigValid(effect)
        : key === 'hrtf' ? hrtfConfigValid(effect)
        : key === 'loudness' ? loudnessConfigValid(effect) : outputConfigValid(effect)
      if (!valid) throw new Error(`unsupported ${key} configuration`)
      continue
    }
    const presets: readonly string[] | undefined = key === 'equalizer' ? EQ_PRESET_NAMES
      : key === 'reverb' ? REVERB_PRESETS
      : key === 'stereoWidth' ? STEREO_WIDTH_PRESETS
      : key === 'dynamics' ? DYNAMICS_PRESETS
      : key === 'texture' ? TEXTURE_PRESETS
      : key === 'surround' ? SURROUND_PRESETS : undefined
    if (!presets) throw new Error('unsupported audio effect')
    if (key === 'equalizer' && effect && typeof effect === 'object' &&
        Object.keys(effect).length === 1 && Array.isArray((effect as { bands?: unknown }).bands)) {
      const bands = (effect as { bands: unknown[] }).bands
      if (bands.length !== EQ_BAND_COUNT || bands.some(gain =>
        typeof gain !== 'number' || !Number.isFinite(gain) || gain < EQ_GAIN_MIN || gain > EQ_GAIN_MAX))
        throw new Error('unsupported equalizer bands')
      continue
    }
    if (effect && typeof effect === 'object' && !Array.isArray(effect) &&
        Object.keys(effect).includes('preset')) {
      if (Object.keys(effect).length !== 1 ||
          !presets.includes((effect as { preset: string }).preset))
        throw new Error(`unsupported ${key} preset`)
      continue
    }
    // Numeric tuning for the five spatial modules (host bit 4096).
    const numericValid = key === 'reverb' ? reverbConfigValid(effect)
      : key === 'stereoWidth' ? widthConfigValid(effect)
      : key === 'dynamics' ? dynamicsConfigValid(effect)
      : key === 'texture' ? textureConfigValid(effect)
      : surroundConfigValid(effect)
    if (!numericValid) throw new Error(`unsupported ${key} configuration`)
  }
  return Object.fromEntries(entries) as AudioEffects
}

const NUMERIC_KEYS = ['reverb', 'stereoWidth', 'dynamics', 'texture', 'surround'] as const

function checkSupported(effects: AudioEffects, supported: SupportedEffects) {
  if (Object.keys(effects).some(key => !Object.keys(supported).includes(key)))
    throw new Error('unsupported audio effect')
  const eq = effects.equalizer
  if (eq && 'bands' in eq && !('bands' in (supported.equalizer ?? {})))
    throw new Error('unsupported audio effect')
  const support = supported as Record<string, { numeric?: boolean; ir?: boolean } | undefined>
  for (const key of NUMERIC_KEYS) {
    const effect = effects[key]
    if (effect && typeof effect === 'object' && !('preset' in effect) && !support[key]?.numeric)
      throw new Error('unsupported audio effect')
  }
  const reverb = effects.reverb
  if (reverb && typeof reverb === 'object' && !('preset' in reverb) &&
      reverbUsesConvolution(reverb) && !support.reverb?.ir)
    throw new Error('unsupported audio effect')
}

export async function setPluginAudioEffects(
  owner: string | undefined,
  playbackId: unknown,
  effects: unknown,
  canWrite: () => boolean,
  userEqBands?: readonly number[],
) {
  const audio = playbackAdapter()
  if (!audio) throw new Error('audio effects unavailable')
  const current = session
  if (!owner || !current || current.owner !== owner || current.id !== playbackId || !canWrite())
    throw new Error('playback session is no longer available')
  const applied = parseEffects(effects)
  const write = pendingWrite.then(async () => {
    if (applied) checkSupported(applied, effectsForMask((await readEffectMasks(audio)).supported))
    if (current !== session || !canWrite()) throw new Error('playback session is no longer available')
    if (applied === null && !current.nativeTouched) return null
    current.nativeTouched = true
    let success: boolean
    try {
      success = await audio.write(applied, userEqBands)
    } catch (error) {
      // A lost reply can leave a native profile installed. Restore the last
      // acknowledged state while this playback still owns the output.
      if (current === session) {
        const restored = await audio.write(current.applied, userEqBands).catch(() => false)
        if (restored === true && current.applied === null) current.nativeTouched = false
      }
      throw error
    }
    if (current !== session) throw new Error('playback session is no longer available')
    if (success !== true) throw new Error('audio effect could not be applied')
    current.applied = applied
    current.nativeTouched = applied !== null
    return applied
  })
  pendingWrite = write.then(() => {}, () => {})
  return write
}

function legacyEqualizer(preset: EqPresetName) {
  return JSON.stringify({ frequencies: EQ_CENTER_FREQS, gains: EQ_PRESETS[preset] })
}

function presetOrValue<P extends string, C>(value: PresetOr<P, C> | undefined): P | C | undefined {
  if (!value) return undefined
  if (typeof value === 'object' && 'preset' in value) return (value as { preset: P }).preset
  return value as C
}

function nativeProfile(effects: AudioEffects | null, userEqBands?: readonly number[]) {
  if (effects === null) return ''
  const eq = effects.equalizer
  const preset = eq && 'preset' in eq ? eq.preset : undefined
  const customBands = eq && 'bands' in eq ? eq.bands : undefined
  const reverb = presetOrValue(effects.reverb)
  const width = presetOrValue(effects.stereoWidth)
  const rotation = effects.rotation
  const dynamics = presetOrValue(effects.dynamics)
  const texture = presetOrValue(effects.texture)
  const surround = presetOrValue(effects.surround)
  const gains = customBands ?? (preset ? EQ_PRESETS[preset] : null)
  const spatialNeeded = Boolean(
    reverb || width || rotation || dynamics || texture || surround ||
    effects.bass || effects.clarity || effects.protection || effects.output || effects.hrtf ||
    effects.loudness || (effects.mix !== undefined && effects.mix !== 1),
  )
  return JSON.stringify({
    gains,
    frequencies: EQ_CENTER_FREQS,
    spatial: spatialNeeded
      ? spatialProfile(reverb, width, gains ?? userEqBands, rotation, dynamics, texture, surround, {
        bass: effects.bass,
        clarity: effects.clarity,
        protection: effects.protection,
        output: effects.output,
        hrtf: effects.hrtf,
        loudness: effects.loudness,
        mix: effects.mix,
      }) : null,
  })
}
