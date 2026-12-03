import { create } from 'zustand'

import { appConfig } from '../../../core/config/app-config.js'
import { ApiError } from '../../../core/network/http-client.js'
import type { HttpClient } from '../../../core/network/http-client.js'
import { createPublicClient } from '../../../core/network/api-client.js'
import { getSharedTokenStore, setSharedOnTokenExpired } from '../../../core/network/api-client.js'
import type { TokenStore } from '../../../core/network/token-store.js'
import { getSongloftStorage } from '../../../core/storage/index.js'
import type { SongloftStorage } from '../../../core/storage/types.js'
// Static, NOT `await import()`: a dynamic import becomes a separate lazy bundle
// that never ships in the app assets, so on a device the cache never got cleared
// on sign-out. `lib/query` only pulls in query-core + safe-timers, so importing
// it here is cycle-free.
import { getQueryClient } from '../../../lib/query/index.js'
import { applyInsecureTls } from '../../../native/native-platform.js'
import { usePlayerStore } from '../../player/store/index.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { duringAuthTransition, useAppSessionStore } from '../../../store/app-session.js'
import { AuthApi } from '../api/auth-api.js'
import type { AuthStatus } from './guard.js'
import { offlineIdentity, OfflineIdentityStore, readOfflineAddress } from '../../player/data/offline-identity.js'
import { clearSavedPlaybackState } from '../../player/data/playback-persistence.js'
import { cachedSongIdentity } from '../../player/domain/offline-cache.js'
import { stableDesktopServerUrl } from '../../../desktop/client.js'

/** prefs key for the last server URL (standalone mode). */
export const PREF_SERVER_URL = 'server_url'
/** prefs key for the last username (username is not a secret). */
export const PREF_LAST_USERNAME = 'last_username'
/** prefs key for the insecure-TLS opt-in. */
export const PREF_INSECURE_TLS = 'insecure_tls'
/**
 * secure-store key for the last manually entered password, saved on successful login so
 * the login form can prefill it again after sign-out — the Flutter reference
 * does exactly this (`AppPreferences.setLastPassword`). Stored in the `secure`
 * namespace (Keystore / Keychain; plain same-origin storage on web), the same
 * tier as the tokens. `logout` deliberately keeps it: the remembered password
 * is device-local convenience, not session state.
 */
export const SECURE_LAST_PASSWORD = 'last_password'

export interface LoginArgs {
  username: string
  password: string
  /** Automatic login to the local backend. Its account and port are separate from server preferences. */
  bundle?: boolean
  /** standalone only: server base URL entered on the login page. */
  apiBaseUrl?: string
  /** standalone only: skip TLS cert validation (persisted; transport no-op). */
  insecureTls?: boolean
}

export interface AuthState {
  status: AuthStatus
  isLoading: boolean
  error?: string
  /** Read persisted server URL / insecure-TLS into `appConfig` (startup). */
  hydrate: (options?: { resetServer?: boolean }) => Promise<void>
  /** Probe secure storage for tokens → authenticated / unauthenticated. */
  checkAuth: () => Promise<void>
  login: (args: LoginArgs) => Promise<void>
  logout: (options?: { revokeServer?: boolean }) => Promise<void>
  expireSession: () => Promise<void>
  /** Test hook. */
  reset: () => void
}

/**
 * Injectable dependencies. Production uses the ambient `SongloftStorage`, a
 * `TokenStore` over its secure namespace, and `createPublicClient` for the
 * un-intercepted login/logout calls. Tests inject a memory storage + a fake
 * transport-backed public client for full isolation.
 */
export interface AuthStoreDeps {
  storage: SongloftStorage
  tokenStore: TokenStore
  /** Build a public (no-interceptor) client pointed at `baseUrl`. */
  createLoginClient: (baseUrl: string) => HttpClient
  offlineIdentity?: OfflineIdentityStore
}

export function defaultAuthStoreDeps(): AuthStoreDeps {
  const storage = getSongloftStorage()
  return {
    storage,
    tokenStore: getSharedTokenStore(),
    offlineIdentity,
    createLoginClient: (baseUrl) =>
      createPublicClient({ getBaseUrl: () => baseUrl }),
  }
}

/**
 * Normalize a user-entered server URL: trim, strip trailing slashes, and
 * prepend `http://` when no scheme is present.
 *
 * Users commonly type bare addresses like `192.168.1.100:58091` — without a
 * scheme the URL is not absolute and `fetch` cannot resolve it. The Flutter
 * reference (`ServerEntry.normalizeUrl`) rejects schemeless URLs with an error;
 * we auto-prepend `http://` instead, which is friendlier and matches the most
 * common self-hosted (plain HTTP) case. Users who need HTTPS type the scheme
 * explicitly or their server redirects.
 */
export function normalizeServerUrl(raw: string): string {
  let trimmed = raw.trim().replace(/\/+$/, '')
  if (trimmed.length > 0 && !/^https?:\/\//i.test(trimmed)) {
    trimmed = `http://${trimmed}`
  }
  return trimmed
}

function messageOf(e: unknown): string {
  if (e instanceof ApiError) return e.detail ?? e.message
  if (e instanceof Error) return e.message
  return String(e)
}

/** Best-effort pref write; native storage stub rejects until the JSB lands. */
async function tryPref(
  storage: SongloftStorage,
  key: string,
  value: string,
): Promise<void> {
  try {
    await storage.prefs.set(key, value)
  } catch {
    // ignore — persistence is best-effort; in-memory config still updated.
  }
}

async function tryReadPref(
  storage: SongloftStorage,
  key: string,
): Promise<string | null> {
  try {
    return await storage.prefs.get(key)
  } catch {
    return null
  }
}

/**
 * Build an auth store bound to the given dependencies. Returns a Zustand hook
 * whose vanilla API (`getState` / `setState` / `subscribe`) is what the router
 * `beforeLoad` guard and `src/index.tsx` read — no React required.
 */
export function createAuthStore(deps: AuthStoreDeps = defaultAuthStoreDeps()) {
  const { storage, tokenStore, createLoginClient } = deps
  const identity = deps.offlineIdentity ?? new OfflineIdentityStore(storage)
  const sessionAddress = () => readOfflineAddress(storage, `${appConfig.baseUrl}${appConfig.basePath}`)
  const clearProfileSession = async (profile: string | null) => {
    if (!profile) return
    await Promise.all([
      storage.secure.remove(`token_access_${profile}`),
      storage.secure.remove(`token_refresh_${profile}`),
      storage.prefs.remove(`server_session_username_${profile}`),
    ].map(request => request.catch(() => {})))
  }

  return create<AuthState>((set, get) => ({
    status: 'unknown',
    isLoading: false,
    error: undefined,

    hydrate: (options) => duringAuthTransition(async () => {
      const [serverUrl, insecure] = await Promise.all([
        tryReadPref(storage, PREF_SERVER_URL),
        tryReadPref(storage, PREF_INSECURE_TLS),
      ])
      if (!appConfig.isEmbedded && (serverUrl || options?.resetServer)) {
        const address = serverUrl || appConfig.defaultBaseUrl
        appConfig.baseUrl = address
        appConfig.resolvedBaseUrl = address
        useAppSessionStore.getState().setBaseUrl(address)
      }
      if (insecure != null || options?.resetServer) {
        appConfig.insecureTls = insecure === 'true'
        applyInsecureTls(appConfig.insecureTls)
      }
      try {
        const has = await tokenStore.hasTokens()
        useAppSessionStore.getState().setUsername(has ? await tryReadPref(storage, PREF_LAST_USERNAME) : null)
      } catch { useAppSessionStore.getState().setUsername(null) }
    }),

    checkAuth: async () => {
      try {
        const has = await tokenStore.hasTokens()
        useAppSessionStore.getState().setUsername(has ? await tryReadPref(storage, PREF_LAST_USERNAME) : null)
        set({
          status: has ? 'authenticated' : 'unauthenticated',
          isLoading: false,
        })
      } catch (e) {
        set({ status: 'unauthenticated', isLoading: false, error: messageOf(e) })
      }
    },

    login: ({ username, password, apiBaseUrl, insecureTls, bundle = false }) => duringAuthTransition(async () => {
      const previousUsername = useAppSessionStore.getState().username
      const previousServer = appConfig.baseUrl
      set({ isLoading: true, error: undefined })
      try {
        // standalone: record + normalize the entered server URL. On Lynx the
        // identity base and the resolved base are collapsed (no 302 resolution).
        if (!appConfig.isEmbedded && apiBaseUrl && apiBaseUrl.length > 0) {
          const normalized = normalizeServerUrl(apiBaseUrl)
          appConfig.baseUrl = normalized
          appConfig.resolvedBaseUrl = normalized
          if (!bundle) await tryPref(storage, PREF_SERVER_URL, normalized)
          useAppSessionStore.getState().setBaseUrl(normalized)
        }
        if (insecureTls != null) {
          appConfig.insecureTls = insecureTls
          if (!bundle) await tryPref(storage, PREF_INSECURE_TLS, String(insecureTls))
          applyInsecureTls(insecureTls)
        }

        const client = createLoginClient(appConfig.resolvedBaseUrl)
        const tokens = await new AuthApi(client).login({ username, password })

        // Persist tokens to secure storage (also feeds the in-memory + sync
        // token cache via TokenStore.saveTokens).
        await tokenStore.saveTokens(tokens)
        // Mode changes clear playback before connecting. A local auto-login can
        // also be a restart of the same library on a newly allocated port.
        if (!bundle) {
          await tryPref(storage, PREF_LAST_USERNAME, username)
          try {
            await storage.secure.set(SECURE_LAST_PASSWORD, password)
          } catch {
            // The user can reenter the password next time.
          }
          if (previousUsername !== username || stableDesktopServerUrl(previousServer) !== stableDesktopServerUrl(appConfig.baseUrl)) {
            usePlayerStore.getState().reset()
            await clearSavedPlaybackState(storage)
          }
        }
        useAppSessionStore.getState().setUsername(username)
        await identity.activate(await sessionAddress(), username)

        set({ status: 'authenticated', isLoading: false, error: undefined })
      } catch (e) {
        set({
          status: 'unauthenticated',
          isLoading: false,
          error: messageOf(e),
        })
      }
    }),

    logout: (options) => duringAuthTransition(async () => {
      const address = await sessionAddress()
      // Revoke offline visibility before asynchronous token/server work. Files stay on device.
      const revoke = identity.revoke(address)
      // Capture the token before clearing, for the server-side revoke below.
      let accessToken: string | null = null
      try {
        accessToken = await tokenStore.getAccessToken()
      } catch {
        accessToken = null
      }

      // Clear local state FIRST so sign-out is immediate and offline-safe.
      try {
        await tokenStore.clearTokens()
      } catch {
        // ignore — even if persistence clear fails, we still sign out locally.
      }
      // Stop playback and clear the player: the queue belongs to the
      // signed-out account, and an untouched player would keep streaming the
      // next track with the just-revoked token (auto-advance runs outside any
      // route guard). The reset also tears down the sleep timer and the
      // play-retry timer.
      try {
        usePlayerStore.getState().reset()
      } catch {
        // player store not initialized yet (early startup) — nothing to stop
      }
      useAppSessionStore.getState().setUsername(null)
      set({ status: 'unauthenticated', isLoading: false, error: undefined })
      await Promise.all([revoke, clearProfileSession(address.profile), clearSavedPlaybackState(storage)])

      try {
        getQueryClient().clear()
      } catch {
        // query client may not be initialized yet
      }

      // Best-effort server revoke; failure never blocks the local sign-out.
      if (options?.revokeServer === false) return
      try {
        const client = createLoginClient(appConfig.resolvedBaseUrl)
        await new AuthApi(client).logout(accessToken ?? undefined)
      } catch {
        // ignore
      }
    }),

    expireSession: () => duringAuthTransition(async () => {
      const address = await sessionAddress()
      identity.invalidatePending()
      useAppSessionStore.getState().setUsername(null)
      set({ status: 'unauthenticated', isLoading: false, error: undefined })
      // Expired credentials cannot be restored by switching away and back.
      try {
        const player = usePlayerStore.getState()
        const local = player.currentSong ? cachedSongIdentity(player.currentSong) : null
        if (!local || local.namespace !== identity.get()?.namespace) {
          player.reset()
          await clearSavedPlaybackState(storage)
        }
      } catch { /* Early startup. */ }
      await Promise.all([tokenStore.clearTokens(), clearProfileSession(address.profile)].map(request => request.catch(() => {})))
      try { getQueryClient().clear() } catch { /* Early startup. */ }
    }),

    reset: () => set({ status: 'unknown', isLoading: false, error: undefined }),
  }))
}

/** Process-wide auth store (production dependencies). */
export const useAuthStore = createAuthStore()

// Wire the shared auth interceptor's session-expired callback to the auth
// store's expiry handler. Expiry preserves proven offline ownership; explicit sign-out revokes it.
// fires once for the process-wide singleton (P2-1).
setSharedOnTokenExpired(() => {
  // The interceptor fires this only on a real 401 refresh failure — tell the
  // user why they were bounced instead of silently clearing the queue and
  // dropping them on the login page.
  toast.show('登录状态已失效，请重新登录')
  return useAuthStore.getState().expireSession()
})
