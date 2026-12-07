import type { AuthTokens } from '../../models/auth.js'
import type { SecureEntry, SongloftSecure, SongloftStorage } from '../storage/types.js'
import { getSongloftStorage } from '../storage/index.js'
import { writeSecureValues } from '../storage/secure-values.js'
import { isOnlineSessionInvalid, writeSessionValues } from '../storage/session-persistence.js'
import { setCachedAccessToken } from './token-cache.js'

const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const EXPIRES_AT_KEY = 'token_expires_at'
const SESSION_SERVER_KEY = 'session_server_url'

interface SessionChange {
  storage: SongloftStorage
  prefs: readonly SecureEntry[]
  secure?: readonly SecureEntry[]
  server: string
  /** Profile whose saved credentials are also being replaced. */
  profile?: string | null
}

function tokenEntries(access: string | null, refresh: string | null, expiresAt: string | null): SecureEntry[] {
  return [[ACCESS_TOKEN_KEY, access], [REFRESH_TOKEN_KEY, refresh], [EXPIRES_AT_KEY, expiresAt]]
}

/**
 * Token persistence + in-memory cache over `SongloftStorage.secure`, ported
 * from the Flutter `SecureStorageService`. The in-memory cache is preferred on
 * read (storage reads can be unreliable / async); the sync access-token mirror
 * (`token-cache`) feeds `UrlHelper`.
 *
 * The shared TokenStore installs the active pair when switching profiles.
 */
export class TokenStore {
  private cachedAccess: string | null | undefined
  private cachedRefresh: string | null | undefined
  private generation = 0
  private pendingRotation?: readonly SecureEntry[]

  constructor(
    private readonly secure: SongloftSecure = getSongloftStorage().secure,
    private readonly storage?: SongloftStorage,
    private readonly getServerUrl?: () => string,
  ) {}

  private cache(access: string | null, refresh: string | null): void {
    this.generation++
    this.cachedAccess = access
    this.cachedRefresh = refresh
    this.pendingRotation = undefined
    setCachedAccessToken(access)
  }

  private async readActiveValue(key: string): Promise<string | null> {
    if (this.storage && await isOnlineSessionInvalid(this.storage)) return null
    const expected = this.getServerUrl?.()
    if (expected === undefined) return this.secure.get(key)
    const read = () => this.secure.readMany?.([key, SESSION_SERVER_KEY]) ??
      Promise.all([this.secure.get(key), this.secure.get(SESSION_SERVER_KEY)])
    const [value, owner] = await read()
    if (this.getServerUrl?.() !== expected || (owner !== null && owner !== expected)) return null
    return value
  }

  async getAccessToken(assertCurrent?: () => void): Promise<string | null> {
    assertCurrent?.()
    const generation = this.generation
    if (this.cachedAccess !== undefined) {
      if (this.pendingRotation) void this.persistRotation(this.pendingRotation)
      return this.cachedAccess
    }
    const token = await this.readActiveValue(ACCESS_TOKEN_KEY)
    assertCurrent?.()
    if (generation !== this.generation) return this.getAccessToken(assertCurrent)
    this.cachedAccess = token ?? undefined
    setCachedAccessToken(token)
    return token
  }

  async getRefreshToken(assertCurrent?: () => void): Promise<string | null> {
    assertCurrent?.()
    const generation = this.generation
    if (this.cachedRefresh !== undefined) return this.cachedRefresh
    const token = await this.readActiveValue(REFRESH_TOKEN_KEY)
    assertCurrent?.()
    if (generation !== this.generation) return this.getRefreshToken(assertCurrent)
    this.cachedRefresh = token ?? undefined
    return token
  }

  async saveTokens(tokens: AuthTokens, session?: SessionChange): Promise<void> {
    const expiresAt = new Date(Date.now() + tokens.expiresIn * 1000).toISOString()
    await this.replaceTokens(tokens, expiresAt, session)
  }

  /** Install a saved profile's pair. Older profiles do not store its expiry. */
  async replaceTokens(tokens: Pick<AuthTokens, 'accessToken' | 'refreshToken'> | null, expiresAt: string | null = null, session?: SessionChange): Promise<void> {
    const generation = ++this.generation
    this.pendingRotation = undefined
    const access = tokens?.accessToken ?? null
    const refresh = tokens?.refreshToken ?? null
    const entries = tokenEntries(access, refresh, expiresAt)
    if (session) {
      await writeSessionValues(session.storage, [
        [SESSION_SERVER_KEY, session.server],
        ...entries,
        ...(session.secure ?? []),
      ], session.prefs, session.profile)
    }
    else await writeSecureValues(this.secure, entries)
    if (generation === this.generation) this.cache(access, refresh)
  }

  /** The server has already consumed the previous refresh token. */
  async rotateTokens(tokens: AuthTokens): Promise<void> {
    const expiresAt = new Date(Date.now() + tokens.expiresIn * 1000).toISOString()
    this.cache(tokens.accessToken, tokens.refreshToken)
    const entries = tokenEntries(tokens.accessToken, tokens.refreshToken, expiresAt)
    const owner = this.getServerUrl?.()
    if (owner !== undefined) entries.unshift([SESSION_SERVER_KEY, owner])
    await this.persistRotation(entries)
  }

  private async persistRotation(entries: readonly SecureEntry[]): Promise<void> {
    const generation = this.generation
    this.pendingRotation = undefined
    try {
      await writeSecureValues(this.secure, entries)
    } catch {
      if (generation === this.generation) this.pendingRotation = entries
    }
  }

  async clearTokens(): Promise<void> {
    this.cache(null, null)
    await writeSecureValues(this.secure, tokenEntries(null, null, null))
  }

  async hasTokens(): Promise<boolean> {
    const [access, refresh] = await Promise.all([this.getAccessToken(), this.getRefreshToken()])
    return Boolean(access && refresh)
  }

  async getTokenExpiresAt(): Promise<Date | null> {
    if (this.cachedAccess === null) return null
    const raw = await this.readActiveValue(EXPIRES_AT_KEY)
    if (!raw) return null
    const parsed = new Date(raw)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }
}
