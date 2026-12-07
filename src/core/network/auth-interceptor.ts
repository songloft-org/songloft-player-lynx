import type { AuthTokens } from '../../models/auth.js'
import { apiPrefix } from '../config/app-config.js'
import {
  ApiError,
  type HttpInterceptor,
  type RequestContext,
  type TransportResponse,
} from './http-client.js'
import type { TokenStore } from './token-store.js'

/**
 * Refreshes tokens for one refresh-token; throws / returns null on failure.
 * Injected so the refresh call can go through a dedicated public client.
 */
export type RefreshFn = (refreshToken: string, assertCurrent?: () => void) => Promise<AuthTokens | null>

export interface AuthInterceptorOptions {
  tokens: TokenStore
  refresh: RefreshFn
  /** Called after tokens are cleared because the session is unrecoverable. */
  onTokenExpired?: () => void | Promise<void>
  /** The shared auth store owns the whole expiry transition. */
  handleSessionExpiry?: () => Promise<void>
  /** Override the default public-path list (paths that skip auth). */
  publicPaths?: string[]
  captureSession?: () => () => void
  trackRotation?: (operation: () => Promise<void>) => Promise<void>
}

/**
 * Auth interceptor equivalent to the Flutter `AuthInterceptor`:
 * - injects `Authorization: Bearer <accessToken>` on non-public requests;
 * - on 401, performs a **single-flight** token refresh (concurrent 401s share
 *   one `POST /auth/refresh`), then replays the original request with the new
 *   token;
 * - an unauthorized refresh clears the session. Temporary failures leave the
 *   stored credentials available for the next request.
 */
export class AuthInterceptor implements HttpInterceptor {
  private readonly tokens: TokenStore
  private readonly refresh: RefreshFn
  private readonly onTokenExpired?: () => void | Promise<void>
  private readonly handleSessionExpiry?: () => Promise<void>
  private readonly publicPaths: string[]
  private readonly captureSession?: () => () => void
  private readonly trackRotation?: AuthInterceptorOptions['trackRotation']
  private refreshing: Promise<boolean> | null = null

  constructor(options: AuthInterceptorOptions) {
    this.tokens = options.tokens
    this.refresh = options.refresh
    this.onTokenExpired = options.onTokenExpired
    this.handleSessionExpiry = options.handleSessionExpiry
    this.captureSession = options.captureSession
    this.trackRotation = options.trackRotation
    this.publicPaths =
      options.publicPaths ??
      [
        `${apiPrefix}/auth/login`,
        `${apiPrefix}/auth/refresh`,
        `${apiPrefix}/version`,
        `${apiPrefix}/health`,
      ]
  }

  private isPublicPath(path: string): boolean {
    return this.publicPaths.some((p) => path.includes(p))
  }

  async onRequest(ctx: RequestContext): Promise<void> {
    if (this.isPublicPath(ctx.path)) return
    if (this.captureSession) {
      const session = this.captureSession()
      const assertCurrent = ctx.assertCurrent
      ctx.assertCurrent = () => {
        session()
        assertCurrent?.()
      }
    }
    const token = await this.tokens.getAccessToken(ctx.assertCurrent)
    if (token) ctx.headers['Authorization'] = `Bearer ${token}`
  }

  async onError(
    ctx: RequestContext,
    _response: TransportResponse,
    resend: (headers: Record<string, string>) => Promise<TransportResponse>,
  ): Promise<TransportResponse | null> {
    if (this.isPublicPath(ctx.path)) return null
    const refreshed = await this.refreshSingleFlight(ctx.assertCurrent)
    ctx.assertCurrent?.()
    if (!refreshed) return null
    const token = await this.tokens.getAccessToken(ctx.assertCurrent)
    if (token) ctx.headers['Authorization'] = `Bearer ${token}`
    return resend(ctx.headers)
  }

  /** Ensures concurrent 401s trigger exactly one refresh (Completer semantics). */
  private refreshSingleFlight(assertCurrent?: () => void): Promise<boolean> {
    if (this.refreshing) return this.refreshing
    this.refreshing = this.doRefresh(assertCurrent).finally(() => {
      this.refreshing = null
    })
    return this.refreshing
  }

  private async doRefresh(assertCurrent?: () => void): Promise<boolean> {
    const refreshToken = await this.tokens.getRefreshToken(assertCurrent)
    assertCurrent?.()
    if (!refreshToken) {
      await this.expire(assertCurrent)
      return false
    }
    try {
      const rotate = async () => {
        assertCurrent?.()
        const tokens = await this.refresh(refreshToken, assertCurrent)
        if (!this.trackRotation) assertCurrent?.()
        if (!tokens?.accessToken || !tokens.refreshToken) {
          throw new ApiError(502, 'Invalid token refresh response')
        }
        await this.tokens.rotateTokens(tokens)
      }
      // The shared transition queue waits for this write before archiving
      // the outgoing pair. The original request still cannot replay after a switch.
      if (this.trackRotation) await this.trackRotation(rotate)
      else await rotate()
      return true
    } catch (error) {
      assertCurrent?.()
      if (error instanceof ApiError && error.status === 401) {
        await this.expire(assertCurrent)
        return false
      }
      throw error
    }
  }

  private async expire(assertCurrent?: () => void): Promise<void> {
    assertCurrent?.()
    if (this.handleSessionExpiry) {
      await this.handleSessionExpiry()
      return
    }
    try {
      await this.tokens.clearTokens()
    } finally {
      await this.onTokenExpired?.()
    }
  }
}
