import { beforeEach, describe, expect, test, vi } from 'vitest'

import { apiPrefix } from '../core/config/app-config.js'
import { createApiClient } from '../core/network/api-client.js'
import { getSharedApiBundle, getSharedTokenStore, resetSharedApiBundleForTests } from '../core/network/api-client.js'
import { ApiError, type Transport } from '../core/network/http-client.js'
import { TokenStore } from '../core/network/token-store.js'
import { createMemoryStorage } from '../core/storage/index.js'
import { captureAuthSession, duringAuthTransition, trackTokenRotation, useAppSessionStore } from '../store/app-session.js'

const SONGS = `${apiPrefix}/songs`
const REFRESH = `${apiPrefix}/auth/refresh`
const LOGIN = `${apiPrefix}/auth/login`

function newTokens(access: string) {
  return JSON.stringify({
    access_token: access,
    refresh_token: 'refresh-next',
    expires_in: 3600,
    token_type: 'Bearer',
  })
}

/**
 * Programmable fake transport recording every call. Protected requests need
 * `Bearer new-access`; anything else 401s. `/auth/refresh` succeeds unless
 * `failRefresh` is set. `/auth/login` echoes whether an Authorization header
 * was attached.
 */
function makeTransport(opts: { failRefresh?: boolean } = {}) {
  const calls: { url: string; auth?: string }[] = []
  let refreshCount = 0
  let loginAuthSeen: string | undefined
  const transport: Transport = async (req) => {
    calls.push({ url: req.url, auth: req.headers['Authorization'] })
    if (req.url.includes(REFRESH)) {
      refreshCount++
      await Promise.resolve()
      if (opts.failRefresh) return { status: 401, headers: {}, body: JSON.stringify({ error: 'bad refresh' }) }
      return { status: 200, headers: {}, body: newTokens('new-access') }
    }
    if (req.url.includes(LOGIN)) {
      loginAuthSeen = req.headers['Authorization']
      return { status: 200, headers: {}, body: JSON.stringify({ ok: true }) }
    }
    // protected resource
    if (req.headers['Authorization'] === 'Bearer new-access') {
      return { status: 200, headers: {}, body: JSON.stringify({ ok: true }) }
    }
    return { status: 401, headers: {}, body: JSON.stringify({ error: 'unauthorized' }) }
  }
  return {
    transport,
    calls,
    get refreshCount() {
      return refreshCount
    },
    get loginAuthSeen() {
      return loginAuthSeen
    },
  }
}

async function seedTokens(tokens: TokenStore) {
  await tokens.saveTokens({
    accessToken: 'old-access',
    refreshToken: 'refresh-1',
    expiresIn: 3600,
    tokenType: 'Bearer',
  })
}

describe('AuthInterceptor', () => {
  let tokens: TokenStore

  beforeEach(() => {
    tokens = new TokenStore(createMemoryStorage().secure)
  })

  test('concurrent 401s trigger exactly one refresh and all replay with the new token', async () => {
    await seedTokens(tokens)
    const t = makeTransport()
    const { client } = createApiClient({ transport: t.transport, tokens })

    const results = await Promise.all([
      client.get(SONGS),
      client.get(SONGS),
      client.get(SONGS),
    ])

    // exactly one refresh call despite three concurrent 401s
    expect(t.refreshCount).toBe(1)
    // all three succeed after replay
    for (const r of results) expect(r.status).toBe(200)
    // every replay carried the new bearer
    const replays = t.calls.filter((c) => c.url.includes(SONGS) && c.auth === 'Bearer new-access')
    expect(replays.length).toBe(3)
    // token store updated to the refreshed access token
    expect(await tokens.getAccessToken()).toBe('new-access')
  })

  test('refresh failure clears tokens and calls onTokenExpired', async () => {
    await seedTokens(tokens)
    const t = makeTransport({ failRefresh: true })
    const onTokenExpired = vi.fn()
    const { client } = createApiClient({ transport: t.transport, tokens, onTokenExpired })

    await expect(client.get(SONGS)).rejects.toBeInstanceOf(ApiError)
    expect(onTokenExpired).toHaveBeenCalledTimes(1)
    expect(await tokens.getAccessToken()).toBeNull()
    expect(await tokens.getRefreshToken()).toBeNull()
  })

  test('uses rotated credentials when saving initially fails and retries the local write', async () => {
    const secure = createMemoryStorage().secure
    const tokens = new TokenStore(secure)
    await seedTokens(tokens)
    const save = vi.fn(async (entries: ReadonlyArray<readonly [string, string | null]>) => {
      for (const [key, value] of entries) {
        if (value === null) await secure.remove(key)
        else await secure.set(key, value)
      }
    }).mockRejectedValueOnce(new DOMException('Storage aborted', 'AbortError'))
    secure.writeMany = save
    const t = makeTransport()
    const { client } = createApiClient({ transport: t.transport, tokens })

    await expect(client.get(SONGS)).resolves.toMatchObject({ status: 200 })
    await expect(client.get(SONGS)).resolves.toMatchObject({ status: 200 })

    expect(t.refreshCount).toBe(1)
    expect(await tokens.getRefreshToken()).toBe('refresh-next')
    expect(save).toHaveBeenCalledTimes(2)
    expect(await secure.get('refresh_token')).toBe('refresh-next')
  })

  test('discards a refresh response from before an authentication transition', async () => {
    await seedTokens(tokens)
    let start!: () => void
    let release!: () => void
    const started = new Promise<void>(resolve => { start = resolve })
    const response = new Promise<void>(resolve => { release = resolve })
    const transport: Transport = async req => {
      if (req.url.endsWith(REFRESH)) {
        start()
        await response
        return { status: 200, headers: {}, body: newTokens('old-server-rotation') }
      }
      return { status: 401, headers: {}, body: '{}' }
    }
    const { client } = createApiClient({ tokens, transport, captureSession: captureAuthSession })
    const request = expect(client.get(SONGS)).rejects.toMatchObject({ name: 'AbortError' })
    await started
    await duringAuthTransition(() => tokens.replaceTokens({ accessToken: 'new-server-access', refreshToken: 'new-server-refresh' }))
    release()
    await request
    expect(await tokens.getAccessToken()).toBe('new-server-access')
  })

  test('a switch archives the result of a refresh already sent to the outgoing server', async () => {
    await seedTokens(tokens)
    let start!: () => void
    let release!: () => void
    const started = new Promise<void>(resolve => { start = resolve })
    const response = new Promise<void>(resolve => { release = resolve })
    const authorization: Array<string | undefined> = []
    const transport: Transport = async req => {
      if (req.url.endsWith(REFRESH)) {
        start()
        await response
        return { status: 200, headers: {}, body: newTokens('rotated-outgoing-access') }
      }
      authorization.push(req.headers.Authorization)
      return { status: 401, headers: {}, body: '{}' }
    }
    const { client } = createApiClient({ tokens, transport, captureSession: captureAuthSession, trackRotation: trackTokenRotation })
    const request = expect(client.get(SONGS)).rejects.toMatchObject({ name: 'AbortError' })
    await started
    const switchServer = duringAuthTransition(async () => {
      const outgoing = await tokens.getRefreshToken()
      await tokens.replaceTokens({ accessToken: 'incoming-access', refreshToken: 'incoming-refresh' })
      return outgoing
    })
    release()
    await request
    expect(await switchServer).toBe('refresh-next')
    expect(await tokens.getRefreshToken()).toBe('incoming-refresh')
    expect(authorization).toEqual(['Bearer old-access'])
  })

  test('post-login requests can wait for the authentication guard to lift', async () => {
    await seedTokens(tokens)
    const transport = vi.fn<Transport>(async () => ({ status: 200, headers: {}, body: '{}' }))
    const { client } = createApiClient({ tokens, transport, captureSession: captureAuthSession })
    let followup: Promise<unknown> | undefined
    const unsubscribe = useAppSessionStore.subscribe((state, prev) => {
      if (prev.pendingAuthTransitions && !state.pendingAuthTransitions) followup = client.get(SONGS)
    })
    try {
      await duringAuthTransition(async () => { expect(transport).not.toHaveBeenCalled() })
      await followup
    } finally { unsubscribe() }
    expect(transport).toHaveBeenCalledOnce()
  })

  test('runs shared expiry before the next server transition without clearing the new credentials', async () => {
    await seedTokens(tokens)
    let start!: () => void
    let release!: () => void
    const started = new Promise<void>(resolve => { start = resolve })
    const expiry = new Promise<void>(resolve => { release = resolve })
    const t = makeTransport({ failRefresh: true })
    const { client } = createApiClient({
      tokens,
      transport: t.transport,
      captureSession: captureAuthSession,
      handleSessionExpiry: () => duringAuthTransition(async () => {
        start()
        await expiry
        await tokens.clearTokens()
      }),
    })
    const rejectedRequest = expect(client.get(SONGS)).rejects.toBeDefined()
    await started
    const switchServer = duringAuthTransition(() => tokens.replaceTokens({ accessToken: 'new-server-access', refreshToken: 'new-server-refresh' }))
    release()
    await Promise.all([rejectedRequest, switchServer])
    expect(await tokens.getAccessToken()).toBe('new-server-access')
  })

  test.each([
    ['server', 'try again'],
    ['network', 'offline'],
    ['malformed response', 'Invalid token refresh response'],
    ['empty credentials', 'Invalid token refresh response'],
  ] as const)('keeps credentials after a temporary %s failure and refreshes on the next request', async (failure, message) => {
    await seedTokens(tokens)
    const healthy = makeTransport()
    const onTokenExpired = vi.fn()
    let failOnce = true
    const transport: Transport = async req => {
      if (req.url.endsWith(REFRESH) && failOnce) {
        failOnce = false
        if (failure === 'network') throw new Error('offline')
        if (failure === 'malformed response') return { status: 200, headers: {}, body: '{}' }
        if (failure === 'empty credentials') {
          return { status: 200, headers: {}, body: JSON.stringify({ access_token: '', refresh_token: '', expires_in: 3600 }) }
        }
        return { status: 500, headers: {}, body: JSON.stringify({ error: 'try again' }) }
      }
      return healthy.transport(req)
    }
    const { client } = createApiClient({ transport, tokens, onTokenExpired })

    await expect(client.get(SONGS)).rejects.toThrow(message)
    expect(onTokenExpired).not.toHaveBeenCalled()
    expect(await tokens.getRefreshToken()).toBe('refresh-1')
    expect((await client.get(SONGS)).status).toBe(200)
    expect(await tokens.getAccessToken()).toBe('new-access')
  })

  test('public paths do not get an Authorization header', async () => {
    await seedTokens(tokens)
    const t = makeTransport()
    const { client } = createApiClient({ transport: t.transport, tokens })

    const res = await client.post(LOGIN, { username: 'admin', password: 'admin' })
    expect(res.status).toBe(200)
    expect(t.loginAuthSeen).toBeUndefined()
  })

  test('protected request injects the cached bearer', async () => {
    await tokens.saveTokens({
      accessToken: 'new-access',
      refreshToken: 'r',
      expiresIn: 3600,
      tokenType: 'Bearer',
    })
    const t = makeTransport()
    const { client } = createApiClient({ transport: t.transport, tokens })

    const res = await client.get(SONGS)
    expect(res.status).toBe(200)
    expect(t.refreshCount).toBe(0)
    expect(t.calls[0]!.auth).toBe('Bearer new-access')
  })
})

describe('getSharedApiBundle (P2-1 singleton)', () => {
  beforeEach(() => {
    resetSharedApiBundleForTests()
  })

  test('returns the same bundle on repeated calls', () => {
    const a = getSharedApiBundle()
    const b = getSharedApiBundle()
    expect(a).toBe(b)
    expect(a.tokens).toBe(b.tokens)
    expect(a.client).toBe(b.client)
    expect(a.interceptor).toBe(b.interceptor)
  })

  test('getSharedTokenStore returns the shared singleton token store', () => {
    const store = getSharedTokenStore()
    expect(store).toBe(getSharedApiBundle().tokens)
  })

  test('resetSharedApiBundleForTests makes the next call create a fresh bundle', () => {
    const a = getSharedApiBundle()
    resetSharedApiBundleForTests()
    const b = getSharedApiBundle()
    expect(a).not.toBe(b)
  })
})

test('a refresh finishing after its request scope changes cannot replace the next server tokens', async () => {
  const tokens = new TokenStore(createMemoryStorage().secure)
  await seedTokens(tokens)
  let finishRefresh: (value: Awaited<ReturnType<Transport>>) => void = () => {}
  let markRefreshStarted: () => void = () => {}
  const refreshStarted = new Promise<void>(resolve => { markRefreshStarted = resolve })
  const transport: Transport = async req => {
    if (req.url.endsWith(REFRESH)) {
      return new Promise(resolve => {
        finishRefresh = resolve
        markRefreshStarted()
      })
    }
    return { status: 401, headers: {}, body: '' }
  }
  const expire = vi.fn()
  const { client } = createApiClient({ transport, tokens, onTokenExpired: expire })
  let current = true
  const request = client.get(SONGS, {
    assertCurrent: () => { if (!current) throw new Error('session replaced') },
  })
  const rejected = expect(request).rejects.toThrow('session replaced')
  await refreshStarted
  current = false
  await tokens.saveTokens({ accessToken: 'server-b-access', refreshToken: 'server-b-refresh', expiresIn: 3600, tokenType: 'Bearer' })
  finishRefresh({ status: 200, headers: {}, body: newTokens('server-a-renewed') })
  await rejected
  expect(await tokens.getAccessToken()).toBe('server-b-access')
  expect(await tokens.getRefreshToken()).toBe('server-b-refresh')
  expect(expire).not.toHaveBeenCalled()
})
