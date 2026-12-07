import { apiPrefix, appConfig } from '../config/app-config.js'
import { getSongloftStorage } from '../storage/index.js'
import { safeParseAuthTokens, type AuthTokens } from '../../models/auth.js'
import { AuthInterceptor } from './auth-interceptor.js'
import {
  ApiError,
  HttpClient,
  createFetchTransport,
  type Transport,
} from './http-client.js'
import { TokenStore } from './token-store.js'
import { captureAuthSession, trackTokenRotation } from '../../store/app-session.js'

export interface ClientBaseOptions {
  /** Byte transport; defaults to `globalThis.fetch` (lazily resolved). */
  transport?: Transport
  getBaseUrl?: () => string
  getBasePath?: () => string
  defaultHeaders?: Record<string, string>
}

/**
 * A client with no auth interceptor — for login and other public calls
 * (Flutter `createPublicDio`).
 */
export function createPublicClient(options: ClientBaseOptions = {}): HttpClient {
  return new HttpClient({
    transport: options.transport ?? createFetchTransport(),
    getBaseUrl: options.getBaseUrl,
    getBasePath: options.getBasePath,
    defaultHeaders: options.defaultHeaders,
    interceptor: null,
  })
}

export interface ApiClientOptions extends ClientBaseOptions {
  /** Token store; defaults to one backed by the ambient `SongloftStorage`. */
  tokens?: TokenStore
  onTokenExpired?: () => void | Promise<void>
  handleSessionExpiry?: () => Promise<void>
  captureSession?: () => () => void
  trackRotation?: typeof trackTokenRotation
}

export interface ApiClientBundle {
  client: HttpClient
  tokens: TokenStore
  interceptor: AuthInterceptor
}

/**
 * Build the authenticated client + its token store + interceptor. The refresh
 * call goes through a separate public client so it never recurses through the
 * auth interceptor.
 */
export function createApiClient(options: ApiClientOptions = {}): ApiClientBundle {
  const transport = options.transport ?? createFetchTransport()
  const getBaseUrl = options.getBaseUrl ?? (() => appConfig.resolvedBaseUrl)
  const getBasePath = options.getBasePath ?? (() => appConfig.basePath)
  const storage = getSongloftStorage()
  const tokens = options.tokens ?? new TokenStore(storage.secure, storage, () => `${getBaseUrl()}${getBasePath()}`)

  const refreshClient = new HttpClient({
    transport,
    getBaseUrl,
    getBasePath,
    defaultHeaders: options.defaultHeaders,
    interceptor: null,
  })

  const interceptor = new AuthInterceptor({
    tokens,
    onTokenExpired: options.onTokenExpired,
    handleSessionExpiry: options.handleSessionExpiry,
    captureSession: options.captureSession,
    trackRotation: options.trackRotation,
    refresh: async (refreshToken, assertCurrent): Promise<AuthTokens | null> => {
      const res = await refreshClient.post<unknown>(
        `${apiPrefix}/auth/refresh`,
        { refresh_token: refreshToken },
        { assertCurrent },
      )
      const parsed = safeParseAuthTokens(res.data)
      return parsed.success ? parsed.data : null
    },
  })

  const client = new HttpClient({
    transport,
    getBaseUrl,
    getBasePath,
    defaultHeaders: options.defaultHeaders,
    interceptor,
  })

  return { client, tokens, interceptor }
}

export { ApiError }

// ── Process-wide shared bundle (P2-1 singleton consolidation) ────────────────
//
// Before this, each feature (library / playlist / settings / jsplugin /
// library-ops / auth) built its own `createApiClient` bundle, giving the
// process six independent `TokenStore` + `AuthInterceptor` pairs. That caused
// two bugs:
//   1. Token refresh was instance-local — multiple bundles each fired their own
//      `/auth/refresh` when the token expired, overwriting each other's stored
//      tokens.
//   2. Switching servers wrote the new token to storage, but each bundle's
//      in-memory cache was never invalidated, so some bundles kept using the
//      old token → 401 → logout.
//
// The shared bundle is a single process-wide `TokenStore` + `AuthInterceptor`
// constructed lazily on first use. Every feature wraps only its own `XxxApi`
// class around the shared `HttpClient`. The `liveStores` set and
// `invalidateTokenCaches()` in `token-store.ts` are now unnecessary and can be
// removed.

let sharedBundle: ApiClientBundle | null = null

/**
 * Callback fired when the shared interceptor's token refresh fails (session
 * expired). Set by the auth store during initialization. The indirection avoids
 * a circular import: core/network → features/auth/store.
 */
let onSharedTokenExpired: (() => void | Promise<void>) | undefined

/** Register the session-expired handler for the shared auth interceptor. */
export function setSharedOnTokenExpired(cb: () => void | Promise<void>): void {
  onSharedTokenExpired = cb
}

/** Process-wide singleton `TokenStore` backed by the ambient secure storage. */
export function getSharedTokenStore(): TokenStore {
  return getSharedApiBundle().tokens
}

/** Process-wide singleton `HttpClient` (with auth interceptor). */
export function getSharedClient(): HttpClient {
  return getSharedApiBundle().client
}

/** Process-wide singleton `ApiClientBundle`. Created lazily; idempotent. */
export function getSharedApiBundle(): ApiClientBundle {
  if (!sharedBundle) {
    sharedBundle = createApiClient({
      captureSession: captureAuthSession,
      trackRotation: trackTokenRotation,
      handleSessionExpiry: async () => {
        if (onSharedTokenExpired) await onSharedTokenExpired()
        else await getSharedTokenStore().clearTokens()
      },
    })
  }
  return sharedBundle
}

/** Test hook: drop the shared bundle so a fresh one is built next call. */
export function resetSharedApiBundleForTests(): void {
  sharedBundle = null
  onSharedTokenExpired = undefined
}
