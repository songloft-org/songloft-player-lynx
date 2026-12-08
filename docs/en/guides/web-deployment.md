# Web deployment

Two outputs: **standalone** (users enter a backend URL) and **embedded** (same origin, embedded in the Go server).

```bash
pnpm run build:web
pnpm run build:web-embedded # parent repository: clients/player-build/web-embedded
```

The `deployMode` global prop controls the API-address UI. Embedded uses the host's `webBaseUrl`, the document directory including its deployment prefix. Older hosts without this field still fall back to the Worker origin.

## Before deployment

All 33 internal RPC endpoints in web-core 0.23.1 are asynchronous. The generic RPC library retains a synchronous SAB branch, but this does not establish a page requirement. On 2026-10-16, Docker Chrome 121 core flows pass over LAN HTTP, a localhost subpath and HTTPS without COOP/COEP and with SAB undefined in the document and both Workers. The full server retains ordinary HTTP; HTTPS enables secure-context capabilities such as clipboard and Wake Lock. These results do not establish Firefox, real Safari, plugin or long-background compatibility.

Hosts opting into cross-origin isolation can configure `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` with compatible cross-origin resource/frame policies. web/serve.mjs supplies isolation headers by default, but they are not required for the full edition. The parent `make build-frontend-web-embedded` builds the default full frontend; `embedded-build.json` records client and server identities separately.

Plugin iframes retain the browser's normal cookie/storage context. Do not add the `credentialless` attribute: it removes existing gateway session cookies, including HttpOnly cookies, from plugin document requests. Songloft URL tokens cannot authenticate gateways such as FN Connect. Hosts opting into isolation rely on the backend plugin HTML's COEP response header; upgrade older backends missing it or disable optional isolation. The iframe attribute differs from the `Cross-Origin-Embedder-Policy: credentialless` response header, which preserves cookies on document navigation and same-origin resources. See [#543](../project/issue-543.md) for reproduction and verification.

Example root-path Nginx static serving (provide TLS separately; embedded also needs an /api/v1/ proxy location):

```nginx
location / {
    root /var/www/songloft-lynx;
    try_files $uri $uri/ /index.html;
    add_header Cache-Control no-cache always;
}
```

**Open the actual output in a browser.** web:dev serves assets through web/serve.mjs without building. First run web:sync, which is the same command as build:web: rspeedy build --environment web followed by the copy script. Both use the production ESM engine.

Vitest checks local index.html references and a type=module entry. Those checks cannot prove rendering. Historical development and production engine-entry differences caused black screens; the paths are now aligned.

## Web startup diagnostics

If the first screen has yet to render after eight seconds, the host page shows the startup stage and a **Copy diagnostics** button. The report times the engine's bundle request, response, and decoding, and includes the HTTP status once a response arrives. `bundle-fetch-error` indicates a request or response failure. `bundle-decode-error` indicates that reading or decoding failed after a readable HTTP 200 response. `bundle-worker-error` and `background-worker-error` identify the decoder and application workers respectively. The timeline identifies errors, message deserialization failures, and unhandled promise rejections. The panel closes when the first screen renders.

The panel works over LAN HTTP. If the browser denies clipboard access, the panel selects the diagnostics so they can be copied manually. The report includes the startup stage, browser version, protocol, and timings. When available, `Worker error` includes a recognized exception type, a common engine error message, and the filename, line, and column of a shipped script. The report omits the page address, request parameters, arbitrary error text, and raw stacks.

If the first screen is visible but unresponsive, append `?startup-diagnostics=1` to the page address. Use `&startup-diagnostics=1` if the address already has query parameters. Once the app renders, only the **Diagnostics** button appears in the upper-right corner. Tap the unresponsive control once, then open **Diagnostics** and select **Copy diagnostics**. Select **Hide diagnostics** to continue using the app. The report records the element type hit by the first touch or press after rendering, whether it was inside the Lynx view, whether the targeted input received focus, and any worker or Lynx rendering errors observed by the host. On regular visits, the panel closes when the first screen renders.

## Browser file uploads

Local plugin installation, cover uploads and backup uploads share a main-thread file control. After requesting an upload, use the visible file control in the panel to open the system picker; Cancel ends the operation. A hidden input clicked from a Worker RPC cannot reliably carry Safari's picker gesture. A blocked attempt may produce neither change nor cancel, leaving the page waiting. File selection has no deadline; the HTTP upload is limited to four minutes after selection and is aborted on timeout or cancellation. Failed uploads can be retried. Text JSON methods still receive no server URL or token.

This fix is in the deployed Web host resources. The native iOS picker is a separate path. Evidence and Safari device boundaries: [#545](../project/issue-545.md).

## Subpath deployment

The frontend supports both root hosting and directory subpaths such as `/songloft/`. Before web-core upgrades the element, the host supplies the document directory and resolves bundles, modules, scripts, styles, WASM and app icons there. Child plugin-frame bridge modules also load from the host directory. Standalone configures its server independently, allowing different frontend and backend directories; embedded uses the same-origin directory and ignores a stored standalone `server_url` during session restoration. Web Lynx main-thread realms without `location` read the same host directory using the platform identifier. Native resource paths retain their existing behavior.

Directory entry URLs must end in a slash, or explicitly name that directory's `index.html`; redirect `/songloft` to `/songloft/`. The app uses memory history. The parent passes `--embedded --go-embed` to add a Go-replaceable `<base href="/">`, keeping legacy SPA bookmark assets at the deployment root. Raw embedded static archives omit this tag to retain the static subdirectory setup below. Start the backend with `-base-path /songloft` (or `BASE_PATH=/songloft`) and preserve the API prefix. This example stores files under `/var/www/songloft/`; secure-context capabilities and optional host isolation remain separate considerations:

```nginx
location = /songloft {
    return 308 /songloft/$is_args$args;
}
location /songloft/api/ {
    proxy_pass http://127.0.0.1:58091;
}
location /songloft/ {
    root /var/www;
    index index.html;
    try_files $uri $uri/ =404;
    add_header Cache-Control no-cache always;
}
```

On 2026-10-07, both modes were tested on strict servers exposing resources only under `/songloft/`. Chrome 153 passes actual login, app icons, engine/Workers, an installed Lynx counting plugin and an installed WebView plugin's `host.getInfo` round trip. Linux WebKit 18.2 passes playlist selection/database changes/downloads, 401 refresh/replay and cancellation/error recovery. A stale server-address fixture does not affect embedded requests. These are isolated acceptance plugins, not smart speaker plugin long-background or actual Safari acceptance. The historical eleven 404s/black screen in `e09592b` remain recorded, and that package is unchanged. New delivery identity and evidence are in [progress (Chinese)](../../project/progress.md).

**The older `e09592b` root-hosted standalone frontend is verified against a prefixed backend.** That delivery connected to `http://127.0.0.1:58192/songloft` in Linux WebKit 18.2 and passed JSON import/export, 401 refresh/replay, cancellation/error recovery, playback/track/volume shortcuts and persistence. Requests retained `/songloft/api/v1/`. This does not establish frontend subpath mounting or actual Safari, plugins or all resources. See [progress (Chinese)](../../project/progress.md) for evidence and null audio output/input-fixture limits. Deploy modes still use the `deployMode` global prop, removed by `copy-bundle-web.mjs --embedded`.

Workers also have self.location, so location availability cannot distinguish deployment modes.

Final acceptance uses the new standalone/embedded packages from source `f5d00c0`, build `213498463`. Linux WebKit playback/track/volume shortcuts and persistence also pass under both subpath modes. Browser-served directories match the actual archives file by file; source identity and receipts are in `/tmp/lynx-local-delivery/f5d00c0/{verification,browser-acceptance}.json` and progress. Input/composition fixtures and null audio output still do not establish operating-system IME or speaker acceptance.

## Playlist JSON import and export

Settings → Data accepts a previously exported Songloft v1 or v2 JSON backup or exports all server playlists. Web enables this entry only when the host supplies `pickTextFile/saveTextFile/cancelTextFile`; older hosts hide the entry and explain the limitation on the data page.

Import files and export responses share v1/v2 validation. Shared tag definitions and song/playlist `tag_ids` in v2 are transferred unchanged; the server remaps tag IDs by name during import. Do not change the version number or remove tag fields. Older clients with v1-only validation need updated Web deployment artifacts to receive this fix.

File selection and Blob downloads run on the main thread; the business Worker receives file text only. Import files are limited to 20 MiB. If a cross-thread call or network delay loses transient user activation, the main thread displays an actual file/download control and a cancel button. Click that control to continue. Object URLs are revoked after downloads; cancellation or leaving the data page removes temporary file controls. Cancellation uploads nothing. Empty files, invalid JSON and backups other than v1/v2 are rejected locally.

Web requests use the shared authenticated client: multipart `file` to `/playlists/import` and an authenticated GET to `/playlists/export`. Tokens appear only in Authorization headers. A 401 uses the existing refresh and request replay; failed refresh returns to login, and HTTP errors end the busy state. Both actions are disabled during transfer. Successful imports invalidate `['playlist']` and `['library']`, covering details, song lists and home statistics. Native clients retain their existing upload/browser-export flows.

Docker Chrome 153 with real Workers has verified standalone cross-origin CORS and root-path same-origin embedded hosting: actual file selection, playlist/song database changes, Chinese/emoji JSON downloads, empty/invalid file rejection, cancellation, 401 refresh/replay and recovery after server failures. Activation expiry was exercised by delaying the real host call and then clicking its main-thread control. Firefox 134 in an isolated Playwright environment also passes both root-path hosting modes for selection, database changes, downloads, errors and authentication. Its activation-loss cancellation uses an explicit fixture: a 5.5-second delay did not trigger fallback controls. One startup produced a Blob-script loading error; subsequent runs passed both hosting modes. That compatibility observation remains open and does not establish stability across all Firefox versions. Safari has not run; separate subpath acceptance is described above.

References: [File input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file), [Activation and pickers](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker), [Blob](https://developer.mozilla.org/en-US/docs/Web/API/Blob), [Revoking object URLs](https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static).

Additional evidence on 2026-10-07: Linux Playwright WebKit 18.2 passes those data flows under both root-path hosting modes, with observable backend changes/JSON downloads and zero final page errors. Activation loss uses an explicit fixture. Temporary Mesa/dependency configuration and logs are in [progress (Chinese)](../../project/progress.md). [Playwright WebKit](https://playwright.dev/docs/browsers#webkit) is not branded Safari; actual Safari acceptance remains open.

## Copy to clipboard

Copying prompts or song paths uses `setClipboardWithResult` and announces success only after `navigator.clipboard.writeText` completes. In insecure contexts, after activation loss or on API rejection, the legacy path confirms success only when `execCommand('copy')` returns true; otherwise the UI shows failure. Temporary textareas are removed and focus is restored. Chrome pasted matching text from both real buttons and exercised failure/retry; other browsers remain open. See [Clipboard.writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText).

## Playback keyboard shortcuts

Playback settings include a locally persisted switch, enabled by default. When the app owns interaction focus and has a playable queue, Space toggles playback, Ctrl/⌘ + ←/→ goes to the previous/next track, and Ctrl/⌘ + ↑/↓ changes volume by five percentage points within 0–100%. Actions reuse the existing player; the main thread recognizes keys and sends Worker events. It also reports actual media volume so the first adjustment does not jump to a default value.

Inputs, editable content, buttons/links/sliders, plugin iframes, composition and previously handled events retain their own controls. A back-stack overlay, selection/edit mode or wide-screen settings subpage pauses shortcuts. Playback and track changes ignore key repeat; volume accepts it. Lost focus or a disabled switch leaves keys unconsumed. Reinitialization removes old listeners; mobile hosts do not install this listener.

Chrome 153 exercised real playback, pause, track changes, volume, persisted settings and player-menu blocking. Shadow DOM inputs/iframes were injected browser fixtures and composition used protocol-event fixtures; this does not establish operating-system IME or installed-plugin acceptance. Firefox 134 also completes those shortcut flows with a temporary PulseAudio null sink, with zero media/page errors in the final run. It uses the existing 128 kbps setting and real backend streams with decoding/progress; speaker output is not tested. Firefox logs locate the earlier `MEDIA_ERR_DECODE` at output initialization (`NS_ERROR_DOM_MEDIA_MEDIASINK_ERR`), rather than establishing unsupported codecs; the blank-page audio probe also recovers with the sink. Only that browser receives `PULSE_SERVER`; host audio settings are unchanged. See [PulseAudio module-null-sink](https://wiki.freedesktop.org/www/Software/PulseAudio/Documentation/User/Modules/#module-null-sink) for the output behavior. The intermittent Blob-script error remains an open observation, and Safari remains open. Event references: [composedPath](https://developer.mozilla.org/en-US/docs/Web/API/Event/composedPath), [isComposing](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing), [repeat](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/repeat).

Linux WebKit 18.2 also passes the actual shortcut control flows, with empty final audioErrors/errors, the same delivery package, 128 kbps streams and a temporary PulseAudio null sink. A blank-page probe located the initial media-process exit at missing GStreamer appsink/appsrc/autoaudiosink; temporary plugins restored playback. The third blank-page sample was rejected by activation policy and is not counted as a media pass. Configuration, logs, Chinese 375px and input/IME fixture limits are in [progress (Chinese)](../../project/progress.md); client code and application validation were not changed. Linux WebKit does not replace actual Safari, operating-system IME or speaker acceptance.

## Known Web limitations

| Limitation                     | Behavior                                                                                                                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No secure enclave              | The secure storage namespace has the same security as other same-origin scripts                                                                                                                                |
| IndexedDB persistence          | Workers lack actual Window localStorage; storage probes native → IndexedDB → localStorage → memory. IndexedDB must win over the injected scope binding                                                         |
| No longpress                   | web-core does not synthesize it; long-press actions need a button alternative                                                                                                                                  |
| Placeholder color patched      | Fixed on 2026-08-26: web-core default grey is patched to var(--content-muted,grey) by scripts/patch-web-core-client.mjs. Theme behavior was browser-tested. Shadow-root part defaults can require host patches |
| Playlist file activation | JSON import/export supplies main-thread controls when Worker calls lose activation. Data flows pass in Chrome, Firefox 134 and Linux WebKit 18.2 under both root-path hosting modes; the latter two use activation-loss fixtures. Safari remains open. Other legacy `pickAndUploadFile` callers retain the old bridge. |
| No clear-browser-cache action  | This client registers no Service Worker and uses no Cache Storage. Controlled host serving uses no-cache/ETag; normal refresh loads updates. Flutter's PWA cache flow differs                                  |
| Some Lynx elements unavailable | Unmapped tags such as refresh/webview become HTMLUnknownElement; their attributes have no effect. Check LYNX_TAG_TO_HTML_TAG_MAP before using them                                                             |

See [AGENTS.en.md](../../../AGENTS.en.md) for Web constraints.

## Web host modules

Main-thread APIs such as Audio, AudioContext, mediaSession, window.open and document.createElement are unavailable in the business Worker. Register host modules via nativeModulesMap to expose them through NativeModules.

Seven registrations live in three host scripts: audio-host.js registers SongloftAudio, SongloftPlatform, SongloftNavigation, SongloftVideo; webview-host.js registers SongloftWebview; lynx-frame-host.js registers SongloftPluginBridge and SongloftLynxFrame. Worker proxies are songloft-\*-module.js; lynx-plugin-bridge-shim.js exposes pluginBridge to plugins.

nativeModulesMap values **must be ESM URL strings**, not objects. The engine imports each URL; an object becomes [object Object], rejects the import, and can prevent all custom modules from loading. web-host-page.test.ts checks URLs, files, copy-script inclusion and default-export factories.

SongloftStorage is intentionally not registered. Worker idb-storage already persists to the songloft database; the host's separate database would lose existing sessions.

## Web plugins use iframes

Native hosts use webview; Web uses an iframe **inside lynxView.shadowRoot**. The lynx-view contain:strict creates a stacking context; body-level iframes would cover overlays. The mount point and z-index 50 are checked by contract tests.

`renderEngine: "lynx"` uses a nested `<lynx-view>`. In P6c the main thread sends `lifecycle` / `{"state":"resumed"}` through `SongloftPluginBridge.push` when the browser becomes visible again or a kept-alive plugin is re-entered. Only the active, ready plugin is notified; its worker/state is preserved. Rebuild child plugins with the updated Lynx SDK: event subscriptions register the child independently and send `lifecycle.ready`, without requiring a prior RPC. SDK source is updated but has not been published to npm; older plugins without readiness do not receive this new push.

On 2026-10-07, official Firefox 134 and geckodriver 0.36.0 on temporary Xvfb pass actual tab switching: six hidden→visible cycles produce twelve isTrusted=true events. Each active resume adds one notification; hidden plugins do not increment, re-entry preserves elements/counts, and close/recreation uses a new element and renewed SDK readiness. Evidence is `/tmp/lynx-p6c-gecko-plugin-visibility-final.log` and `firefox-real-plugin-visibility.png`, with no captured page exceptions. A local SDK probe is loaded through the host entry; this does not cover installed-plugin UI, smart speaker plugin long-background reconnection, OS recovery or Safari. Environment/warning limits are in [progress (Chinese)](../../project/progress.md). Playwright's [multiple-page documentation](https://playwright.dev/docs/pages#multiple-pages) treats pages as active, so automation switching without a hidden transition cannot establish actual visibility acceptance.

## Related

- [Build and run](build-and-run.md)
- [Debugging (Chinese)](../../guides/debugging.md)
- [Platform differences (Chinese)](../../architecture/platform-differences.md)
- [中文版](../../guides/web-deployment.md)
