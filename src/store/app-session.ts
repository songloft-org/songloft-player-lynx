import { create } from 'zustand'

import { appConfig } from '../core/config/app-config.js'

/**
 * Store convention for the project (establishes the pattern for feature batches):
 *
 * - one `create<T>()` per client-state slice, actions co-located with state;
 * - read with a **selector** in components — `useAppSessionStore(s => s.baseUrl)`
 *   — never the whole store, so re-renders stay narrow;
 * - the returned hook also exposes the vanilla API (`getState` / `setState` /
 *   `subscribe`) for non-React consumers and tests.
 *
 * This minimal `app/session` slice holds the current server base URL and a
 * username placeholder; real auth/session wiring lands in the auth batch.
 */
export interface AppSessionState {
  /** Current server identity base URL. */
  baseUrl: string
  /** Logged-in username, or null when signed out. */
  username: string | null
  pendingAuthTransitions: number
  setBaseUrl: (url: string) => void
  setUsername: (name: string | null) => void
  reset: () => void
}

export const useAppSessionStore = create<AppSessionState>((set) => ({
  baseUrl: appConfig.baseUrl,
  username: null,
  pendingAuthTransitions: 0,
  setBaseUrl: (baseUrl) => set({ baseUrl }),
  setUsername: (username) => set({ username }),
  reset: () => set({ baseUrl: appConfig.baseUrl, username: null }),
}))

let authTransitionVersion = 0
let authTransitionTail = Promise.resolve()
let tokenRotation = Promise.resolve()

/** Keep the outgoing session available until an already dispatched refresh has committed its result. */
export function trackTokenRotation<T>(operation: () => Promise<T>): Promise<T> {
  const next = tokenRotation.then(operation)
  tokenRotation = next.then(() => {}, () => {})
  return next
}

export function captureAuthSession(): () => void {
  const version = authTransitionVersion
  return () => {
    if (version === authTransitionVersion && useAppSessionStore.getState().pendingAuthTransitions === 0) return
    const error = new Error('Authentication session is changing')
    error.name = 'AbortError'
    throw error
  }
}

// Login, logout, expiry, and profile switching all mutate the same session.
// Suspend authenticated requests until the queued transitions have completed.
export function duringAuthTransition<T>(operation: () => Promise<T>): Promise<T> {
  authTransitionVersion++
  const rotation = tokenRotation
  const next = authTransitionTail.then(() => rotation).then(operation).finally(() => {
    useAppSessionStore.setState(state => ({ pendingAuthTransitions: state.pendingAuthTransitions - 1 }))
  })
  authTransitionTail = next.then(() => {}, () => {})
  useAppSessionStore.setState(state => ({ pendingAuthTransitions: state.pendingAuthTransitions + 1 }))
  return next
}
