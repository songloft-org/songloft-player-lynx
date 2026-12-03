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
let initialized = false
let revision = 0
let pendingWrite = Promise.resolve()

function notify() {
  listeners.forEach(listener => listener())
}

function load() {
  if (initialized) return
  initialized = true
  const readingRevision = revision
  void getSongloftStorage().prefs.get(PREF_PINNED_PLAYER_PLUGIN).then(value => {
    if (readingRevision !== revision) return
    current = value || undefined
    notify()
  }).catch(() => {})
}

export function getPinnedPlayerPlugin(): string | undefined {
  load()
  return current
}

function subscribe(listener: () => void) {
  load()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePinnedPlayerPlugin(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => current ?? null,
    () => null,
  )
}

export function setPinnedPlayerPlugin(entryPath: string | undefined): void {
  initialized = true
  revision++
  current = entryPath
  const { prefs } = getSongloftStorage()
  pendingWrite = pendingWrite.then(() => prefs.set(PREF_PINNED_PLAYER_PLUGIN, entryPath ?? ''))
    .catch(() => {})
  notify()
}
