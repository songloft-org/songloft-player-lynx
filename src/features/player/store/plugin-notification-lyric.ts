import { getPlatformTarget } from '../../../native/platform-target.js'
import { getAudio } from '../../../native/audio-facade.js'
import type { SongloftAudio } from '../../../native/audio-types.js'

/**
 * A plugin-owned override of the current "now playing" lyric line.
 *
 * Android/iOS/Harmony already write the current line into the title/artist of
 * the system media session. That is also the field Bluetooth car kits read, so
 * reusing it gives a plugin a genuine "car Bluetooth lyrics" switch without
 * adding any native API. The host lyric store keeps running; while a plugin
 * owns this override we simply stop forwarding its lines to the audio facade,
 * and restore the latest host line when the plugin clears or goes away.
 */
interface PluginNotificationLyric {
  owner: string
  page: symbol | undefined
  write: NonNullable<SongloftAudio['notificationLyricWriter']>
  applied?: NotificationLyric
}

interface NotificationLyric {
  line: string | null
  inTitle: boolean
}

let current: PluginNotificationLyric | undefined
let hostLyric: NotificationLyric = { line: null, inTitle: true }
let playbackGeneration = 0
let pendingWrite = Promise.resolve()

function enqueueWrite<T>(write: () => Promise<T>) {
  const result = pendingWrite.then(write)
  pendingWrite = result.then(() => {}, () => {})
  return result
}

function notificationLyricWriter() {
  if (['android', 'ios', 'harmony'].includes(getPlatformTarget())) {
    return getAudio().notificationLyricWriter
  }
}

/** Capability advertised through `host.getInfo()`. */
export function hasPluginNotificationLyric(): boolean {
  return notificationLyricWriter() !== undefined
}

/** Read back the override; only the owning active plugin sees a non-null line. */
export function getPluginNotificationLyric(owner: string | undefined, localOutput: boolean, page?: symbol) {
  const available = localOutput && hasPluginNotificationLyric()
  const applied = available && current && current.owner === owner && current.page === page
    ? current.applied
    : undefined
  return {
    available,
    active: applied !== undefined,
    line: applied?.line ?? null,
    inTitle: applied?.inTitle ?? null,
  }
}

function normalizeLine(value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') throw new Error('line must be a string or null')
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function normalizeInTitle(value: unknown): boolean {
  if (value === undefined) return true
  if (typeof value !== 'boolean') throw new Error('inTitle must be a boolean')
  return value
}

/**
 * Replace the title/artist line. Ownership is exclusive: a second plugin cannot
 * silently take over a line written by another one. `canWrite` re-checks that
 * the caller's page is still active at call time.
 */
export async function setPluginNotificationLyric(
  owner: string | undefined,
  line: unknown,
  inTitle: unknown,
  canWrite: () => boolean,
  page?: symbol,
) {
  const write = notificationLyricWriter()
  if (!write) throw new Error('notification lyrics are unavailable')
  if (!owner || !canWrite()) throw new Error('plugin page is no longer active')
  if (current && (current.owner !== owner || current.page !== page))
    throw new Error('notification lyric is owned by another plugin')
  const text = normalizeLine(line)
  const title = normalizeInTitle(inTitle)
  const lease = current ??= { owner, page, write }
  return enqueueWrite(async () => {
    try {
      if (current !== lease || !canWrite()) throw new Error('plugin page is no longer active')
      await lease.write(text, title)
      if (current !== lease || !canWrite()) throw new Error('plugin page is no longer active')
      lease.applied = { line: text, inTitle: title }
      return lease.applied
    } catch (error) {
      if (current === lease && (!lease.applied || !canWrite())) {
        void release().catch(() => {})
      }
      throw error
    }
  })
}

/**
 * Keep the restore target current while a plugin owns the title. Otherwise
 * write the host line in the same order as plugin writes and releases.
 */
export function updateHostNotificationLyric(line: string | null, inTitle: boolean) {
  const previous = hostLyric
  hostLyric = { line, inTitle }
  if (!current && (line !== null || previous.line !== null)) publishHostLyric(hostLyric)
}

function publishHostLyric(lyric: NotificationLyric) {
  const generation = playbackGeneration
  void enqueueWrite(async () => {
    if (generation === playbackGeneration && hostLyric === lyric)
      await getAudio().updateNotificationLyric(lyric.line, lyric.inTitle)
  }).catch(() => {})
}

async function release(restoreHostLyric = true) {
  const owned = current
  if (!owned) return { cleared: false }
  current = undefined
  const generation = playbackGeneration
  await enqueueWrite(async () => {
    const { line, inTitle } = hostLyric
    const restore = restoreHostLyric && generation === playbackGeneration
    await owned.write(restore ? line : null, inTitle)
  })
  return { cleared: true }
}

/** Explicit plugin `clear()` — requires an active page of the owning plugin. */
export async function clearPluginNotificationLyric(
  owner: string | undefined,
  canWrite: () => boolean,
  page?: symbol,
) {
  if (!owner || (current && (current.owner !== owner || current.page !== page)))
    throw new Error('notification lyric is owned by another plugin')
  if (!canWrite()) throw new Error('plugin page is no longer active')
  const lease = current
  if (!lease) return { cleared: false }
  return enqueueWrite(async () => {
    if (current !== lease) return { cleared: false }
    if (!canWrite()) throw new Error('plugin page is no longer active')
    const restore = hostLyric
    await lease.write(restore.line, restore.inTitle)
    if (current === lease) {
      current = undefined
      if (hostLyric !== restore) publishHostLyric(hostLyric)
    }
    return { cleared: true }
  })
}

/**
 * Lifecycle cleanup (plugin disabled/removed, song change, stop, tab teardown).
 * No activity check: these paths fire exactly because the page is going away.
 */
export async function endPluginNotificationLyric(owner?: string, page?: symbol) {
  if (owner !== undefined && current?.owner !== owner) return { cleared: false }
  if (page !== undefined && current?.page !== page) return { cleared: false }
  return release().catch(() => ({ cleared: false }))
}

export function resetPluginNotificationLyric() {
  playbackGeneration++
  void release(false).catch(() => {})
}
