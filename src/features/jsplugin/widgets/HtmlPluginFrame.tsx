import { createPluginMedia } from '../domain/plugin-media.js'
import { useContext, useEffect, useMemo, useRef, useState } from '@lynx-js/react'
import type { NodesRef } from '@lynx-js/types'
import { useTranslation } from 'react-i18next'
import { continueHostBack } from '../../../core/navigation/back-controller.js'
import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { dispatchBack } from '../../../shared/nav/back-stack.js'
import { StartupPluginFailure } from '../../../shared/nav/startup-plugin.js'
import { canReadPluginClipboard, canSavePluginFile, openURL, readPluginClipboard, savePluginFile } from '../../../native/native-platform.js'
import {
  getWebviewModule,
  setWebviewBridgeHandlers,
} from '../../../native/web-webview.js'
import { usePlayerStore } from '../../player/store/index.js'
import { endPluginNotificationLyric } from '../../player/store/plugin-notification-lyric.js'
import {
  handlePluginHostCall,
  playerStateToJson,
  pluginPlayerStateChanged,
  type HostCallRequest,
  type PluginHostContext,
} from '../domain/plugin-host-dispatch.js'
import { createPluginReplyGate, HOST_REPLY_RECEIVED } from '../domain/plugin-host-reply.js'
import { pluginHostContext as hostContext } from '../domain/plugin-host-context.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { subscribeAppResumed } from '../../../native/app-lifecycle.js'
import { createPluginBackBridge } from '../domain/plugin-back-bridge.js'
import { desktopConfig } from '../../../desktop/client.js'
import { DESKTOP_CEF_BRIDGE } from '../../../desktop/cef.js'
import { usePluginUrl } from '../data/plugin-url.js'
import { buildThemeMessage, subscribePluginAppearance } from '../domain/plugin-appearance-channel.js'

type IncomingHostCall = HostCallRequest & { id?: unknown }

function decodeHostCall(payload: unknown): IncomingHostCall | null {
  if (typeof payload !== 'object' || payload === null) return null
  const req = payload as Record<string, unknown>
  if (req['type'] !== 'songloft-host-call') return null
  return req as unknown as IncomingHostCall
}

export function HtmlPluginFrame({ entryPath, isTabEntry, active = true }: {
  entryPath: string
  isTabEntry: boolean
  active?: boolean
}) {
  const { t } = useTranslation()
  const desktop = desktopConfig()
  const isWeb = isWebPlatform()
  const url = usePluginUrl(entryPath, isTabEntry, !isWeb)
  const [loadFailed, setLoadFailed] = useState(false)
  const src = loadFailed ? '' : url
  // Keep successful documents across visits. A failed first navigation can retry.
  useEffect(() => {
    if (active) setLoadFailed(false)
  }, [active])
  const reportStartupFailure = useContext(StartupPluginFailure)
  const activeRef = useRef(active)
  activeRef.current = active
  const initialLoadSettled = useRef(false)
  const nativeLoaded = useRef(false)
  const reportInitialFailure = () => {
    if (initialLoadSettled.current || !activeRef.current) return
    initialLoadSettled.current = true
    reportStartupFailure(entryPath)
  }
  const webviewRef = useRef<NodesRef>(null)
  const nativePageGeneration = useRef(0)
  const clipboardViewGeneration = useRef(0)
  useEffect(() => {
    return () => { clipboardViewGeneration.current++ }
  }, [active, src])
  const notificationLyricPage = useRef(Symbol()).current
  const media = useMemo(() => isWeb ? undefined : createPluginMedia(action => {
    webviewRef.current?.invoke({
      method: 'eval',
      params: { func: `window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify({ type: 'songloft-media-action', action })}}))` },
    }).exec()
  }), [src, isWeb])
  const nativeReplies = useRef(createPluginReplyGate()).current
  useEffect(() => {
    nativePageGeneration.current++
    return () => {
      nativePageGeneration.current++
      media?.release()
      nativeReplies.clear()
    }
  }, [src, nativeReplies])
  useEffect(() => {
    if (isWeb || !active || !src) return
    return () => { void endPluginNotificationLyric(entryPath, notificationLyricPage) }
  }, [active, entryPath, isWeb, notificationLyricPage, src])
  const backBridgeRef = useRef<ReturnType<typeof createPluginBackBridge> | null>(null)
  const canPluginBackRef = useRef(false)
  const [canPluginBack, setCanPluginBack] = useState(false)
  const fallbackBackRef = useRef<() => void>(() => { })
  const continuingBackRef = useRef(false)

  useEffect(() => {
    canPluginBackRef.current = false
    setCanPluginBack(false)
    if (!src || !active) return
    const bridge = createPluginBackBridge({
      send: (message) => {
        if (isWebPlatform()) {
          getWebviewModule().postMessage(JSON.stringify(message))
        } else {
          const node = webviewRef.current
          if (!node) throw new Error('WebView is unavailable')
          node.invoke({
            method: 'eval',
            params: { func: `document.dispatchEvent(new CustomEvent(${JSON.stringify(message.type)}, {detail:${JSON.stringify(message)}}))` },
            fail: () => { /* Only a correlated page reply confirms consumption; timeout owns fallback. */ },
          }).exec()
        }
      },
      onCanBack: (value) => {
        canPluginBackRef.current = value
        setCanPluginBack(value)
      },
      onUnhandled: () => fallbackBackRef.current(),
    })
    backBridgeRef.current = bridge
    bridge.connect()
    return () => {
      backBridgeRef.current = null
      canPluginBackRef.current = false
      bridge.dispose()
    }
  }, [src, active])

  useEffect(() => {
    if (!src || isWebPlatform() || !active) return
    return subscribeAppResumed(() => {
      'background only'
      // Run in the hosted browser after its drawing resumes. MIoT uses this
      // notification to replace a silent, stale status connection (#493).
      try {
        webviewRef.current?.invoke({
          method: 'eval',
          params: {
            func: "requestAnimationFrame(function(){document.dispatchEvent(new Event('visibilitychange'))})",
          },
        }).exec()
      } catch { /* The platform view may already be tearing down. */ }
    })
  }, [src, active])

  /*
   * Internal-history tracking for the plugin page.
   *
   * A plugin can navigate inside its own page (client-side routing), and the system
   * back key should walk that history before leaving the plugin. Lynx's `<webview>`
   * exposes no `canGoBack`/`goBack`, so we approximate it: `bindlocationchange` tells
   * us the page navigated, and we drive `history.back()` through `eval`.
   *
   * Two subtleties shape the design:
   *  - `locationchange` fires for forward navigation AND as the echo of our own
   *    `history.back()`. {@link selfBackPending} distinguishes them: when we trigger a
   *    back we set the flag, and the next `locationchange` is consumed as the echo
   *    rather than counted as a new level.
   *  - This legacy history path only activates while {@link webDepth} > 0. On a host where
   *    `locationchange` never fires (the type marks it `@PC`-only, so Android is
   *    unverified), `webDepth` stays 0. Plugins supporting the back bridge still
   *    report their internal state; others retain the existing route fallback.
   */
  const webDepthRef = useRef(0)
  const [webDepth, setWebDepth] = useState(0)
  const selfBackPendingRef = useRef(false)
  const backConfirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setDepth = (n: number) => {
    webDepthRef.current = n
    setWebDepth(n)
  }

  /** A (re)load resets the page to its entry point, so there is no internal history. */
  const onWebViewLoad = () => {
    clipboardViewGeneration.current++
    nativeLoaded.current = true
    initialLoadSettled.current = true
    // This is load *completion*. SDK calls made during document startup may
    // still be awaiting the host; invalidating here would discard their replies.
    // A new document ignores old replies through common.js's pending request IDs.
    console.info('[plugin] native page loaded:', entryPath)
    setDepth(0)
    selfBackPendingRef.current = false
    if (backConfirmTimerRef.current) {
      clearTimeout(backConfirmTimerRef.current)
      backConfirmTimerRef.current = null
    }
    backBridgeRef.current?.connect()
    /*
     * First-paint delivery of the theme message: `?theme=` carries only
     * light/dark, and appearance has NO URL channel at all — a postMessage to
     * a still-loading document is dropped, so this is the moment the payload
     * can finally land (Flutter's onLoadStop does exactly this re-push). The
     * page is the native `<webview>`'s `bindload`; the Web iframe emits the
     * equivalent via `SongloftWebview.load` (WebPluginFrame's onLoad).
     * Player-state rides the same drop rule (no URL channel either), so it
     * re-sends here too.
     */
    if (activeRef.current) {
      pushThemeMessageRef.current()
      pushPlayerStateRef.current()
    }
  }

  const onLocationChange = () => {
    clipboardViewGeneration.current++
    // A confirmed navigation cancels the "did our back() do anything?" watchdog.
    if (backConfirmTimerRef.current) {
      clearTimeout(backConfirmTimerRef.current)
      backConfirmTimerRef.current = null
    }
    if (selfBackPendingRef.current) {
      // Echo of the history.back() we just triggered — already accounted for.
      selfBackPendingRef.current = false
      return
    }
    // The plugin navigated deeper on its own.
    setDepth(webDepthRef.current + 1)
  }

  useEffect(() => () => {
    if (backConfirmTimerRef.current) clearTimeout(backConfirmTimerRef.current)
    backConfirmTimerRef.current = null
    selfBackPendingRef.current = false
    nativeReplies.clear()
  }, [active, nativeReplies])

  /*
   * The one `songloft-theme` push both platform branches share. A ref, not a
   * plain function: `onWebViewLoad` outlives any single render (the native
   * `bindload` may fire after re-renders), and the Web branch's onLoad closure
   * would otherwise capture a stale theme/pack snapshot.
   */
  const pushThemeMessageRef = useRef<() => void>(() => { })
  pushThemeMessageRef.current = () => {
    webviewRef.current?.invoke({
      method: 'eval',
      params: { func: `window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(buildThemeMessage())}}))` },
    }).exec()
  }

  /*
   * The player-state push for the native branch, same ref pattern and for the
   * same reason (bindload fires after re-renders). The Web branch has its own
   * player push in WebPluginFrame — no cross-branch ref needed there because
   * it only ever fires from that component's own closures.
   */
  const pushPlayerStateRef = useRef<() => void>(() => { })
  pushPlayerStateRef.current = () => {
    webviewRef.current?.invoke({
      method: 'eval',
      params: { func: `window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify({ type: 'songloft-player-state', state: playerStateToJson() })}}))` },
    }).exec()
  }

  /*
   * Native WebView appearance changes use eval. WebPluginFrame owns the Web
   * channel so an event is not sent twice to the same iframe.
   */
  useEffect(() => {
    if (isWeb || !active || !src) return
    pushThemeMessageRef.current()
    pushPlayerStateRef.current()
    const push = () => pushThemeMessageRef.current()
    return subscribePluginAppearance(push)
  }, [active, src, isWeb])

  /*
   * Legacy history fallback, after the plugin declines or times out.
   *
   * After triggering `history.back()` we arm a short watchdog: if no `locationchange`
   * confirms it, the webview had no history to give. When that exhausts our count we
   * route-back rather than dead-ending the key. (We only force the route-back once the
   * count reaches zero — with levels still counted, a slow event should not yank the
   * user out of the plugin.)
   */
  const historyBack = () => {
    const next = webDepthRef.current - 1
    setDepth(next)
    selfBackPendingRef.current = true
    webviewRef.current?.invoke({
      method: 'eval',
      params: { func: 'history.back()' },
    }).exec()
    backConfirmTimerRef.current = setTimeout(() => {
      backConfirmTimerRef.current = null
      selfBackPendingRef.current = false
      if (next <= 0) fallbackBackRef.current()
    }, 400)
    return true
  }
  fallbackBackRef.current = () => {
    if (!activeRef.current) return
    // The stack may have changed during the reply/watchdog wait. Offer the
    // press to current overlays without requesting this plugin a second time.
    continuingBackRef.current = true
    try {
      if (dispatchBack()) return
      if (webDepthRef.current > 0) historyBack()
      else continueHostBack()
    } finally {
      continuingBackRef.current = false
    }
  }
  useBackHandler(active && (canPluginBack || webDepth > 0), () => {
    'background only'
    if (continuingBackRef.current) return false
    if (!canPluginBackRef.current && webDepthRef.current <= 0) return false
    return backBridgeRef.current?.requestBack() ?? historyBack()
  })

  useEffect(() => {
    if (!src || !active || isWeb) return
    const unsub = usePlayerStore.subscribe((state, prev) => {
      if (!pluginPlayerStateChanged(state, prev)) return
      const stateJson = JSON.stringify(playerStateToJson(state))
      webviewRef.current?.invoke({
        method: 'eval',
        params: { func: `window.dispatchEvent(new MessageEvent('message',{data:{type:'songloft-player-state',state:${stateJson}}}))` },
      }).exec()
    })
    return unsub
  }, [src, active, isWeb])

  const onMessage = (e: { detail?: { msg?: string } }) => {
    try {
      const raw = e.detail?.msg
      if (!raw) return
      const req = typeof raw === 'string' ? JSON.parse(raw) : raw
      if (backBridgeRef.current?.receive(req)) return
      const call = decodeHostCall(req)
      if (!call) return
      if (call.ns === 'lifecycle' && call.method === HOST_REPLY_RECEIVED) {
        if (typeof call.id === 'string') nativeReplies.confirm(call.id)
        return
      }
      const node = webviewRef.current
      const generation = nativePageGeneration.current
      const clipboardCall = call.ns === 'plugin' && call.method === 'readClipboard'
      const requestedToken = call.params?.documentToken
      const clipboardToken = clipboardCall && typeof requestedToken === 'string' && /^[a-f0-9]{32}$/.test(requestedToken)
        ? requestedToken : null
      const clipboardGeneration = clipboardViewGeneration.current
      const callerContext = Object.create(hostContext) as PluginHostContext
      callerContext.pluginMedia = media?.update
      callerContext.pluginEntryPath = entryPath
      callerContext.notificationLyricPage = notificationLyricPage
      callerContext.isPluginActive = () =>
        activeRef.current && !!node && webviewRef.current === node && generation === nativePageGeneration.current
        && (!clipboardCall || clipboardGeneration === clipboardViewGeneration.current)
      if (canSavePluginFile()) callerContext.savePluginFile = savePluginFile
      if ((!clipboardCall || clipboardToken) && canReadPluginClipboard()) {
        callerContext.readPluginClipboard = readPluginClipboard
      }
      void handlePluginHostCall(call, callerContext).then(result => {
        if (!node || webviewRef.current !== node || generation !== nativePageGeneration.current) return
        const reply = JSON.stringify({
          type: 'songloft-host-reply',
          id: call.id,
          ...(typeof call.id === 'string' ? nativeReplies.stage(call.id, result) : result),
        })
        const dispatchReply = `window.dispatchEvent(new MessageEvent('message',{data:${reply}}))`
        // eval may run after navigation even while the native view remains mounted.
        const func = clipboardToken && typeof result.data === 'string'
          ? `if (window.__songloftClipboardDocument === ${JSON.stringify(clipboardToken)}) { ${dispatchReply} }`
          : dispatchReply
        node.invoke({ method: 'eval', params: { func } }).exec()
      }).catch(() => {
        // The native view can disappear before eval executes. The requesting
        // document owns the RPC timeout; never leak an unhandled rejection.
      })
    } catch { /* ignore malformed messages */ }
  }

  if (loadFailed) {
    return (
      <view className='plugin-webview__state'>
        <text className='plugin-webview__state-text'>{t('jsplugin.webview_unavailable')}</text>
        <text bindtap={() => setLoadFailed(false)}>{t('common.retry')}</text>
      </view>
    )
  }
  if (!src) {
    return (
      <view className='plugin-webview__state'>
        <text className='plugin-webview__state-text'>{t('common.loading')}</text>
      </view>
    )
  }
  if (isWeb) {
    return (
      <WebPluginFrame
        src={src}
        frameKey={entryPath}
        onBackMessage={(payload) => {
          'background only'
          return backBridgeRef.current?.receive(payload) ?? false
        }}
        onConnectBack={() => {
          'background only'
          backBridgeRef.current?.connect()
        }}
        onOpenFailed={reportInitialFailure}
      />
    )
  }

  return (
    <webview
      ref={webviewRef}
      className='plugin-webview__frame'
      src={src}
      initjs={desktop ? DESKTOP_CEF_BRIDGE : undefined}
      use-osr={desktop ? desktop.os === 'darwin' : undefined}
      bindopenwindow={desktop ? event => { if (event.detail?.url) openURL(event.detail.url) } : undefined}
      bindload={onWebViewLoad}
      binderror={() => {
        if (!nativeLoaded.current) setLoadFailed(true)
        reportInitialFailure()
      }}
      bindlocationchange={onLocationChange}
      bindmessage={onMessage}
      data-testid='plugin-webview-frame'
    />
  )
}
/**
 * The Web stand-in for the native `<webview>`: a placeholder view plus a
 * main-thread iframe positioned over it.
 *
 * The placeholder carries the real layout (the `--nav-inset` capsule avoidance
 * comes from the same `.plugin-webview__frame` class), and its measured rect is
 * what the iframe is placed on — so the plugin page never covers the nav
 * capsule or mini-player. The iframe itself is created and moved by
 * `web/webview-host.js` through `NativeModules.SongloftWebview`.
 *
 * Message protocol — the one the plugin SDK's `common.js` already speaks, and
 * the same as the Flutter Web build (`plugin_tab_page_stub.dart`):
 *
 *  - host → plugin: `songloft-theme` (runtime dark/light flips plus the
 *    `appearance` object — navigationStyle/radii/glass; the initial theme
 *    travels in the URL's `?theme=`, appearance only via this message) and
 *    `songloft-player-state` (throttled to real changes, same signature as
 *    the native branch below).
 *  - plugin → host: `songloft-host-call` `{id, ns, method, params}`, replied to
 *    with `songloft-host-reply` `{id, ok, data|error}`.
 */
function WebPluginFrame({ src, frameKey, onBackMessage, onConnectBack, onOpenFailed }: {
  src: string
  frameKey: string
  onBackMessage: (payload: unknown) => boolean
  onConnectBack: () => void
  onOpenFailed: () => void
}) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const webview = getWebviewModule()
    if (!webview.available) {
      // Stale host page (no SongloftWebview module) or a non-Web host: fall
      // back to the old message rather than a silent blank area.
      setFailed(true)
      onOpenFailed()
      return
    }

    let closed = false
    let loaded = false
    const replies = createPluginReplyGate()
    const callerContext = Object.create(hostContext) as PluginHostContext
    const media = createPluginMedia(action => send({ type: 'songloft-media-action', action }))
    callerContext.pluginMedia = media?.update
    callerContext.pluginEntryPath = frameKey
    callerContext.isPluginActive = () => !closed
    let unsubTheme: (() => void) | undefined
    let unsubPlayer: (() => void) | undefined

    const send = (msg: unknown) => webview.postMessage(JSON.stringify(msg))

    /*
     * Placement is entirely the main thread's job now: it resolves the
     * selector below inside lynx-view's shadow root and keeps the iframe glued
     * to that element's live box (ResizeObserver + resize — see
     * `web/webview-host.js`). No rect crosses the bridge, so none can go stale
     * when the nav inset tier or the shell breakpoint flips; if the element
     * never appears, the main thread reports `openFailed` and we degrade.
     */
    webview.open(src, '#plugin-webview-frame', frameKey)

    /*
     * Re-entry has to re-sync, because the frame is kept alive: the document is
     * NOT reloaded, and the theme/player subscriptions below were torn down while
     * the plugin was off screen — so anything that changed in between was missed.
     * On a first open these two pushes are redundant at worst (the initial theme
     * also rides in the URL's `?theme=`, and a message to a still-loading iframe
     * is simply dropped — the `onLoad` re-push below is what lands them).
     */
    send(buildThemeMessage())
    send({ type: 'songloft-player-state', state: playerStateToJson() })

    unsubTheme = subscribePluginAppearance(() => {
      send(buildThemeMessage())
    })

    unsubPlayer = usePlayerStore.subscribe((state, prev) => {
      // Same change-signature throttle as the native branch's push.
      if (!pluginPlayerStateChanged(state, prev)) return
      send({ type: 'songloft-player-state', state: playerStateToJson() })
    })

    setWebviewBridgeHandlers({
      onMessage: (payload) => {
        if (onBackMessage(payload)) return
        const req = decodeHostCall(payload)
        if (!req) return
        if (req.ns === 'lifecycle' && req.method === HOST_REPLY_RECEIVED) {
          if (typeof req.id === 'string') replies.confirm(req.id)
          return
        }
        void handlePluginHostCall(req, callerContext).then((result) => {
          if (closed) return
          const reply = typeof req.id === 'string' ? replies.stage(req.id, result) : result
          send({ type: 'songloft-host-reply', id: req.id, ...reply })
        })
      },
      onOpenFailed: () => {
        setFailed(true)
        if (!loaded) onOpenFailed()
      },
      /*
       * The iframe finished loading — re-send the theme AND player-state
       * payloads. A frame that just navigated drops postMessage aimed at its
       * old/pending document, so the appearance (which has no URL fallback
       * channel) would otherwise never reach a first load; player-state has no
       * URL channel either and the same drop applies. Mirrors the native
       * branch's `bindload` re-push and Flutter's `onLoadStop`.
       */
      onLoad: () => {
        loaded = true
        onConnectBack()
        send(buildThemeMessage())
        send({ type: 'songloft-player-state', state: playerStateToJson() })
      },
    })

    return () => {
      closed = true
      media?.release()
      replies.clear()
      unsubTheme?.()
      unsubPlayer?.()
      setWebviewBridgeHandlers(null)
      /*
       * `hide`, not `close`. This cleanup runs on every tab switch away from the
       * plugin, and `close` used to detach the iframe — which crashed the
       * renderer (error code 11 / SIGSEGV) with an extension that injects into
       * every frame plus DevTools open. Hiding also means re-entering the tab
       * restores the plugin's own state instead of reloading it. Real teardown
       * is the plugin manager's job (disable / uninstall / update) and the
       * logout path. See docs/archive/web-plugin-tab-crash.md.
       */
      webview.hide(frameKey)
    }
  }, [src, frameKey])

  if (failed) {
    return (
      <view className='plugin-webview__state'>
        <text className='plugin-webview__state-text'>{t('jsplugin.webview_unavailable')}</text>
      </view>
    )
  }
  return (
    <view
      id='plugin-webview-frame'
      className='plugin-webview__frame'
      data-testid='plugin-webview-frame'
    />
  )
}
