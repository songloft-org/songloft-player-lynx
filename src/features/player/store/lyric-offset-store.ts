import { create } from 'zustand'

import {
  readLyricOffsets,
  writeLyricOffsets,
} from '../../settings/data/settings-prefs.js'
import {
  EMPTY_LYRIC_OFFSETS,
  effectiveLyricOffset,
  withLyricOffset,
  type LyricOffsetContext,
  type LyricOffsetScope,
  type LyricOffsets,
} from '../domain/lyric-offset.js'

export interface LyricOffsetState {
  offsets: LyricOffsets
  loaded: boolean
  /** Read the persisted offsets once; later calls are no-ops. */
  load: () => Promise<void>
  /**
   * Set one scope's offset (`key` is the playlist id / song key as a string,
   * ignored for `global`) and persist. Zero clears the scope.
   */
  setOffset: (scope: LyricOffsetScope, key: string | null, ms: number) => void
}

let loadPromise: Promise<void> | undefined

export const useLyricOffsetStore = create<LyricOffsetState>((set, get) => ({
  offsets: EMPTY_LYRIC_OFFSETS,
  loaded: false,

  load: () => {
    if (get().loaded) return Promise.resolve()
    loadPromise ??= Promise.resolve()
      .then(() => readLyricOffsets())
      .then((offsets) => {
        // A setOffset that landed before the read resolved wins: it was
        // already persisted over whatever the read just returned.
        if (!get().loaded) set({ offsets, loaded: true })
      })
      .catch(() => {
        if (!get().loaded) set({ loaded: true })
      })
    return loadPromise
  },

  setOffset: (scope, key, ms) => {
    const offsets = withLyricOffset(get().offsets, scope, key, ms)
    set({ offsets, loaded: true })
    void Promise.resolve().then(() => writeLyricOffsets(offsets)).catch(() => {})
  },
}))

/** Effective offset for a playback context, straight from the store. */
export function currentEffectiveLyricOffsetMs(context: LyricOffsetContext): number {
  return effectiveLyricOffset(useLyricOffsetStore.getState().offsets, context)
}

/** Test seam: forget the loaded offsets and the in-flight read. */
export function resetLyricOffsetStoreForTests(): void {
  loadPromise = undefined
  useLyricOffsetStore.setState({ offsets: EMPTY_LYRIC_OFFSETS, loaded: false })
}
