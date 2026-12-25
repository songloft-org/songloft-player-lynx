// Compat shims must load before anything imports the router.
import './shims/router-env.js'

import 'songloft-debug'
import { root } from '@lynx-js/react'

import { App } from './App.js'
import { useAuthStore } from './features/auth/store/index.js'
import { initClientLogger } from './core/logging/client-logger.js'
import { initBackController } from './core/navigation/back-controller.js'
// Static, NOT `await import()`: dynamic imports compile to lazy bundles that are
// separate files under `dist/lazy-bundle/`, and only `main.lynx.bundle` ships in
// the app's assets — so on a device the lazy fetch fails with
// `cannot read property 'getNativeLynx' of undefined` and, because these two
// awaits sit in the startup chain, it took `auth.hydrate()`/`auth.checkAuth()`
// down with it (auth status stuck at `unknown` forever).
import { readDefaultPlayMode } from './features/settings/data/settings-prefs.js'
import {
  usePlayerStore,
  restorePlaybackState,
  restoreVolume,
  applyStartupTasks,
  hydrateStartupTasks,
} from './features/player/store/index.js'
import { navigateAutoEnterLyricsIfNeeded } from './features/player/data/auto-enter-lyrics.js'
import { syncFloatingLyricOverlay } from './features/settings/domain/floating-lyric-overlay.js'
import { applySavedLanguage } from './i18n/index.js'
import { applyHostDeployMode } from './core/config/app-config.js'
import { useServerStore } from './features/settings/store/server-store.js'
import { initializeCacheContext, currentCacheScope } from './features/player/data/cache-context.js'
import { offlineIdentity, readOfflineAddress } from './features/player/data/offline-identity.js'
import { initializeWebShortcuts } from './features/player/data/web-shortcuts.js'
import { initializePreferenceSync } from './features/settings/data/preference-sync.js'
import { initializeFavoriteChanges } from './features/library/data/favorite-changes.js'
import { initializeHomeWidget } from './features/player/data/home-widget.js'
import { appConfig } from './core/config/app-config.js'
import { getSongloftStorage } from './core/storage/index.js'
import { initSafeArea } from './native/safe-area.js'
import { initSystemAppearance } from './native/system-appearance.js'
import {
  installNotificationNavigateListener,
  navigateFromNotificationIfNeeded,
} from './native/notification-navigate.js'
import { applySavedFontScale } from './shared/theme/font-scale-model.js'
import { applySavedSongTitleScrolling } from './shared/ui/scrolling-text-preference.js'
import { applySavedIncreaseContrast } from './shared/theme/increase-contrast-model.js'
import { applySavedReduceTransparency } from './shared/theme/reduce-transparency-model.js'
import { applySavedRailCollapsed } from './shared/layouts/rail-collapse.js'
import { applySavedMaterial } from './shared/theme/material-model.js'
import { applySavedTheme } from './shared/theme/theme-model.js'
import { applySavedBuiltInPalette } from './shared/theme/built-in-palette-model.js'
import {
  applyActiveThemePack,
  setActiveThemePack,
} from './shared/theme/theme-pack-model.js'
import { router } from './router.js'
import { initializeDesktopSession } from './desktop/session.js'
import { isDesktopLocalSession } from './desktop/client.js'
import { initializeDesktopUpdates, startDesktopUpdates } from './desktop/updates.js'
import { restoreBundleSession } from './core/backend/local-mode.js'
import { useAppSessionStore } from './store/app-session.js'

// Start client logging before the first render so startup/render issues are
// captured (Lynx port of Flutter's `FileLogger.init` in `main.dart`). Module
// imports are hoisted above, so this is as early as the app's own code gets.
initClientLogger()
initializeDesktopSession()
initializeDesktopUpdates()

// Before the first render, not in the async block below: the back key boots
// going straight to "exit the app", and `initBackController` is what tells it
// otherwise. A page can be on screen (and its overlays openable) well before
// an awaited startup step finishes.
initBackController(router)

// Listen for notification-tap navigation events from the native host so a tap
// on the media notification while the app is in the background navigates to
// /player. Cold-start is handled separately after auth resolves.
installNotificationNavigateListener()

// Before the first render too: the standalone web host tags the deploy mode in
// `lynx.__globalProps`, which may land after `app-config` evaluates — before
// this runs, the login page would hide the API-address field and default to
// the static server's own origin, where no backend lives.
applyHostDeployMode()

root.render(<App />)

function refreshAuthenticatedUI(): void {
  void router.invalidate()
  setActiveThemePack(null)
  void applyActiveThemePack()
}

useAuthStore.subscribe((state, prev) => {
  if (state.status === prev.status) return
  if (state.status === 'authenticated') {
    if (!useAppSessionStore.getState().pendingAuthTransitions) refreshAuthenticatedUI()
  } else {
    void router.invalidate()
    if (state.status === 'unauthenticated') setActiveThemePack(null)
  }
})

// A profile switch can stay authenticated throughout. Load its theme after the request guard opens.
useAppSessionStore.subscribe((state, prev) => {
  if (prev.pendingAuthTransitions && !state.pendingAuthTransitions && useAuthStore.getState().status === 'authenticated') {
    refreshAuthenticatedUI()
  }
})

offlineIdentity.subscribe(() => { void router.invalidate() })
usePlayerStore.subscribe((state, previous) => {
  if (state.currentSong !== previous.currentSong && useAuthStore.getState().status === 'unauthenticated') void router.invalidate()
})

// One-time startup: apply the persisted UI language + theme, hydrate persisted
// server URL / insecure-TLS into config, then probe stored tokens to resolve
// `unknown` → authenticated/unauthenticated.
//
// The whole chain sits in a try/catch whose fallback re-runs `checkAuth`:
// the root view now holds the splash screen while the status is `unknown`
// (see RootRouteView), so a thrown error anywhere above would otherwise leave
// the app on the splash forever. `checkAuth` maps its own failures to
// `unauthenticated`, so the fallback always resolves auth one way or the
// other — the `.catch` setState is belt-and-braces against that changing.
void (async () => {
  try {
    // Before language/theme: both resolve `'system'` through the host appearance,
    // and this installs the listener that keeps them following it. (The first
    // render above already reads `lynx.__globalProps` lazily, so the launch frame
    // is painted in the right theme without waiting for this.)
    initSystemAppearance()
    // Same shape and the same launch-frame reasoning: `ThemeProvider` already read
    // `lynx.__globalProps` lazily for the first frame, so this only installs the
    // listener that keeps the `--safe-*` tokens following rotation.
    initSafeArea()
    await applySavedLanguage()
    await applySavedTheme()
    await applySavedBuiltInPalette()
    await applySavedMaterial()
    await applySavedFontScale()
    await applySavedSongTitleScrolling()
    await applySavedIncreaseContrast()
    await applySavedReduceTransparency()
    // Same shape as the appearance model above: the launch frame renders the
    // expanded rail (the default), and this applies the remembered collapse
    // before auth resolves — i.e. while the splash is still up.
    await applySavedRailCollapsed()
    const auth = useAuthStore.getState()
    await auth.hydrate()
    // Restore identity without switching to another reachable server while the current server is offline.
    await useServerStore.getState().hydrate({ probe: false })
    const bundleSessionResolved = await restoreBundleSession()
    const cacheScope = currentCacheScope()
    await offlineIdentity.activate(cacheScope ?? await readOfflineAddress(getSongloftStorage(), `${appConfig.baseUrl}${appConfig.basePath}`), cacheScope?.username ?? null)
    initializeCacheContext()
    const savedMode = await readDefaultPlayMode()
    usePlayerStore.getState().setPlayMode(savedMode)
    // Before playback restore: auto-resume may start playing immediately, and
    // the host otherwise applies its own default volume.
    await restoreVolume()
    await restorePlaybackState({
      allowAutoResume:
        !isDesktopLocalSession() || useAuthStore.getState().status === 'authenticated',
    })
    // Replay plugin startup work (e.g. a remembered audio-fx preset) onto the
    // restored playback. Hydrate first so the register/clear UI and this replay
    // share one source of truth. Best-effort: a bad task must not stall launch.
    void hydrateStartupTasks().then(() => applyStartupTasks()).catch(() => { })
    // Restores the overlay the user left switched on. Deliberately grant-checking
    // only (never `requestPermission`): that opens a system screen, and one that
    // answers only once the app is foregrounded again — at this point in the
    // startup chain that would both hijack the launch and stall everything below.
    // Off the chain (`void`) for the same reason nothing below it may wait on an
    // overlay: auth must resolve even if the host's lyric module misbehaves.
    void syncFloatingLyricOverlay().catch(() => { })
    if (!bundleSessionResolved) await auth.checkAuth()
    initializePreferenceSync()
    initializeFavoriteChanges()
    initializeHomeWidget(() => { void router.navigate({ to: '/player' }) })
    await initializeWebShortcuts()
    if (useAuthStore.getState().status === 'authenticated') {
      // Cold start from notification tap: the host wrote navigateToPlayer into
      // globalProps, so navigate now that auth has resolved and the player store
      // has a restored queue.
      navigateFromNotificationIfNeeded()
      // "打开后自动进入歌词" (Issue #7): navigate to the player once a song has
      // been restored, mirroring Flutter's `_scheduleAutoEnterLyrics`. Lands on
      // lyrics via FullPlayerPage's existing auto-swipe. A duplicate navigate to
      // /player (notification tap already did) is a harmless no-op.
      void navigateAutoEnterLyricsIfNeeded().catch(() => { })
    }
  } catch {
    const auth = useAuthStore.getState()
    if (isDesktopLocalSession()) {
      if (auth.status === 'unknown') {
        useAuthStore.setState({ status: 'unauthenticated', isLoading: false })
      }
    } else {
      await auth.checkAuth().catch(() => {
        useAuthStore.setState({ status: 'unauthenticated', isLoading: false })
      })
    }
  } finally {
    startDesktopUpdates()
  }
})()

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept()
}
