import { getSongloftStorage } from '../../../core/storage/index.js'
import { useAppSessionStore } from '../../../store/app-session.js'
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
  /** 服务器 + 账号作用域；切换账号/服务器后的任务不会串用。 */
  scope: string
}

export type StartupTaskInput = Omit<StartupTask, 'scope'> & { scope?: string }

/** 当前偏好作用域：同一台设备切换账号或服务器时不复用上一位用户的任务。 */
export function currentStartupScope(): string {
  const session = useAppSessionStore.getState()
  return `${session.baseUrl}|${session.username ?? ''}`
}

/** Runtime-only marker: which playback session this task was replayed onto. */
const appliedSession = new Map<string, string>()
const failureCounts = new Map<string, number>()

const listeners = new Set<() => void>()
let cache: StartupTask[] | undefined
let pendingWrite: Promise<void> = Promise.resolve()
let hydratePromise: Promise<void> | undefined
let replayInFlight: Promise<void> | undefined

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
  const scope = typeof value.scope === 'string' ? value.scope : ''
  return { owner: value.owner, kind: 'audioEffects', effects: value.effects as StartupAudioEffects, updatedAt, scope }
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

export function registerStartupTask(task: StartupTaskInput): void {
  // A freshly registered task must replay onto the current session once, even
  // if an older version of it was already applied earlier.
  const stored: StartupTask = { ...task, scope: task.scope ?? currentStartupScope() }
  appliedSession.delete(task.owner)
  failureCounts.delete(task.owner)
  const others = (cache ?? []).filter(item => !(item.owner === task.owner && item.kind === task.kind))
  persist([...others, stored])
}

export function unregisterStartupTask(owner: string, kind: StartupTaskKind = 'audioEffects'): void {
  appliedSession.delete(owner)
  failureCounts.delete(owner)
  persist((cache ?? []).filter(item => !(item.owner === owner && item.kind === kind)))
}

/** 登出、切换账号或服务器时清空本机开机任务，避免下一位用户沿用旧音效。 */
export function clearStartupTasks(): void {
  appliedSession.clear()
  failureCounts.clear()
  persist([])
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
async function runStartupTasks(): Promise<void> {
  if (!hasPluginAudioEffects() || !localOutput()) return
  await hydrateStartupTasks()
  const store = readPlayerState()
  if (!store.isPlaying || !store.currentSong) return
  const tasks = getStartupTasks()
  if (tasks.length === 0) return
  const scope = currentStartupScope()

  for (const task of tasks) {
    // Task belongs to another server/account: never replay it for this user.
    if (task.scope !== scope) continue
    // getPluginAudioEffects is async (it reads native capabilities). A task can
    // be unregistered — switch off, plugin disabled/uninstalled — while we
    // await it. Re-check before borrowing a session or writing, so a cancelled
    // task never reaches the native layer. Identity, not updatedAt: a
    // replacement created in the same millisecond is a different task.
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
      if (stillValid()) {
        appliedSession.set(task.owner, playbackId)
        failureCounts.delete(task.owner)
      }
    } catch (error) {
      // A task is best-effort. One bad task must not block playback or retry
      // forever on every playing event: invalid/unsupported presets are dropped
      // immediately, other failures after a few attempts.
      if (!stillValid()) continue
      const message = error instanceof Error ? error.message : String(error)
      const permanent = /unsupported|invalid|effects must/i.test(message)
      const failures = (failureCounts.get(task.owner) ?? 0) + 1
      if (permanent || failures >= 3) {
        failureCounts.delete(task.owner)
        appliedSession.delete(task.owner)
        persist((cache ?? []).filter(item => item !== task))
      } else {
        failureCounts.set(task.owner, failures)
      }
    }
  }
}

export function applyStartupTasks(): Promise<void> {
  // Cold-start restore and the first 'playing' event can both ask for replay
  // before the first native write settles. Share one in-flight run so the same
  // task is never written to the native layer twice concurrently.
  if (replayInFlight) return replayInFlight
  let run: Promise<void>
  run = runStartupTasks().finally(() => {
    if (replayInFlight === run) replayInFlight = undefined
  })
  replayInFlight = run
  return run
}

/** Drop in-memory cache; used by tests and on sign-out. */
export function resetStartupTasksForTests(): void {
  cache = undefined
  hydratePromise = undefined
  pendingWrite = Promise.resolve()
  listeners.clear()
  appliedSession.clear()
  failureCounts.clear()
  replayInFlight = undefined
}
