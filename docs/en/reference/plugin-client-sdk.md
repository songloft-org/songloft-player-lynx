# Plugin client SDK

HTML plugins use `@songloft/client-sdk` / `window.SongloftPlugin`; native Lynx plugins use `invokeHost` from `@songloft/lynx-plugin-sdk`. Both renderers share `src/features/jsplugin/domain/plugin-host-dispatch.ts`, aligned with Flutter's `PluginHostDispatcher`.

## Methods and behavior

| Namespace | Method | Behavior / return value |
|---|---|---|
| `host` | `getInfo` | Actual client version, `android/ios/harmony/macos/windows/web` platform and capabilities |
| `player` | `getState` | Complete songs in snake_case JSON; position/duration in seconds, volume 0–100 |
| `player` | `setQueue` | Resolve `ids`, skip unavailable songs, start at `startIndex`, retain optional `sourcePlaylistId` |
| `player` | `addToQueue` | Append with ID/type deduplication without changing playback |
| `player` | `insertToQueue` | Insert `id` at `index`, retaining the playing occurrence and position; insertion into an empty queue does not start playback |
| `player` | `removeFromQueue` | Remove by index using the existing player transition / stop behavior |
| `player` | `reorderQueue` | `oldIndex/newIndex` use Flutter's insertion position before removal; subtract one when moving forward, preserving the actual current occurrence with duplicate songs |
| `player` | `clearQueue` | Clear and stop, cancelling previous background queue fills |
| `player` | `play` | With `id`, select an existing occurrence or append; without arguments, resume |
| `player` | `pause/togglePlay/next/prev` | Reuse current player actions |
| `player` | `seek/setVolume/setPlayMode` | Seconds / 0–100; modes are `order/loop/single/random/singlePlay`, with unknown values falling back to `order` |
| `player` | `playPlaylistById` | Start 10 songs using the playlist's saved sorting, then fill remaining pages; return total, 0 for empty, -1 for load failure |
| `player` | `getNotificationLyric` | Returns `{ available, active, line, inTitle }`; only the owning plugin sees its own lyric line |
| `player` | `setNotificationLyric` | Takes `{ line, inTitle }` and writes the line into the system now-playing title read by Bluetooth car kits |
| `player` | `clearNotificationLyric` | Releases the title and restores the host's current lyric line or song name |
| `favorite` | `refresh` | With `songId/isFavorited`, update an existing favorite cache; without a cache or complete parameters, reload; never repeat the server write |
| `cookies` | `get` | Native cookie store name→value map, including HttpOnly; explicitly reject on Web or older shells lacking the method |

`singlePlay` stops on natural completion; manual previous / next still move through the queue. Initial, reentry and subsequent player snapshots use the same serializer. Volume, duration, source and same-length queue reorders trigger pushes; position-only changes do not.

Incremental favorite notifications cancel older queries before updating the cache. Cold caches load the full set rather than treating one song's notification as the entire favorites collection.

## Lynx platform support

| Platform | Open external URL | Play library MV fullscreen | EQ | Reverb / width / rotation / dynamics / texture / surround |
|---|---|---|---|---|
| Android | Yes | Yes | System equalizer | Media3 PCM; width, rotation and surround need stereo, dynamics/texture support mono |
| iOS | Yes | Yes | File-based media | File-based media with a PCM tap; width, rotation and surround need stereo, dynamics/texture support mono |
| HarmonyOS | Yes | Yes | Pending | Pending |
| macOS | Yes | Yes | libmpv | libmpv (lavfi for dynamics, texture and surround) |
| Windows | Yes | Yes | libmpv | libmpv (lavfi for dynamics, texture and surround) |
| Web | From a user click | Host video page | Web Audio | Web Audio |

Use `host.getInfo().capabilities` to check which APIs the current host provides and `getAudioEffects().supported` to check the presets available on the current audio output. Casting disables plugin EQ and fullscreen playback requests. Reverb and widening apply to local output, including Bluetooth speakers. The table describes the current development source. The Android emulator and Chromium verified applying and clearing effects. Tests on arm64 macOS measured PCM from libmpv and Apple’s audio processing chain. The iOS app build and device tests, Windows client tests, and Bluetooth listening remain pending. HarmonyOS host effects are tracked in the [backlog](../../project/bugs.md#harmony-plugin-audio-effects).

## Plugin external links and fullscreen video

Check `host.getInfo().capabilities` before displaying either control.

| Capability | WebView SDK | Native Lynx SDK |
|---|---|---|
| `plugin.openUrl` | `host.openExternalUrl(url)` | `invokeHost('plugin', 'openUrl', { url })` |
| `player.openVideo` | `player.openVideo({ id })` | `invokeHost('player', 'openVideo', { id })` |

External links accept absolute HTTP and HTTPS URLs. Success means the system accepted the request. An unavailable handler or blocked browser popup returns an error. Trigger browser links from a user click. Fullscreen video accepts a library entry ID with a video track. An already loaded entry retains its position and resumes if paused. A different entry follows the host's Watch MV flow. Closing the video returns to the launching plugin page. The host delivers the acceptance reply before navigation. The video page displays transcoding and media errors. In the browser, the video page's fullscreen button enters browser fullscreen.

For fullscreen video, WebView plugins require the updated server-provided `common.js`. Rebuild native Lynx plugins with an SDK that supports acknowledging the fullscreen reply.

## Saving plugin files

HTML and native Lynx plugins on Android, iOS, and HarmonyOS can call `host.saveFile(url, filename)` in response to a tap. The limit is 8 MiB. The system dialog lets the user choose a location, such as Downloads on Android or a folder in Files on iOS. The promise resolves to `true` after saving, resolves to `false` on cancellation, and rejects on download or save errors.

- HTML plugins check `host.getInfo().capabilities` for `plugin.saveFile` and use a server that provides the updated `common.js`. The WebView uses the page's credentials for same-origin requests. Cross-origin downloads require CORS.
- Native Lynx plugins import `host` from `@songloft/lynx-plugin-sdk` and check `data.capabilities` through `invokeHost('host', 'getInfo')`. Pass an absolute HTTP(S) URL, a path in the current plugin such as `./api/cover`, or a `/api/v1/...` path on the current server. The host authenticates the initial request to a same-origin Songloft API. The underlying call is `invokeHost('plugin', 'saveFile', { url, filename }, 360000)`.

## Pasting clipboard text into plugins

Android and iOS HTML WebViews advertise `plugin.readClipboard` when the host supports it. Check the capability when the page loads, then call `host.readClipboard()` from `@songloft/client-sdk` in the tap handler. The host returns text after the user confirms, or `null` after cancellation, denied permission, or when text is unavailable. Navigating to another page prevents it from receiving an earlier page's clipboard response. [Usage example](https://github.com/songloft-org/songloft/blob/main/docs/en/js-plugin-development-guide.md#pasting-clipboard-text)

For native Lynx plugins, import `host` and `invokeHost` from `@songloft/lynx-plugin-sdk`. Check `data.capabilities` from `await invokeHost('host', 'getInfo')` for `plugin.readClipboard`. On Android and iOS, call `await host.readClipboard()` in a tap handler. It returns text after confirmation or `null` on cancellation or when text is unavailable.

## Host player bar and playback screens

A plugin package can opt into the host player bar in `static/songloft-ui.json`. When a song is loaded, the host reserves space for the bar on both plugin tabs and pages opened from Home or the plugin manager. Plugins with a missing file or a different value retain their existing layout.

```json
{"ui":{"playerBar":"host"}}
```

Check `host.getInfo` capabilities for `player.playerBar`, `player.openPlayer`, and `player.openQueue`. The active plugin page can invoke either method, and the queue is available independently of the bar declaration. The fullscreen player requires a current song and returns to the originating plugin page when dismissed.

- HTML plugins call `player.openPlayer()` and `player.openQueue()` through `@songloft/client-sdk` or the updated `window.SongloftPlugin.player`.
- Lynx plugins import `player` from `@songloft/lynx-plugin-sdk` and call the same methods. Both operations are also available through `invokeHost`. Use an SDK version that supports acknowledging host replies.

## Plugin audio effects

Check `host.getInfo().capabilities` for `player.audioEffects`. Apply can fail if the browser blocks the AudioContext. Playback uses song IDs from the server library. Query the current output after playback starts. Some presets can be absent while the native output initializes.

| `player` method | Parameters and result |
|---|---|
| `getAudioEffects` | Returns `{ playbackId, supported, applied }`. The ID is visible to the plugin that started this session and is `null` for other callers. Presets appear in `supported.equalizer.presets`, `supported.reverb.presets`, `supported.stereoWidth.presets`, `supported.dynamics.presets`, `supported.texture.presets`, and `supported.surround.presets`. Custom EQ ranges appear in `supported.equalizer.bands` and rotation ranges in `supported.rotation`. `applied` contains the plugin effects currently active, or `null` when none are active. |
| `applyAudioEffects` | Pass `{ playbackId, effects }` to replace the plugin effects and return the applied configuration that is still supported. An unsupported effect, preset or field rejects the entire request. |
| `clearAudioEffects` | Pass `{ playbackId }` to restore the user's effects while playback continues. Repeated clears are accepted within the same valid session. |

Choose `room` or `hall` for reverb, `subtle` or `wide` for stereo width, `light` / `medium` / `heavy` for dynamics, `vinyl` / `tube` / `tape` for texture, and `virtual51` / `cinema` for surround. An `effects` object can combine them with EQ. Custom EQ uses `equalizer: { bands: number[] }`: exactly 10 bands from -12 to 12 dB, ordered 31/62/125/250/500/1k/2k/4k/8k/16k Hz. Rotation uses `rotation: { rateHz, depth }` with ranges 0.05–2 Hz and 0–1; only these two fields are accepted. Each successful call replaces the entire plugin profile. A rejected request preserves the previous profile. Effects bypass incompatible sources and resume on a compatible source in the same session.

Requests containing reverb, widening, dynamics, texture or surround reserve output headroom for the active EQ and may sound quieter. With an explicit EQ configuration, the host budgets for that configuration. Effect-only requests preserve and budget for the user EQ.

```ts
const { playbackId, supported } = await player.getAudioEffects()
if (playbackId && supported.equalizer?.bands && supported.rotation) {
  await player.applyAudioEffects({
    playbackId,
    effects: {
      equalizer: { bands: [1, -1, 0.5, 2.5, 3, 2, 0, 0, 0, 0] },
      rotation: { rateHz: 0.16, depth: 0.9 },
    },
  })
}
```

A plugin starts a session with `play(id)`, `setQueue`, or `playPlaylistById`. Effects survive track changes within the session, pauses, leaving the plugin page, and background playback. Starting separate playback in the host, stopping, reaching the end of the queue, changing the cast target or account, disabling the plugin, and manual host EQ changes remove the temporary effects. Writes require a valid `playbackId` and an active plugin page. Temporary effects never persist to user preferences.

**Effect-only plugins (no embedded player):** a plugin does not have to start playback itself. When the host is already playing a local song and the plugin page is active, `getAudioEffects` borrows the current playback session and returns a fresh `playbackId`; the plugin can then call `applyAudioEffects` / `clearAudioEffects` to affect the song the user is listening to. Borrowing only happens while the plugin has no session of its own, effects are owned exclusively by the calling plugin (no other plugin receives that `playbackId`), effects survive host track changes, and are cleared automatically when the host replays, stops, or exits. This lets an effect plugin drop its "pick a playlist → play it" entry and keep only the effect controls, without requiring an SDK upgrade — the same methods and `playbackId` are reused.

The host must be playing to start a borrowed session. Pausing preserves an existing borrowed session. Reaching the end of the queue clears it.

WebView plugins can use `player` from `@songloft/client-sdk` or `window.SongloftPlugin.player`. Both SDKs now declare every effect above; the host reports what the current output supports. Native Lynx plugins call methods such as `invokeHost('player', 'getAudioEffects')` and inspect `ok`, `data`, and `error`.

A debug APK on an Android 14 emulator with WebView 113 verified starting playback from the plugin, applying EQ, retaining it across track changes, clearing it without stopping playback, and host EQ taking precedence. AudioFlinger reported the equalizer disabled, enabled, and disabled again in the same output session.

The external URL and fullscreen APIs were verified on an Android 14 emulator and in Chromium. Android opened the system browser, entered fullscreen at 12 seconds, and returned to the plugin while playback continued. Chromium verified opening a browser tab from a plugin click, applying and clearing EQ, opening a library video, and returning to the plugin page. Desktop host tests covered applying a temporary preset and restoring the user's EQ settings.

## Plugin car Bluetooth lyrics

Available when `host.getInfo().capabilities` contains `player.notificationLyric`. Android, iOS, and HarmonyOS require a native shell that supports both notification lyric layouts. The host already writes the current lyric line into the system now-playing info. This interface lets a plugin temporarily take over that line for an independent car-kit lyrics switch or its own lyric source.

| `player` method | Parameters and result |
|---|---|
| `getNotificationLyric` | No parameters. Returns `{ available, active, line, inTitle }`. `active` indicates ownership by the current active page. `line` can be `null` when there is no plugin lyric text. |
| `setNotificationLyric` | Takes `{ line, inTitle }`. `line` is a string or `null` (blank means `null`), and `inTitle` defaults to `true`. Returns the `{ line, inTitle }` submitted to the native media session. |
| `clearNotificationLyric` | No parameters. Returns `{ cleared: true/false }`; releases the title and restores the host's current lyric line or song name. |

One active plugin page can own the title at a time. Writes from other pages are rejected. The host releases the title when the user leaves the plugin page, the plugin is disabled or removed, the song changes, playback stops, or casting starts. A page can request ownership again after reopening or changing songs. Host lyrics keep scrolling on the phone while the plugin owns the title.

Bluetooth has no dedicated lyrics field. This reuses the title field that normally carries the song name, so the car shows one line at a time; horizontal scrolling depends on the head unit. A head unit that only reads the title once per track will not show mid-song updates.

```ts
const info = await host.getInfo()
if (!info.capabilities.includes('player.notificationLyric')) return

await player.setNotificationLyric({ line: 'current lyric line', inTitle: true })
// ...plugin updates line as playback progresses...
await player.clearNotificationLyric()
```

## Transport and platforms

- Web HTML plugins use iframe `postMessage`. Native WebView URLs carry `songloft_host=lynx`; shared `common.js` selects Android `LynxWebViewBridge`, iOS `webkit.messageHandlers.nativeApp`, or HarmonyOS `LynxJSBridge`. External-browser URLs omit this parameter.
- Native requests reach the dispatcher through `bindmessage`; `eval` dispatches a `MessageEvent` containing the correlated `songloft-host-reply`. Unmounts and URL changes discard old replies; after a document reload, the SDK ignores unknown request IDs. Load completion does not cancel requests made during startup. Shared assets retain Flutter `callHandler` and iframe transports.
- Lynx frames retain existing `SongloftPluginBridge` RPC. WebView and frame share song resolution, dispatch and state-push semantics.
- Cookie reads use `SongloftPlatform.getCookies(origin, callback)`, whose callback is `(error, cookiesJson)`. Android/iOS dispatch to the main thread; HarmonyOS uses the ArkWeb store. Empty stores return `{}`. The implementation does not read `document.cookie`.
- Native HTML plugins require a server `common.js` containing this transport. Cookie reads also require a native shell containing the new method; a JS hot update cannot add native methods to older shells.

The repository's Flutter dispatcher and toolchain SDK define the interface. XElement wiring follows the [official Lynx WebView documentation](https://lynxjs.org/api/elements/built-in/webview.html) and [4.0.1 source](https://github.com/lynx-family/lynx/tree/4.0.1/platform).

## Verification

### Further renderer comparison (2026-10-20)

Keeping the APK, SDK and official plugin unchanged, Android 34 / Emulator 35.6.11 was switched to Xvfb + Mesa llvmpipe. All 19 functional assertions pass with Reduce Transparency enabled, but native navigation icons were still intermittently missing. Default effects became unresponsive and were not accepted. The first test asserted before asynchronous audio preparation finished; the diagnostic snapshot already showed the queue and playback recovered. A bounded five-second wait for actual playback/pagination passes on retry without relaxing the result assertions.

Temporary page probes showed ordinary text and SVG shapes while some button glyphs disappeared. Glyphs returned after text-rendering adjustments and stopping WebGL. This is not a strict single-variable causal proof and does not justify a production CSS workaround. A fresh Android 35 / 16 KB image on Emulator 37.2.12 exited with 139 on the OpenGL path before the client was installed. Its Vulkan comparison exited with 137; kernel logs confirm an OOM kill of qemu. Environment failures therefore exist independently of the client, but the glyph-loss cause remains unresolved.

Evidence: `/tmp/songloft-sdk-e2e/rendering-validation.json`; Mesa results/screenshots in `mesa/`, temporary page probes in `glyph/`. No new implementation changes or complete visual acceptance in this round; stable-device verification of default effects and sustained rendering remains necessary. Temporary Xvfb processes and system links were removed; third-party plugin files were not modified.

### Latest: Android icon fix (2026-10-20)

Missing native SVG icons were traced to `servalsvg:0.1.1` omitting its x86_64 library; logcat reports failure to load `libserval_svg.so`. Official Maven `0.2.4` includes it for all four APK ABIs. The x86_64 runtime confirms successful loading, and home, navigation and plugin header icons render. Java methods actually called by XElement 4.0 remain compatible; `assembleDebug` passes.

With unchanged SDK implementation and official Now Playing 1.0.31, all 19 assertions pass again on Android 34 / Emulator 35.6.11 / WebView 113, without WebView JS exceptions. Plugin glyphs render in `official-now-playing-android.png` after reload but disappear again in the later `official-now-playing-android-settled.png`; host SVG icons remain correct. A shared cause or complete visual acceptance is not established. Evidence and source/artifact fingerprints: `/tmp/songloft-sdk-e2e/svg/validation.json`.

Still conditional: the successful run enables Reduce Transparency. Disabling it confirms `blur/androidGlass=true`, then the emulator host again exits with code 139. The SVG fix does not establish a fix for default glass effects. iOS/HarmonyOS compilation, real devices and long background sessions remain Not run; the other three ABIs were checked for packaged libraries only, not runtime behavior. Production JS/assets are restored; the test APK retains its test bridge. No commit, push or release. Earlier snapshots follow.

Shared regressions cover `plugin-host-dispatch.test.ts`, `favorites-non-react.test.ts`, `plugin-cookies.test.ts`, both plugin page suites and `native-module-contract.test.ts`. In the parent repository, `node --test scripts/tests/plugin-client-bridge.test.mjs` executes actual `common.js` transport, Flutter/iframe compatibility, reply, timeout and state-subscription behavior.

Shared JS, controlled native callbacks and browser tests do not replace iOS/HarmonyOS compilation or real cookie-store acceptance on all three native platforms. Actual results and Not run items appear in [development progress (Chinese history)](../../project/progress.md).

### Results for 2026-10-20

- Object: `songloft-org/songloft-player-lynx@e41987c5b6f3f4a0315e0e54914207c45868a458` plus this uncommitted tree; parent baseline `32ca05ccab18a68133ab1ccb776460610c835726`. Linux amd64, Node 22.17.1, pnpm 11.15.1 and Go 1.26.0. Source SHA-256 inventory and logs: `/tmp/songloft-sdk-e2e/validation.json`.
- Passed: `pnpm exec tsc -b`, `pnpm test --maxWorkers=2` (336 files / 3610 tests), `pnpm run build` (Lynx + Web), `pnpm run build:web`, `pnpm run test:release` (87 tests), and `android/./gradlew --no-daemon assembleDebug`. Parent shared-script tests pass 9 cases and `go test ./internal/jsplugin` passes; diff formatting and source encoding checks pass. The initial parallel build exited 137 and tests timed out; these are the final results after limiting concurrency.
- Negative checks: restoring old dispatch/player implementations in isolation fails all 7 new cases. Old `common.js` lacks the 3 native endpoints; 5 cases fail while the 2 Flutter/iframe cases remain green.
- Official plugin: installed Now Playing 1.0.31 by charce526 from the [official registry](https://raw.githubusercontent.com/songloft-org/songloft-plugin-registry/main/registry.json) and its [original manifest](https://raw.githubusercontent.com/charce526/songloft-now-playing/main/plugin.json). Published ZIP SHA-256: `e46fd19d0fe0351b41bd93c4b0944babbe439f1c8ff05969e096b693eb67821a`. Plugin code was not modified.
- Actual Docker Chrome UI login, playback of a synthetic test playlist and opening this plugin pass 16 assertions: advancing real audio time, card pause/resume, next/previous, mode cycling, volume slider 55, persisted server favorites plus a separate `favorite.refresh` SDK call, queue edits, background pagination and explicit Web cookie rejection. This plugin version's favorite button writes the API directly and does not call `favorite.refresh`; SDK incremental synchronization is verified separately. Page errors are empty. Screenshots at 1440×1000 and 390×844: `/tmp/songloft-sdk-e2e/official-now-playing-playing.png` and `official-now-playing-mobile.png`; complete result: `plugin-check-final.json`.
- Not run: iOS / HarmonyOS compilation, real devices / cookie stores on all three native platforms, and long native-plugin background sessions. No connected Android device or Apple toolchain is available. No commit, push, parent gitlink update or release.

### Same-day review fixes

Review found and fixed three issues: native load completion cancelled pending startup SDK replies; synchronous reply `eval` failures caused unhandled Promise rejections; HarmonyOS lost the `__proto__` cookie name by storing cookies in a plain object. Page tests now cover startup timing and view destruction. Cookie serialization uses Map and a controlled-store test executes the actual ArkTS method. Both startup-timing and cookie assertions failed before these fixes.

The fixes pass 575 tests in 22 affected files; log: `/tmp/songloft-sdk-review-tests.log`. Types and dual bundles pass; build log: `/tmp/songloft-sdk-review-build.log`. This review changes native paths only. The preceding Web screenshots belong to the earlier validation snapshot. Native devices and iOS/HarmonyOS builds remain Not run; JS transpilation tests do not replace HAP compilation.

### Complete post-review verification

- The same client baseline plus the current uncommitted implementation passes all 3611 tests in 336 files, types, production dual bundles and 87 release checks; all 9 parent shared-script tests pass. Logs use `/tmp/songloft-sdk-continued-`; fingerprints and commands are in `/tmp/songloft-sdk-e2e/continued-validation.json`.
- With current server assets and post-review Web output, official Now Playing 1.0.31 again passes 16 real-browser assertions with no page errors. Results: `plugin-check-current.json`; new screenshots: `official-now-playing-current-playing.png` and `official-now-playing-current-mobile.png`, all under `/tmp/songloft-sdk-e2e/`.
- The rebuilt Android test JS is copied into the APK; `assembleDebug` and installation pass. Native acceptance attempts are environment-blocked: the isolated Android 34 x86_64 emulator was first killed by host OOM; serial retries with two software renderers hit host `RenderThread` segmentation faults, and disabling GPU still exits after app launch. Plugin interaction was never reached; native SDK/cookie acceptance is not claimed. Evidence: `/tmp/songloft-sdk-emulator*.log` and `/tmp/songloft-sdk-native-{bundle,assemble}.log`.
- iOS/HarmonyOS compilation, real-device cookie stores and long background sessions remain Not run. No commit, push or release; production bundles without the test bridge are restored after testing.

### Android native acceptance (conditional)

With the same Debug APK, official Emulator 35.6.11 / Android 34 x86_64 / WebView 113.0.5672.136 and the app's Reduce Transparency enabled, official Now Playing 1.0.31 passes 19 native assertions: host identity, advancing native audio time, next/previous, card pause/resume, modes, volume, persisted server favorites and refresh, queue edits/clear/pagination, real HttpOnly cookie reads, and SDK replies to requests made at `DOMContentLoaded` after reload. No WebView JS exceptions occurred.

Evidence under `/tmp/songloft-sdk-e2e/`: `android-sdk-final.json`, `android-sdk-environment.json`, `native-validation.json` and `official-now-playing-android.png`. An initial automated tap selected the old card before software WebGL finished moving the carousel; waiting for animation passes without modifying the third-party plugin or implementation. The tested APK SHA-256 matches the preceding build record.

Limits: several 37.2.12 renderers, default effects on 35.6.11 and an isolated `/dev/shm` all exited, so version or shared memory alone is not an established cause. This run completes stably with Reduce Transparency; default glass effects remain unaccepted. Some control symbols are still missing in screenshots although their DOM text, color and dimensions exist; the cause is unconfirmed and complete native visual correctness is not claimed. iOS/HarmonyOS compilation, real devices and long background sessions remain Not run. No commit, push or release.

## System media controls

HTML and Lynx plugins in the Lynx client can use `plugin.nowPlaying` for system media controls. HTML plugins use `SongloftPlugin.host` or `@songloft/client-sdk`. Lynx plugins import `host` from `@songloft/lynx-plugin-sdk`. Check capabilities first. Older hosts and browsers without Media Session may lack support.

Send a full snapshot with `setNowPlaying`. Supply `title` and `playing`, plus optional `artist`, `album`, HTTPS `coverUrl`, `duration` and `position`. Times are in seconds and may be fractional. Omit duration for live streams. Artwork and buttons vary by system. The plugin controls playback and reports changes after switching tracks, pausing, resuming or seeking. Requests fail while the main player is playing or another plugin owns the session. Main playback reclaims control. Unsubscribe and clear the session on stop or exit.

```js
async function connectMedia(host, player) {
  if (!(await host.getInfo()).capabilities.includes('plugin.nowPlaying')) return
  const report = () => host.setNowPlaying({
    title: player.title, artist: player.artist, playing: !player.paused,
    duration: Number.isFinite(player.duration) ? player.duration : 0,
    position: player.currentTime,
  })
  await report()
  const off = host.onMediaAction(async event => {
    switch (event.action) {
      case 'play': await player.play(); break
      case 'pause': player.pause(); break
      case 'previous': await player.previous(); break
      case 'next': await player.next(); break
      case 'seek': player.currentTime = event.position; break
    }
    await report()
  })
  return { report, disconnect() { off(); return host.clearNowPlaying() } }
}
```
