import { getPlatformTarget } from '../../../native/platform-target.js'
import { getAudio } from '../../../native/audio-facade.js'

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
  line: string | null
  inTitle: boolean
  /** Last host-driven line, restored verbatim when the override is released. */
  restoreLine: string | null
  restoreInTitle: boolean
}

let current: PluginNotificationLyric | undefined

function supportedPlatform(): boolean {
  return ['android', 'ios', 'harmony'].includes(getPlatformTarget())
}

/** Capability advertised through `host.getInfo()`. */
export function hasPluginNotificationLyric(): boolean {
  return supportedPlatform()
}

/** True when a plugin currently owns the title shown by the media session. */
export function hasPluginNotificationLyricOwner(): boolean {
  return current !== undefined
}

/** Read back the override; only the owning active plugin sees a non-null line. */
export function getPluginNotificationLyric(owner: string | undefined, localOutput: boolean) {
  const available = supportedPlatform() && localOutput
  const active = available && owner !== undefined && current?.owner === owner
  return {
    available,
    active,
    line: active ? current!.line : null,
    inTitle: active ? current!.inTitle : null,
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
  restoreLine: string | null,
  restoreInTitle: boolean,
  canWrite: () => boolean,
) {
  if (!supportedPlatform()) throw new Error('notification lyrics are unavailable')
  if (!owner || !canWrite()) throw new Error('plugin page is no longer active')
  if (current && current.owner !== owner)
    throw new Error('notification lyric is owned by another plugin')
  const text = normalizeLine(line)
  const title = normalizeInTitle(inTitle)
  await getAudio().updateNotificationLyric(text, title)
  current = {
    owner,
    line: text,
    inTitle: title,
    restoreLine,
    restoreInTitle,
  }
  return { line: text, inTitle: title }
}

/**
 * Keep the restore target in sync with the host lyric store while a plugin is
 * in charge. Called on line boundaries; it never touches the audio facade, so
 * the plugin's own line stays on screen.
 */
export function updatePluginNotificationLyricRestore(line: string | null, inTitle: boolean) {
  if (!current) return
  current.restoreLine = line
  current.restoreInTitle = inTitle
}

async function release(force: boolean) {
  const owned = current
  if (!owned) return { cleared: false }
  current = undefined
  // Restore the song's own metadata first, then the host's latest lyric line.
  // A failed bridge call must not leave the override marked as released while
  // the native side still shows the plugin text.
  try {
    await getAudio().updateNotificationLyric(null, owned.inTitle)
    if (owned.restoreLine) {
      await getAudio().updateNotificationLyric(owned.restoreLine, owned.restoreInTitle)
    }
  } catch (error) {
    if (!force) {
      current = owned
      throw error
    }
  }
  return { cleared: true }
}

/** Explicit plugin `clear()` — requires an active page of the owning plugin. */
export async function clearPluginNotificationLyric(
  owner: string | undefined,
  canWrite: () => boolean,
) {
  if (!owner || (current && current.owner !== owner))
    throw new Error('notification lyric is owned by another plugin')
  if (!canWrite()) throw new Error('plugin page is no longer active')
  return release(false)
}

/**
 * Lifecycle cleanup (plugin disabled/removed, song change, stop, tab teardown).
 * No activity check: these paths fire exactly because the page is going away.
 */
export async function endPluginNotificationLyric(owner?: string) {
  if (owner !== undefined && current?.owner !== owner) return { cleared: false }
  return release(true)
}
