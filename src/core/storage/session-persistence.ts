import { writeSecureValues } from './secure-values.js'
import type { SecureEntry, SongloftStorage } from './types.js'

export const SIGNED_OUT = 'session_signed_out'
const EXPIRED = 'session_expired'

export function profileSignOutKey(profile: string): string {
  return `session_signed_out_${profile}`
}

export async function isSignedOut(storage: SongloftStorage, key = SIGNED_OUT): Promise<boolean> {
  if (await storage.prefs.get(key) === '1') return true
  return await storage.signOutJournal?.read(key) ?? false
}

function sessionKeys(key: string, profile?: string | null): string[] {
  return profile ? [key, `${key}_${profile}`] : [key]
}

export async function isOnlineSessionInvalid(storage: SongloftStorage, profile?: string): Promise<boolean> {
  return await isSignedOut(storage, profile ? profileSignOutKey(profile) : SIGNED_OUT) ||
    await isSignedOut(storage, profile ? `${EXPIRED}_${profile}` : EXPIRED)
}

export function markSessionExpired(storage: SongloftStorage, profile: string | null): Promise<void> {
  return markSignedOut(storage, sessionKeys(EXPIRED, profile))
}

export async function markSignedOut(storage: SongloftStorage, keys: readonly string[]): Promise<void> {
  let primaryError: unknown
  try {
    if (storage.writeBatch) {
      await storage.writeBatch([], keys.map(key => [key, '1']))
    } else {
      await Promise.all(keys.map(async key => {
        await storage.prefs.set(key, '1')
        if (await storage.prefs.get(key) !== '1') throw new Error('Could not persist sign-out')
      }))
    }
  } catch (error) {
    primaryError = error
  }
  const journal = storage.signOutJournal
  if (journal) {
    try {
      await Promise.all(keys.map(key => journal.write(key, true)))
      return
    } catch (error) {
      if (primaryError) throw error
    }
  }
  if (primaryError) throw primaryError
}

/** A non-transactional backend keeps the session disabled until the whole change is durable. */
export async function writeSessionValues(
  storage: SongloftStorage,
  secure: readonly SecureEntry[],
  prefs: readonly SecureEntry[],
  profile?: string | null,
): Promise<void> {
  const signOutKeys = sessionKeys(SIGNED_OUT, profile)
  const invalidationKeys = [...signOutKeys, ...sessionKeys(EXPIRED, profile)]
  const journal = storage.signOutJournal
  if (storage.writeBatch) {
    if (journal) {
      const present = await Promise.all(invalidationKeys.map(key => journal.read(key)))
      const markers = invalidationKeys.filter((_, index) => present[index])
      if (markers.length > 0) {
        // Keep the previous session signed out even if the app stops before the new commit.
        await storage.writeBatch([], markers.map(key => [key, '1']), true)
        await Promise.all(markers.map(key => journal.write(key, false)))
      }
    }
    await storage.writeBatch(secure, [...prefs, ...invalidationKeys.map((key): SecureEntry => [key, null])])
  } else {
    await markSignedOut(storage, signOutKeys)
    await Promise.all(prefs.map(async ([key, value]) => {
      if (value === null) await storage.prefs.remove(key)
      else await storage.prefs.set(key, value)
      if (await storage.prefs.get(key) !== value) throw new Error('Could not persist session preferences')
    }))
    await writeSecureValues(storage.secure, secure)
    for (const [key, value] of secure) {
      if (await storage.secure.get(key) !== value) throw new Error('Could not persist session credentials')
    }
    if (journal) await Promise.all(invalidationKeys.map(key => journal.write(key, false)))
    await Promise.all(invalidationKeys.map(key => storage.prefs.remove(key)))
  }
}

/** An independent copy of the sign-out flag survives an IndexedDB write failure on secure origins. */
export function createBrowserSignOutJournal(origin: string | undefined, cacheStorage: CacheStorage | undefined): SongloftStorage['signOutJournal'] {
  if (!origin || origin === 'null' || !cacheStorage) return undefined
  const cacheName = 'songloft-sign-out'
  const url = (key: string) => new URL(`/.songloft-session/${encodeURIComponent(key)}`, origin).href
  return {
    async read(key) {
      return Boolean(await cacheStorage.match(url(key), { cacheName }))
    },
    async write(key, signedOut) {
      if (signedOut) {
        const cache = await cacheStorage.open(cacheName)
        await cache.put(url(key), new Response('1'))
      } else if (await cacheStorage.has(cacheName)) {
        const cache = await cacheStorage.open(cacheName)
        await cache.delete(url(key))
      }
    },
  }
}
