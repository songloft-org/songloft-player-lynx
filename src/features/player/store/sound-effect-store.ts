import { create } from 'zustand'

import { getSongloftStorage } from '../../../core/storage/index.js'
import { getPlatformCapabilities } from '../../../native/platform-capabilities.js'
import {
  isSoundEffectName, soundEffectProfile, type SoundEffectName,
} from '../domain/sound-effects.js'
import {
  setManualEqEditHandler, setUserEffectRestorer, writeUserSoundEffectProfile,
} from './plugin-audio-effects.js'

const PREF_SOUND_EFFECT = 'sound_effect'

export interface SoundEffectState {
  /** The selected preset; `'original'` means no effect is applied. */
  effect: SoundEffectName
  /** True while the native DSP slot is being written. */
  applying: boolean
  select: (name: SoundEffectName) => void
  hydrate: () => Promise<void>
}

function available(): boolean {
  return getPlatformCapabilities().equalizer
}

function apply(name: SoundEffectName) {
  if (!available()) return
  const profile = name === 'original' ? '' : JSON.stringify(soundEffectProfile(name))
  void writeUserSoundEffectProfile(profile)
}

// Let the plugin-session teardown restore the user's own preset instead of
// leaving the native DSP slot bare after a plugin's temporary effects clear.
setUserEffectRestorer(() => {
  const effect = useSoundEffectStore.getState().effect
  return effect === 'original' ? null : JSON.stringify(soundEffectProfile(effect))
})

// A sound effect owns the ten EQ bands while it is active. If the user drags a
// band or picks a plain EQ preset, drop back to original so the two controls
// never fight over the same DSP slot.
setManualEqEditHandler(() => {
  if (useSoundEffectStore.getState().effect !== 'original')
    useSoundEffectStore.getState().select('original')
})

export const useSoundEffectStore = create<SoundEffectState>((set, get) => ({
  effect: 'original',
  applying: false,

  select(name: SoundEffectName) {
    if (!isSoundEffectName(name) || name === get().effect) return
    set({ effect: name })
    apply(name)
    const storage = getSongloftStorage()
    void storage.prefs.set(PREF_SOUND_EFFECT, name).catch(() => {})
  },

  async hydrate() {
    if (!available()) return
    let effect: SoundEffectName = 'original'
    try {
      const stored = await getSongloftStorage().prefs.get(PREF_SOUND_EFFECT).catch(() => null)
      if (isSoundEffectName(stored)) effect = stored
    } catch { /* keep default */ }
    set({ effect })
    apply(effect)
  },
}))
