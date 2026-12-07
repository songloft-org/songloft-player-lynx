import type { SecureEntry, SongloftStorage } from './types.js'
import { createBrowserSignOutJournal } from './session-persistence.js'

/**
 * IndexedDB `SongloftStorage` — the persistent backend for the **Web** platform.
 *
 * **Why not `localStorage`.** `web-storage.ts` is only reachable in a realm that
 * has one, and the realm this app actually runs in does not: `@lynx-js/web-core`
 * executes the background thread inside a real `Worker`, where `localStorage`
 * and `sessionStorage` are both `undefined` (Web Storage is window-only). So on
 * Web the capability probe fell through to `createMemoryStorage()`, and every
 * page reload dropped the tokens with it — you were bounced back to /login,
 * announced only by a console warning.
 *
 * **Why not bridge to the main thread.** web-core can expose host-provided
 * native modules to the worker, but that means shipping and wiring an extra host
 * file into *both* deployments (`web/index.html` and the embedded Go bundle).
 * `indexedDB` is available in the worker with no host cooperation at all
 * (verified in a headless Chrome: `typeof indexedDB === 'object'` and a
 * put/get round-trip succeeds), and it is same-origin persistent exactly like
 * `localStorage`.
 *
 * ⚠️ Same caveat as `web-storage.ts`: the Web platform has no secure enclave, so
 * `secure` here is only as safe as any same-origin script. Namespacing keeps the
 * two spaces apart, nothing more.
 */

const DB_NAME = 'songloft'
const DB_VERSION = 1
const STORE_NAME = 'kv'
const PREFS_PREFIX = 'prefs.'
const SECURE_PREFIX = 'secure.'

/**
 * Auth bootstrap (`hydrate` → `checkAuth`) awaits the first read, so an `open`
 * that never settles would hang the app on a blank screen. Browsers fire neither
 * `onsuccess` nor `onerror` while a version change is blocked by another tab, and
 * private-mode quirks can stall it too — so give up and degrade instead of waiting.
 */
const OPEN_TIMEOUT_MS = 3000

/** Minimal shape used here, so this file needs no DOM-lib IDB types at runtime. */
type Factory = Pick<IDBFactory, 'open'>

/** True when the current realm exposes an `indexedDB` factory at all. */
export function isIndexedDBAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB != null
  } catch {
    // undeclared bare identifier in an exotic realm
    return false
  }
}

/** Resolves to the open database, or `null` if it cannot be opened in time. */
function openDatabase(factory: Factory): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let settled = false
    const finish = (db: IDBDatabase | null) => {
      if (settled) return
      settled = true
      resolve(db)
    }
    const timer = setTimeout(() => finish(null), OPEN_TIMEOUT_MS)
    const done = (db: IDBDatabase | null) => {
      clearTimeout(timer)
      finish(db)
    }
    try {
      const req = factory.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME)
      }
      req.onsuccess = () => done(req.result)
      req.onerror = () => done(null)
      req.onblocked = () => done(null)
    } catch {
      done(null)
    }
  })
}

/** Never rejects: a failed request reads as "absent", like `native-storage`. */
function requested<T>(req: IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
  })
}

/**
 * Writes are only durable once the transaction commits — `request.onsuccess`
 * fires before that — so writes wait for `oncomplete` or `onabort`.
 */
function writeTransaction(db: IDBDatabase, entries: readonly SecureEntry[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    let requestError: unknown
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(requestError ?? tx.error ?? new DOMException('IndexedDB write aborted', 'AbortError'))
    try {
      const store = tx.objectStore(STORE_NAME)
      for (const [key, value] of entries) {
        if (value === null) store.delete(key)
        else store.put(value, key)
      }
    } catch (error) {
      requestError = error
      tx.abort()
    }
  })
}

/**
 * Build an IndexedDB-backed storage over an explicit factory (tests inject a
 * fake) or `globalThis.indexedDB`.
 *
 * If the database cannot be opened, every operation transparently degrades to a
 * process-local map: the session still works, it just does not survive a reload
 * — the pre-existing behaviour, minus the hard failure. Writes go to that map
 * either way, so a read still answers correctly when a later IDB request fails
 * on its own.
 */
export function createIndexedDBStorage(factory?: Factory): SongloftStorage {
  const idb = factory ?? (globalThis as { indexedDB?: Factory }).indexedDB
  const mirror = new Map<string, string>()
  let opening: Promise<IDBDatabase | null> | null = null

  const database = (): Promise<IDBDatabase | null> => {
    opening ??= idb ? openDatabase(idb) : Promise.resolve(null)
    return opening
  }

  function updateMirror(entries: readonly SecureEntry[]) {
    for (const [key, value] of entries) {
      if (value === null) mirror.delete(key)
      else mirror.set(key, value)
    }
  }

  async function write(entries: readonly SecureEntry[], requireCommit = false, requireDatabase = false): Promise<void> {
    if (!requireCommit) updateMirror(entries)
    const db = await database()
    if (!db && requireDatabase) throw new Error('IndexedDB is unavailable')
    if (db) {
      try {
        await writeTransaction(db, entries)
      } catch (error) {
        if (!requireCommit) return
        if (!(error instanceof DOMException) || error.name !== 'AbortError') throw error
        await writeTransaction(db, entries)
      }
    }
    if (requireCommit) updateMirror(entries)
  }

  // A retry must finish ahead of the next batch so it cannot overwrite it.
  let batch = Promise.resolve()
  function writeBatch(secureEntries: readonly SecureEntry[], prefsEntries: readonly SecureEntry[], requireDatabase = false): Promise<void> {
    const entries: SecureEntry[] = [
      ...secureEntries.map(([key, value]): SecureEntry => [SECURE_PREFIX + key, value]),
      ...prefsEntries.map(([key, value]): SecureEntry => [PREFS_PREFIX + key, value]),
    ]
    const result = batch.then(() => write(entries, true, requireDatabase))
    batch = result.catch(() => {})
    return result
  }

  function namespaced(prefix: string) {
    return {
      async get(key: string): Promise<string | null> {
        const full = prefix + key
        const db = await database()
        if (db) {
          try {
            const tx = db.transaction(STORE_NAME, 'readonly')
            const value = await requested(tx.objectStore(STORE_NAME).get(full))
            if (typeof value === 'string') return value
            // Absent in IDB: fall through to the mirror rather than reporting
            // "no value" for something this session just wrote.
          } catch {
            // fall through to the mirror
          }
        }
        return mirror.get(full) ?? null
      },

      set(key: string, value: string): Promise<void> {
        return write([[prefix + key, value]])
      },

      remove(key: string): Promise<void> {
        return write([[prefix + key, null]])
      },

      async keys(): Promise<string[]> {
        const out = new Set<string>()
        const db = await database()
        if (db) {
          try {
            const tx = db.transaction(STORE_NAME, 'readonly')
            const raw = await requested(tx.objectStore(STORE_NAME).getAllKeys())
            for (const k of raw ?? []) {
              if (typeof k === 'string' && k.startsWith(prefix)) out.add(k.slice(prefix.length))
            }
          } catch {
            // fall through to the mirror
          }
        }
        for (const k of mirror.keys()) {
          if (k.startsWith(prefix)) out.add(k.slice(prefix.length))
        }
        return [...out]
      },
    }
  }

  const prefs = namespaced(PREFS_PREFIX)
  const secure = namespaced(SECURE_PREFIX)

  return {
    writeBatch,
    signOutJournal: createBrowserSignOutJournal(globalThis.location?.origin, globalThis.caches),
    prefs: {
      ...prefs,
      async update(key, update) {
        const full = PREFS_PREFIX + key
        const db = await database()
        if (!db) {
          const value = update(mirror.get(full) ?? null)
          mirror.set(full, value)
          return value
        }
        return new Promise<string>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite')
          const store = tx.objectStore(STORE_NAME)
          let value: string
          const read = store.get(full)
          read.onsuccess = () => {
            value = update(typeof read.result === 'string' ? read.result : null)
            store.put(value, full)
          }
          tx.oncomplete = () => resolve(value)
          tx.onabort = () => reject(tx.error ?? new Error('Could not save player preference'))
        })
      },
    },
    secure: {
      get: secure.get,
      async readMany(keys) {
        const db = await database()
        if (db) {
          const store = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME)
          return Promise.all(keys.map(async key => {
            const value = await requested(store.get(SECURE_PREFIX + key))
            return typeof value === 'string' ? value : null
          }))
        }
        return keys.map(key => mirror.get(SECURE_PREFIX + key) ?? null)
      },
      set: secure.set,
      remove: secure.remove,
      writeMany: entries => writeBatch(entries, []),
      async getOrSet(key, value) {
        const db = await database()
        if (!db) {
          const full = SECURE_PREFIX + key
          const existing = mirror.get(full)
          if (existing != null) return existing
          mirror.set(full, value)
          return value
        }
        const full = SECURE_PREFIX + key
        // The write transaction serializes initialization across worker tabs.
        return new Promise<string>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite')
          const store = tx.objectStore(STORE_NAME)
          let selected = value
          const read = store.get(full)
          read.onsuccess = () => {
            if (typeof read.result === 'string') selected = read.result
            else store.put(value, full)
          }
          tx.oncomplete = () => resolve(selected)
          tx.onabort = () => reject(tx.error ?? new Error('Could not save device identity'))
        })
      },
    },
    paths: {
      async appData() {
        return '/songloft/app-data'
      },
      async cache() {
        return '/songloft/cache'
      },
      async documents() {
        return '/songloft/documents'
      },
    },
  }
}
