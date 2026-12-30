# 插件客户端 SDK

HTML 插件使用 `@songloft/client-sdk` / `window.SongloftPlugin`；原生 Lynx 插件使用 `@songloft/lynx-plugin-sdk` 的 `invokeHost`。两种渲染方式共用 `src/features/jsplugin/domain/plugin-host-dispatch.ts`，对齐 Flutter 的 `PluginHostDispatcher`。

## 接口与行为

| namespace | method | 行为 / 返回值 |
|---|---|---|
| `host` | `getInfo` | 真实客户端版本、`android/ios/harmony/macos/windows/web` 平台和能力列表 |
| `player` | `getState` | 完整歌曲的 snake_case JSON；进度、时长以秒计，音量 0–100 |
| `player` | `setQueue` | 解析 `ids`，跳过不存在歌曲，按 `startIndex` 开始，保留可选 `sourcePlaylistId` |
| `player` | `addToQueue` | 按歌曲 ID 与类型去重追加，不切歌 |
| `player` | `insertToQueue` | 在 `index` 插入 `id`，保留当前播放条目的身份和进度；空队列插入不自动播放 |
| `player` | `removeFromQueue` | 按下标删除，复用播放器现有切歌 / 停止行为 |
| `player` | `reorderQueue` | `oldIndex/newIndex` 使用 Flutter 的移除前插入位置；向后移动时减一，重复歌曲按实际条目保留当前索引 |
| `player` | `clearQueue` | 清空并停止，取消旧的后台补队列 |
| `player` | `play` | 有 `id` 时选择已有条目或追加；无参数恢复播放 |
| `player` | `pause/togglePlay/next/prev` | 复用当前播放器动作 |
| `player` | `seek/setVolume/setPlayMode` | 秒 / 0–100；模式支持 `order/loop/single/random/singlePlay`，未知模式回退 `order` |
| `player` | `playPlaylistById` | 按歌单保存的排序先播 10 首，后台分页补齐；返回总数，空歌单返回 0，加载失败返回 -1 |
| `player` | `getNotificationLyric` | 返回 `{ available, active, line, inTitle }`；只有当前拥有标题的插件能读到自己的歌词行 |
| `player` | `setNotificationLyric` | 传 `{ line, inTitle }`，把歌词写进系统「正在播放」标题，车机蓝牙读到的就是这一行 |
| `player` | `clearNotificationLyric` | 释放标题，恢复宿主当前歌词行或歌名 |
| `favorite` | `refresh` | 带 `songId/isFavorited` 时更新已有收藏缓存，无缓存或无完整参数时重新加载；不重复写服务端 |
| `cookies` | `get` | 原生 Cookie store 的 name→value 映射，含 HttpOnly；Web 明确拒绝，旧原生壳缺方法时明确拒绝 |

`singlePlay` 在自然结束时停止，手动上一曲 / 下一曲仍按队列移动。播放状态首帧、重入与后续推送使用同一序列化函数；音量、时长、来源及等长队列重排也触发推送，单纯进度变化不推送。

收藏增量通知先取消旧查询，避免旧 GET 覆盖新状态；冷缓存先加载完整集合，不能把一首歌的通知当成完整收藏列表。

## Lynx 平台支持

| 平台 | 打开外链 | 全屏播放曲库 MV | EQ | 混响 / 展宽 / 旋转 / 压缩 / 质感 / 环绕 |
|---|---|---|---|---|
| Android | 支持 | 支持 | 系统均衡器 | Media3 PCM；展宽、旋转、环绕需要双声道，压缩/质感支持单声道 |
| iOS | 支持 | 支持 | 文件媒体 | PCM tap 文件媒体；展宽、旋转、环绕需要双声道，压缩/质感支持单声道 |
| HarmonyOS | 支持 | 支持 | 待接入 | 待接入 |
| macOS | 支持 | 支持 | libmpv | libmpv（压缩、质感、环绕用 lavfi） |
| Windows | 支持 | 支持 | libmpv | libmpv（压缩、质感、环绕用 lavfi） |
| Web | 用户点击发起 | 宿主视频页 | Web Audio | Web Audio |

插件以 `host.getInfo().capabilities` 判断当前宿主是否提供接口，再以 `getAudioEffects().supported` 判断当前音频输出可用的预设。投屏期间无可用 EQ，也不能从插件打开宿主全屏视频。混响和展宽只面向本机输出，包含蓝牙音箱。上表对应开发中的源码。Android 模拟器和 Chromium 已走通应用与清除。macOS arm64 的 libmpv 和 Apple 音频处理链已测量 PCM。iOS 安装包与设备、Windows 客户端和蓝牙听音待验收。HarmonyOS 当前尚无宿主音效，见[待办](../project/bugs.md#harmony-plugin-audio-effects)。

## 插件外链和全屏视频

通过 `host.getInfo().capabilities` 检查宿主是否提供对应能力。

| 能力 | WebView SDK | 原生 Lynx SDK |
|---|---|---|
| `plugin.openUrl` | `host.openExternalUrl(url)` | `invokeHost('plugin', 'openUrl', { url })` |
| `player.openVideo` | `player.openVideo({ id })` | `invokeHost('player', 'openVideo', { id })` |

外链只接收绝对 HTTP 或 HTTPS URL。系统接受打开请求后调用成功，浏览器拦截弹窗或系统无法打开时返回错误。浏览器插件应从用户点击发起。视频接收带视频轨的曲库条目 ID。当前条目已加载时保持进度并在暂停时继续播放。切换到另一条目使用宿主的「观看 MV」流程，关闭视频回到发起调用的插件页。宿主先交付受理回执再切换页面。视频页负责显示转码和媒体错误。浏览器系统全屏由视频页内的全屏按钮触发。

WebView 全屏需要提供新版 `common.js` 的服务端，原生 Lynx 插件需用支持新回执的 SDK 重新构建。

## 插件保存文件

Android、iOS 和 HarmonyOS 上的 HTML 与原生 Lynx 插件均可在用户点击后调用 `host.saveFile(url, filename)`，上限为 8 MiB。系统保存对话框允许用户选择位置，例如 Android 的「下载」或 iOS「文件」中的目录。成功返回 `true`，取消返回 `false`，下载或保存失败时抛出错误。

- HTML 插件通过 `host.getInfo().capabilities` 检查 `plugin.saveFile`，并使用提供新版 `common.js` 的服务端。WebView 同源请求沿用页面凭据，跨源请求需允许 CORS。
- 原生 Lynx 插件从 `@songloft/lynx-plugin-sdk` 导入 `host`，通过 `invokeHost('host', 'getInfo')` 查看 `data.capabilities`。可传绝对 HTTP(S) URL、当前插件路径（如 `./api/cover`）或当前服务器的 `/api/v1/...` 路径。宿主为同源 Songloft API 的初始请求提供认证。底层调用为 `invokeHost('plugin', 'saveFile', { url, filename }, 360000)`。

## 插件粘贴剪贴板文本

Android/iOS 的 HTML WebView 在宿主支持时公布 `plugin.readClipboard`。在页面初始化时检测能力，再在点击回调中用 `@songloft/client-sdk` 的 `host.readClipboard()` 请求粘贴。宿主确认后返回文本，取消、权限被拒绝或无文本时返回 `null`。切换到其他页面后，旧请求的文本不会传给新页面。 [使用示例](https://github.com/songloft-org/songloft/blob/main/docs/js-plugin-development-guide.md#从剪贴板粘贴文本)

原生 Lynx 插件从 `@songloft/lynx-plugin-sdk` 导入 `host` 和 `invokeHost`，通过 `await invokeHost('host', 'getInfo')` 检查 `data.capabilities` 是否包含 `plugin.readClipboard`。Android/iOS 上在点按回调中调用 `await host.readClipboard()`，用户确认后返回文字，取消或没有可用文本时返回 `null`。

## 宿主播放栏与播放页面

插件包可在 `static/songloft-ui.json` 中声明宿主播放栏。当前有歌曲时，插件 Tab 和从首页或管理页打开的插件页面会显示宿主播放栏，并为它预留空间。文件缺失或声明值不同的插件沿用原来的布局。

```json
{"ui":{"playerBar":"host"}}
```

通过 `host.getInfo` 的 `capabilities` 检查 `player.playerBar`、`player.openPlayer` 和 `player.openQueue`。活动插件页可调用后两个方法，队列入口独立于播放栏声明。全屏播放器需要当前歌曲，关闭后返回发起操作的插件页面。

- HTML 插件可以通过 `@songloft/client-sdk` 或更新后的 `window.SongloftPlugin.player` 调用 `player.openPlayer()` 和 `player.openQueue()`。
- Lynx 插件可从 `@songloft/lynx-plugin-sdk` 导入 `player`，调用同名方法。通用 `invokeHost` 也可执行这两个操作。使用支持宿主回复确认的 SDK 版本。

## 插件播放音效

检测 `host.getInfo().capabilities` 是否包含 `player.audioEffects`。浏览器禁止启动 AudioContext 时，应用预设会失败。调用参数使用服务端曲库歌曲 ID。等媒体开始播放后再读取当前音频输出的能力。在原生输出初始化期间，部分预设可能尚未显示。

| `player` 方法 | 参数及结果 |
|---|---|
| `getAudioEffects` | 返回 `{ playbackId, supported, applied }`。`playbackId` 只对发起此会话的插件可见，其他情况为 `null`。预设列表位于 `supported.equalizer.presets`、`supported.reverb.presets`、`supported.stereoWidth.presets`、`supported.dynamics.presets`、`supported.texture.presets` 和 `supported.surround.presets`；自定义曲线范围在 `supported.equalizer.bands`，旋转范围在 `supported.rotation`。`applied` 只包含当前生效的插件音效，没有生效项时为 `null`。 |
| `applyAudioEffects` | 传 `{ playbackId, effects }`，一次替换插件音效，返回实际应用且当前能力支持的配置。不支持的效果、预设、字段或参数使整个请求失败。 |
| `clearAudioEffects` | 传 `{ playbackId }`，恢复用户原有音效并继续播放。同一有效会话内可以重复调用。 |

混响选 `room` 或 `hall`，立体声展宽选 `subtle` 或 `wide`，动态压缩选 `light` / `medium` / `heavy`，声音质感选 `vinyl` / `tube` / `tape`，虚拟环绕选 `virtual51` / `cinema`。这些效果可以放在同一个 `effects` 对象中。自定义 EQ 用 `equalizer: { bands: number[] }`，固定 10 段，每段 `-12…12` dB，顺序为 31/62/125/250/500/1k/2k/4k/8k/16k Hz。声像旋转用 `rotation: { rateHz, depth }`，范围 `0.05…2` Hz 与 `0…1`；只接受这两个字段。每次成功调用替换整组插件音效，失败保留上一组配置。按 `supported` 展示选项。切换到不兼容媒体时暂时跳过该音效，回到兼容媒体后恢复。

调用包含混响、展宽、压缩、质感或环绕时，宿主会根据当前生效的 EQ 留出输出余量，音量可能降低。显式传入 EQ 配置时以该配置计算；只传其他效果时保留用户 EQ 并以它计算。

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

插件通过 `play(id)`、`setQueue` 或 `playPlaylistById` 发起播放会话。同一会话内切歌、暂停、离开插件页或后台播放时保留音效。宿主另行播放、停止、队列结束、切换投屏或账号、禁用该插件或手动调宿主 EQ 时，临时音效会清除。修改请求需要当前有效的 `playbackId` 和处于活动状态的插件页面。临时音效不会保存到用户设置。

**纯音效插件（不自带播放器）**：插件无需自己发起播放。当用户已经在本地播放一首歌、且插件页面处于活动状态时，`getAudioEffects` 会临时"借用"当前播放会话，返回一个新的 `playbackId`；插件用它调用 `applyAudioEffects` / `clearAudioEffects` 即可作用于用户正在听的歌。借用只在插件没有自有播放会话时发生，音效仅归调用插件所有（其他插件拿不到该 `playbackId`），宿主切歌时音效保留，宿主重新播放、停止或退出时自动清除。这样音效插件可以去掉"选歌单→播放"入口，只保留音效开关；不依赖调用插件的 SDK 升级，复用同一组方法与 `playbackId`。

首次借用需要宿主处于播放状态。暂停会保留已经借到的会话，队列播放结束会清除会话。

WebView 使用 `@songloft/client-sdk` 的 `player`，也可以使用 `window.SongloftPlugin.player`。两个 SDK 都提供上述效果的类型定义；实际可用项由宿主按当前输出报告。Lynx 原生插件能通过 `invokeHost('player', 'getAudioEffects')` 等方法调用，检查返回的 `ok`、`data` 和 `error`。

Android 14 模拟器和 WebView 113 的调试包验证了插件启动播放、应用 EQ、切歌保留、清除后继续播放以及宿主 EQ 接管。AudioFlinger 在同一输出会话中报告均衡器依次关闭、启用、关闭。

外链和全屏接口在 Android 14 模拟器和 Chromium 中验证。Android 打开系统浏览器，从 12 秒处切入全屏并返回原插件，播放继续。Chromium 验证了插件点击打开浏览器标签页、应用与清除 EQ、打开曲库 MV 和返回插件页。桌面宿主测试覆盖了插件临时预设及恢复用户设置。

## 插件车载蓝牙歌词

`host.getInfo().capabilities` 含 `player.notificationLyric` 时可用。Android、iOS 和 HarmonyOS 需要支持两种通知歌词布局的原生壳。宿主本来就会把当前歌词写进系统「正在播放」信息；这个接口让插件临时接管那一行，用来做独立的车载蓝牙歌词开关或自己的歌词源。

| `player` 方法 | 参数及结果 |
|---|---|
| `getNotificationLyric` | 无参数，返回 `{ available, active, line, inTitle }`。`active` 表示当前活动页面是否拥有标题。`line` 可为 `null`，表示当前没有插件歌词。 |
| `setNotificationLyric` | 传 `{ line, inTitle }`。`line` 为字符串或 `null`（空串等同 `null`），`inTitle` 默认 `true`。返回已提交给原生媒体会话的 `{ line, inTitle }`。 |
| `clearNotificationLyric` | 无参数，返回 `{ cleared: true/false }`；释放标题，恢复宿主当前歌词行或歌名。 |

标题同一时刻只归一个活动插件页面所有，其他页面的写入会被拒绝。离开插件页、禁用或删除插件、切歌、停止播放或切换投屏时，宿主自动释放标题。再次进入插件页或切歌后可重新申请接管。接管期间，手机端继续滚动宿主歌词。

蓝牙协议本身没有歌词字段。这里复用的是平时传歌名的标题字段，所以车机一次只显示一句；是否横向滚动由车机决定。车机若只在切歌时读取一次标题，播放中更新不会显示。

```ts
const info = await host.getInfo()
if (!info.capabilities.includes('player.notificationLyric')) return

await player.setNotificationLyric({ line: '当前歌词', inTitle: true })
// ...插件自行按进度更新 line...
await player.clearNotificationLyric()
```

## 传输和平台

- Web HTML 插件使用 iframe `postMessage`；原生 WebView URL 携带 `songloft_host=lynx`，公共 `common.js` 选择 Android `LynxWebViewBridge`、iOS `webkit.messageHandlers.nativeApp` 或 HarmonyOS `LynxJSBridge`。外部浏览器 URL 不携带该参数。
- 原生请求经 `bindmessage` 到分发器，`eval` 派发 `MessageEvent` 返回对应的 `songloft-host-reply`。组件卸载或 URL 切换后丢弃旧回执；文档重载后的未知请求 ID 由 SDK 忽略。加载完成事件不取消启动期间的请求。公共资源仍保留 Flutter `callHandler` 与 iframe 传输。
- Lynx frame 保持 `SongloftPluginBridge` 的现有 RPC；WebView 和 frame 共用同一歌曲解析、分发与状态推送语义。
- Cookie 读取通过 `SongloftPlatform.getCookies(origin, callback)`，回调为 `(error, cookiesJson)`；Android/iOS 切到主线程，HarmonyOS 使用 ArkWeb store。无 Cookie 返回 `{}`，不读取 `document.cookie`。
- 原生 HTML 插件需要包含该传输的服务器 `common.js`；Cookie 读取还需要包含新方法的原生壳。只热更新 JS 不能给旧壳增加原生方法。

接口来源是仓库中的 Flutter 分发器和工具链 SDK；XElement 接线依据 [Lynx 官方 WebView 文档](https://lynxjs.org/api/elements/built-in/webview.html) 及 [4.0.1 源码](https://github.com/lynx-family/lynx/tree/4.0.1/platform)。

## 验证

### 后续渲染环境对照（2026-10-20）

保持同一 APK、SDK 与官方插件不变，Android 34 / Emulator 35.6.11 改用 Xvfb + Mesa llvmpipe：开启“减少透明度”时 19 项功能断言再次通过，但原生导航图标仍出现过缺失；默认效果运行无响应，未完成验收。测试首次在音频异步准备完成前立即断言失败，诊断快照已显示队列与播放恢复；改为最多 5 秒等待实际播放/分页完成后重跑通过，没有放宽结果断言。

页面临时诊断中，普通文字和 SVG 图形可见，而按钮部分符号消失；调整文字渲染并停止 WebGL 后符号恢复。这不是严格的单变量因果证明，不据此添加生产样式补丁。新建 Android 35 / 16 KB 镜像在尚未安装客户端时，Emulator 37.2.12 的 OpenGL 路径即退出 139；Vulkan 对照退出 137，内核确认 qemu 被 OOM 杀死。因此存在独立于客户端的环境失败，但插件缺字仍未定位。

证据 `/tmp/songloft-sdk-e2e/rendering-validation.json`；Mesa 结果/截图在 `mesa/`，临时页面探针在 `glyph/`。本轮未新增业务修改，没有完成新的视觉验收；仍需稳定设备验证默认效果和持续显示。测试临时 Xvfb 进程和系统链接已清理，未修改第三方插件文件。

### 最新：Android 图标补修（2026-10-20）

原生 SVG 图标缺失已定位到 `servalsvg:0.1.1` 未包含 x86_64 库，logcat 报 `libserval_svg.so` 加载失败。升级为官方 Maven `0.2.4` 后，APK 四种 ABI 都有该库，x86_64 实际日志确认加载成功；主页、导航及插件标题栏图标恢复。检查了 XElement 4.0 实际调用的 Java 方法兼容性，`assembleDebug` 通过。

同一 SDK 实现、未修改的官方「正在播放」1.0.31，在 Android 34 / Emulator 35.6.11 / WebView 113 环境再次通过 19 项断言，无 WebView JS 异常。刷新后截图 `official-now-playing-android.png` 的插件文字图标正常，但随后静置截图 `official-now-playing-android-settled.png` 再现缺字；宿主 SVG 仍正常，不能认定二者同因或视觉全部通过。证据和源码/产物指纹见 `/tmp/songloft-sdk-e2e/svg/validation.json`。

仍有条件：成功运行开启“减少透明度”。关闭后已确认策略为 `blur/androidGlass=true`，模拟器宿主再次以 139 退出，不能将 SVG 修复描述成默认玻璃效果修复。iOS/HarmonyOS 编译、真机、长后台仍为 Not run；其余三种 ABI 仅检查 APK 库存在，未做运行验收。生产 JS/资源已恢复，测试 APK 保留测试桥；未提交、推送或发布。下方保留历史快照。

共享回归：`plugin-host-dispatch.test.ts`、`favorites-non-react.test.ts`、`plugin-cookies.test.ts`、两种插件页面测试与 `native-module-contract.test.ts`。父仓库 `node --test scripts/tests/plugin-client-bridge.test.mjs` 执行真实 `common.js` 的三端传输、Flutter/iframe 兼容、回执、超时和状态订阅。

共享 JS、受控宿主回调和浏览器回归不替代 iOS/HarmonyOS 编译或三端真实 Cookie store 验收；本批实际结果与未跑项见 [开发进度](../project/progress.md)。

### 2026-10-20 本批结果

- 验证对象：`songloft-org/songloft-player-lynx@e41987c5b6f3f4a0315e0e54914207c45868a458` + 本次未提交工作树；父仓库基线 `32ca05ccab18a68133ab1ccb776460610c835726`。Linux amd64、Node 22.17.1、pnpm 11.15.1、Go 1.26.0；源码 SHA-256 清单和日志位于 `/tmp/songloft-sdk-e2e/validation.json`。
- 通过：`pnpm exec tsc -b`、`pnpm test --maxWorkers=2`（336 文件 / 3610 项）、`pnpm run build`（Lynx + Web）、`pnpm run build:web`、`pnpm run test:release`（87 项）、`android/./gradlew --no-daemon assembleDebug`。父仓库公共脚本 9 项与 `go test ./internal/jsplugin` 通过，格式差异与源码编码检查通过。首轮并行运行的构建退出 137、测试有超时；上述为限制并发后的最终结果。
- 反向验证：隔离旧分发器和播放器后新增 7 项失败；旧 `common.js` 的 3 个原生入口不可用，整组 5 项失败、Flutter/iframe 2 项保留通过。
- 官方插件：按[官方源](https://raw.githubusercontent.com/songloft-org/songloft-plugin-registry/main/registry.json)的[原始清单](https://raw.githubusercontent.com/charce526/songloft-now-playing/main/plugin.json)安装「正在播放」1.0.31，作者 charce526。发布 ZIP SHA-256 为 `e46fd19d0fe0351b41bd93c4b0944babbe439f1c8ff05969e096b693eb67821a`；未修改插件代码。
- 实际 Docker Chrome 中通过界面登录、播放合成测试歌单、打开该插件；16 项断言覆盖真实音频时间推进、卡片暂停/恢复、前后切歌、模式循环、音量滑块 55、后端收藏持久化及单独的 `favorite.refresh` SDK 调用、队列操作、分页补齐和 Web Cookie 拒绝。该版本插件自身的收藏按钮直接写 API，未调用 `favorite.refresh`；SDK 的增量刷新另行验证。页面错误为空；1440×1000 与 390×844 截图分别为 `/tmp/songloft-sdk-e2e/official-now-playing-playing.png`、`official-now-playing-mobile.png`，完整结果 `plugin-check-final.json`。
- Not run：iOS / HarmonyOS 编译、三端原生设备 / Cookie store、原生插件长后台。开发机无连接的 Android 设备和 Apple 工具链。未提交、推送、更新父 gitlink 或发布。

### 同日审核补修

审核发现并修复三处问题：原生加载完成事件误取消启动期间尚未完成的 SDK 回执；回执 `eval` 同步抛错导致未处理 Promise 拒绝；HarmonyOS 用普通对象保存 Cookie，丢失 `__proto__` 名称。前两项补页面时序/销毁回归，第三项改用 Map 并执行真实 ArkTS 方法的受控 store 测试。加载时序和 Cookie 新断言在补修前均失败。

补修后相关 22 文件 / 575 项测试通过，日志 `/tmp/songloft-sdk-review-tests.log`；类型与双产物构建另见 `/tmp/songloft-sdk-review-build.log`。本轮改动限原生路径，前述 Web 截图属于上一验证快照；原生设备、iOS/HarmonyOS 编译仍为 Not run，JS 转译测试不能替代 HAP 编译。

### 审核后完整复验

- 同一客户端基线加当前未提交实现，全量 336 文件 / 3611 项、类型、生产双产物和 87 项发布检查通过；父仓库公共脚本 9 项通过。日志前缀 `/tmp/songloft-sdk-continued-`；验证指纹和具体命令见 `/tmp/songloft-sdk-e2e/continued-validation.json`。
- 使用当前服务器公共资源和审核后 Web 产物，官方「正在播放」1.0.31 再次通过 16 项真实浏览器断言，页面错误为空。结果 `plugin-check-current.json`；新截图 `official-now-playing-current-playing.png`、`official-now-playing-current-mobile.png`，均在 `/tmp/songloft-sdk-e2e/`。
- Android 测试 JS 已重新复制进 APK，`assembleDebug` 和安装通过。原生验收尝试受环境阻塞：独立 Android 34 x86_64 模拟器首次被宿主 OOM 终止；串行重试的两个软件渲染后端出现宿主 `RenderThread` 段错误，禁用 GPU 后仍在启动应用后退出。未进入插件交互，不声称原生 SDK/Cookie 已通过。证据 `/tmp/songloft-sdk-emulator*.log`、`/tmp/songloft-sdk-native-{bundle,assemble}.log`。
- iOS/HarmonyOS 编译、真实设备 Cookie store 和长后台仍为 Not run。没有提交、推送或发布；测试后恢复不含测试桥的生产 bundle。

### Android 原生补验（有条件通过）

使用同一 Debug APK，在官方 Emulator 35.6.11 / Android 34 x86_64 / WebView 113.0.5672.136 上开启应用“减少透明度”，官方「正在播放」1.0.31 的 19 项原生断言通过：宿主身份、真实音频时间、前后切歌、卡片暂停/恢复、模式、音量、收藏后端持久化与刷新、队列编辑/清空/分页、读取真实 HttpOnly Cookie，以及 `DOMContentLoaded` 发出的 SDK 请求在重载后获得回执。WebView JS 异常为零。

证据在 `/tmp/songloft-sdk-e2e/android-sdk-final.json`、`android-sdk-environment.json`、`native-validation.json` 和 `official-now-playing-android.png`。自动点击先前因软件 WebGL 中卡片尚未移动到中央而选中旧卡片；等待动画后通过，没有修改第三方插件或业务实现。原生测试 APK 与此前构建记录的 SHA-256 对齐。

边界：37.2.12 的多种渲染模式、35.6.11 的默认效果和独立 `/dev/shm` 均曾退出，不能只归因于版本或共享内存。“减少透明度”条件下本轮稳定完成；默认玻璃效果未验收。截图仍有部分控制符号未绘制，DOM 中字符/颜色/尺寸存在，原因未确认，不能宣称原生视觉完全正常。iOS/HarmonyOS 编译、真机、长后台仍为 Not run。没有提交、推送或发布。

## 系统媒体控制

Lynx 客户端的 HTML 和 Lynx 插件可以通过 `plugin.nowPlaying` 接入系统媒体控制。HTML 插件使用 `SongloftPlugin.host` 或 `@songloft/client-sdk`，Lynx 插件从 `@songloft/lynx-plugin-sdk` 导入 `host`。先检查能力，旧宿主或缺少 Media Session 的浏览器可能无法使用。

`setNowPlaying` 上报完整状态。必填 `title` 和 `playing`，可选 `artist`、`album`、HTTPS `coverUrl`、`duration` 和 `position`。时间单位为秒，可用小数。直播可省略时长。封面和可用按键取决于系统。插件负责播放，在切歌、暂停、恢复和跳转后重新上报。主播放器播放中或另一插件占用时请求会失败。主播放器开始播放时收回控制。停止或退出时取消订阅并清除会话。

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
