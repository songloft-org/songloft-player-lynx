import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const storageMock = {
  prefs: {
    get: vi.fn(async (_key: string) => null as string | null),
    set: vi.fn(async (_key: string, _value: string) => {}),
    remove: vi.fn(async (_key: string) => {}),
    keys: vi.fn(async () => [] as string[]),
  },
  secure: {
    get: vi.fn(async (_key: string) => null as string | null),
    set: vi.fn(async (_key: string, _value: string) => {}),
    remove: vi.fn(async (_key: string) => {}),
  },
  paths: { appData: vi.fn(), cache: vi.fn(), documents: vi.fn() },
}

const writeBatch = vi.fn(async (
  secure: ReadonlyArray<readonly [string, string | null]>,
  prefs: ReadonlyArray<readonly [string, string | null]>,
) => {
  for (const [namespace, entries] of [[storageMock.secure, secure], [storageMock.prefs, prefs]] as const) {
    for (const [key, value] of entries) {
      if (value === null) await namespace.remove(key)
      else await namespace.set(key, value)
    }
  }
})

vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({ ...storageMock, writeBatch }),
}))

vi.mock('../../../core/network/token-cache.js', () => ({
  setCachedAccessToken: vi.fn(),
}))

vi.mock('../../../lib/query/index.js', () => ({
  getQueryClient: () => ({ clear: vi.fn() }),
}))

const session = vi.hoisted(() => ({ username: 'outgoing-user' as string | null, setBaseUrl: vi.fn(), setUsername: vi.fn() }))
const checkAuth = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('../../../store/index.js', () => ({
  useAppSessionStore: { getState: () => session },
}))

vi.mock('../../../core/config/app-config.js', async () => {
  const actual = await vi.importActual<typeof import('../../../core/config/app-config.js')>(
    '../../../core/config/app-config.js',
  )
  return {
    ...actual,
    appConfig: { baseUrl: '', resolvedBaseUrl: '', basePath: '', insecureTls: false },
  }
})

vi.mock('../../auth/store/index.js', () => ({
  normalizeServerUrl: (url: string) => {
    let trimmed = url.trim().replace(/\/+$/, '')
    if (trimmed.length > 0 && !/^https?:\/\//i.test(trimmed)) {
      trimmed = `http://${trimmed}`
    }
    return trimmed
  },
  PREF_SERVER_URL: 'server_url',
  PREF_LAST_USERNAME: 'last_username',
  PREF_INSECURE_TLS: 'insecure_tls',
  useAuthStore: { getState: () => ({ checkAuth }) },
}))

vi.mock('../../../native/native-platform.js', () => ({
  applyInsecureTls: vi.fn(),
}))

const { applyInsecureTls } = await import('../../../native/native-platform.js')
const { useServerStore } = await import('../store/server-store.js')
const { TokenStore } = await import('../../../core/network/token-store.js')
const { getSharedTokenStore, resetSharedApiBundleForTests } = await import(
  '../../../core/network/api-client.js'
)

beforeEach(() => {
  useServerStore.setState({ profiles: [], activeProfileId: null })
  resetSharedApiBundleForTests()
  vi.clearAllMocks()
})

afterEach(() => vi.clearAllMocks())

describe('addProfile', () => {
  test('adds a profile and persists', async () => {
    const profile = await useServerStore.getState().addProfile({ name: 'Test', url: 'http://test:8080' })
    expect(profile.name).toBe('Test')
    expect(profile.url).toBe('http://test:8080')
    expect(profile.id).toMatch(/^srv_/)
    expect(useServerStore.getState().profiles).toHaveLength(1)
    expect(storageMock.prefs.set).toHaveBeenCalledWith(
      'server_profiles',
      expect.any(String),
    )
  })
})

describe('editProfile', () => {
  test('updates name and url', async () => {
    const profile = await useServerStore.getState().addProfile({ name: 'Old', url: 'http://old' })
    await useServerStore.getState().editProfile(profile.id, { name: 'New', url: 'http://new' })
    const updated = useServerStore.getState().profiles[0]
    expect(updated.name).toBe('New')
    expect(updated.url).toBe('http://new')
  })
})

describe('removeProfile', () => {
  test('removes profile and cleans up tokens', async () => {
    const profile = await useServerStore.getState().addProfile({ name: 'Rm', url: 'http://rm' })
    await useServerStore.getState().removeProfile(profile.id)
    expect(useServerStore.getState().profiles).toHaveLength(0)
    expect(storageMock.secure.remove).toHaveBeenCalledWith(`token_access_${profile.id}`)
    expect(storageMock.secure.remove).toHaveBeenCalledWith(`token_refresh_${profile.id}`)
  })
})

describe('switchTo', () => {
  test('cache identity follows the token owner instead of editable profile credentials', async () => {
    const target = await useServerStore.getState().addProfile({ name: 'Target', url: 'http://target', username: 'edited-prefill' })
    useServerStore.setState({ activeProfileId: 'outgoing' })
    storageMock.secure.get.mockImplementation(async key => /^(token_access_|token_refresh_|access_token|refresh_token)/.test(key) ? 'token' : null)
    storageMock.prefs.get.mockImplementation(async key => key === `server_session_username_${target.id}` ? 'authenticated-user' : null)
    await useServerStore.getState().switchTo(target.id)
    expect(storageMock.prefs.set).toHaveBeenCalledWith('server_session_username_outgoing', 'outgoing-user')
    expect(session.setUsername).toHaveBeenCalledWith('authenticated-user')
    expect(storageMock.prefs.set).toHaveBeenCalledWith('last_username', 'authenticated-user')
  })

  test('saves current tokens and loads target tokens', async () => {
    const p1 = await useServerStore.getState().addProfile({ name: 'S1', url: 'http://s1' })
    const p2 = await useServerStore.getState().addProfile({ name: 'S2', url: 'http://s2', username: 'prefill-only' })
    useServerStore.setState({ activeProfileId: p1.id })

    // Mock current tokens
    storageMock.secure.get.mockImplementation(async (key: string) => {
      if (key === 'access_token') return 'tok_a'
      if (key === 'refresh_token') return 'tok_r'
      if (key === `token_access_${p2.id}`) return 'tok_a2'
      if (key === `token_refresh_${p2.id}`) return 'tok_r2'
      return null
    })

    const result = await useServerStore.getState().switchTo(p2.id)
    expect(result.hasToken).toBe(true)
    expect(session.setUsername).toHaveBeenCalledWith(null)
    expect(useServerStore.getState().activeProfileId).toBe(p2.id)

    // Saved outgoing tokens
    expect(storageMock.secure.set).toHaveBeenCalledWith(`token_access_${p1.id}`, 'tok_a')
    expect(storageMock.secure.set).toHaveBeenCalledWith(`token_refresh_${p1.id}`, 'tok_r')
    // Loaded incoming tokens
    expect(storageMock.secure.set).toHaveBeenCalledWith('access_token', 'tok_a2')
    expect(storageMock.secure.set).toHaveBeenCalledWith('refresh_token', 'tok_r2')
  })

  /**
   * The assertions above only prove tokens were written to storage. The client
   * does not read storage on every request — the `TokenStore` caches the access
   * token in memory and short-circuits on it, so writing behind its back changed
   * nothing: requests kept going to the new server carrying the OLD server's
   * token → 401 → refresh with the old refresh token → fail → logout, which also
   * wiped the tokens the new profile legitimately had.
   *
   * `switchTo` installs the pair through the shared TokenStore.
   */
  test('a live TokenStore sees the target profile token, not the cached one', async () => {
    const p1 = await useServerStore.getState().addProfile({ name: 'S1', url: 'http://s1' })
    const p2 = await useServerStore.getState().addProfile({ name: 'S2', url: 'http://s2' })
    useServerStore.setState({ activeProfileId: p1.id })

    const stored = new Map<string, string>([
      ['access_token', 'tok_a'],
      ['refresh_token', 'tok_r'],
      [`token_access_${p2.id}`, 'tok_a2'],
      [`token_refresh_${p2.id}`, 'tok_r2'],
    ])
    storageMock.secure.get.mockImplementation(async (key: string) => stored.get(key) ?? null)
    storageMock.secure.set.mockImplementation(async (key: string, value: string) => {
      stored.set(key, value)
    })

    // The shared TokenStore has already served a request for the OLD profile,
    // so its in-memory cache holds tok_a.
    const tokens = getSharedTokenStore()
    expect(await tokens.getAccessToken()).toBe('tok_a')

    await useServerStore.getState().switchTo(p2.id)

    expect(await tokens.getAccessToken()).toBe('tok_a2')
    expect(await tokens.getRefreshToken()).toBe('tok_r2')
  })

  test('cold cache startup hydrates profiles without probing or switching the server', async () => {
    storageMock.prefs.get.mockImplementation(async key => key === 'server_profiles'
      ? JSON.stringify([{ id: 'offline', name: 'Offline', url: 'http://offline', username: 'user' }, { id: 'other', name: 'Other', url: 'http://online' }])
      : key === 'server_active_profile' ? 'offline' : null)
    const original = useServerStore.getState().probeProfile
    const probe = vi.fn(async () => true)
    useServerStore.setState({ probeProfile: probe })
    try {
      await useServerStore.getState().hydrate({ probe: false })
      expect(useServerStore.getState().activeProfileId).toBe('offline')
      expect(probe).not.toHaveBeenCalled()
    } finally { useServerStore.setState({ probeProfile: original }); storageMock.prefs.get.mockResolvedValue(null) }
  })

  test('returns hasToken=false when target has no tokens', async () => {
    const p1 = await useServerStore.getState().addProfile({ name: 'S1', url: 'http://s1' })
    const p2 = await useServerStore.getState().addProfile({ name: 'S2', url: 'http://s2' })
    useServerStore.setState({ activeProfileId: p1.id })

    storageMock.secure.get.mockResolvedValue(null)
    const result = await useServerStore.getState().switchTo(p2.id)
    expect(result.hasToken).toBe(false)
    expect(session.setUsername).toHaveBeenLastCalledWith(null)
    expect(storageMock.prefs.remove).toHaveBeenCalledWith('last_username')
  })

  test('clears the active pair and checks auth when the target has only an access token', async () => {
    const target = await useServerStore.getState().addProfile({ name: 'Target', url: 'http://target' })
    storageMock.secure.get.mockImplementation(async key => key === `token_access_${target.id}` ? 'partial' : null)

    expect(await useServerStore.getState().switchTo(target.id)).toEqual({ hasToken: false })
    expect(storageMock.secure.remove).toHaveBeenCalledWith('access_token')
    expect(storageMock.secure.remove).toHaveBeenCalledWith('refresh_token')
    expect(storageMock.secure.remove).toHaveBeenCalledWith('token_expires_at')
    expect(storageMock.secure.set).not.toHaveBeenCalledWith('access_token', 'partial')
    expect(checkAuth).toHaveBeenCalledOnce()
  })

  test('commits target address, profile and the active pair in one batch', async () => {
    const target = await useServerStore.getState().addProfile({ name: 'Target', url: 'http://target' })
    storageMock.secure.get.mockImplementation(async key => {
      if (key === `token_access_${target.id}`) return 'target-access'
      if (key === `token_refresh_${target.id}`) return 'target-refresh'
      return null
    })
    writeBatch.mockRejectedValueOnce(new Error('Storage aborted'))
    await expect(useServerStore.getState().switchTo(target.id)).rejects.toThrow('Storage aborted')
    expect(session.setBaseUrl).not.toHaveBeenCalled()
    expect(checkAuth).not.toHaveBeenCalled()

    await expect(useServerStore.getState().switchTo(target.id)).resolves.toEqual({ hasToken: true })
    expect(writeBatch).toHaveBeenLastCalledWith(
      expect.arrayContaining([['access_token', 'target-access'], ['refresh_token', 'target-refresh']]),
      expect.arrayContaining([
        ['server_url', target.url], ['server_active_profile', target.id],
        ['playback_queue', null], ['device_cache_playback_queue_v1', null], ['playback_position', null],
      ]),
    )
  })

  // Regression: the switch wrote `appConfig.insecureTls` from the target profile
  // but never told the hosts, so the transport kept the *previous* profile's TLS
  // trust. Both directions are asserted: relaxing for a self-signed profile and
  // re-tightening when moving back to a public one (the dangerous half — a
  // process-wide trust-all that outlives the profile it was enabled for).
  test('pushes the target profile TLS flag to the host transport', async () => {
    const lan = await useServerStore.getState().addProfile({
      name: 'LAN', url: 'https://lan', insecureTls: true,
    })
    const pub = await useServerStore.getState().addProfile({
      name: 'Public', url: 'https://public', insecureTls: false,
    })

    await useServerStore.getState().switchTo(lan.id)
    expect(applyInsecureTls).toHaveBeenLastCalledWith(true)

    await useServerStore.getState().switchTo(pub.id)
    expect(applyInsecureTls).toHaveBeenLastCalledWith(false)
  })
})

describe('hydrate', () => {
  test('loads profiles from storage', async () => {
    const stored = JSON.stringify([
      { id: 'srv_x', name: 'X', url: 'http://x', insecure_tls: false },
    ])
    storageMock.prefs.get.mockImplementation(async (key: string) => {
      if (key === 'server_profiles') return stored
      if (key === 'server_active_profile') return 'srv_x'
      return null
    })

    await useServerStore.getState().hydrate()
    expect(useServerStore.getState().profiles).toHaveLength(1)
    expect(useServerStore.getState().profiles[0].name).toBe('X')
    expect(useServerStore.getState().activeProfileId).toBe('srv_x')
  })

  test('migrates from legacy server_url when no profiles exist', async () => {
    storageMock.prefs.get.mockImplementation(async (key: string) => {
      if (key === 'server_url') return 'http://legacy:8080'
      return null
    })

    await useServerStore.getState().hydrate()
    expect(useServerStore.getState().profiles).toHaveLength(1)
    expect(useServerStore.getState().profiles[0].url).toBe('http://legacy:8080')
    expect(useServerStore.getState().profiles[0].name).toBe('Default')
    expect(useServerStore.getState().activeProfileId).not.toBeNull()
  })
})

describe('credentials', () => {
  test('addProfile stores username in profile and password in secure', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'Creds',
      url: 'http://creds',
      username: 'admin',
      password: 'secret',
    })
    expect(profile.username).toBe('admin')
    const saved = useServerStore.getState().profiles[0]
    expect(saved.username).toBe('admin')
    // Password goes to secure storage, not the profile JSON.
    expect(storageMock.secure.set).toHaveBeenCalledWith(
      `password_${profile.id}`,
      'secret',
    )
    // The profile JSON written to prefs should contain username but NOT password.
    const prefsCall = storageMock.prefs.set.mock.calls.find(
      (c: unknown[]) => c[0] === 'server_profiles',
    )
    expect(prefsCall).toBeDefined()
    const parsed = JSON.parse(prefsCall![1] as string)
    expect(parsed[0].username).toBe('admin')
    expect(parsed[0].password).toBeUndefined()
  })

  test('addProfile with empty username stores undefined', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'NoUser',
      url: 'http://no',
      username: '   ',
      password: '',
    })
    expect(profile.username).toBeUndefined()
    expect(storageMock.secure.set).not.toHaveBeenCalledWith(
      `password_${profile.id}`,
      expect.anything(),
    )
  })

  test('editProfile updates username and password', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'E', url: 'http://e',
    })
    await useServerStore.getState().editProfile(profile.id, {
      username: 'newuser',
      password: 'newpass',
    })
    const updated = useServerStore.getState().profiles[0]
    expect(updated.username).toBe('newuser')
    expect(storageMock.secure.set).toHaveBeenCalledWith(
      `password_${profile.id}`,
      'newpass',
    )
  })

  test('editProfile with empty password clears the stored password', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'E', url: 'http://e', password: 'old',
    })
    vi.clearAllMocks()
    await useServerStore.getState().editProfile(profile.id, { password: '' })
    expect(storageMock.secure.remove).toHaveBeenCalledWith(`password_${profile.id}`)
  })

  test('removeProfile also removes the stored password', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'R', url: 'http://r', password: 'pw',
    })
    vi.clearAllMocks()
    await useServerStore.getState().removeProfile(profile.id)
    expect(storageMock.secure.remove).toHaveBeenCalledWith(`password_${profile.id}`)
  })

  test('readCredentials returns stored credentials for a profile', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'RC', url: 'http://rc', username: 'u', password: 'p',
    })
    storageMock.secure.get.mockImplementation(async (key: string) => {
      if (key === `password_${profile.id}`) return 'p'
      return null
    })
    const creds = await useServerStore.getState().readCredentials(profile.id)
    expect(creds).toEqual({ username: 'u', password: 'p' })
  })

  test('readCredentials returns null when no password is stored', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'RC', url: 'http://rc', username: 'u',
    })
    storageMock.secure.get.mockResolvedValue(null)
    const creds = await useServerStore.getState().readCredentials(profile.id)
    expect(creds).toBeNull()
  })

  test('loadCredentialsForUrl finds credentials from in-memory profiles', async () => {
    await useServerStore.getState().addProfile({
      name: 'L', url: 'http://l', username: 'lu', password: 'lp',
    })
    storageMock.secure.get.mockImplementation(async (key: string) => {
      const profile = useServerStore.getState().profiles[0]
      if (key === `password_${profile.id}`) return 'lp'
      return null
    })
    const creds = await useServerStore.getState().loadCredentialsForUrl('http://l')
    expect(creds).toEqual({ username: 'lu', password: 'lp' })
  })

  test('loadCredentialsForUrl reads persisted profiles when not hydrated', async () => {
    // Simulate not-yet-hydrated state: in-memory is empty.
    useServerStore.setState({ profiles: [], activeProfileId: null })
    const persisted = JSON.stringify([
      { id: 'srv_p', name: 'P', url: 'http://p', insecure_tls: false, username: 'pu' },
    ])
    storageMock.prefs.get.mockImplementation(async (key: string) => {
      if (key === 'server_profiles') return persisted
      return null
    })
    storageMock.secure.get.mockImplementation(async (key: string) => {
      if (key === 'password_srv_p') return 'pp'
      return null
    })
    const creds = await useServerStore.getState().loadCredentialsForUrl('http://p')
    expect(creds).toEqual({ username: 'pu', password: 'pp' })
  })

  test('rememberCredentials updates in-memory profile and persists password', async () => {
    const profile = await useServerStore.getState().addProfile({
      name: 'RM', url: 'http://rm',
    })
    vi.clearAllMocks()
    await useServerStore.getState().rememberCredentials('http://rm', {
      username: 'rmuser',
      password: 'rmpass',
    })
    const updated = useServerStore.getState().profiles[0]
    expect(updated.username).toBe('rmuser')
    expect(storageMock.secure.set).toHaveBeenCalledWith(
      `password_${profile.id}`,
      'rmpass',
    )
  })
})
