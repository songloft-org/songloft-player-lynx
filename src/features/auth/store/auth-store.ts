import { create } from 'zustand'

import { appConfig } from '../../../core/config/app-config.js'
import { ApiError } from '../../../core/network/http-client.js'
import type { HttpClient } from '../../../core/network/http-client.js'
import { createPublicClient } from '../../../core/network/api-client.js'
import { getSharedTokenStore, setSharedOnTokenExpired } from '../../../core/network/api-client.js'
import type { TokenStore } from '../../../core/network/token-store.js'
import { getSongloftStorage } from '../../../core/storage/index.js'
import { writeSecureValues } from '../../../core/storage/secure-values.js'
import { markSessionExpired, markSignedOut, profileSignOutKey, SIGNED_OUT } from '../../../core/storage/session-persistence.js'
import type { SecureEntry, SongloftStorage } from '../../../core/storage/types.js'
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
  createLoginClient: (baseUrl: string, basePath?: string) => HttpClient
  offlineIdentity?: OfflineIdentityStore
}

export function defaultAuthStoreDeps(): AuthStoreDeps {
  const storage = getSongloftStorage()
  return {
    storage,
    tokenStore: getSharedTokenStore(),
    offlineIdentity,
    createLoginClient: (baseUrl, basePath = appConfig.basePath) =>
      createPublicClient({ getBaseUrl: () => baseUrl, getBasePath: () => basePath }),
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
  const clearedProfileEntries = (profile: string): SecureEntry[] =>
    [[`token_access_${profile}`, null], [`token_refresh_${profile}`, null], [`token_server_${profile}`, null]]
  const clearProfileSession = async (profile: string | null) => {
    if (!profile) return
    await Promise.all([
      writeSecureValues(storage.secure, clearedProfileEntries(profile)),
      storage.prefs.remove(`server_session_username_${profile}`).catch(() => {}),
    ])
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
      const previousInsecureTls = appConfig.insecureTls
      const address = !appConfig.isEmbedded && apiBaseUrl?.trim() ? normalizeServerUrl(apiBaseUrl) : null
      set({ isLoading: true, error: undefined })
      try {
        if (insecureTls != null) applyInsecureTls(insecureTls)

        const client = createLoginClient(address ?? appConfig.resolvedBaseUrl)
        const tokens = await new AuthApi(client).login({ username, password })
        const prefs: SecureEntry[] = []
        if (!bundle) {
          if (address) prefs.push([PREF_SERVER_URL, address])
          if (insecureTls != null) prefs.push([PREF_INSECURE_TLS, String(insecureTls)])
          prefs.push([PREF_LAST_USERNAME, username])
        }
        const server = `${address ?? appConfig.resolvedBaseUrl}${appConfig.basePath}`
        const { profile } = await readOfflineAddress(storage, server)
        if (profile) {
          prefs.push([`server_session_username_${profile}`, null])
        }
        await tokenStore.saveTokens(tokens, {
          storage, prefs, server, profile, secure: profile ? clearedProfileEntries(profile) : undefined,
        })
        if (address) {
          appConfig.baseUrl = address
          appConfig.resolvedBaseUrl = address
          useAppSessionStore.getState().setBaseUrl(address)
        }
        if (insecureTls != null) appConfig.insecureTls = insecureTls
        // Mode changes clear playback before connecting. A local auto-login can
        // also be a restart of the same library on a newly allocated port.
        if (!bundle) {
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
        if (insecureTls != null) applyInsecureTls(appConfig.insecureTls === insecureTls ? insecureTls : previousInsecureTls)
        set({
          status: 'unauthenticated',
          isLoading: false,
          error: messageOf(e),
        })
      }
    }),

    logout: async (options) => {
      const session = await duringAuthTransition(async () => {
        const baseUrl = appConfig.resolvedBaseUrl
        const basePath = appConfig.basePath
        const address = await sessionAddress()
        const accessToken = await tokenStore.getAccessToken().catch(() => null)
        // Persist the sign-out decision independently of the credential and offline-owner deletions.
        const offlineRevoke = identity.revoke(address)
        let clearError: string | undefined
        try {
          await markSignedOut(storage, address.profile ? [SIGNED_OUT, profileSignOutKey(address.profile)] : [SIGNED_OUT])
        } catch (error) {
          clearError = messageOf(error)
        }
        try {
          await tokenStore.clearTokens()
        } catch (error) {
          clearError = messageOf(error)
        }
        try { usePlayerStore.getState().reset() } catch { /* Early startup. */ }
        useAppSessionStore.getState().setUsername(null)
        set({ status: 'unauthenticated', isLoading: false, error: clearError })
        await Promise.all([
          offlineRevoke,
          clearProfileSession(address.profile).catch(error => set({ error: messageOf(error) })),
          clearSavedPlaybackState(storage),
        ])
        try { getQueryClient().clear() } catch { /* Early startup. */ }
        return { baseUrl, basePath, accessToken }
      })

      // The next transition need not wait for the server. Both address and credentials belong to the old session.
      if (options?.revokeServer === false || !session.accessToken) return
      try {
        await new AuthApi(createLoginClient(session.baseUrl, session.basePath)).logout(session.accessToken)
      } catch {
        // Local sign-out is complete even if the server is unreachable.
      }
    },

    expireSession: () => duringAuthTransition(async () => {
      const address = await sessionAddress()
      identity.invalidatePending()
      // Keep the offline owner, but settle the online cleanup before showing sign-in.
      let clearError: string | undefined
      try {
        await markSessionExpired(storage, address.profile)
      } catch (error) {
        clearError = messageOf(error)
      }
      try {
        await tokenStore.clearTokens()
      } catch (error) {
        clearError ??= messageOf(error)
      }
      await clearProfileSession(address.profile).catch(error => { clearError ??= messageOf(error) })
      useAppSessionStore.getState().setUsername(null)
      set({ status: 'unauthenticated', isLoading: false, error: clearError })
      // Expired credentials cannot be restored by switching away and back.
      try {
        const player = usePlayerStore.getState()
        const local = player.currentSong ? cachedSongIdentity(player.currentSong) : null
        if (!local || local.namespace !== identity.get()?.namespace) {
          player.reset()
          await clearSavedPlaybackState(storage)
        }
      } catch { /* Early startup. */ }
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
  const expiry = useAuthStore.getState().expireSession()
  toast.show('登录状态已失效，请重新登录')
  return expiry
})
