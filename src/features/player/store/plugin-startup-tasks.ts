import { getSongloftStorage } from '../../../core/storage/index.js'
import { useDlnaStore } from './dlna-store.js'
import {
  borrowHostPlayback,
  getPluginAudioEffects,
  hasPluginAudioEffects,
  setPluginAudioEffects,
} from './plugin-audio-effects.js'

// Lazy reference to the player store: player-store imports this module to
// trigger replay on playback start, so a static import would be circular (and
// hit the same TDZ problem the lyric store documents). The setter is called
// once from player-store at module scope, before any playback can start.
interface StartupPlaybackState {
  isPlaying: boolean
  currentSong?: unknown
}

let readPlayerState: () => StartupPlaybackState = () => ({
  isPlaying: false, currentSong: undefined,
})

export function setStartupTasksPlayerReader(reader: () => StartupPlaybackState): void {
  readPlayerState = reader
}

/**
 * Plugin-declared work that must run without the plugin page being open.
 *
 * A plugin page only lives while the user is on it, and native host calls from
 * an inactive page are (correctly) rejected. Effects such as the audio-fx
 * preset therefore vanish the moment the user leaves that page. This module
 * gives plugins a durable way to say "run this when playback starts": the
 * plugin registers a task once, and the client replays it on every cold start
 * and on every playback start from the player store — no plugin frame needed.
 *
 * Tasks are stored in local prefs (not the server) so they follow the device,
 * like the built-in equalizer settings. `kind` is namespaced so a future
 * plugin ability (auto-play, notification title, ...) can reuse the same
 * register/apply path; unknown kinds are ignored rather than executed.
 */

const PREF_STARTUP_TASKS = 'plugin_startup_tasks'

/** Effects payload shape — mirrors AudioEffects in plugin-audio-effects.ts. */
export interface StartupAudioEffects {
  equalizer?: { preset: string } | { bands: number[] }
  reverb?: { preset: string }
  stereoWidth?: { preset: string }
  rotation?: unknown
  dynamics?: { preset: string }
  texture?: { preset: string }
  surround?: { preset: string }
}

export type StartupTaskKind = 'audioEffects'

export interface StartupTask {
  owner: string
  kind: StartupTaskKind
  effects: StartupAudioEffects
  updatedAt: number
}

/** Runtime-only marker: which playback session this task was replayed onto. */
const appliedSession = new Map<string, string>()

const listeners = new Set<() => void>()
let cache: StartupTask[] | undefined
let pendingWrite: Promise<void> = Promise.resolve()
let hydratePromise: Promise<void> | undefined

function notify() {
  listeners.forEach(listener => listener())
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/** Effects are validated again by setPluginAudioEffects before any native write. */
function parseTask(value: unknown): StartupTask | undefined {
  if (!isPlainObject(value) || typeof value.owner !== 'string' || !value.owner) return undefined
  if (value.kind !== 'audioEffects' || !isPlainObject(value.effects)) return undefined
  const updatedAt = typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt)
    ? value.updatedAt : 0
  return { owner: value.owner, kind: 'audioEffects', effects: value.effects as StartupAudioEffects, updatedAt }
}

export function subscribeStartupTasks(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function getStartupTasks(): StartupTask[] {
  return cache ?? []
}

/** Read from storage once; callers may await this before first paint. */
export function hydrateStartupTasks(): Promise<void> {
  if (hydratePromise) return hydratePromise
  // A task may have been registered (cache populated) by an active plugin page
  // before the first hydrate completes. Never overwrite that live state with
  // an older storage snapshot.
  if (cache !== undefined) {
    hydratePromise = Promise.resolve()
    return hydratePromise
  }
  hydratePromise = getSongloftStorage().prefs.get(PREF_STARTUP_TASKS).then(raw => {
    if (cache !== undefined) return
    if (!raw) { cache = []; return }
    try {
      const parsed: unknown = JSON.parse(raw)
      cache = Array.isArray(parsed)
        ? parsed.map(item => parseTask(item)).filter((item): item is StartupTask => Boolean(item))
        : []
    } catch {
      cache = []
    }
  }).catch(() => {
    if (cache === undefined) cache = []
  })
  return hydratePromise
}

function persist(tasks: StartupTask[]) {
  cache = tasks
  notify()
  const snapshot = JSON.stringify(tasks)
  pendingWrite = pendingWrite.then(() =>
    getSongloftStorage().prefs.set(PREF_STARTUP_TASKS, snapshot),
  ).catch(() => {})
}

export function registerStartupTask(task: StartupTask): void {
  // A freshly registered task must replay onto the current session once, even
  // if an older version of it was already applied earlier.
  appliedSession.delete(task.owner)
  const others = (cache ?? []).filter(item => !(item.owner === task.owner && item.kind === task.kind))
  persist([...others, task])
}

export function unregisterStartupTask(owner: string, kind: StartupTaskKind = 'audioEffects'): void {
  appliedSession.delete(owner)
  persist((cache ?? []).filter(item => !(item.owner === owner && item.kind === kind)))
}

function localOutput(): boolean {
  return !useDlnaStore.getState().activeDevice
}

/**
 * Replay all registered startup tasks onto the current playback, if any.
 * Called on cold start (after playback restore) and on each playback start.
 * Safe to call repeatedly: a task is skipped when its owner already owns the
 * active plugin session, so a live plugin page always stays in control.
 */
export async function applyStartupTasks(): Promise<void> {
  if (!hasPluginAudioEffects() || !localOutput()) return
  await hydrateStartupTasks()
  const store = readPlayerState()
  if (!store.isPlaying || !store.currentSong) return
  const tasks = getStartupTasks()
  if (tasks.length === 0) return

  for (const task of tasks) {
    // getPluginAudioEffects is async (it reads native capabilities). A task can
    // be unregistered — switch off, plugin disabled/uninstalled — while we
    // await it. Capture its version and re-check before borrowing a session or
    // writing, so a cancelled task never reaches the native layer.
    // Identity, not updatedAt: a replacement created in the same millisecond
    // is still a different task and must not be applied with the old effects.
    const stillValid = () => (cache ?? []).some(
      item => item === task && item.owner === task.owner && item.kind === task.kind,
    )
    if (!stillValid()) continue
    const canWrite = () => stillValid() && localOutput()
    borrowHostPlayback(task.owner, true, canWrite)
    const { playbackId } = await getPluginAudioEffects(task.owner, true)
    if (playbackId == null) continue
    // Re-check after the await: the task may have been replaced (new preset)
    // or removed while the capability query was in flight.
    if (!stillValid()) continue
    // One native write per session. Repeated 'playing' events (resume, seek,
    // retry) must not re-apply the same preset over and over.
    if (appliedSession.get(task.owner) === playbackId) continue
    try {
      // canWrite is also checked inside setPluginAudioEffects right before the
      // native write, covering an unregister that lands while that call waits
      // on queued writes or its own capability query.
      await setPluginAudioEffects(task.owner, playbackId, task.effects, canWrite)
      // setPluginAudioEffects awaits too; only mark applied if the task is
      // still current, otherwise a just-cancelled task could linger in the map.
      if (stillValid()) appliedSession.set(task.owner, playbackId)
    } catch {
      // A task is best-effort. One bad preset must not block other tasks or
      // playback; the plugin page still surfaces errors when the user is there.
    }
  }
}

/** Drop in-memory cache; used by tests and on sign-out. */
export function resetStartupTasksForTests(): void {
  cache = undefined
  hydratePromise = undefined
  pendingWrite = Promise.resolve()
  listeners.clear()
  appliedSession.clear()
}
