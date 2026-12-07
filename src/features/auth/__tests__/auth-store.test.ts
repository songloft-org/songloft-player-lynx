import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { apiPrefix, appConfig } from '../../../core/config/app-config.js'
import { createPublicClient } from '../../../core/network/api-client.js'
import type { Transport } from '../../../core/network/http-client.js'
import { TokenStore } from '../../../core/network/token-store.js'
import { getCachedAccessToken } from '../../../core/network/token-cache.js'
import { profileSignOutKey, SIGNED_OUT } from '../../../core/storage/session-persistence.js'
import {
  createMemoryStorage,
  type SongloftStorage,
} from '../../../core/storage/index.js'
import { useAppSessionStore } from '../../../store/index.js'
import { duringAuthTransition } from '../../../store/app-session.js'
import { usePlayerStore } from '../../player/store/index.js'
import { OfflineIdentityStore, offlineOwnerKey } from '../../player/data/offline-identity.js'
import {
  createAuthStore,
  normalizeServerUrl,
  PREF_INSECURE_TLS,
  PREF_LAST_USERNAME,
  PREF_SERVER_URL,
  SECURE_LAST_PASSWORD,
  type AuthStoreDeps,
} from '../store/auth-store.js'

const LOGIN = `${apiPrefix}/auth/login`
const LOGOUT = `${apiPrefix}/auth/logout`

test('login, expiry and logout work when the native Promise has no allSettled support', async () => {
  const unsupported = vi.spyOn(Promise, 'allSettled').mockImplementation(() => { throw new Error('native_allSettled_unavailable') })
  appConfig.reset(); useAppSessionStore.getState().reset()
  try {
    const storage = createMemoryStorage()
    await storage.prefs.set('server_active_profile', 'one')
    await storage.prefs.set('server_profiles', JSON.stringify([{ id: 'one', url: 'http://offline-server' }]))
    const { transport } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({ username: 'alice', password: 'password', apiBaseUrl: 'http://offline-server' })
    expect(store.getState().status).toBe('authenticated')
    await store.getState().expireSession()
    expect(await storage.secure.get('access_token')).toBeNull()
    await store.getState().login({ username: 'alice', password: 'password' })
    expect(store.getState().status).toBe('authenticated')
    await store.getState().logout()
    expect(await storage.prefs.get(offlineOwnerKey('one'))).toBeNull()
    expect(unsupported).not.toHaveBeenCalled()
  } finally { unsupported.mockRestore(); appConfig.reset(); useAppSessionStore.getState().reset() }
})

test('expiry clears saved profile credentials but preserves proven offline ownership without server logout', async () => {
  appConfig.reset(); useAppSessionStore.getState().reset()
  const storage = createMemoryStorage(), identity = new OfflineIdentityStore(storage)
  await storage.prefs.set('server_active_profile', 'one')
  await storage.prefs.set('server_profiles', JSON.stringify([{ id: 'one', url: 'http://offline-server', username: 'editable-bob' }]))
  const { transport, calls } = makeTransport()
  const store = createAuthStore({ ...makeDeps(storage, transport), offlineIdentity: identity })
  await store.getState().login({ username: 'alice', password: 'password', apiBaseUrl: 'http://offline-server' })
  await storage.secure.set('token_access_one', 'stale-access'); await storage.secure.set('token_refresh_one', 'stale-refresh')
  await storage.prefs.set('server_session_username_one', 'alice')
  await store.getState().expireSession()
  expect(store.getState().status).toBe('unauthenticated')
  expect(useAppSessionStore.getState().username).toBeNull()
  expect(identity.get()?.username).toBe('alice')
  expect(await storage.secure.get('access_token')).toBeNull()
  expect(await storage.secure.get('token_access_one')).toBeNull()
  expect(await storage.secure.get('token_refresh_one')).toBeNull()
  expect(await storage.prefs.get('server_session_username_one')).toBeNull()
  expect(await storage.prefs.get(offlineOwnerKey('one'))).not.toBeNull()
  expect(calls.some(call => call.url.includes(LOGOUT))).toBe(false)
  appConfig.reset(); useAppSessionStore.getState().reset()
})
test('explicit logout revokes offline visibility and removes saved profile tokens and queue across restart', async () => {
  appConfig.reset(); useAppSessionStore.getState().reset()
  const storage = createMemoryStorage(), identity = new OfflineIdentityStore(storage)
  await storage.prefs.set('server_active_profile', 'one')
  await storage.prefs.set('server_profiles', JSON.stringify([{ id: 'one', url: 'http://offline-server' }]))
  const { transport } = makeTransport()
  const store = createAuthStore({ ...makeDeps(storage, transport), offlineIdentity: identity })
  await store.getState().login({ username: 'alice', password: 'password', apiBaseUrl: 'http://offline-server' })
  await storage.secure.set('token_access_one', 'stale'); await storage.secure.set('token_refresh_one', 'stale')
  await storage.prefs.set('playback_queue', '[{"id":7,"title":"Private song"}]')
  await store.getState().logout()
  expect(identity.get()).toBeNull()
  expect(await storage.prefs.get(offlineOwnerKey('one'))).toBeNull()
  expect(await storage.prefs.get('playback_queue')).toBeNull()
  expect(await storage.secure.get('token_access_one')).toBeNull()
  expect(await storage.secure.get('token_refresh_one')).toBeNull()
  const restored = new OfflineIdentityStore(storage)
  await restored.activate({ profile: 'one', server: 'http://offline-server' }, null)
  expect(restored.get()).toBeNull()
  appConfig.reset(); useAppSessionStore.getState().reset()
})

function tokensJson(access = 'access-1') {
  return JSON.stringify({
    access_token: access,
    refresh_token: 'refresh-1',
    expires_in: 3600,
    token_type: 'Bearer',
  })
}

/**
 * Fake transport recording every call. `/auth/login` succeeds (returns tokens)
 * unless `badLogin`; `/auth/logout` succeeds unless `failLogout` (then it
 * rejects, to prove local sign-out is unaffected).
 */
function makeTransport(opts: { badLogin?: boolean; failLogout?: boolean } = {}) {
  const calls: { url: string; auth?: string; body?: string }[] = []
  const transport: Transport = async (req) => {
    calls.push({ url: req.url, auth: req.headers['Authorization'], body: req.body })
    if (req.url.includes(LOGIN)) {
      if (opts.badLogin) {
        return { status: 401, headers: {}, body: JSON.stringify({ error: 'invalid credentials' }) }
      }
      return { status: 200, headers: {}, body: tokensJson() }
    }
    if (req.url.includes(LOGOUT)) {
      if (opts.failLogout) throw new Error('network down')
      return { status: 200, headers: {}, body: '' }
    }
    return { status: 404, headers: {}, body: '' }
  }
  return { transport, calls }
}

function makeDeps(
  storage: SongloftStorage,
  transport: Transport,
): AuthStoreDeps {
  return {
    storage,
    tokenStore: new TokenStore(storage.secure, storage),
    createLoginClient: (baseUrl, basePath = appConfig.basePath) =>
      createPublicClient({ transport, getBaseUrl: () => baseUrl, getBasePath: () => basePath }),
  }
}

describe('auth store', () => {
  let storage: SongloftStorage

  beforeEach(() => {
    storage = createMemoryStorage()
    appConfig.reset()
    useAppSessionStore.getState().reset()
  })

  test('a partial saved session returns directly to sign-in', async () => {
    await storage.secure.set('access_token', 'previous-access')
    await storage.prefs.set(PREF_LAST_USERNAME, 'alice')
    const { transport, calls } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))

    await store.getState().hydrate()
    await store.getState().checkAuth()

    expect(store.getState().status).toBe('unauthenticated')
    expect(useAppSessionStore.getState().username).toBeNull()
    expect(calls).toEqual([])
  })

  test('a durable clear failure is shown at sign-in and does not skip server logout', async () => {
    const { transport, calls } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)
    await store.getState().login({ username: 'alice', password: 'password' })
    storage.secure.writeMany = vi.fn(async () => { throw new Error('Could not clear session') })

    await store.getState().logout()

    expect(store.getState().status).toBe('unauthenticated')
    expect(store.getState().error).toBe('Could not clear session')
    expect(await deps.tokenStore.hasTokens()).toBe(false)
    expect(calls.some(call => call.url.includes(LOGOUT))).toBe(true)
  })

  test('offline logout remains signed out after restart even when the secure deletion fails', async () => {
    const { transport } = makeTransport({ failLogout: true })
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({ username: 'alice', password: 'password' })
    storage.secure.writeMany = vi.fn(async () => { throw new DOMException('Storage aborted', 'AbortError') })

    await store.getState().logout()
    expect(await storage.secure.get('access_token')).toBe('access-1')

    const restarted = createAuthStore(makeDeps(storage, transport))
    await restarted.getState().hydrate()
    await restarted.getState().checkAuth()
    expect(restarted.getState().status).toBe('unauthenticated')

    delete storage.secure.writeMany
    await restarted.getState().login({ username: 'alice', password: 'password' })
    const reopened = createAuthStore(makeDeps(storage, transport))
    await reopened.getState().checkAuth()
    expect(reopened.getState().status).toBe('authenticated')
  })

  test('removes expired credentials before publishing signed-out state', async () => {
    const { transport } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({ username: 'alice', password: 'test' })
    let beginClear!: () => void
    let finishClear!: () => void
    const began = new Promise<void>(resolve => { beginClear = resolve })
    const pending = new Promise<void>(resolve => { finishClear = resolve })
    storage.secure.writeMany = async entries => {
      beginClear()
      await pending
      for (const [key] of entries) await storage.secure.remove(key)
    }
    const expiry = store.getState().expireSession()
    await began
    const duringClear = store.getState().status
    finishClear()
    await expiry
    expect(duringClear).toBe('authenticated')
    expect(store.getState().status).toBe('unauthenticated')
    expect(await storage.secure.get('access_token')).toBeNull()
    expect(await storage.prefs.get(offlineOwnerKey(null))).not.toBeNull()
  })

  test('expiry blocks retained credentials on restart and preserves offline ownership', async () => {
    const { transport } = makeTransport()
    const address = { profile: 'one', server: 'http://fixture.test' }
    await storage.prefs.set('server_active_profile', address.profile)
    await storage.prefs.set('server_profiles', JSON.stringify([{ id: address.profile, url: address.server }]))
    const store = createAuthStore(makeDeps(storage, transport))
    const login = { username: 'alice', password: 'test', apiBaseUrl: address.server }
    await store.getState().login(login)
    storage.secure.writeMany = async () => { throw new Error('Storage aborted') }

    await store.getState().expireSession()
    expect(await storage.secure.get('access_token')).toBe('access-1')

    const restarted = createAuthStore(makeDeps(storage, transport))
    await restarted.getState().hydrate()
    await restarted.getState().checkAuth()
    expect(restarted.getState().status).toBe('unauthenticated')
    const offline = new OfflineIdentityStore(storage)
    await offline.activate(address, null)
    expect(offline.get()?.username).toBe('alice')

    delete storage.secure.writeMany
    await restarted.getState().login(login)
    const reopened = createAuthStore(makeDeps(storage, transport))
    await reopened.getState().checkAuth()
    expect(reopened.getState().status).toBe('authenticated')
  })

  test('local auto-login keeps the saved server and the local playback queue', async () => {
    await storage.prefs.set(PREF_LAST_USERNAME, 'remote-user')
    await storage.prefs.set(PREF_SERVER_URL, 'https://fixture.example/music')
    await storage.prefs.set(PREF_INSECURE_TLS, 'true')
    await storage.secure.set(SECURE_LAST_PASSWORD, 'remote-secret')
    await storage.prefs.set('playback_queue', '[{"id":7}]')
    const { transport, calls } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({
      username: 'admin',
      password: 'generated-fixture-password',
      apiBaseUrl: 'http://127.0.0.1:31415',
      insecureTls: false,
      bundle: true,
    })
    expect(store.getState().status).toBe('authenticated')
    expect(calls[0].url).toBe('http://127.0.0.1:31415' + LOGIN)
    expect(await storage.secure.get('access_token')).toBe('access-1')
    expect(useAppSessionStore.getState().username).toBe('admin')
    expect(appConfig.insecureTls).toBe(false)
    expect(await storage.prefs.get(PREF_LAST_USERNAME)).toBe('remote-user')
    expect(await storage.prefs.get(PREF_SERVER_URL)).toBe('https://fixture.example/music')
    expect(await storage.prefs.get(PREF_INSECURE_TLS)).toBe('true')
    expect(await storage.secure.get(SECURE_LAST_PASSWORD)).toBe('remote-secret')
    expect(await storage.prefs.get('playback_queue')).toBe('[{"id":7}]')
    await store.getState().logout({ revokeServer: false })
    await store.getState().hydrate({ resetServer: true })
    expect(appConfig.baseUrl).toBe('https://fixture.example/music')
    expect(appConfig.insecureTls).toBe(true)
    expect(await storage.secure.get('access_token')).toBeNull()
  })

  test('logout snapshots the original session and releases the transition queue before remote revoke finishes', async () => {
    const standard = makeTransport()
    let beginRevoke!: () => void
    let finishRevoke!: () => void
    const revoking = new Promise<void>(resolve => { beginRevoke = resolve })
    const pendingRevoke = new Promise<void>(resolve => { finishRevoke = resolve })
    const deps = makeDeps(storage, async req => {
      if (req.url.endsWith(LOGOUT)) {
        beginRevoke()
        await pendingRevoke
      }
      return standard.transport(req)
    })
    const store = createAuthStore(deps)
    const serverA = 'http://server-a.test'
    const serverB = 'http://server-b.test'
    appConfig.basePath = '/a'
    await store.getState().login({ username: 'alice', password: 'test', apiBaseUrl: serverA })

    const get = storage.prefs.get
    let beginRead!: () => void
    let finishRead!: () => void
    const reading = new Promise<void>(resolve => { beginRead = resolve })
    const pendingRead = new Promise<void>(resolve => { finishRead = resolve })
    storage.prefs.get = async key => {
      if (key === 'server_active_profile') {
        beginRead()
        await pendingRead
      }
      return get(key)
    }

    const logout = store.getState().logout()
    await reading
    let switching = false
    const switchServer = duringAuthTransition(async () => {
      switching = true
      await deps.tokenStore.replaceTokens({ accessToken: 'server-b-access', refreshToken: 'server-b-refresh' }, null, {
        storage, prefs: [[PREF_SERVER_URL, serverB]], server: serverB + '/b',
      })
      appConfig.baseUrl = serverB
      appConfig.resolvedBaseUrl = serverB
      appConfig.basePath = '/b'
    })
    await Promise.resolve()
    const switchedDuringRead = switching
    finishRead()
    try {
      await Promise.all([revoking, switchServer])
      expect(switchedDuringRead).toBe(false)
      expect(await deps.tokenStore.getAccessToken()).toBe('server-b-access')
    } finally {
      finishRevoke()
      await logout
    }
    expect(standard.calls.find(call => call.url.endsWith(LOGOUT))).toMatchObject({
      url: serverA + '/a' + LOGOUT,
      auth: 'Bearer access-1',
    })
  })

  test('offline logout blocks restoring a retained offline owner and a successful login permits access again', async () => {
    const { transport } = makeTransport({ failLogout: true })
    const flags = new Set<string>()
    storage.signOutJournal = {
      async read(key) { return flags.has(key) },
      async write(key, signedOut) { if (signedOut) flags.add(key); else flags.delete(key) },
    }
    const address = { profile: 'profile', server: 'http://fixture.test' }
    await storage.prefs.set('server_active_profile', address.profile)
    await storage.prefs.set('server_profiles', JSON.stringify([{ id: address.profile, url: address.server }]))
    const identity = new OfflineIdentityStore(storage)
    const store = createAuthStore({ ...makeDeps(storage, transport), offlineIdentity: identity })
    await store.getState().login({ username: 'alice', password: 'test', apiBaseUrl: address.server })
    expect(identity.get()?.username).toBe('alice')

    const remove = storage.prefs.remove
    storage.prefs.remove = async key => {
      if (key === offlineOwnerKey(address.profile)) throw new Error('Storage aborted')
      await remove(key)
    }
    await store.getState().logout()
    expect(await storage.prefs.get(offlineOwnerKey(address.profile))).not.toBeNull()
    const reopened = new OfflineIdentityStore(storage)
    await reopened.activate(address, null)
    expect(reopened.get()).toBeNull()

    await store.getState().login({ username: 'alice', password: 'test', apiBaseUrl: address.server })
    expect(flags.has(profileSignOutKey(address.profile))).toBe(false)
    await reopened.activate(address, null)
    expect(reopened.get()?.username).toBe('alice')
  })

  test('an unreadable independent journal keeps retained credentials and offline ownership locked', async () => {
    const { transport } = makeTransport({ failLogout: true })
    const address = { profile: null, server: 'http://fixture.test' }
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({ username: 'alice', password: 'test', apiBaseUrl: address.server })

    const flags = new Set<string>()
    storage.signOutJournal = {
      async read(key) { return flags.has(key) },
      async write(key, signedOut) { if (signedOut) flags.add(key); else flags.delete(key) },
    }
    storage.writeBatch = async () => { throw new Error('Storage aborted') }
    storage.secure.writeMany = async () => { throw new Error('Storage aborted') }
    storage.prefs.remove = async () => { throw new Error('Storage aborted') }
    await store.getState().logout()
    expect(flags.has(SIGNED_OUT)).toBe(true)
    expect(await storage.secure.get('access_token')).toBe('access-1')

    storage.signOutJournal.read = async () => { throw new Error('Journal unavailable') }
    const reopened = createAuthStore(makeDeps(storage, transport))
    await reopened.getState().checkAuth()
    expect(reopened.getState().status).toBe('unauthenticated')
    expect(reopened.getState().error).toBe('Journal unavailable')

    const identity = new OfflineIdentityStore(storage)
    await identity.activate(address, null)
    expect(identity.get()).toBeNull()
  })

  test('switching away from a fresh local session clears its transient address', async () => {
    const { transport } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().login({
      username: 'admin',
      password: 'generated-fixture-password',
      apiBaseUrl: 'http://127.0.0.1:31415',
      bundle: true,
    })
    await store.getState().logout({ revokeServer: false })
    await store.getState().hydrate({ resetServer: true })
    expect(appConfig.baseUrl).toBe(appConfig.defaultBaseUrl)
    expect(appConfig.resolvedBaseUrl).toBe(appConfig.defaultBaseUrl)
    expect(await storage.prefs.get(PREF_SERVER_URL)).toBeNull()
    expect(await storage.secure.get(SECURE_LAST_PASSWORD)).toBeNull()
  })

  afterEach(() => {
    appConfig.reset()
    useAppSessionStore.getState().reset()
  })

  test('login success persists tokens + status authenticated', async () => {
    const { transport } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    await store.getState().login({
      username: 'admin',
      password: 'admin',
      apiBaseUrl: 'http://server:1234/',
    })

    expect(store.getState().status).toBe('authenticated')
    expect(store.getState().error).toBeUndefined()
    // tokens persisted to the injected secure store
    expect(await storage.secure.get('access_token')).toBe('access-1')
    expect(await deps.tokenStore.hasTokens()).toBe(true)
    // fed the sync access-token cache (UrlHelper source)
    expect(getCachedAccessToken()).toBe('access-1')
    // normalized base URL written to config + prefs (trailing slash stripped)
    expect(appConfig.baseUrl).toBe('http://server:1234')
    expect(appConfig.resolvedBaseUrl).toBe('http://server:1234')
    expect(await storage.prefs.get(PREF_SERVER_URL)).toBe('http://server:1234')
    // last username remembered (prefs); password remembered (secure store)
    expect(await storage.prefs.get(PREF_LAST_USERNAME)).toBe('admin')
    expect(await storage.secure.get(SECURE_LAST_PASSWORD)).toBe('admin')
    expect(useAppSessionStore.getState().username).toBe('admin')
  })

  test('login persists insecure-TLS opt-in to config + prefs', async () => {
    const { transport } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))

    await store.getState().login({
      username: 'admin',
      password: 'admin',
      apiBaseUrl: 'http://server:1234',
      insecureTls: true,
    })

    expect(appConfig.insecureTls).toBe(true)
    expect(await storage.prefs.get('insecure_tls')).toBe('true')
  })

  test('login failure sets error + unauthenticated, no tokens', async () => {
    const { transport } = makeTransport({ badLogin: true })
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    await store.getState().login({ username: 'admin', password: 'wrong' })

    expect(store.getState().status).toBe('unauthenticated')
    expect(store.getState().error).toBe('invalid credentials')
    expect(store.getState().isLoading).toBe(false)
    expect(await deps.tokenStore.hasTokens()).toBe(false)
    // a failed login must not remember the password
    expect(await storage.secure.get(SECURE_LAST_PASSWORD)).toBeNull()
  })

  test('logout stops playback and clears the player state', async () => {
    const { transport } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    // seed a playing session (song + running player chrome)
    usePlayerStore.setState({
      currentSong: { id: 'song-1' } as never,
      isPlaying: true,
      showFullPlayer: true,
    })

    await store.getState().logout()

    // the queue belongs to the signed-out account; an untouched player would
    // auto-advance into the next track with the just-revoked token
    expect(usePlayerStore.getState().currentSong).toBeUndefined()
    expect(usePlayerStore.getState().isPlaying).toBe(false)
    expect(usePlayerStore.getState().showFullPlayer).toBe(false)
  })

  test('logout keeps the remembered password for the next login prefill', async () => {
    const { transport } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    await store.getState().login({ username: 'admin', password: 'real-secret' })
    await store.getState().logout()

    // sign-out clears the session (tokens, username) but deliberately keeps
    // the remembered password so the login form prefills the real one — the
    // Flutter reference behaves the same.
    expect(await deps.tokenStore.hasTokens()).toBe(false)
    expect(await storage.secure.get(SECURE_LAST_PASSWORD)).toBe('real-secret')
  })

  test('logout clears local first; server revoke failure is ignored', async () => {
    const { transport, calls } = makeTransport({ failLogout: true })
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    // seed an authenticated session
    await deps.tokenStore.saveTokens({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      expiresIn: 3600,
      tokenType: 'Bearer',
    })

    await store.getState().logout()

    // local state cleared regardless of the (failing) server revoke
    expect(store.getState().status).toBe('unauthenticated')
    expect(await deps.tokenStore.hasTokens()).toBe(false)
    expect(await storage.secure.get('access_token')).toBeNull()
    expect(useAppSessionStore.getState().username).toBeNull()
    // revoke attempted with the captured bearer before clearing
    const logoutCall = calls.find((c) => c.url.includes(LOGOUT))
    expect(logoutCall?.auth).toBe('Bearer access-1')
  })

  test('checkAuth resolves authenticated when tokens exist', async () => {
    const { transport } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)
    await deps.tokenStore.saveTokens({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      expiresIn: 3600,
      tokenType: 'Bearer',
    })

    await storage.prefs.set('last_username', 'cached-user')
    await store.getState().hydrate()
    expect(useAppSessionStore.getState().username).toBe('cached-user')
    await store.getState().checkAuth()
    expect(store.getState().status).toBe('authenticated')
  })

  test('checkAuth resolves unauthenticated when no tokens', async () => {
    const { transport } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))

    expect(store.getState().status).toBe('unknown')
    useAppSessionStore.getState().setUsername('previous-user')
    await storage.prefs.set('last_username', 'remembered-user')
    await store.getState().hydrate()
    expect(useAppSessionStore.getState().username).toBeNull()
    await store.getState().checkAuth()
    expect(store.getState().status).toBe('unauthenticated')
  })

  test('embedded hydration keeps the host path rather than a persisted standalone server', async () => {
    appConfig.deployMode = 'embedded'
    appConfig.baseUrl = 'https://music.example/songloft'
    await storage.prefs.set(PREF_SERVER_URL, 'https://other.example/old-server')
    const { transport, calls } = makeTransport()
    const store = createAuthStore(makeDeps(storage, transport))
    await store.getState().hydrate()
    await store.getState().login({ username: 'admin', password: 'admin' })
    expect(appConfig.baseUrl).toBe('https://music.example/songloft')
    expect(calls.find(c => c.url.includes(LOGIN))?.url).toBe('https://music.example/songloft/api/v1/auth/login')
    expect(await storage.prefs.get(PREF_SERVER_URL)).toBe('https://other.example/old-server')
  })

  test('login with schemeless URL auto-prepends http://', async () => {
    const { transport, calls } = makeTransport()
    const deps = makeDeps(storage, transport)
    const store = createAuthStore(deps)

    await store.getState().login({
      username: 'admin',
      password: 'admin',
      apiBaseUrl: '192.168.1.100:58091',
    })

    expect(store.getState().status).toBe('authenticated')
    expect(appConfig.baseUrl).toBe('http://192.168.1.100:58091')
    expect(appConfig.resolvedBaseUrl).toBe('http://192.168.1.100:58091')
    expect(await storage.prefs.get(PREF_SERVER_URL)).toBe('http://192.168.1.100:58091')
    expect(calls[0].url).toContain('http://192.168.1.100:58091')
  })
})

describe('normalizeServerUrl', () => {
  test('prepends http:// when no scheme', () => {
    expect(normalizeServerUrl('192.168.1.100:58091')).toBe('http://192.168.1.100:58091')
  })

  test('prepends http:// for hostname only', () => {
    expect(normalizeServerUrl('my-nas.local')).toBe('http://my-nas.local')
  })

  test('preserves http://', () => {
    expect(normalizeServerUrl('http://192.168.1.100:58091')).toBe('http://192.168.1.100:58091')
  })

  test('preserves https://', () => {
    expect(normalizeServerUrl('https://example.com')).toBe('https://example.com')
  })

  test('case-insensitive scheme detection', () => {
    expect(normalizeServerUrl('HTTP://server:1234')).toBe('HTTP://server:1234')
    expect(normalizeServerUrl('HTTPS://server:1234')).toBe('HTTPS://server:1234')
  })

  test('trims whitespace', () => {
    expect(normalizeServerUrl('  192.168.1.100:58091  ')).toBe('http://192.168.1.100:58091')
  })

  test('strips trailing slashes', () => {
    expect(normalizeServerUrl('http://server:1234/')).toBe('http://server:1234')
    expect(normalizeServerUrl('192.168.1.100:58091/')).toBe('http://192.168.1.100:58091')
  })

  test('returns empty for empty input', () => {
    expect(normalizeServerUrl('')).toBe('')
    expect(normalizeServerUrl('  ')).toBe('')
  })
})
