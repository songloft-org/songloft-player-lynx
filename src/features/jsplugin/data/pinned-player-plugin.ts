import { useSyncExternalStore } from '@lynx-js/react'

import { getSongloftStorage } from '../../../core/storage/index.js'

/**
 * The plugin the user pinned to the player's `⋯` menu (typically a custom EQ).
 *
 * Stored in local prefs, same as the built-in equalizer settings: it follows the
 * installation on this device and needs no server endpoint. The entry path is
 * the plugin's stable identity, so a plugin update keeps the pin. A plugin that
 * is later uninstalled or disabled simply stops appearing in the menu; the
 * preference is left intact so re-enabling restores the shortcut.
 */
const PREF_PINNED_PLAYER_PLUGIN = 'pinned_player_plugin'

const listeners = new Set<() => void>()
let current: string | undefined
let loaded = false

function notify() {
  listeners.forEach(listener => listener())
}

function load() {
  if (loaded) return
  loaded = true
  void getSongloftStorage().prefs.get(PREF_PINNED_PLAYER_PLUGIN)
    .then(value => { current = value || undefined; notify() })
    .catch(() => { current = undefined; notify() })
}

/** Read the pinned plugin once, hydrating from storage in the background. */
export function getPinnedPlayerPlugin(): string | undefined {
  load()
  return current
}

/** React snapshot: returns null until storage has been read. */
export function usePinnedPlayerPlugin(): string | null {
  return useSyncExternalStore(
    (listener) => {
      load()
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current ?? null,
    () => null,
  )
}

export function setPinnedPlayerPlugin(entryPath: string | undefined): void {
  current = entryPath
  notify()
  void getSongloftStorage().prefs.set(PREF_PINNED_PLAYER_PLUGIN, entryPath ?? '')
    .catch(() => {})
}
