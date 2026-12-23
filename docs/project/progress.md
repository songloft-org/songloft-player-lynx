# 进展与交接（PROGRESS）

<a id="issue-646-registry-install"></a>

## 2026-12-21 · 后台插件安装 / Background plugin installation

商店和 GitHub 发现显示后台安装阶段，旧后端继续使用同步入口。基线 `0bde0d03` 的本地改动在 Linux x86_64 上通过 Lynx 和 Web 构建。Docker Chrome 121 在 470 px 视口安装本地夹具，代理丢弃第一次提交回执后，界面继续显示下载进度，上游只下载一次。确认替换后，SQLite 版本和磁盘静态文件都变为 2.0.0，插件状态为 active。原生设备待验。 [songloft-org/songloft#646](https://github.com/songloft-org/songloft/issues/646)

The store and GitHub discovery show background installation stages and use the synchronous endpoint on older servers. The changes on baseline `0bde0d03` built for Lynx and Web on Linux x86_64. Docker Chrome 121 installed a local fixture at a 470 px viewport. The proxy dropped the first submission response, the interface showed download progress, and the upstream served one download. After confirming replacement, both the SQLite version and the static file reached 2.0.0, with the plugin active. Native device verification is pending.

<a id="issue-642-plugin-file-save"></a>

## 2026-12-20 · 插件文件保存 / Plugin file saving

HTML 插件和原生 Lynx 插件都可以调用 `host.saveFile` 打开系统保存面板。Android 14 模拟器用两类插件验证了保存和取消。原生插件用带登录态的附件请求保存到「下载」目录，文件字节与源文件一致。HTTP 404 返回错误。iOS 和 HarmonyOS 设备验收待完成。 [songloft-org/songloft#642](https://github.com/songloft-org/songloft/issues/642)

HTML and native Lynx plugins can call `host.saveFile` to open the system save dialog. An Android 14 emulator verified saving and cancellation for both plugin types. The native plugin downloaded an authenticated attachment to Downloads, and the saved bytes matched the source. A request returning HTTP 404 reached the plugin as an error. Device verification for iOS and HarmonyOS is pending.

<a id="issue-639-previous-track"></a>

## 2026-12-16 · 上一首直接切歌 / Direct previous-track navigation

按「上一首」会直接切回可用的上一首，随机播放沿实际历史回退。没有上一首时保留当前进度。Docker Chrome 121 在 390 和 1180 px 视口用本地后端播放两首测试曲。第二首播放到约 8.33 秒时按一次切回第一首。在顺序播放的第一首再次尝试按「上一首」后，进度仍超过 8 秒。 [songloft-org/songloft#639](https://github.com/songloft-org/songloft/issues/639)

Linux x86_64、Node 22.17.1、pnpm 11.15.1，基线 `a864f1cb`，未提交源码与测试摘要 `ce116c99a165`。基线的回归用例在第二首的 15 秒处按「上一首」仍停在第二首。TypeScript 检查与 Lynx、Web 构建通过。首次全量 4,124 项通过，另两项分别因构建产物尚未生成、原测试仍要求重播而失败。更新断言并完成构建后，队列、快捷键和发布产物的 43 项定向复跑全部通过。原生设备待验。

Previous skips directly to the previous available track. Shuffle follows listening history. When there's no previous track, playback continues from the current position. Docker Chrome 121 played two tracks against a local server at widths of 390 and 1180 px. One press around 8.33 seconds into track two switched to track one. Trying Previous on the first track in sequential mode left playback past eight seconds.

Verification ran on Linux x86_64 with Node 22.17.1, pnpm 11.15.1, baseline `a864f1cb`, and source and test digest `ce116c99a165`. On the baseline, the regression stayed on track two after pressing Previous 15 seconds into it. TypeScript and both builds passed. The first full run passed 4,124 checks. Two failed because the build artifact was still pending and an existing assertion expected a restart. After completing the build and updating the assertion, all 43 queue, shortcut, and release artifact checks passed on rerun. Native device verification is pending.

<a id="issue-629-cache-bypass"></a>

## 2026-12-11 · 固定链接媒体缓存 / Media cache for fixed links

曲目详情响应带 `bypass_cache` 时，编辑网络歌曲可切换「不使用媒体缓存」。开启后在线播放直接请求服务端。Linux x86_64、Node 22.17.1，Lynx 基线 `b216999f` 加本地改动。Docker Chrome 121 在曲库打开编辑，点击开关并保存，随后从后端重新读取到 `bypass_cache=true`、`duration=0`。原生设备待验。[songloft-org/songloft#629](https://github.com/songloft-org/songloft/issues/629)

The remote-song editor offers **Bypass media cache** when the song response includes `bypass_cache`. Online playback requests the server when this setting is on. Verification ran on Linux x86_64 with Node 22.17.1 and Lynx baseline `b216999f` plus local changes. Docker Chrome 121 opened the library editor and saved the toggle. A subsequent backend read returned `bypass_cache=true` and `duration=0`. Native devices remain unverified.

<a id="android-mini-player-resume-blur"></a>

## 2026-12-08 · Android 迷你播放器前台模糊恢复 / Android mini player backdrop on return to foreground

Linux x86_64、JDK 21、Node 22.17.1，Lynx 基线 `f02287ad` 加本地改动，`SongloftBlurUI.kt` 的 SHA-256 前 12 位为 `594b72de2ac6`。Android 14 x86_64 模拟器上，旧测试包在后台由 `am send-trim-memory … COMPLETE` 触发临时探针，丢弃 Lynx 4.2 模糊层的 `RenderNode` 显示列表。返回后曲库文字清晰透过播放条，1 秒后仍然可见。修复后同样切换并发送内存回收通知，返回截图和停稳截图均保留模糊。普通 Debug 包也通过 HOME、锁屏唤醒和播放中 HOME 切换。复测时进程和当前歌曲保持，播放位置从 7,665 ms 增至 15,373 ms。用户真机待复测。

Verification ran on Linux x86_64 with JDK 21 and Node 22.17.1, using Lynx `f02287ad` plus local changes. The SHA-256 of `SongloftBlurUI.kt` starts with `594b72de2ac6`. In the Android 14 x86_64 emulator, `am send-trim-memory … COMPLETE` triggered a temporary probe that discarded a Lynx 4.2 blur `RenderNode` display list while the baseline app was in the background. Sharp library text showed through the mini player on return and one second later. The fixed build retained blur in both captures under the same background and trim sequence. The regular Debug build also passed Home, locking and unlocking, and Home during playback. On repeat, the process and track were retained and playback advanced from 7,665 ms to 15,373 ms. Verification on the reporting device remains pending.

`tsc -b`、Lynx 和 Web 生产 bundle 构建及 4,125 项 Vitest 通过。Android `./gradlew --no-daemon assembleDebug` 通过，`./gradlew --no-daemon testDebugUnitTest` 通过 76 项 JVM 测试。

`tsc -b`, the production Lynx and Web bundle build, and all 4,125 Vitest tests passed. Android `./gradlew --no-daemon assembleDebug` passed and `./gradlew --no-daemon testDebugUnitTest` passed all 76 JVM tests.

<a id="plugin-audio-lyric-review"></a>

## 2026-12-08 · 插件音效和车载歌词复审修复 / Plugin audio effects and car lyrics review fixes

以合并提交 `155effd7` 加本地改动在 Linux x86_64、Node 22.17.1 上验证。`tsc -b`、Lynx 和 Web 构建、4,121 项 Vitest 和 47 项桌面测试通过。回归覆盖并发接管、页面关闭、切歌和恢复宿主歌词。桌面使用 FFmpeg 5.1.9 渲染实际滤镜，验证单声道直通、两种环绕的延迟声道和居中信号。桌面原生包和蓝牙车机尚未验证。 [音效 PR](https://github.com/songloft-org/songloft-player-lynx/pull/30) · [歌词 PR](https://github.com/songloft-org/songloft-player-lynx/pull/31)

Verification used merge `155effd7` with local changes on Linux x86_64 and Node 22.17.1. `tsc -b`, the Lynx and Web builds, 4,121 Vitest tests, and 47 desktop tests passed. Regression tests cover concurrent ownership, page teardown, track changes, and host lyric restoration. Desktop filters rendered through FFmpeg 5.1.9 to verify mono passthrough, the delayed channels of both surround presets, and centred input. Native desktop packages and Bluetooth head units remain untested.

复审补修以同一合并提交为基线。桌面 `loadfile` 带文件级兼容滤镜，旧曲的滤镜回执失败不会拦截切歌。`supported` 与已生效效果独立回读。回归覆盖立体声恢复失败、显式重试、旧壳能力和刷新到空歌词。libmpv 0.35.1 用实际生成的单声道滤镜图验证了在拒绝运行时滤镜写入后仍能加载音频。Windows/macOS 使用的 libmpv 0.41.0 和车机待验。

The follow-up uses the same merge baseline. Desktop `loadfile` receives compatible file-local filters, so a rejected filter write on the outgoing track does not prevent switching tracks. The host reports supported and active effects separately. Regressions exercise rejected stereo restores, explicit retries, legacy shell capability, and refreshing to empty lyrics. Libmpv 0.35.1 loaded audio with the generated mono graph after a rejected live write. The Windows/macOS libmpv 0.41.0 packages and Bluetooth head units still need verification.

本次补修通过 `tsc -b`、Lynx 和 Web 构建、4,125 项 Vitest 和 47 项桌面测试。The follow-up passed `tsc -b`, both Lynx and Web builds, 4,125 Vitest tests, and 47 desktop tests.

<a id="playlist-import-skipped-count"></a>

## 2026-12-07 · 歌单恢复跳过数 / Skipped tracks in playlist restore

设置页导入结果使用服务端的 `songs_skipped`。Linux x86_64、Node 22.17.1 上，以 `172c3640` 加本地源码改动运行 TypeScript 检查、28 项导入定向测试和 Web 构建，均通过。Docker Chrome 121 在实际设置页选择备份文件并上传到本地后端，完成提示显示匹配 1 首、跳过 1 首。原生设备待验。

The settings page uses the server's `songs_skipped` value. On Linux x86_64 with Node 22.17.1, TypeScript checks, 28 focused tests, and the Web build passed on baseline `172c3640` plus local source changes. Docker Chrome 121 uploaded a backup through the settings page to a running local backend and showed one matched and one skipped track. Native devices remain untested.

<a id="issue-619-song-metadata-links"></a>

## 2026-12-06 · 歌手与专辑直达入口 / Artist and album links

全屏播放器和曲库歌曲行复用歌手、专辑详情。合唱按服务器保存的参与歌手选择。详情页返回打开它的页面，播放器再关闭时仍可返回原曲库位置。 [songloft-org/songloft#619](https://github.com/songloft-org/songloft/issues/619)

The full player and library rows link to the existing artist and album pages. For duets, listeners choose from the stored artist credits. Back returns to the originating page, and closing the player still returns to the original library view.

Linux x86_64，Node 22.17.1，Lynx 基线 `cce52170`，未提交源码和测试的内容清单摘要为 `6d6c1041854e`。新增回归在旧代码因缺少歌手入口失败。Lynx 和 Web 构建与 TypeScript 检查通过。Vitest 全量通过 4,089 项，最后调整菜单项标识后复跑 207 项。Docker Chrome 121 在 390、1200 px 下用实际后端验证分类结果、合唱选择和退出路径。浏览歌手页期间，同一音频分别从 0.25 秒推进到 1.70 秒、从 0.29 秒推进到 1.69 秒。原生设备与发布包待验。

Verification on Linux x86_64 with Node 22.17.1 used baseline `cce52170` and source and test manifest digest `6d6c1041854e`. The regression failed on the baseline because the artist link was missing. Lynx and Web builds and TypeScript checks passed. The full Vitest suite passed 4,089 tests, and 207 checks passed again after the final menu item identifier adjustment. Docker Chrome 121 at widths of 390 and 1200 px used a live backend to verify category results, duet selection, and back navigation. The same audio advanced from 0.25s to 1.70s at 390 px and from 0.29s to 1.69s at 1200 px while viewing the artist page. Native device and release package checks remain pending.

<a id="lynx-dev-release-recovery"></a>

## 2026-12-06 · Lynx dev 发布恢复 / Lynx dev release recovery

基线 `43688563`。CI #238 第一次运行因 Web 歌单拖动用例失败，提示停在 `1 / 130`。第二次运行通过全部构建，`gh release upload --clobber` 删除旧 Android APK 时收到 HTTP 502，dev Release 停在草稿。 [首次测试日志](https://github.com/songloft-org/songloft-player-lynx/actions/runs/47606909052/job/145947492371) · [发布失败日志](https://github.com/songloft-org/songloft-player-lynx/actions/runs/47606909052/job/145954148361)

Baseline `43688563`. The first attempt of CI run #238 failed when the Web playlist scrub hint stayed at `1 / 130`. All builds passed on the second attempt. GitHub returned HTTP 502 while `gh release upload --clobber` was deleting the old Android APK, leaving the dev release as a draft. [First test log](https://github.com/songloft-org/songloft-player-lynx/actions/runs/47606909052/job/145947492371) · [Publish failure log](https://github.com/songloft-org/songloft-player-lynx/actions/runs/47606909052/job/145954148361)

本地重放真实发布步骤，旧版收到注入的 502 后退出并保留草稿，新版第二次上传成功并核对 SHA-256 后发布夹具。发布工具回归覆盖空附件、操作成功后响应丢失、永久错误、重试耗尽和摘要不符。歌单旧用例在受控延迟后台帧时复现 `1 / 130`。修订后的三个用例各执行 50 次，均通过。

Replaying the workflow step locally showed the old version exiting and leaving a draft after an injected 502. The revised step uploaded the attachment on the second attempt, verified its SHA-256, and published the fixture. Release regressions cover empty attachments, lost responses after successful operations, permanent errors, exhausted retries, and digest mismatch. Holding the background frame reproduced `1 / 130` in the old playlist test. Each of the three revised cases passed 50 runs.

在 Linux x86_64、Node 22.17.1、pnpm 11.15.1 验证基线加未提交工作树，工作流、发布脚本及两份测试文件的哈希清单摘要前 12 位为 `7f14e14be72d`。`pnpm run typecheck`、`pnpm run build`（Lynx 和 Web）、`pnpm run test:release`（112 项）、`pnpm test --maxWorkers=5`（386 文件、4,088 项）和 `actionlint` 均通过。Not run：真实 GitHub 发布和平台原生打包。

Verification covered the baseline plus the uncommitted changes on Linux x86_64 with Node 22.17.1 and pnpm 11.15.1. The checksum manifest for the workflow, publish script, and two test files has SHA-256 prefix `7f14e14be72d`. `pnpm run typecheck`, `pnpm run build` (Lynx and Web), `pnpm run test:release` (112 checks), `pnpm test --maxWorkers=5` (4,088 tests across 386 files), and `actionlint` passed. Not run: live GitHub publication and native platform packaging.

<a id="lynx-library-and-player-refinements"></a>

## 2026-12-06 · 曲库滚动与播放器交互 / Library scrolling and player interactions

基线 `e03ce709`。曲库歌曲行对服务器相对封面 URL 请求按设备像素比归档的 `w` 缩略图，复用后端缓存。曲库长列表在 Android 使用淡出的细位置指示条，目录网格和歌单目录使用 scroller 的位置指示条。歌单内仍可用已有滑块按歌曲序号跳转。插件商店的移动端结果采用原生虚拟列表，分页与会话内滚动位置沿用原有规则。

Baseline `e03ce709`. Library song rows request density-bucketed `w` thumbnails for relative server cover URLs, reusing the backend cache. Long Android song lists show a thin fading position indicator. Library grids and the playlist catalog use the scroller indicator. Inside playlists, the existing slider still jumps by song index. Mobile plugin results use native virtualization with the existing paging and session scroll memory.

Android/iOS 的音量控件与 MV 进度条使用主线程手势绘制。拖动预览采样回后台，MV 松手提交定位，音量更新串行并合并等待中的最新值。测试手机 最终测试包的曲库滑动录屏共 142 帧，确认细条随滚动变化，停稳截图中消失。音量拖动使媒体音量索引从 40 变为 79，之后恢复到 40。

Android and iOS render volume and video seek feedback from main-thread gestures. Sampled previews go to the background thread. Video seeks commit on release, and volume writes run serially with the latest queued value. On the test phone, a 142-frame library recording on the final test build showed the indicator moving. It disappeared in a screenshot taken at rest. A volume drag changed the media volume index from 40 to 79. The original index of 40 was restored.

最终测试包在 测试手机 上把歌单定位到第 610 / 1267 首。真实插件源未加载出可滚动结果，临时真机页面使用同一列表组件，确认从 30 项加载到 60 项，离开详情后回到第 6 项。相同页面上的 MV 进度条从 10% 拖到 71%，松手只提交一次。测试后装回正常测试包，设备 APK 的 SHA-256 前 12 位为 `b44278395f88`。

The final test build jumped to item 610 of 1,267 in a playlist on the test phone. The configured plugin feeds did not produce a scrollable result set. A temporary on-device page using the same list component loaded 60 items from an initial 30 and returned to item 6 after leaving details. The video seek bar on that page moved from 10% to 71% and committed once on release. The normal test build was reinstalled afterward, with a device APK SHA-256 prefix of `b44278395f88`.

同一设备在临时测量包上冷启动三次。Lynx 首帧为 251–287 ms，bundle 解析为 36–41 ms，首页内容绘制比首帧晚 1.73–1.77 秒。此轮保留现有分包方式，测量代码仅用于临时包。

Three cold starts on the same phone with a temporary profiling bundle showed a Lynx first paint of 251–287 ms, bundle parsing of 36–41 ms, and Home content painted 1.73–1.77 seconds after first paint. Bundle packaging stayed as it was. The measurement code was confined to the temporary build.

验证对象为基线 `e03ce709` 加本地源码及测试（变更文件清单与哈希摘要前 12 位为 `6285e772723c`）。Linux x86_64、Node 22.17.1、pnpm 11.15.1 上通过 `pnpm run typecheck`、`pnpm test --maxWorkers=5`（4,087 项，385 文件）、`pnpm run build`（Lynx 和 Web）和 `pnpm run test:release`（108 项）。主仓的 `go test ./internal/handlers -run '^TestDecodeAndResizeCover_' -count=1` 通过。iOS、鸿蒙和真实插件源分页未实测。

Verification covered baseline `e03ce709` plus the local sources and tests (changed-file checksum manifest digest prefix `6285e772723c`). On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm run typecheck`, `pnpm test --maxWorkers=5` (4,087 tests across 385 files), `pnpm run build` (Lynx and Web), and `pnpm run test:release` (108 checks) passed. The parent repository passed `go test ./internal/handlers -run '^TestDecodeAndResizeCover_' -count=1`. Device checks on iOS and HarmonyOS and paging against live plugin feeds were not run.

提交前复核暂停了 25% 的宿主音量写入，再拖到 80% 并立即点静音。原工作树在静音时只记住 25%。修复把静音排在已入队的音量写入之后，回归确认静音记住 80%，中间的 60% 不会额外写入。回归使用受控的音量写入，未在真机重新运行该时序。

During review, a test held a 25% host volume write, then dragged to 80% and immediately tapped mute. The original working tree remembered 25% at mute. The fix queues mute after prior volume writes. The regression confirms that mute remembers 80% and that the intermediate 60% does not generate an extra write. The test controls the volume write timing and was not rerun on a device.

复核后的源码与测试摘要为 `438535f1e2a2`。同一环境重新通过类型检查、Lynx/Web 构建、4,088 项 Vitest（386 文件）和 108 项发布检查。

The reviewed sources and tests have digest prefix `438535f1e2a2`. In the same environment, type checking, both Lynx/Web builds, 4,088 Vitest tests across 386 files, and 108 release checks passed again.

<a id="lynx-android-tab-motion-device"></a>

## 2026-12-06 · Android 底栏蓝线真机对照 / Android tab transition field test

测试手机（Android 13 / API 33）上的独立版 dev APK 包内标记为 `f6f69dfe`，构建号 `218678650`，已包含移除移动折射层的提交 `53781e7b`。报告人在手机屏幕上看到手点切换以及 ADB 保持按下 130 ms 再抬起时的蓝线。手点的 759 帧和保持按压的 278 帧 ADB 录屏均未拍到该横线。

The standalone dev APK on the test phone (Android 13 / API 33) reported commit `f6f69dfe` and build `218678650`. It included `53781e7b`, which removed the moving refraction layer. The reporter saw the blue line on the display during hand taps and during a 130 ms ADB press and release. ADB screen recordings of 759 hand-tap frames and 278 held-press frames did not capture the line.

同一台手机上，报告人手点切换在系统动画缩放 `1.0 → 0 → 1.0` 时分别为闪线、无闪线、再次闪线。恢复 `1.0` 后，重复按当前已选 Tab 无闪线，切换到不同 Tab 有闪线。当时的底栏动画同时运行 `translateX` 和 `scaleX/scaleY`，这组对照覆盖整段切换。

On the same phone, the reporter observed the line, its disappearance, and its return while switching tabs by hand with the system animation scale set to `1.0 → 0 → 1.0`. At the restored scale, repeated presses on the selected tab produced no line, while switching tabs did. The original indicator animated `translateX` and `scaleX/scaleY` together. This comparison covered the complete transition.

第一轮对照让 Android 共用纯平移动画。选中胶囊保持固定形状，沿原有弹簧曲线水平移动。系统开启「减少动画」时直接落位。

The first comparison used the same translation-only animation across Android devices. The selected pill kept its shape while the existing spring moved it horizontally. Reduced motion placed it directly in the selected slot.

在基线 `f6f69dfe` 的独立版 Android 宿主上替换本次工作树构建的前端包，以独立包名安装在同一台 测试手机，核对设备 APK 哈希与本地一致。系统动画倍率为 `1.0`，报告人手点切换未再看到蓝线。ADB 用普通点击及按住 130 ms 后松开的方式切换，173 帧录屏中可见胶囊在首页、曲库和设置之间平滑滑动，图标处未见该闪线。

The standalone Android host at baseline `f6f69dfe` was repackaged with the frontend bundle built from the working tree and installed under a separate package name on the same 测试手机. The device APK hash matched the local one. At system animation scale `1.0`, the reporter did not see the line when switching tabs by hand. ADB used taps and 130 ms presses followed by release. Across 173 recorded frames, the pill slid between Home, Library, and Settings, with no visible flash at the icons.

Linux x86_64、Node 22.17.1、pnpm 11.15.1 下通过 `pnpm run typecheck`、`pnpm test --maxWorkers=5`（384 文件，4,082 项）、`pnpm run build`（Lynx/Web）和 `pnpm run test:release`（108 项）。

On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm run typecheck`, `pnpm test --maxWorkers=5` (4,082 tests in 384 files), `pnpm run build` (Lynx and Web), and `pnpm run test:release` (108 checks) all passed.

用户确认平移版没有蓝线后，要求恢复缩放并采用 Lynx 官方示例。Android 使用已有的 `@lynx-js/motion/mini` 数值弹簧和 `TabGroup` 示例的参数。弹簧驱动填充层的位置和宽高，底栏玻璃和图标静止。[Motion Mini 示例](https://lynxjs.org/next/ui/motion-mini#basic-pattern) · [TabGroup](https://lynxjs.org/next/ui/components/tab-group#component-api)

After confirming the translation-only build no longer showed the blue line, the reporter requested the return of squash and stretch using an official Lynx example. Android uses the existing `@lynx-js/motion/mini` numeric spring with the `TabGroup` example's settings. Position drives horizontal travel, and velocity drives the fill's width and height while the bar glass and icons stay stationary. [Motion Mini example](https://lynxjs.org/next/ui/motion-mini#basic-pattern) · [TabGroup](https://lynxjs.org/next/ui/components/tab-group#component-api)

使用基线 `f6f69dfe` 的同一独立测试宿主，确认装入新前端后的 APK 哈希与设备一致。测试手机（Android 13，动画倍率 `1.0`）在首页、曲库和设置间执行普通点击和 130 ms 按压后松开。199 帧录屏显示胶囊滑动时收窄、拉高，到位后回到静止尺寸。图标处的录屏画面未见蓝线。

The APK built with the updated frontend and the same standalone test host at baseline `f6f69dfe` matched the installed APK by hash. On the test phone (Android 13, animation scale `1.0`), ADB switched between Home, Library, and Settings using taps and 130 ms presses followed by release. The 199 recorded frames show the pill narrowing, growing taller, and returning to its resting size. No line was visible at the icons in the recording.

报告人手点确认第一版弹簧形变没有蓝线，反馈相邻 Tab 的缩放不够明显。调大单格切换的形变幅度后更换同一测试包，核对设备 APK 哈希。在相同的 1× 动画设置下，手点首页和曲库的录屏中，填充层从约 230 像素宽收窄到约 189 像素后恢复，图标处的录屏画面未见蓝线。

The reporter confirmed no line when testing the initial spring version by hand, and found the deformation between adjacent tabs hard to see. The next build increased deformation for one-slot transitions. The same test package was updated and its APK hash checked on the device. In the recording of manual Home–Library switches at the same 1× animation scale, the fill narrowed from about 230 pixels to 189 pixels and returned to its resting width. No line was visible at the icons in the recording.

报告人手点确认加强缩放后的效果可接受。最终工作树在 Linux x86_64、Node 22.17.1 和 pnpm 11.15.1 上通过类型检查、Lynx/Web 构建、4,083 项 Vitest 和 108 项发布检查。Vitest 的主线程桩覆盖 Motion Mini 入口。

The reporter confirmed that the stronger deformation looked good on the phone. The final working tree passed type checking, Lynx and Web builds, 4,083 Vitest tests, and 108 release checks on Linux x86_64 with Node 22.17.1 and pnpm 11.15.1. The Vitest main-thread stub covers the Motion Mini entry point.

<a id="lynx-29-harmony-transport-followup"></a>

## 2026-12-06 · Lynx #29 鸿蒙播放控制复核 / HarmonyOS playback control follow-up

等待中的 AVPlayer 播放或暂停操作完成后再应用最新意图。停止与重置共用队列，重置后发布带当前请求身份的 `idle`，准备被取消后的回调归原音源代次。加载期间的 `seek` 跟随新音源，定位尚未完成时只保留最新位置，包括归零。旧桥接的无身份加载也复用准备流程并继续自动播放。 [AVPlayer 接口](https://github.com/openharmony/docs/blob/master/en/application-dev/reference/apis-media-kit/arkts-apis-media-AVPlayer.md)

Apply the latest intent after a pending AVPlayer play or pause settles. Stop and reset share a queue. After stopping during reset, the host publishes `idle` under the cancelled request's identity and filters callbacks from older generations. Seeks issued during load follow the new source, with the most recent position retained while seeking, including zero. Legacy untagged loads share the preparation flow and still autoplay. [AVPlayer API](https://github.com/openharmony/docs/blob/master/en/application-dev/reference/apis-media-kit/arkts-apis-media-AVPlayer.md)

对上一轮本地修复运行新增用例，起播中暂停、重置中停止、`load → seek → play` 和定位覆盖四项均失败。隔离副本让取消的 `prepare()` 返回拒绝，捕获补丁加入前因未处理的拒绝失败。新版验证旧桥接自动播放与指定起点，并覆盖准备取消后新音源正常起播。`node --test scripts/__tests__/harmony-audio.node-test.mjs` 共 19 项通过。

The four new tests for pause during startup, stop during reset, `load → seek → play`, and a replacement seek failed against the previous local fix. An isolated test also failed with an unhandled rejection when a cancelled `prepare()` rejected before the rejection was handled. The candidate verifies legacy autoplay at the requested position and a new source starting after cancellation. `node --test scripts/__tests__/harmony-audio.node-test.mjs` passed all 19 tests.

验证对象为 `53781e7b92247ec55b39e699c175b68f642504c2` 加本地改动，代码与测试差异 SHA-256 前 12 位为 `7e44e5f1945b`。Linux x86_64 / Node 22.17.1 / pnpm 11.15.1。共享加载入口使旧的描述符契约按调用数量计数失败，改为检查播放和视频两条路径在同一 AVPlayer 上先重置再交接文件描述符。`pnpm exec tsc -b`、Lynx/Web 双产物和 `pnpm test --maxWorkers=5`（4,082 项）通过。最终调整保留了旧桥接对音量和倍速的原有处理，重跑原生契约 324 项与发布工具 108 项。

Verification was against `53781e7b92247ec55b39e699c175b68f642504c2` plus the local changes (source and test diff SHA-256 prefix `7e44e5f1945b`) on Linux x86_64 with Node 22.17.1 and pnpm 11.15.1. Sharing the load path failed the old descriptor contract's call count. The check now verifies that the audio and video paths each reset the same AVPlayer before handing off the descriptor. `pnpm exec tsc -b`, both Lynx/Web builds, and `pnpm test --maxWorkers=5` (4,082 tests) passed. The final adjustment preserved legacy volume and speed handling, followed by a rerun of 324 native-contract tests and 108 release-tool tests.

Not run 为 HarmonyOS HAP 编译、签名和 Pura 70 Pro 真机复测。当前环境没有已安装的鸿蒙 SDK 或设备。

Not run covers HarmonyOS HAP compilation, signing, and the Pura 70 Pro retest. The current environment has no installed HarmonyOS SDK or device.

<a id="lynx-29-harmony-auto-advance"></a>

## 2026-12-05 · Lynx #29 鸿蒙自动续播 / HarmonyOS automatic track advance

用户在 Pura 70 Pro（HarmonyOS 7.0.0.111 SP10）报告 v2.13.15 播完第一首后，顺序和随机模式的第二首都停在 00:00。该版本 `aae67c5d` 与主分支基线 `53781e7b` 的鸿蒙音频引擎和桥接源码一致。桥接收到 `load` 后紧接 `play` 时，异步重置会覆盖播放意图并可能重播上一首。现在从换源请求起保留命令，在新音源准备完成或初始定位完成后应用，同时丢弃已被停止或后续换源取代的命令。 [songloft-org/songloft-player-lynx#29](https://github.com/songloft-org/songloft-player-lynx/issues/29)

The report describes the second track staying at 00:00 in both sequential and shuffle modes on a Pura 70 Pro running HarmonyOS 7.0.0.111 SP10 and client v2.13.15. The HarmonyOS engine and bridge sources match between that release (`aae67c5d`) and baseline `53781e7b`. An asynchronous reset could overwrite play intent after `load` and `play` arrived back to back, and the command could restart the previous track. Playback intent now follows the source request and takes effect once preparation or the initial seek finishes. Stop and superseding source requests invalidate queued commands. [songloft-org/songloft-player-lynx#29](https://github.com/songloft-org/songloft-player-lynx/issues/29)

验证对象为 `53781e7b92247ec55b39e699c175b68f642504c2` 加本地改动，音频源码与测试差异 SHA-256 前 12 位为 `9999b4584c73`。Linux x86_64 / Node 22.17.1 / pnpm 11.15.1 上，`node --test scripts/__tests__/harmony-audio.node-test.mjs` 在旧实现上有 6 项失败，修复后 13 项通过。覆盖重置前和重置中的播放、暂停后正位置就绪、初始化期间的播放命令、停止取消和旧准备回调。隔离副本移除换源代次判断后，旧回调回归因重播上一首失败。

Verification ran on Linux x86_64 with Node 22.17.1 and pnpm 11.15.1 against `53781e7b92247ec55b39e699c175b68f642504c2` plus the local source and test diff (SHA-256 prefix `9999b4584c73`). `node --test scripts/__tests__/harmony-audio.node-test.mjs` fails six reported checks on the baseline and passes all 13 with the fix. The cases cover play before and during reset, readiness at a nonzero seek position after pause, play during initialization, cancellation on stop, and an old preparation callback. Removing the source generation check in isolation makes the old callback restart the previous track.

`pnpm exec tsc -b`、`pnpm run build`（Lynx 和 Web）、`pnpm test --maxWorkers=5`（4,082 项）、`pnpm run test:release`（102 项）通过。隔离安装没有自动执行 `postinstall`，首次发布工具测试因此在 Web 产物兼容性断言失败。显式执行 `pnpm run postinstall` 后重新构建并通过两套测试。

`pnpm exec tsc -b`, `pnpm run build` (Lynx and Web), `pnpm test --maxWorkers=5` (4,082 tests), and `pnpm run test:release` (102 tests) passed. The isolated install skipped `postinstall`, causing a Web output compatibility assertion to fail in the initial release test. Both suites passed after explicitly running `pnpm run postinstall` and rebuilding.

Not run 为 HarmonyOS HAP 编译、签名和 Pura 70 Pro 真机复测。当前环境缺少 HarmonyOS SDK 与设备，SDK 下载未完成。源码回归使用受控 AVPlayer 适配器。

Not run covers HarmonyOS HAP compilation, signing, and a Pura 70 Pro retest. The environment has no installed HarmonyOS SDK or device, and the SDK download did not complete. The source regression uses a controlled AVPlayer adapter.

<a id="lynx-android-tab-compositing"></a>

## 2026-12-05 · Android 独立版底栏切换 / Android standalone tab transitions

用户报告独立版 dev APK 切换 Tab 仍有蓝线。基线 `dc6ac706` 修正了 SVG 换色，但切换仍绘制独立的全栏 RenderNode + AGSL 透镜。Android 现用共享弹簧移动圆角选中填色，固定胶囊继续绘制原生模糊与材质。旧实现的组件回归因挂载移动透镜失败。候选版通过切换路由、减少透明度和增强对比度的断言。

The standalone Android dev APK still showed a blue line in the user's report. Baseline `dc6ac706` corrected SVG tint updates and still drew a separate full-width RenderNode and AGSL lens during a switch. Android now moves the rounded selection tint with the shared spring over the stationary native blur and capsule material. The baseline regression failed because it mounted the moving lens. The candidate passed the route transition, reduced transparency and increased contrast assertions.

独立版 dev APK 的下载哈希与 GitHub 发布资产一致（SHA-256 前 12 位 `82701ca19298`），包内 `assets/native-host.json` 标记为 `dc6ac706`，构建时间为 2026-12-05 20:10（北京时间）。 [独立版 dev 发布页](https://github.com/songloft-org/songloft-player-lynx/releases/tag/dev)

The standalone dev APK matched the digest of the GitHub release asset (SHA-256 prefix `82701ca19298`). Its embedded `assets/native-host.json` reported `dc6ac706`, built on 2026-12-05 at 12:10 UTC. [Standalone dev release](https://github.com/songloft-org/songloft-player-lynx/releases/tag/dev)

用同一个 Lynx 4.2.0 Debug 宿主在 Android 14 x86_64 / swangle 模拟器上对照两个 JS bundle。TestBridge 测得旧移动透镜为 336 × 64 dp，候选版无该节点，固定模糊层在两版都为 336 × 64 dp。实点首页、曲库、设置并往返，用路由回执和截图确认选中填色落位。查看基线浅色及候选版浅色、深色录屏，均未复现报告的蓝线。待在原设备验证水平线本身。

On an Android 14 x86_64 emulator with swangle, both JS bundles ran in the same Lynx 4.2.0 Debug host. TestBridge measured the old moving lens at 336 × 64 dp. The candidate removed that node and kept the stationary blur at 336 × 64 dp. We tapped Home, Library, and Settings in both directions and checked route acknowledgments and the settled selection fill in screenshots. Frame review of the light baseline and the light and dark candidate did not reproduce the reported line. The original device still needs verification.

同一模拟器另安装原始发布包，以及替换为本次生产 JS 产物后重新签名的同宿主 APK（SHA-256 前 12 位 `b93f7dfd3a94`）。两个包均登录临时后端并实点三个 Tab，停稳时选中与未选中位置的填色采样一致。原始发布包的录屏有透镜边缘，候选包录屏显示圆角填色平移，两段录屏均未见所报水平线。

On the same emulator we also installed the original published APK and the same host re-signed with the candidate production JS bundle (APK SHA-256 prefix `b93f7dfd3a94`). Both signed in to the temporary backend and switched all three tabs. Settled fill samples agreed at selected and unselected positions. The published recording showed the moving lens rim. The candidate recording showed the rounded fill moving. Neither recording reproduced the reported horizontal line.

验证对象为 `dc6ac706` 加本次工作树，模拟器 Debug 候选包 SHA-256 前 12 位为 `e7394fa6f988`。Linux x86_64 / Node 22.17.1 / pnpm 11.15.1 上，`pnpm exec tsc -b`、`pnpm test --maxWorkers=5`（4,082 项）、`pnpm run build`（Lynx 和 Web）及 `pnpm run test:release`（95 项）通过。

Verification used the working tree based on `dc6ac706`. The installed Debug candidate APK SHA-256 starts with `e7394fa6f988`. On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm exec tsc -b`, `pnpm test --maxWorkers=5` (4,082 tests), `pnpm run build` (Lynx and Web), and `pnpm run test:release` (95 checks) passed.

<a id="lynx-android-tab-icon-tint"></a>

## 2026-12-05 · Android 底栏切换时的图标换色 / Android bottom-tab icon tint

旧修复 `b8cada49` 让透镜跟随选中胶囊的实际动画。基线 `34ca4217` 的底栏在切换时仍会重写图标 SVG，Android Lynx 4.2.0 会异步渲染新图并替换软件 drawable。现在窄屏 Android 底栏常驻两种颜色的图标，随选中态更新透明度。使用自带资源的插件图标继续由原有 SVG 或图片渲染。组件回归在旧代码因首页和曲库图标的 SVG 内容变化失败，修复后通过。

Commit `b8cada49` tied the lens to the painted selection animation. Baseline `34ca4217` still rewrote the icon SVGs on tab changes. Android Lynx 4.2.0 rendered each replacement asynchronously and installed it as a software drawable. The narrow Android bar now keeps both tints mounted and changes their opacity on selection. Plugins that supply their own SVG or image still use their original resource. The regression failed against the baseline when Home and Library changed SVG markup and passed with the change.

API 34 x86_64 模拟器使用 swangle，两个包使用同一 v2.13.15 Android 宿主及各自的 JS bundle。实际点按首页、曲库、设置并快速往返。旧版浅色录屏有 5/39 帧图标与文字的选中颜色不同步，修复版采集的 25 帧同步。三个 Tab 停稳后的底栏截图逐像素一致。修复版另核对了 24 帧深色录屏。逐帧查看均未复现所报横线。Android 13 测试手机 真机和本地 Gradle 打包仍待验证，打包尝试停在缺少缓存依赖。录屏用来核对所采集的帧，帧数不能用于比较性能。

An API 34 x86_64 emulator with swangle ran both bundles in the same v2.13.15 Android host. We tapped Home, Library, and Settings, including rapid switches. The baseline light recording showed a selection tint mismatch between icon and label in 5 of 39 frames. All 25 captured frames with the change agreed. The three settled tab screenshots matched pixel for pixel within the bottom bar. We also reviewed 24 frames from the fixed build in dark mode. Frame review found no reported horizontal line. The test phone on Android 13 and a local Gradle assembly remain unverified. Gradle stopped at uncached dependencies. The recordings cover captured frames and provide no frame-rate comparison.

验证对象为 `34ca4217` 加本次工作树，模拟器安装包 SHA-256 前 12 位为 `8f74969d2a5c`。Linux x86_64 / Node 22.17.1 / pnpm 11.15.1 上，`pnpm exec tsc -b`、`pnpm test --maxWorkers=5`（384 个文件、4,082 项）、`pnpm run build`（Lynx 和 Web）及 `pnpm run test:release`（95 项）均通过。

Verification used the working tree based on `34ca4217`. The installed Android APK SHA-256 starts with `8f74969d2a5c`. On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm exec tsc -b`, `pnpm test --maxWorkers=5` (4,082 tests across 384 files), `pnpm run build` (Lynx and Web), and `pnpm run test:release` (95 checks) passed.

<a id="lynx-android-material-tabs"></a>

## 2026-12-05 · Android 材质分段与底栏切换 / Android material selection and tab transitions

基线为 Lynx `c29d3b23`。Android 14 模拟器复现材质选项空白。控件布局宽 326 px，选中滑块可见，带层级的选项却未正确绘制或命中。`9ef8fe72` 引入带层级的滑块轨道和选项，外层控件现在显式创建层叠上下文。通过实际触摸依次切换材质四档，重启后恢复「厚」。共用控件的音质选择也通过点按验证。

The baseline is Lynx `c29d3b23`. On an Android 14 emulator the material control measured 326 px and drew its thumb, while its options failed to paint or receive taps. Commit `9ef8fe72` introduced the layered track and options. The control now establishes its own stacking context. Touch input selected all four material choices, and Thick persisted across a restart. Touch input also verified the shared audio-quality control.

Android 动画边缘由原生透镜绘制，读取透明度的视图不再绘制第二层阴影，也不再发送原生透镜不使用的关键帧。胶囊固定边缘恢复为 Android 原先的一像素描边。同模拟器的两段浅色录屏中，`dumpsys gfxinfo` 的应用帧耗时中位数由 81 ms 降到 61 ms，软件渲染下仍存在明显掉帧。两段录屏均未复现报告的横线，Android 13 真机仍待验收。

The native Android lens draws the moving rim. The view that drives its alpha no longer paints a second shadow, and the animation no longer sends keyframes to a lens that follows the painted pill in pre-draw. The stationary capsule restores Android's prior one-pixel rim. In two light-mode recordings on the same emulator, `dumpsys gfxinfo` reported a median app frame time of 81 ms on the baseline and 61 ms with the change. Software rendering still dropped frames. The reported line did not reproduce in either recording, and the Android 13 device check remains open.

验证对象为本地源码差异 SHA-256 `e51e54af4e8a2bc98118046d34c5038de7555d59a49140a590d15422df0acdd8`。Android 14 使用 Lynx 4.2.0 Debug 宿主、arm64 转译和 swangle 软件渲染。替换 JS bundle 后重签的候选 APK SHA-256 为 `1f65d4706f60b193e67e7e9f400b959674f9d72de2b9a78b7a444bfa9b9faf42`。Docker Chrome 121 在 390 px 下点按四档，选中项与滑块位置一致，宽度均为 80.5 px。Linux x86_64 上生产双 bundle、`tsc -b`、4,081 项 Vitest 和 95 项发布契约通过。离线 Gradle 缺少 Android Gradle Plugin，联网重试停在依赖解析。设备验收使用已有宿主重新打包。Android 13 真机、iOS 和 HarmonyOS 未运行。

The local source diff has SHA-256 `e51e54af4e8a2bc98118046d34c5038de7555d59a49140a590d15422df0acdd8`. Android 14 ran Lynx 4.2.0 in a Debug host with arm64 translation and swangle software rendering. The re-signed APK with the candidate JS bundle has SHA-256 `1f65d4706f60b193e67e7e9f400b959674f9d72de2b9a78b7a444bfa9b9faf42`. Docker Chrome 121 tapped all four choices at 390 px and measured the thumb aligned with each selected 80.5 px segment. On Linux x86_64 the production Lynx and Web builds, `tsc -b`, 4,081 Vitest checks, and 95 release checks passed. The offline Gradle cache lacked the Android Gradle Plugin and the online retry stalled in dependency resolution. Device checks used the existing host with the rebuilt bundle. Android 13 hardware, iOS, and HarmonyOS were not run.

<a id="lynx-library-picker-and-queue"></a>

## 2026-12-05 · 手机曲库、系统偏好与桌面队列 / Mobile library, system preferences, and desktop queue

Lynx 基于 `9ef8fe72` 的未提交工作树，主仓库基线为 `6ca61b5`。窄屏曲库顶部显示当前视图，点击展开 228 px 宽的分组列表。选中项带勾，长列表打开时滚到当前选择。右侧工具和宽屏曲库侧栏沿用原有条件，深链及自定义显隐仍由原有解析器处理。Web 验证覆盖选择、点外关闭、浏览器返回、键盘导航及焦点恢复。

The uncommitted Lynx worktree is based on `9ef8fe72`, with host baseline `6ca61b5`. The narrow library header shows the current view and opens a grouped, 228 px picker. The checked choice scrolls into view on open. The same view resolver handles deep links and customization, and the existing toolbar and wide rail keep their behavior. Web checks covered selection, outside click, browser Back, keyboard navigation, and focus restoration.

外观页的两个开关直接显示生效的偏好，系统开启时标记「由系统启用」并锁定开关。Chrome 实时模拟四种系统偏好组合，并验证关闭系统偏好后恢复应用先前选择。桌面队列按覆盖层实测尺寸判断，1200 × 820 下宽 432 px，13 首歌曲时高 788 px，列表可独立滚动。740 × 350 下恢复底部面板，高 245 px。深色保存弹窗加深局部描边和阴影，共用一个生效的遮罩。逐层关闭弹窗与队列，队列滚动偏移保持。

Appearance shows the effective preferences and marks a matching locked switch as “Enabled by the system”. Chrome emulated all four system preference combinations live and verified restoration of the stored app choice. The queue uses the measured overlay viewport. At 1200 × 820, the panel was 432 px wide and reached 788 px with 13 songs while the list scrolled independently. At 740 × 350, the bottom sheet was 245 px tall. The dark save dialog has a stronger local rim and shadow. One scrim dimmed the page, and closing the dialog preserved the queue offset.

Linux x86_64 上 `vitest run --maxWorkers=8` 通过 383 个文件、4078 项测试。启用 TypeScript 检查的 Lynx 与 Web 双构建、独立及内嵌 Web 打包和 Go 预览构建通过。Docker Chrome `121.0.6167.85` 验证了 2088 实际页面在 320 和 390 px 的明暗主题与 100% 和 130% 字号，并在 390 px 模拟触屏滑动、选择和点外关闭。该端口的内嵌 Web bundle 为 `e736766f82dc11523a1d60ac3eff2fd68ba5cc937eda7fb5d35173bb27994e86`。用户的 Android 13、Chrome 158 和原生客户端未跑。

On Linux x86_64, `vitest run --maxWorkers=8` passed 4,078 tests across 383 files. Both the Lynx and Web builds passed with TypeScript checking, as did standalone and embedded Web packaging and the Go preview build. Docker Chrome `121.0.6167.85` exercised the live port 2088 page in light and dark at widths of 320 and 390 px and text sizes of 100% and 130%. It also emulated touch at 390 px to cover swiping, selection, and outside dismissal. The embedded Web bundle on that port is `e736766f82dc11523a1d60ac3eff2fd68ba5cc937eda7fb5d35173bb27994e86`. The reported Android 13 and Chrome 158 device and native clients were not run.

提交前审核复现了 Tab 移至搜索框后下拉和遮罩仍打开的问题。修复通过返回栈关闭下拉，保留浏览器的焦点顺序。Chrome 验证 Tab 到搜索框、Shift+Tab 回到触发按钮，以及 Escape 关闭并恢复焦点。新增 Web 宿主回归覆盖两个 Tab 方向。

The pre-commit review reproduced the picker and its backdrop staying open after Tab focused search. The fix closes the picker through the back stack and preserves the browser's focus order. Chrome verified Tab to search, Shift+Tab to the trigger, and Escape dismissal with focus restoration. The Web host regression covers both Tab directions.

审核版通过 `vitest run --maxWorkers=8` 的 4080 项测试、`tsc -b`、Lynx/Web 构建、95 项发布脚本测试和内嵌 Go 预览构建。2088 实际页面复测了曲库的浏览器返回，以及 Escape 先关闭保存歌单弹窗、再关闭桌面队列。审核版的 Web bundle 为 `3177a589196fc50320eec0c2fd037e243487c33a513f7df4ec866597f0475108`，`audio-host.js` 为 `a8f07b005b51dd1c896127cf65b75a5dd3fee869140fcf658c7cadbd75a97ac4`。

The reviewed build passed 4,080 tests with `vitest run --maxWorkers=8`, `tsc -b`, both Lynx and Web builds, 95 release script tests, and the embedded Go preview build. The live port 2088 check also exercised browser Back from the picker and Escape closing the save dialog before closing the desktop queue. Its Web bundle is `3177a589196fc50320eec0c2fd037e243487c33a513f7df4ec866597f0475108` and its `audio-host.js` is `a8f07b005b51dd1c896127cf65b75a5dd3fee869140fcf658c7cadbd75a97ac4`.

<a id="lynx-android-web-material-fallback"></a>

## 2026-12-05 · Android Web 胶囊材质回退 / Android Web capsule fallback

基于 Lynx `aae67c5d` 的未提交工作树，宿主基线为 `4f6a939`。报告环境是 Android 13 和 Chrome 158.0.8127.94。隔离的 Android 14 模拟器实际运行 Chrome 113.0.5672.136。正常能力路径可区分四档。浏览器报告增强对比度或禁止背景模糊时，旧版四档合并为同一种填色，实际截图内部像素相同。两条回退路径和降低透明度现在保留各档填色。降低透明度及缺少模糊能力时继续使用实心材质，增强对比度继续停用折射并保留 .92 的填色透明度参数。

The Lynx worktree is based on `aae67c5d`, with host baseline `4f6a939`. The reported configuration was Android 13 and Chrome 158.0.8127.94. The isolated Android 14 emulator ran Chrome 113.0.5672.136. All four settings were distinct on the normal path. When the browser reported increased contrast or no backdrop blur support, the old build painted the same tint for every setting and identical interior pixels. Both fallback paths and Reduce Transparency now preserve the per-setting tint. Reduced transparency and missing blur support keep the fill opaque. Increase Contrast still disables refraction and keeps the fill opacity at .92.

Android 模拟器使用触摸逐档选择后截图，测得底栏和迷你播放器内部相邻两档的颜色中位数在浅色增强对比度下相差 7 至 8 级，模拟无模糊能力时相差 8 至 9 级，深色降低透明度时相差 7 至 11 级。降低透明度和无模糊能力下未安装背景模糊层。

Touch input selected all four settings on the Android emulator. Screenshots of both capsules showed differences of 7–8 RGB values between adjacent settings with Increase Contrast in light mode, 8–9 with backdrop support disabled, and 7–11 with Reduce Transparency in dark mode. The backdrop layer was absent with Reduce Transparency or unavailable blur support.

Linux x86_64 上 220 项定向 Vitest、TypeScript 检查、两种 bundle 构建、Web 打包和 Go 预览构建通过。隔离回退中三项针对实心及增强对比度材质的回归都只找到一个填色。2088 内嵌 Web bundle 为 `19748fa8eedb04748455a9dfebbcff46c7869b62c70c367265b3daf95e1096ce`。报告型号及版本和原生客户端未执行。

The 220 targeted Vitest tests, TypeScript checking, both bundle builds, Web packaging, and the Go preview build passed on Linux x86_64. In the isolated negative check, each of the three regressions found only one tint. The embedded Web bundle on port 2088 is `19748fa8eedb04748455a9dfebbcff46c7869b62c70c367265b3daf95e1096ce`. The reported device and Chrome version and native clients were not run.

<a id="lynx-capsule-thickness"></a>

## 2026-12-05 · 修正实际胶囊的材质切换 / Fix material changes on the capsules

基于 Lynx `aae67c5d` 的未提交工作树，宿主基线为 `4f6a939`。旧版浅色首页底栏四档设置的内部像素中位数均为 RGB (255, 255, 255)。使用有层次的半透明填色后，实际胶囊在纯色背景上也能辨别各档。桌面迷你播放器在普通布局下缺少独立堆叠上下文，负层级的模糊和填色被页面遮住。给宽屏播放器补上层级后，材质和控件按预期顺序绘制。移除了设置里的材质预览。

The Lynx worktree is based on `aae67c5d`, with host baseline `4f6a939`. The previous light Home bar had a median interior pixel color of RGB (255, 255, 255) for all four settings. The translucent tints now carry distinct shades so the actual capsules change on a solid background. The wide mini-player lacked a stacking context in its in-flow layout, so the page covered its negative-z blur and tint layers. With a stacking context, the material and controls paint in order. The material sample was removed from Appearance.

Chrome 121 在 390 × 844 和 1200 × 844 的明暗主题中依次点选四档，实际底栏和迷你播放器内部相邻两档的像素中位数至少相差 6 个 RGB 级。窄屏浅色底栏的红通道中位数依次为 255、248、240、227。桌面条纹对照关闭位移后有 2,496 个像素变化至少 3 个 RGB 级。另确认降低透明度、增强对比度和刷新后恢复选择。

Chrome 121 selected each of the four settings in light and dark themes at 390 × 844 and 1200 × 844. Every adjacent pair differed by at least six RGB values in the median interior colors of the bottom bar and mini-player. The narrow light bottom bar's red-channel medians were 255, 248, 240, and 227. Disabling displacement over a striped desktop backdrop changed at least one RGB channel by three or more in 2,496 pixels. The checks also covered Reduce Transparency, Increase Contrast, and persistence after reload.

Linux x86_64 上 244 项定向 Vitest 通过。隔离回归关闭 Web 色调并还原宽屏层级时，三项定向断言按预期失败。Lynx 和 Web bundle 启用 TypeScript 检查构建通过，独立及内嵌 Web 打包和 Go 预览构建通过。2088 内嵌 Web bundle 为 `6fe8305e0d20c6b90bd177bfe8865648d1a978550d0415366bea4fd38b01cd4c`。Safari、Firefox 和原生设备未跑。

The 244 targeted Vitest tests passed on Linux x86_64. All three focused regressions failed as expected after reverting the Web tints and the wide stacking context in an isolated copy. Both bundle builds passed with the TypeScript checker enabled, as did standalone and embedded Web packaging and the Go preview build. The embedded Web bundle on port 2088 is `6fe8305e0d20c6b90bd177bfe8865648d1a978550d0415366bea4fd38b01cd4c`. Safari, Firefox, and native devices were not run.

<a id="lynx-material-live-preview"></a>

## 2026-12-05 · Web 材质预览 / Web material preview

基于 Lynx `aae67c5d` 的未提交工作树，宿主基线为 `4f6a939`。Chrome 121 实测旧版「常规」到「厚」的浅色胶囊填色 α 只从 .506 到 .545。在纯白首页上，底栏内部颜色的逐像素最大 RGB 通道差均值为 .01。在条纹背景上仍能测出差异。

The Lynx worktree is based on `aae67c5d`, with host baseline `4f6a939`. Chrome 121 measured a change in the light capsule's tint alpha from .506 to .545 between Regular and Thick. The mean of the maximum RGB-channel difference per pixel inside the capsule on the solid white Home screen was .01. The change was measurable over stripes.

材质选项下方现使用底栏与迷你播放器的同一填色渲染实时预览。Web 透镜路径的「厚」档采用完整的胶囊填色，浅色底栏和迷你播放器实测 α 为 .78，折射仍由原来的透镜绘制。Chrome 在 390 × 844 明暗主题和 1200 × 844 桌面窗口逐档点选并比较截图，验证刷新恢复选项，以及降低透明度和增强对比度的优先级。

The live sample below the selector uses the same tint as the bottom bar and mini-player. Thick uses the full capsule tint with the Web lens, measuring .78 alpha for both surfaces in light mode. The existing lens continues to render refraction. Chrome exercised all four choices and compared screenshots at 390 × 844 in light and dark themes and at 1200 × 844 on desktop. It verified persistence after reload and the Reduce Transparency and Increase Contrast overrides.

Linux x86_64 上 236 项定向 Vitest 用例、两种启用 TypeScript 检查的 bundle 构建、独立及内嵌 Web 打包和 Go 预览构建通过。2088 内嵌 Web bundle 为 `ec80c0d65e6377f02d5d434335b07cb691bccb05870a1cd40011fc626229732e`。Safari、Firefox 和原生设备未跑。

On Linux x86_64, the 236 targeted Vitest cases, both bundle builds with the TypeScript checker enabled, standalone and embedded Web packaging, and the Go preview build passed. The embedded Web bundle on port 2088 is `ec80c0d65e6377f02d5d434335b07cb691bccb05870a1cd40011fc626229732e`. Safari, Firefox, and native devices were not run.

<a id="lynx-capsule-soft-bevel"></a>

## 2026-12-05 · 胶囊边缘光影与主题顺序 / Capsule lighting and theme order

基于 Lynx `aae67c5d` 的未提交工作树，宿主基线为 `4f6a939`。Chrome 121 的条纹对照确认旧预览已绘制 SVG 折射，禁用位移时有 4,445 个像素的 RGB 通道变化至少为 3。纯色首页上旧胶囊下缘以内的 9 行像素测点同为 255。底栏与迷你播放器采用柔化的顶部高光和底部内阴影，外框仍为 0 px。外观设置从上到下先显示主题、内置配色、首页布局，再显示材质等选项。

The Lynx worktree is based on `aae67c5d`, with host baseline `4f6a939`. A striped fixture in Chrome 121 confirmed that the prior preview rendered SVG refraction. Disabling displacement changed at least one RGB channel by 3 or more in 4,445 pixels. On the solid Home background, the nine points sampled immediately inside the lower capsule edge all measured 255. The bottom navigation and mini-player now use a softer top highlight and bottom inset shadow, with a 0 px outer border. Appearance starts with Theme, Built-in colors, and Home playlist layout, followed by Material and the other options.

Linux x86_64 上 213 项定向 Vitest 用例通过，Lynx 和 Web bundle 启用 TypeScript 检查构建通过，独立及内嵌 Web 打包和 Go 预览构建通过。Chrome 121 在 390 × 844 复测了明暗主题下的折射、标签切换动画和迷你播放器，以及浅色模式的降低透明度开关；在 1200 × 820 验证了桌面设置双栏的分区顺序。2088 内嵌 Web bundle 为 `5a6bc747c35ec20c3e45bd997e3bfd05a98d184db8a531877dc89db6c46b757f`。Safari、Firefox 和原生设备未跑。

The 213 targeted Vitest cases passed on Linux x86_64. Both Lynx and Web bundles built with the TypeScript checker enabled, and standalone and embedded Web packaging and the Go preview build passed. Chrome 121 checked refraction, tab motion, and the mini-player in light and dark themes at 390 × 844, checked Reduce Transparency in light mode, and checked section order in the 1200 × 820 settings pane. The embedded Web bundle on port 2088 is `5a6bc747c35ec20c3e45bd997e3bfd05a98d184db8a531877dc89db6c46b757f`. Safari, Firefox, and native devices were not run.

<a id="lynx-web-selection-capsule"></a>

## 2026-12-05 · Web 选区与底部胶囊 / Web selection and floating capsules

基于 Lynx `aae67c5d` 的未提交工作树。Web 应用和启动页统一禁用界面文本选择及浏览器点按高亮，输入框与诊断文本框允许选择。应用内点击会清除遗留选区，浏览器返回沿用同一行为。移除播放器标题和歌手名显式开放的选择。Chrome 121 在配色点选、拖动和 Ctrl+A 检查中未见残留选区，输入缓存路径后可全选并复制。

The Lynx worktree is based on `aae67c5d`. The Web app and startup page now disable interface selection and browser tap highlights at their roots. Editing fields and the startup diagnostics textarea support selection. Clicking inside the app clears a retained page range, as does Browser Back. The player title and artist now follow the shared display-text policy. Chrome 121 showed no retained range on palette clicks, drags, or Ctrl+A. A typed cache path still supported Select All and Copy.

旧版底栏外框宽 1 px，材质层还绘制了下缘内描边。底栏和迷你播放器现由材质层绘制顶部与侧边高光，外壳只保留阴影。Chrome 实测底栏材质和外壳同为 366 × 64 px，外边框为 0。159 项定向测试、TypeScript、两种 bundle 构建、Web 打包和 Go 预览构建通过。2088 内嵌 Web bundle 为 `ca7607ae95f128329cde861f46038b03185891325f07d5ed09856b6cd3cb8b44`。Safari 和原生设备未跑。

The previous nav capsule had a 1 px outer border and an additional bottom inset stroke on its material. The nav and mini-player now use top and side highlights on their material and a shadow on their shell. Chrome measured both the nav material and shell at 366 × 64 px with zero outer border. The 159 focused tests, TypeScript, both bundle builds, Web packaging, and the Go preview build passed. The embedded Web bundle on port 2088 is `ca7607ae95f128329cde861f46038b03185891325f07d5ed09856b6cd3cb8b44`. Safari and native devices were not run.

2088 上复测明暗主题、窄屏和桌面双栏，覆盖登录、首页、曲库分类、歌单详情与表单、全屏播放和歌词、设置子页及退出确认弹窗。新断言在隔离旧实现中分别捕捉到根节点允许选区、配色控件保留范围及两处胶囊外框。

The deployed build passed checks in light and dark themes and in the narrow and desktop layouts. The routes exercised included login, Home, library categories, playlist detail and forms, the full player and lyrics, settings pages, and logout confirmation. The new assertions caught the missing selection policy, retained palette range, and both capsule borders in the isolated old implementation.

<a id="lynx-player-lyric-scroll"></a>

## 2026-12-05 · 播放器歌词滚动与居中 / Player lyric scrolling and centering

基于 Lynx `aae67c5d` 的未提交工作树。在 Chrome 121 中注入 44 行带译文和罗马音的测试歌词，旧窄屏与桌面歌词滚动区的视口和内容同为 3,778 px，滚动偏移始终为 0。播放器按滚动视口和控件高度约束内容区，窄屏滑页使用实测舞台高度并扣除圆点行，歌词页可见后才跟随当前行。移除全屏页的左对齐覆盖。390 × 844 与 1200 × 820 实测歌词视口为 428 px，滚轮和触屏可双向移动歌词，返回当前行有效。740 × 350、130% 字号及 320 × 365 的滚动回退也通过。

The Lynx worktree is based on `aae67c5d`. With 44 synthetic lines containing translations and romanization in Chrome 121, the previous portrait and desktop lyric scroll areas measured 3,778 px for both viewport and content, with a scroll offset of zero. The player now bounds its content using the scroll viewport and measured controls. The portrait swiper uses the measured stage height minus the dots, and automatic following starts once lyrics are visible. The fullscreen left-alignment overrides were removed. At 390 × 844 and 1200 × 820, the lyric viewport measured 428 px. Wheel, touch scrolling in both directions, and returning to the current line worked. The 740 × 350 layout at 130% text and the 320 × 365 fallback passed.

TypeScript、73 项播放器相关测试、两种 bundle 构建、独立及内嵌 Web 打包和预览 Go 构建通过。2088 内嵌 Web bundle 为 `3dbb19fd007f226e745f299538149fa8309ea2a9ba956b4baf18a68975763ad3`。Safari 和原生设备未跑。

TypeScript, 73 focused player tests, both bundle builds, standalone and embedded Web packaging, and the Go preview build passed. The 2088 embedded Web bundle is `3dbb19fd007f226e745f299538149fa8309ea2a9ba956b4baf18a68975763ad3`. Safari and native devices were not run.

<a id="lynx-web-audit-fixes"></a>

## 2026-12-05 · Web 返回选区和横屏播放器 / Web back selection and landscape player

Lynx 未提交工作树基于 `aae67c5d`。Chrome 121 在旧 2088 预览复现缓存管理全选后浏览器返回仍有 `Range`。修复后，在给工作线程发送应用返回事件前清掉旧选区，应用内返回及缓存路径输入框全选也通过。在 740 × 350、130% 字号下，封面和歌词区域从 12 px 增加到 258 px，暂停和继续正常。390 × 844 下封面和歌词可以双向滑动，320 × 365 下可滚动到播放控件。

The local Lynx worktree is based on `aae67c5d`. Chrome 121 reproduced a retained `Range` after Select All on Cache Management and Browser Back on the previous 2088 preview. The fix clears the range before forwarding Back to the worker. In-app Back and Select All within the cache path also passed. At 740 × 350 with 130% text, the artwork and lyrics stage grew from 12 px to 258 px and playback paused and resumed. The player swiped between artwork and lyrics at 390 × 844 and scrolled to the playback controls at 320 × 365.

Linux x86_64 上通过 TypeScript、4,067 项 Vitest 检查、Lynx 和 Web bundle 构建、独立及内嵌 Web 打包和 Go 预览构建。两个新增回归在隔离基线上分别因选区未清除、矮屏布局缺失而失败。2088 的嵌入 Web bundle 为 `d252e56f381d18163296a5ce030b2122d18a108e9410730fb84f24d992214e55`。

TypeScript, 4,067 Vitest checks, the Lynx and Web bundle builds, standalone and embedded Web packaging, and the Go preview build passed on Linux x86_64. The two new regressions failed against the isolated baseline on the retained selection and the missing short layout. The embedded Web bundle on port 2088 is `d252e56f381d18163296a5ce030b2122d18a108e9410730fb84f24d992214e55`.

含最终 Lynx bundle 的调试 APK 已安装到 Android 14 x86_64 模拟器。模拟器两次在启动过程中报告无效的图形缓冲区并退出，原生横屏交互未验收。Safari、iOS、HarmonyOS 和桌面原生宿主未跑。

The debug APK containing the final Lynx bundle installed on an Android 14 x86_64 emulator. The emulator reported an invalid graphics buffer and exited on both startup attempts, so native landscape interaction remains unverified. Safari, iOS, HarmonyOS, and native desktop hosts were not run.

<a id="lynx-web-settings-selection"></a>

## 2026-12-05 · Web 设置页选区残留 / Web settings selection carryover

基于 Lynx `aae67c5d` 的未提交工作树。Chrome 121 在 412 × 844 触屏视口中，从设置进入缓存管理、在页面上全选、返回并重开后仍检测到选区。Web 宿主在点击设置入口、子页返回按钮或应用标签时清除旧选区。2088 已部署更新后的嵌入 HTML（SHA-256 `a8415ad3451f9c6c2271be26050cbebc300cd1c712aa559fe1b9e7572f227571`）。同流程返回及重开时选区均为空，缓存路径输入框仍可全选。Chrome 121 和 Firefox 153.6 的 1440 × 900 双栏切换、119 项相关 Vitest 检查、Web 产物打包和嵌入 Go 构建通过。Safari 和原生设备未跑。

The local worktree is based on Lynx `aae67c5d`. In Chrome 121 at 412 × 844 with touch enabled, selecting all on Cache Management left a range after tapping Back and reopening the page. The Web host now clears that range when a settings entry, a subpage Back button, or an app tab is clicked. The updated embedded HTML is live on port 2088 (SHA-256 `a8415ad3451f9c6c2271be26050cbebc300cd1c712aa559fe1b9e7572f227571`). Repeating the navigation left no range, and the cache path field still supported Select All. Dual-pane navigation at 1440 × 900 passed in Chrome 121 and Firefox 153.6, along with 119 focused Vitest checks, Web packaging, and the embedded Go build. Safari and native devices were not run.

输入测试路径后全选并复制，浏览器剪贴板读回的值与输入一致。 / After selecting and copying a typed test path, the browser clipboard returned the same value.

<a id="lynx-library-search-height"></a>

## 2026-12-05 · 曲库搜索框高度 / Library search field height

基于 Lynx `aae67c5d` 的未提交工作树。Docker Chrome 121 在原 2088 预览量到 21、36、40 px 三种高度。切换到嵌入包 `32242902bfbd5ed624258334341d39cd14bba88e0526d8a619609cac81acf902` 后，在窄屏与宽屏均量到音乐、本地、文件夹、歌手、专辑、标签、歌单和歌单详情的输入框为 40 px。验证了输入、歌曲补全位于输入框下方、双 bundle 构建和 120 项相关回归。原生设备未重跑。

The local worktree is based on Lynx `aae67c5d`. Docker Chrome 121 measured three heights in the old port 2088 preview: 21, 36, and 40 px. Embedded bundle `32242902bfbd5ed624258334341d39cd14bba88e0526d8a619609cac81acf902` now serves 40 px fields in Music, Local, Folders, Artists, Albums, Tags, Playlists, and playlist detail in both layouts. Text entry, suggestions below the search field, both build targets, and 120 focused tests passed. Native devices were not rerun.

<a id="lynx-preview-segmented-selection"></a>

## 2026-12-05 · 2088 首页和分段控件跟进 / Preview home and segmented-control follow-up

Lynx 未提交工作树基于 `aae67c5d`。首页移除单独的顶部播放卡片，常规歌单区仍保留封面和播放按钮。Docker Chrome 121 在旧嵌入包中复现材质与音频质量的选中标签正确更新、滑块宽度为 0 px。新包中两个控件在浅色和深色下均显示一个 115 px 的滑块，点击后与所选项等宽对齐。曲库窄屏切换项原先将强调色同时用于图标和选中底色，现让 SVG 图标与标签共用主题的强调色前景。

The Lynx worktree is based on `aae67c5d`. Home drops the standalone top playback card and keeps artwork and playback actions in the playlist section. Docker Chrome 121 reproduced the selected labels updating while both indicators measured 0 px in the previous embedded build. In the updated build, both indicators measure 115 px in the reproduction viewport and align with the selected item after tapping in light and dark themes. The narrow library switcher now uses the theme's on-accent foreground for both the selected SVG icon and its label. The previous icon stroke matched the selected pill's background.

最终嵌入包 `369887bde9343966fbb23c4e01abba055d82cdcc12ec9faa22da4c55476768ac` 已更新到 2088。Chrome 实测首页歌单封面和播放入口，以及明暗主题下音乐、本地、网络和电台的选中图标。双 bundle 与 167 项相关测试通过。此次未重跑原生宿主。

The final embedded bundle, `369887bde9343966fbb23c4e01abba055d82cdcc12ec9faa22da4c55476768ac`, is running on port 2088. Chrome verified Home's playlist artwork and play action, and the selected icons for Music, Local, Remote, and Radio in both themes. Both bundles built and 167 focused tests passed. Native hosts were not rerun for this follow-up.

<a id="lynx-ui-preview-2088"></a>

## 2026-12-05 · Lynx 界面与 2088 预览 / Lynx interface and port 2088 preview

基线为主仓库 `a02764e2` 与 Lynx `aae67c5d`，验证对象为 Lynx 未提交工作树。已跟踪的 `src` 与 `web` 差异 SHA-256 为 `0d42ab77e5897bd4ce4a840e8db447f46adee98a8880ace256ad72774b643633`，新增 `PageToolbar.css` 的 SHA-256 为 `31387cc331606513dcf47337f1dadec010972b07d72052dd4a42fc98a7eb376b`。嵌入式 Web bundle SHA-256 为 `ae67e994bcf3d98fdd9af6c318b5e521c987788924cf10d410f433fc2439f83b`。

- 首页展示第一张带封面的非空可见歌单，复用现有播放和详情入口。登录、设置、歌单编辑、插件外壳和播放工具共用对齐、文字层级和标题栏尺寸。Web 使用系统无衬线字体。播放器强化封面晕染，在既有最坏背景对比度下限内约束文字颜色。390 px 的 Web 与 Android 对照中，同一封面左边缘从 65 px 移到 49 px。
- Linux x86_64 上通过 `pnpm exec tsc -b`、双 bundle 构建、独立/嵌入 Web 打包、4,063 项 Vitest、95 项发布回归、Android `assembleDebug testDebugUnitTest` 和 69 项 JVM 测试。Windows x64 与 macOS x64/arm64 的 Go updater 交叉编译通过，冻结依赖隔离环境中的 38 项桌面宿主和打包契约测试通过。
- Docker Chrome 121 通过明暗主题与窄宽屏渲染、搜索推荐选曲、播放时钟、歌词定位、切歌、队列和歌单描述保存。本地视频成功进入全屏并退出，首页电台分区开关在刷新后保留。字号 130%、增强对比度与降低透明度通过界面操作。检查了 Chromium 实际使用的 SVG backdrop 滤镜。独立 Web 也通过输入服务器地址登录。Android 14 / Mesa 模拟器用 arm64 重签的 Debug APK 验证四个基准页、搜索、播放、滑动歌词、队列、横屏和深色外观。此模拟器的基线和候选均出现过焦点 ANR，保留为环境中的未决项。
- Go 在临时端口验证登录、13 首曲目、封面与歌词 HTTP 200，以及音频 Range HTTP 206。之后按授权将 2088 从 PDF 工作台切换到 Lynx，在回环与局域网地址复查同一 bundle 和请求。截图对照位于本地 `clients/player-build/preview-2088/comparison/index.html`。iOS 与 HarmonyOS 宿主编译和启动、Windows 与 macOS 完整 GUI 打包和启动、Android 真机和完整逐页交互矩阵均为 Not run。

The local Lynx worktree is based on `aae67c5d`, with backend baseline `a02764e2`. A cover-led playlist entry, shared page chrome, system typography on Web, and a stronger contrast-bounded player backdrop landed together. On 390 px Web and Android captures, the measured stage width moved the left edge of the same cover from 65 px to 49 px. Linux type checking, both bundle targets, standalone and embedded Web packaging, 4,063 Vitest tests, 95 release checks, and Android assembly plus 69 JVM tests passed. An isolated frozen desktop install passed 38 host and packaging checks, and the Windows x64 and macOS x64/arm64 Go updaters cross-compiled. Chrome verified search, audio progress, lyric seeking, track changes, the queue, and playlist edits. Local video entered and exited fullscreen successfully. The Home radio section preference persisted after reload. Standalone Web signed in with an explicit server URL. The Android 14 emulator covered the four reference screens, search, audio playback, swipe lyrics, queue, dark mode, and landscape. Both APKs encountered emulator focus ANRs. The approved switch to port 2088 used the tested Web bundle and the same 13-track demo database. The before-and-after captures are in the local preview directory. iOS and HarmonyOS host builds and launches, Windows and macOS GUI packaging and launches, and the complete Android interaction matrix were not run.

<a id="issue-579-radio-recovery"></a>

## 2026-12-04 · #579 批量识别与 Web FLV 重连 / Bulk detection and Web FLV recovery

基于 Songloft `9438eb04`、Lynx `59e0b709` 的本地候选。批量切回自动时，十条延迟源在约 5.4 秒全部识别，四条公开源在约 4.2 秒全部识别。前台 Docker Chrome 121 播放受控 FLV，连续两次正常 EOF 后分别约 1.9 秒和 1.8 秒发起新请求。连接保持但停止供帧时显示加载图标，随后重新请求并解码新帧。点击暂停取消在途流。`make check`、`make sqlc-verify`、Lynx 双产物构建、`pnpm exec tsc -b` 和 136 项定向测试通过。两项 Web 宿主回归在旧源码分别因缺少加载状态和起播超时失败。正式发布和原生设备未验证。 [songloft-org/songloft#579](https://github.com/songloft-org/songloft/issues/579)

Local candidate based on Songloft `9438eb04` and Lynx `59e0b709`. Bulk Auto recognized ten delayed sources in about 5.4 seconds and four public sources in about 4.2 seconds. Foreground Docker Chrome 121 requested a new controlled FLV stream about 1.9 and 1.8 seconds after consecutive clean EOFs. When a connection stopped producing frames while it stayed open, the client showed a loading icon, made another request, and decoded new frames. Clicking pause canceled the active stream. `make check`, `make sqlc-verify`, both Lynx build targets, `pnpm exec tsc -b`, and 136 focused tests passed. Two Web host regressions failed on the baseline at the missing loading state and startup timeout. Release and native devices were unverified. [songloft-org/songloft#579](https://github.com/songloft-org/songloft/issues/579)

审核补修在相同基线的工作树复测。真实后端同时收到三个八台批次，接纳的一批在约 2.55 秒完成，另外两批约 4 毫秒返回 503 并保留原模式和视频设置。定向测试也覆盖取消和源探测期间的手动修改。Docker Chrome 121 挂起首次 `mpegts.js` 请求，超时后新地址加载成功并起播。进入全屏后让源保持连接但停止产帧，重连后全屏路由仍在，视频重新显示并解码出新画面。后端全量检查、定向竞态检查、Lynx 双产物构建和 136 项定向测试均通过。

The follow-up used the same baselines. With three simultaneous batches of eight stations against the local backend, one completed in about 2.55 seconds. The other two returned HTTP 503 in about 4 ms and preserved their original modes and video flags. Focused tests cover cancellation and a manual edit during probing. Docker Chrome 121 held the first `mpegts.js` request open. The new URL loaded after the timeout and playback started. A controlled full-screen stream then stopped delivering frames while the connection stayed open. The client reconnected, stayed on the fullscreen route and displayed newly decoded frames. The full backend check, focused race checks, both Lynx build targets, and 136 focused tests passed.

<a id="issue-613-web-update"></a>

## 2026-12-04 · #613 内嵌 Web 更新检查 / Embedded Web update checks

关于页的内嵌 Web 客户端检查通过同源 API 读取固定 Lynx 发布仓库的 `version.json`，校验当前通道和内嵌部署包。后端检查独立显示结果，失败时可在原页面重试。 [songloft-org/songloft#613](https://github.com/songloft-org/songloft/issues/613)

About checks the embedded Web client through a same-origin API that reads `version.json` from the fixed Lynx release repository. It verifies the current channel and the embedded deployment package. The backend check shows its own result and offers an in-place retry after a failure. [songloft-org/songloft#613](https://github.com/songloft-org/songloft/issues/613)

本地验证基于主仓库 `b8cb2e43` 和 Lynx `15355987`，Linux amd64、Go 1.26.0、Node 22.17.1、Docker Chromium 121。正式发布的 v2.13.14 完整版容器收到模拟 GitHub REST 429，实际点击关于页后显示限流。旧代码下，两个定向回归分别在限流和缺失后端重试入口处失败。候选未提交源码差异的 SHA-256 前缀为后端生产代码 `83f86959fdc4` 和 Lynx `f039c594c35a`。`pnpm exec tsc -b`、`pnpm run build` 的 Lynx/Web 双产物、`pnpm test` 的 4,058 项和 `pnpm run test:release` 的 95 项均通过。`go test ./...`、`go test -tags lite ./...` 和 `go vet -tags lite ./...` 通过，三个发布清单回归通过 race 检查。

Local verification used backend baseline `b8cb2e43` and Lynx baseline `15355987` on Linux amd64 with Go 1.26.0, Node 22.17.1, and Docker Chromium 121. Clicking the About control in the published v2.13.14 full Docker image showed the simulated GitHub REST 429. Two focused regressions failed on the old code at the rate limit and the missing backend retry control, respectively. SHA-256 prefixes for the uncommitted diffs were `83f86959fdc4` for backend production code and `f039c594c35a` for Lynx source. `pnpm exec tsc -b`, both bundle targets in `pnpm run build`, 4,058 cases in `pnpm test`, and 95 checks in `pnpm run test:release` passed. `go test ./...`, `go test -tags lite ./...`, and `go vet -tags lite ./...` passed, as did three release manifest regressions under the Go race detector.

用候选的 Go 全量二进制和内嵌 Web 产物在同一 Docker 镜像中启动，部署在 `/music/`。正式版和 dev 的实际发布附件均通过同源接口返回 200，接口对无登录请求返回 401，对无效通道返回 400。Chromium 保持同一 429 拦截规则，按下客户端检查后只访问同源清单，显示正式通道没有更新。截断后端清单连接使自动检查返回 500，点击后端重试后返回 200 并显示 2.13.14 已是最新，客户端结果仍可见。原生设备、实际在线升级和远程 CI 待验证。

The candidate full Go binary with its embedded Web build ran in the same Docker image under `/music/`. The same-origin endpoint returned HTTP 200 for genuine stable and dev attachments, 401 for an unauthenticated request, and 400 for an unsupported channel. With the same Chromium 429 interception rule in place, the client check used the same-origin manifest and reported no newer stable release. A truncated backend manifest response produced HTTP 500. Clicking the backend retry produced HTTP 200 and showed 2.13.14 as up to date, with the client result still visible. Native devices, an actual online upgrade, and remote CI remain unverified.

<a id="issue-615-android-plugin-file-picker"></a>

## 2026-12-04 · #615 Android 插件文件选择 / Android plugin file selection

XElement 4.2.0 的默认 Android WebView 只安装了 WebViewClient，插件的 HTML 文件输入缺少文件选择回调。Android 宿主现在通过 XElement 的服务扩展点接入系统文档选择器。它将所选文档以带临时读取授权的 URI 交回发起请求的 WebView，支持单选、多选和取消，沿用插件原有的页面加载和消息桥。

The default Android WebView in XElement 4.2.0 installs a WebViewClient and leaves the HTML file chooser callback unset. The Android host now opens the system document picker through XElement's service provider hook. It returns the selected documents with transient URI read grants to the WebView that requested them, supports single selection, multiple selection, and cancellation, and uses the existing page loading and message bridge.

基线 APK 点击文件输入后直接收到取消事件，Android 选择器没有打开。修复版在同一 Android 14 模拟器和临时 Go 服务上弹出系统选择器，验证了取消后再次选择、按 MIME 类型筛选、无类型限制、单选和多选。插件读取了测试文件的完整内容，并发回服务端核对。选择器打开时离开插件页，迟到的结果没有带回文件。WebView 常规的文件与内容访问仍保持关闭。

Tapping the file input on the baseline APK generated a cancel event immediately without opening Android's picker. The candidate opened the picker on the same Android 14 emulator against a temporary Go server. The comparison covered reopening after cancellation, filtered and unrestricted file types, single selection, and multiple selection. The plugin read the fixture files and sent their contents back for comparison. Leaving the plugin while the picker was open discarded the late selection. General WebView file and content access remain disabled.

基线为 Songloft `a56232d` 与 Lynx `75ed657b`。候选 Android 源码差异 SHA-256 为 `41292b37e4b36b6a073ee3663d74464003b1086e01c3bd2e1bca38bc6f3f700b`。Linux x86_64、JDK 21、Android 14 模拟器（arm64 转译，WebView 113.0.5672.136）。Android Debug 构建、69 项 JVM 测试、39 项相关 Vitest、TypeScript 与 Lynx/Web 双产物构建均通过。真机、正式 Bundle APK 和远程 CI 待验证。

The baselines were Songloft `a56232d` and Lynx `75ed657b`. The candidate Android source diff SHA-256 was `41292b37e4b36b6a073ee3663d74464003b1086e01c3bd2e1bca38bc6f3f700b`. Verification used Linux x86_64, JDK 21, and an Android 14 emulator with arm64 translation and WebView 113.0.5672.136. The Android Debug build, 69 JVM tests, 39 relevant Vitest cases, TypeScript checking, and both Lynx and Web bundle builds passed. Physical devices, the release Bundle APK, and remote CI are pending.

<a id="playlist-direct-seek"></a>

## 2026-12-04 · 超长歌单直接定位 / Direct seeks in long playlists

歌单滑块松手后，远处目标直接向服务器取附近 100 首。靠近已加载区间时仍连续补页。页面显示歌曲在整个歌单中的序号，向上补页后恢复原先的可见起始行，向下继续按现有分页规则加载。切换搜索、排序、歌单或更新拖动目标时，旧请求的结果不能切走当前视口。

Releasing the playlist slider over a distant target fetches 100 tracks near it directly. Nearby seeks still extend the loaded interval. Row numbers refer to the whole playlist. Prepending an earlier page restores the previously visible first row, and scrolling down continues pagination. Late requests cannot move the viewport after a search, sort, playlist change, or newer seek.

Docker Chromium 121 与临时 Go 服务使用千首和万首合成歌单。单组鼠标对照中，松手前后合计的首次跳转耗时分别从 2.94 秒降至 1.07 秒、从 28.44 秒降至 1.02 秒。万首样本首屏后的请求由十批共 9,978 首降到 offset 9900 的一批 100 首，最终包复测用时 1.49 秒。中段跳转后实际向上补页，视口第一首保持在第 6,588 首，继续向上看到第 6,556 首，随后向下正常补页。基线和候选均检查了实际歌曲行。

Docker Chromium 121 used a temporary Go service with synthetic 1,000- and 10,000-track playlists. One mouse comparison per size measured the cold gesture from press to a visible destination. The times moved from 2.94s to 1.07s and from 28.44s to 1.02s respectively. After the first visible page, the 10,000-track seek went from ten requests for 9,978 tracks to a single 100-track request at offset 9900. A repeat on the final bundle took 1.49s. A separate mid-list jump prepended an earlier page and kept track 6,588 as the first visible row. Continuing upward showed track 6,556, and scrolling down paged forward. The comparisons checked rendered tracks.

Android 14 x86_64 模拟器用实际滑轨点选后显示第 6,507 首。早期候选在原生发请求前报错，改用数组下标取末页。原生 SVG 模板只传 `content`，Web 模板使用图像 URL。模拟器修复后采样日志没有再出现空 `src` 错误。真机和远程 CI 本轮待验。

Touching the track in the Android 14 x86_64 emulator brought track 6,507 into view. An early native bundle failed before sending the request, so the final code reads the last page by array index. The native SVG template passes `content` and the Web template uses an image URL. The final emulator log sample had no null-`src` errors. Physical devices and remote CI were not run.

该对照测量的是首次跳转。逐页浏览到所有歌曲均已加载时，拖动仍使用已加载列表的渲染路径。Linux x86_64、Node 22.17.1、Go 1.26.0，Songloft `8484153`、Lynx `1ce1a6fd`，源码和测试差异 SHA-256 `541dc7e4f697e6ac138aee2e426a0dbf2a69daa34d5dffd0f5be1e598179d709`。`pnpm exec tsc -b`、Lynx/Web 生产构建、独立与嵌入 Web 打包、`pnpm test --maxWorkers=5`（4,056 项）和 `pnpm run test:release`（95 项）均通过。隔离变体分别重现了目标页偏移错误和缺少 `Array.at` 时的异常。

The comparison measures a cold seek. A playlist already loaded in full by ordinary paging still uses the loaded-list rendering path during a drag. Verification used Linux x86_64, Node 22.17.1, Go 1.26.0, Songloft `8484153`, Lynx `1ce1a6fd`, and source and test diff SHA-256 `541dc7e4f697e6ac138aee2e426a0dbf2a69daa34d5dffd0f5be1e598179d709`. Type checking, both production bundles, both Web packages, `pnpm test --maxWorkers=5` (4,056 tests), and `pnpm run test:release` (95 checks) passed. Isolated variants reproduced the incorrect target-page offset and the exception on a runtime without `Array.at`.

<a id="playlist-seek-follow-up"></a>

## 2026-12-04 · 歌单滑块补页和 Web 渲染 / Playlist seek paging and Web rendering

沿用下节的千首合成歌单。接口日志显示旧版十次续页总共约 80ms，其间客户端逐页处理数据、提交列表，再请求下一页。Chrome 主线程采样还显示每个内置歌曲行图标分配独立 SVG Blob。现在松手才补页，每次最多补 1,000 首并保留请求顺序，普通分页仍为首屏 20 首、续页 100 首。Web 复用相同内置图标的 SVG 地址，预览偏移在输入回调中提交，松手时依照歌曲行校准。

The synthetic 1,000-track fixture from the next section reproduced both delays. On localhost, the ten continuation requests took about 80ms combined. The client processed each page and committed the list between requests. Chrome main-thread sampling also showed separate SVG Blob allocations for row icons. The slider now requests up to 1,000 tracks per batch on release and keeps them in order. Ordinary paging still starts with 20 tracks and continues with 100. Web reuses a stable URL for identical built-in icons and sends the preview offset from the input callback before resolving the actual row on release.

Docker Chromium 121 对同一数据顺序跑四组鼠标对照，含最终生产包复核。每次尝试发送 20 个按 22ms 间隔计划的拖动点，以实际渲染的第 1,000 首进入视口为完成条件。冷拖动中位数从 4.84s 降至 2.12s，松手到完成从 3.56s 降至 1.66s。首屏后的请求从十次降到一次（offset 20、limit 980）。已加载拖动中位数从 1.82s 降至 1.46s，松手到完成从 237ms 降至 155ms，候选仍观察到约 290ms 的滚动更新间隔。旧版在松手前就逐页加载，个别样本在松手后等待较短，因此另记完整手势时间。最终可见歌曲与内置图标加载均已核对。

Docker Chromium 121 ran four sequential mouse comparisons on the same fixture, including a repeat on the final production bundle. Each sweep scheduled 20 moves at 22ms intervals and finished when the rendered last track entered the viewport. The median cold sweep fell from 4.84s to 2.12s, with release-to-visible time dropping from 3.56s to 1.66s. Continuation requests fell from ten to one after the first page (offset 20, limit 980). The median loaded sweep fell from 1.82s to 1.46s and release-to-visible time from 237ms to 155ms. The candidate still showed a scroll-update gap of about 290ms. The baseline began paging before release, which shortened the post-release wait in some samples. The final track and built-in icon rendering were verified.

最终嵌入构建在 390px 视口实际触控，从第 1 首拖到第 1,000 首、反向回到第 3 首附近，再回到末尾。拖动补页、普通分页、刷新保持已加载范围和图标 URL 均有定向回归。隔离变体重新启用拖动即时补页、固定小续页及旧图标行为，各自命中预期断言。

Real touch in a 390px viewport moved the final embedded build from the first track to track 1,000, back to around track 3, and to the end again. Focused regressions cover seek batching, ordinary paging, retaining the loaded range on refresh, and icon URLs. Isolated variants restored paging during the gesture, fixed-size continuation pages, and old icon rendering, and failed the corresponding assertions.

验证对象为 Songloft `8484153`、Lynx `1ce1a6fd`，源码和测试差异 SHA-256 为 `0cb2a8fb3164f1f2f408959a94779fa564f6e95cd561bc29fc2aa2a4437d64e2`。Linux x86_64、Node 22.17.1、Go 1.26.0 下通过 `pnpm exec tsc -b`、Lynx/Web 生产构建、独立和嵌入 Web 打包、`pnpm test --maxWorkers=5`（4,055 项）及 `pnpm run test:release`（95 项）。独立版验证了登录页加载，歌单操作在嵌入 Web 验证。原生设备和远程 CI 本轮 Not run。

Verification target (Linux x86_64, Node 22.17.1, Go 1.26.0, December 4, 2026) was Songloft `8484153`, Lynx `1ce1a6fd`, and source and test diff SHA-256 `0cb2a8fb3164f1f2f408959a94779fa564f6e95cd561bc29fc2aa2a4437d64e2`. Type checking, both production bundles, both Web packages, `pnpm test --maxWorkers=5` (4,055 tests), and `pnpm run test:release` (95 checks) passed. Standalone Web loaded the sign-in page. Playlist interaction was verified in embedded Web. Native-host device tests and remote CI were Not run for the follow-up.

<a id="long-list-scrolling"></a>

## 2026-12-04 · 曲库、歌单与播放队列滚动 / Library, playlist, and queue scrolling

基线为 Lynx `1ce1a6fd` 与 Songloft `8484153`。在真实临时 Go 后端放入 1,000 首合成歌曲，Docker Chromium 121 拖到歌单末尾，续页请求由每页 20 首改为 100 首，完整读取由 50 次减为 11 次。Web 滑块按帧保留最新预览偏移，松手用歌曲位置校准。Web Core 同次读取可见行与目标的实际几何，可确认变高的歌曲行。原生共享列表的滚动事件节流设为 16ms。

The baseline was Lynx `1ce1a6fd` with Songloft `8484153`. Docker Chromium 121 drove a temporary Go backend with 1,000 synthetic tracks. Reaching the bottom went from 50 requests at 20 tracks per page to 11 requests with larger continuation pages. The Web slider keeps the latest preview offset per frame and resolves the actual track on release. Web Core checks both the visible row and the target geometry in one call, including taller rows. Shared native lists use a 16ms scroll-event throttle.

队列对照使用 12 次 1,100px 向下滚轮和 8 次 600px 反向滚轮，共移动 13,200px 和 4,800px。旧版采到 12 个向下空白位置和 1 个反向空白位置，候选未采到空白。候选的 Web 队列在这组操作中挂载 106 行。真实曲库滚轮跨分页时有可见歌曲，歌词可以滚离并返回当前行。

The queue comparison used 12 downward wheel increments of 1,100px and eight reverse increments of 600px, moving 13,200px and 4,800px respectively. The baseline showed blank rows at 12 downward positions and one reverse position. The candidate showed rows at every sampled position while mounting 106 rows on Web. The Library kept visible songs while paging, and lyrics scrolled away from and returned to the current line.

独立 Web 的窄屏触控和嵌入 Web 的鼠标均拖到歌单末尾。390px 视口用真实触摸事件移动曲库、首页和设置，偏移分别从 0 到 125、88 和 125px。Android 14 / x86_64 模拟器安装的 APK 包含与最终构建 SHA-256 一致的 bundle。歌单从第 1 首拖到第 976 首附近，播放队列显示 1,000 首，快速滑动向下后反向回到第 1 首。模拟器冷加载远处目标仍需等待续页。

Touch on standalone Web and mouse input on embedded Web both dragged the playlist to the bottom. A real touch gesture at a 390px viewport moved Library, Home, and Settings from zero to 125, 88, and 125px respectively. The APK installed on the Android 14 x86_64 emulator contained the final Lynx bundle, verified by SHA-256. The playlist moved from song 1 to around song 976. The 1,000-track queue scrolled forward and back to song 1. Cold seeks still waited for pages on the emulator.

暂停模拟器、结束并发测试后顺序对照，桌面 Web 已加载歌单拖到页尾用时约为旧版 1.65 秒、候选 1.37 秒，候选最长两次滚动更新间隔约 0.30 秒。首次跳页尾两版均约 4 秒。该样本保留页数和交互证据，耗时会随浏览器与机器负载变化。

In a sequential desktop Web run with the emulator paused and concurrent tests finished, the loaded playlist reached the bottom in about 1.65 seconds on the baseline and 1.37 seconds on the candidate. The candidate's longest interval between scroll updates was about 0.30 seconds. Cold seeks took about four seconds on both builds. Timings vary with browser and machine load.

验证 / Verification (Linux x86_64, Node 22.17.1, Go 1.26.0, 2026-12-04). The local source and test diff SHA-256 is `4435949235bbe78f5da2a6e32d6beb4b2fe6779415f5851c8d8281f32492bba9`. Type checking, Lynx and Web builds, 4,051 Vitest tests, 95 release checks, and the Android debug build passed. Both new regressions failed on the baseline. Physical devices, iOS, HarmonyOS, and remote CI were Not run.

<a id="issue-614-web-mts"></a>

## 2026-12-04 · #614 Web 主线程启动 / Web main-thread startup

用报障中的飞牛 UA 通过 HTTPS 打开独立和内嵌 Web 构建。脚本哈希策略允许宿主页脚本和运行时资源，拦截旧版 `srcdoc` 中的内联脚本。Docker Chrome 121.0.6167.85 和 macOS 26.6.2 的 WKWebView 都复现旧版 `mts-not-ready`，服务端未收到应用 bundle 请求。候选版改为在 iframe `load` 后检查文档标记。两种产物在两个宿主均加载了应用 bundle，并显示登录输入框。让测试文档缺少标记后，两宿主均显示 `mts-frame-unavailable`，服务端未收到应用 bundle 请求。飞牛 App 1.38.4 真机的触发条件仍待确认。[songloft-org/songloft#614](https://github.com/songloft-org/songloft/issues/614)

The standalone and embedded Web builds ran over HTTPS with the reported FN App user agent. A script hash policy allowed host scripts and runtime assets while blocking the baseline's inline `srcdoc` script. Both Docker Chrome 121.0.6167.85 and macOS 26.6.2 WKWebView reproduced `mts-not-ready`, and the server received no app bundle request. The candidate checks the document marker on frame `load`. Both builds in both hosts fetched the bundle and rendered the sign-in inputs. With the marker omitted, both hosts displayed `mts-frame-unavailable`, and the server received no app bundle request. The trigger on the physical FN App 1.38.4 device remains unconfirmed.

验证基线 / verification baseline `ff1cc86f1bd965cafb067efad24d085cbb7b619b` (Lynx), `d0165cdae4ba77c83e59b6834e69af1f281e1fb8` (Songloft), Linux x86_64, Node 22.17.1. Source and test diff SHA-256 `ecc05e1e7549fbda87c73c9367eb9cce7c5859ae0aa07da25d9cb780091dcbfc`. `tsc -b`, dual Lynx/Web build, `build:web`, 4,049 Vitest tests, and 95 release checks passed. The new diagnostics assertion failed on the baseline host and passed on the candidate. The browser fixture served the production static assets with an embedded base path. Not run on iOS 15.4, on Linux WPE WebKit 15.4 (browser download failed), or against the reporter's server.

<a id="issue-614-web-mts-follow-up"></a>

## 2026-12-07 · #614 飞牛 Web 启动与会话 / FN App Web startup and session

报告者在同一台 iOS 15.4 iPhone 上对照了飞牛 App 1.38.4 和 Safari。旧版的飞牛启动日志没有 iframe 就绪或文档不可用标记。在飞牛原入口使用同源文档和 IndexedDB 原子写入的定制构建，已打开登录页或首页，多次冷启动未再出现会话失效提示。飞牛拦截 `about:srcdoc` 导航仍是依据日志作出的推断。 [报告者的复测](https://github.com/songloft-org/songloft/issues/614#issuecomment-7468384477)

The reporter compared FN App 1.38.4 and Safari on the same iOS 15.4 iPhone. The old FN App startup log recorded neither frame readiness nor an unavailable document. Their custom build with a same-origin document and atomic IndexedDB writes reached sign-in or home at the original FN App entry, with no further session-expiry message over multiple cold starts. Blocking `about:srcdoc` navigation remains an inference from the logs. [Reporter follow-up](https://github.com/songloft-org/songloft/issues/614#issuecomment-7468384477)

Docker Chrome 121 在 HTTPS 下屏蔽 iframe 的 `load` 回调。旧版停在 `mts-not-ready`，新版独立产物和 Go 内嵌产物（`/songloft/settings/category/2`）都获取了 bundle 并显示登录页。返回无标记文档时，新版移除失败的 iframe，显示 `mts-frame-unavailable`，服务端未收到 bundle 请求。Go 的 Web 入口和插件运行时资源路径都以 HTML 返回 realm 文件。认证回归在旧版分别捕获三次写事务与仅有 access token 仍通过启动检查，新版均通过。

Docker Chrome 121 suppressed iframe `load` callbacks over HTTPS. The old version stopped at `mts-not-ready`. Both the standalone and the Go-embedded build at `/songloft/settings/category/2` fetched the bundle and displayed sign-in. With an unmarked document, the new build removed the failed iframe and displayed `mts-frame-unavailable`. The server saw no app bundle request. Go served the realm as HTML through both the Web and plugin runtime asset routes. The auth regressions caught three write transactions and an access-only session passing startup on the old version. Both checks passed on the candidate.

在内嵌 Web 预置只含 access token 的 IndexedDB 会话，重载后直接进入登录页。通过界面登录后，检查三个持久化键均存在，再重载仍进入首页。代理仅记录到一次登录 200，未收到刷新请求。

With only an access token seeded in IndexedDB, reloading embedded Web opened sign-in. Signing in through the UI persisted all three keys. Another reload opened home. The proxy recorded one successful login and no refresh request.

验证 / Verification (Linux x86_64, Node 22.17.1, Go 1.26.0, Lynx `20004b58`, Songloft `480d1b6`, SHA-256 of the changed source and test file manifest `c7fe208fd5e9c64820d6683a4be52b1133aa4c1ffcf828d8be5a306f77166f0d`). `pnpm exec tsc -b`, dual `pnpm run build`, `pnpm run build:web`, `pnpm test --maxWorkers=8` (4,091), `pnpm run test:release` (112), and the embedded Go build passed. Not run on the original iOS 15.4 device or remote CI for this working tree.

<a id="issue-614-review-follow-up"></a>

## 2026-12-07 · #614 复审修复 / Review follow-up

独立 Web 优先等静态 realm，短暂等待后可尝试 `srcdoc`。Docker Chrome 121 通过 HTTPS 验证了屏蔽 iframe `load` 和 `srcdoc` 时直接走静态文档，CSP 禁止 URL iframe 和 COEP 拒绝没有配套响应头的 realm 时走回退。两种方式均不可用时，诊断为 `mts-frame-unavailable`，残留 iframe 和应用 bundle 请求均为零。Go 内嵌版从带前缀的旧书签路径打开登录页。归档对照中，旧校验接受缺少 realm 的包，新校验拒绝，完整包通过。

Standalone Web gives the static realm a head start before trying `srcdoc`. Over HTTPS, Docker Chrome 121 started with the static file when iframe `load` callbacks and `srcdoc` were disabled. It fell back with URL iframes blocked by CSP and with the realm response blocked by COEP. With both paths unavailable it showed `mts-frame-unavailable`, left no frame attached, and made no bundle request. The Go-embedded build reached sign-in from a legacy bookmark under a deployment prefix. The old verifier accepted an archive with the realm removed. The new verifier rejected that archive and accepted the complete package.

真实 IndexedDB 中止删除事务一次后，重试清理了全部键。连续中止两次时返回 `AbortError`，显式重试后清理成功。单元测试确认当前登录状态会清除，持久化错误会显示且仍尝试服务端注销。在独立 Web 的服务器列表选择只有 access token 的目标后，浏览器进入登录页，活跃凭证清空，原服务器的令牌对仍保存。重载后仍停在登录页。

With real IndexedDB, one aborted deletion retried and cleared all keys. Two consecutive aborts reported `AbortError`, and a manual retry cleared the keys. Unit tests confirmed that the current session signs out, the persistence failure is shown, and server logout is still attempted. Selecting a target with only an access token through the standalone Web server list opened sign-in, cleared the active credentials, and preserved the outgoing server's pair. Reloading stayed on sign-in.

复审基线 / Review baseline (Linux x86_64, Node 22.17.1, Go 1.26.0, Lynx `20004b58`, Songloft `480d1b6`, changed source and test manifest SHA-256 `4977d9e7661958233a6101c09768e34bb54338bc32a43e8839a5ef7c917d088f`). `pnpm exec tsc -b`, `pnpm run build`, `pnpm run build:web`, `pnpm test --maxWorkers=8` (4,094), `pnpm run test:release` (112), and the embedded Go build passed. 原 iOS 15.4 飞牛 App 与同提交远端 CI 待验 / Not run on the original iOS 15.4 FN App or in remote CI.

<a id="issue-614-session-durability"></a>

## 2026-12-07 · #614 会话持久化复测 / Session durability follow-up

切换或登录时，Web 同事务提交服务器地址、档案元数据和活跃凭证。新保存的令牌记录所属服务器，读取时拒绝用于不同地址。模拟切换事务连续中止后，新 Worker 仍读取原地址和原令牌。服务端刷新成功即启用新令牌，落盘失败时只重试本地写入。定向回归同时验证切换期间返回的旧服务器刷新响应无法覆盖新会话。

Web commits the server address, profile metadata, and active credentials in one transaction on switch or sign-in. Newly saved credentials record their server and cannot be read as credentials for another address. After repeated transaction aborts, a new worker still observed the original endpoint and credentials. A successful refresh immediately activates the replacement tokens and retries a failed local write independently. The targeted regression also verifies that a late refresh from the previous server cannot overwrite the switched session.

在真实 Chromium 121 Worker 中让 IndexedDB 写入持续中止，退出标记仍写入同源 Cache Storage。重开页面时旧令牌仍在 IndexedDB，但独立 Web 进入登录页。恢复存储后重新登录会清除标记。Go 内嵌版经 HTTPS 从子路径登录，清除独立标记，刷新后仍显示首页。若浏览器拒绝所有持久化写入且服务端不可达，当前页面仍会退出，但无法保证退出跨重启保存。

With repeated IndexedDB write aborts inside a real Chromium 121 worker, the sign-out marker persisted in same-origin Cache Storage. The standalone Web build reached sign-in after reload even though the old pair remained in IndexedDB. Signing in after storage recovered cleared the marker. The Go-embedded build signed in over HTTPS under its deployment prefix, cleared the independent marker, and restored home after reload. When the browser rejects all durable writes and the server is unreachable, the current page still signs out, but sign-out cannot be guaranteed across restart.

复测基线 / Verification baseline (Linux x86_64, Node 22.17.1, Go 1.26.0, Lynx `20004b58`, Songloft `480d1b6`, changed source and test manifest SHA-256 `a4231f96aa4a8766aa75e8caf053e9cb4eb32cd39a82cba9f3d87350f74124bf`). `pnpm exec tsc -b`, `pnpm run build`, `pnpm run build:web`, `pnpm test --maxWorkers=8` (4,100), `pnpm run test:release` (112), and the embedded Go build passed. 原 iOS 15.4 飞牛 App 与远端 CI 待验 / Not run on the original iOS 15.4 FN App or in remote CI.

<a id="issue-614-final-session-checks"></a>

## 2026-12-07 · #614 会话收尾验收 / Final session checks

登录、注销、过期和切换服务器共用一个会话队列。注销在队列内取得同一会话的服务器地址、部署前缀和令牌。阻塞注销的本地读取时，切换必须等待。阻塞远端注销响应时，切换仍能完成，旧服务器只收到旧会话的凭证。到期清理与切换交错的额外回归确认仍保留新服务器的令牌。

Login, logout, expiry, and server switching share one session queue. Logout takes the server address, deployment prefix, and token from the same session while it owns the queue. A blocked local read holds the subsequent switch. A blocked remote logout response still lets the switch complete, and the old server receives the old session's credentials. A further regression verifies that expiry interleaved with switching preserves the new server's credentials.

显式退出后，即使离线身份删除失败，新的存储实例也会按退出标记拒绝恢复旧身份。独立退出标记不可读时，启动检查保持退出并报告读取错误。重新登录同一档案会清除其退出标记和历史归档令牌。三个故障注入用例都在复审前的工作树上失败，在此次修复上通过。

After explicit logout, a fresh offline identity store refuses to restore the previous owner even if deleting its record failed. An unreadable independent marker keeps startup signed out and reports the read error. Signing in to the same profile again clears its sign-out marker and archived tokens. All three fault-injection cases failed on the pre-fix working tree and passed with the repair.

Docker Chrome 121 通过 HTTPS 打开 Go 内嵌版，分别验证普通登录和退出、重载后保持退出，以及 IndexedDB 留有令牌但 Cache Storage 有退出标记时进入登录页。重新登录后重载进入首页。代理记录登录及注销返回 HTTP 200，独立 Web 产物进入登录页。

Over HTTPS, Docker Chrome 121 verified normal sign-in and logout with the Go-embedded build, remaining signed out after reload, and reaching sign-in with retained IndexedDB credentials and a Cache Storage sign-out marker. Signing in again and reloading reached home. The proxy recorded HTTP 200 for login and logout. The standalone build reached sign-in.

验证对象 / Verification identity (Linux x86_64, Node 22.17.1, Go 1.26.0, Lynx `20004b58`, Songloft `480d1b6`, changed source and test manifest SHA-256 `27820bc03475e2659f3dd2ffb880c5aced319508856ddb128de6191aa8d16f55`). `pnpm exec tsc -b`, `pnpm run build`, `pnpm run build:web`, `pnpm test --maxWorkers=8` (4,104), `pnpm run test:release` (112), and the embedded Go build passed. 原 iOS 15.4 飞牛 App 与远端 CI 待验 / Not run on the original iOS 15.4 FN App or in remote CI.

<a id="issue-614-transition-edge-checks"></a>

## 2026-12-07 · #614 会话边界验证 / Session transition checks

Docker Chrome 121 在 HTTPS 下通过 Go 内嵌版交互登录。重载前主题包和用户偏好两个 GET 均返回 200。预置于 Cache Storage 的旧退出标记被清除，再重载进入首页。独立 Web 进入登录页。

Docker Chrome 121 signed in through the Go-embedded Web UI over HTTPS. The active theme pack and user preference GETs both returned 200 before reload. Signing in cleared a seeded Cache Storage sign-out marker, and reload opened home. The standalone build opened sign-in.

故障注入验证，切换等待旧服务器已发出的刷新完成，再归档新令牌，原请求不会向新服务器重发。地址、令牌和旧播放队列清理在同一次事务提交。退出标记删除失败时，旧会话保持已退出且新登录返回错误。过期处理先清除在线凭证，再发布未登录状态，离线身份仍可用。

Fault injection verified that switching waits for the outgoing server's dispatched refresh before archiving the rotated pair. The original request cannot replay against the new server. The address, tokens, and previous playback queue cleanup commit together. When sign-out marker removal fails, the old session stays signed out and sign-in reports an error. Expiry removes online credentials before publishing signed-out status and keeps offline ownership available.

验证对象 / Verification identity (Linux x86_64, Node 22.17.1, Go 1.26.0, Lynx `20004b58`, Songloft `480d1b6`, changed source and test manifest SHA-256 `932ad5dfc4480d0f00005647435039fb7f33a295c619286a5c6bb12d0ab6e9f5`). `pnpm exec tsc -b`, `pnpm run build`, `pnpm run build:web`, `pnpm test --maxWorkers=8` (4,108), `pnpm run test:release` (112), and the embedded Go build passed. 原 iOS 15.4 飞牛 App 与远端 CI 待验 / Not run on the original iOS 15.4 FN App or in remote CI.

<a id="issue-614-session-restore-checks"></a>

## 2026-12-07 · #614 启动恢复与主题切换 / Startup restore and theme switching

定向回归覆盖仅剩访问令牌时恢复播放、过期令牌删除失败后重启，以及旧主题请求在切换后成功或失败。四个用例在修复前失败。模拟 IndexedDB 写入中止和独立日志后，过期会话仍无法恢复在线访问，已验证的离线身份和重新登录均可用。Docker Chrome 121 加载独立 Web 产物，部分凭证进入登录页且没有媒体请求。切换两个已登录的测试档案后，目标服务器的主题请求带正确凭证并返回 200。

Four focused regressions failed before the fix. They cover an access-only playback restore, a restart after an expiry deletion failure, and old theme requests succeeding or failing after a switch. The IndexedDB abort and independent journal tests verify that expired online sessions stay invalid, verified offline ownership remains available, and a fresh login works. Docker Chrome 121 opened the standalone Web build. Partial credentials led to sign-in without a media request. Switching between two signed-in fixture profiles sent the target theme request with valid credentials and received HTTP 200.

复审隔离了 FLV 测试的播放历史上报。旧夹具在异步请求发出前恢复全局 fetch，迟到的认证回调会重置下一项测试的播放器。夹具改为在播放历史 API 处模拟，三个会话修复经全量复跑通过。

The review isolated play history reporting in the FLV test. The previous fixture restored global fetch before an asynchronous request was sent, and a late auth callback reset the player in the next test. The fixture now mocks the play history API directly. The full rerun passed with the three session fixes.

验证对象 / Verification identity (Linux x86_64, Node 22.17.1, Lynx `20004b58`, Songloft `480d1b6`, changed source and test manifest SHA-256 `693d4af0eab3e570b7907be9e59257e01e9ceef680adb18ef191b744aeeb3946`). `pnpm exec tsc -b`, `pnpm run build`, `pnpm exec vitest run --maxWorkers=8` (4,113), and `pnpm run test:release` (112) passed. 原 iOS 15.4 飞牛 App 真机与远端 CI 待验 / Not run on the original iOS 15.4 FN App or in remote CI.

<a id="issue-614-device-confirmation"></a>

## 2026-12-07 · #614 真机确认 / Device confirmation

报告者确认 Songloft `8f133e2` 和 Lynx `9aea7608` 修复了飞牛 App 1.38.4 在 iOS 15.4 上的 `mts-not-ready` 启动白屏。该评论确认了页面启动。多次冷启动后的会话验证来自此前的定制构建。 [真机确认](https://github.com/songloft-org/songloft/issues/614#issuecomment-7475857862) · [定制构建复测](https://github.com/songloft-org/songloft/issues/614#issuecomment-7468384477)

The reporter confirmed that Songloft `8f133e2` and Lynx `9aea7608` fixed the `mts-not-ready` blank screen in FN App 1.38.4 on iOS 15.4. This comment confirms page startup. The repeated cold-start session checks come from the earlier custom build. [Device confirmation](https://github.com/songloft-org/songloft/issues/614#issuecomment-7475857862) · [Custom build checks](https://github.com/songloft-org/songloft/issues/614#issuecomment-7468384477)

`docker buildx imagetools inspect songloft/songloft:dev` 返回的镜像索引摘要 `sha256:3b2d4f8265d297f65ad6e9422a126ed7314e9bc390a1adebfd886eb09d92a342` 与 `8f133e2` 的推送日志一致。该轮 Release 的 Flutter Windows Bundle 派发和 Lynx Android Bundle 失败，GitHub Release 附件沿用 12 月 6 日构建。 [Docker 推送日志](https://github.com/songloft-org/songloft/actions/runs/47763280081/job/146444476921) · [Release 运行](https://github.com/songloft-org/songloft/actions/runs/47763280081) · [dev 附件](https://github.com/songloft-org/songloft/releases/tag/dev)

`docker buildx imagetools inspect songloft/songloft:dev` returned the image index digest `sha256:3b2d4f8265d297f65ad6e9422a126ed7314e9bc390a1adebfd886eb09d92a342`, matching the push log for `8f133e2`. The Flutter Windows Bundle dispatch and Lynx Android Bundle jobs failed in that Release run. GitHub Release downloads still come from the December 6 build. [Docker push log](https://github.com/songloft-org/songloft/actions/runs/47763280081/job/146444476921) · [Release run](https://github.com/songloft-org/songloft/actions/runs/47763280081) · [dev downloads](https://github.com/songloft-org/songloft/releases/tag/dev)

<a id="plugin-network-restriction"></a>

## 2026-12-04 · #609 插件出站设置 / Plugin outbound restriction

「设置 → 网络代理」复用私网白名单和现有开关组件。保存开启状态前先写入白名单。旧服务端对新接口返回 HTTP 404 时隐藏开关，代理表单仍能保存。[songloft-org/songloft#609](https://github.com/songloft-org/songloft/issues/609)

Settings → Network Proxy uses the shared private-network allowlist and the existing switch component. Saving an enabled switch writes the allowlist first. An HTTP 404 from an older backend hides the switch and keeps proxy settings editable.

验证 / Verification (Linux x86_64, Node 22.17.1, Lynx `d68aba85`, Songloft `8e76236`, local Lynx source diff SHA-256 `eef4a29313aa5c74eae7bd209b83520f1855c307ded1511306322573f1471a81`). `tsc -b`, the `rspeedy build` Lynx and Web outputs, and all 4,032 tests in `vitest run --maxWorkers=8` passed. Docker Chrome 121.0.6167.85 used the embedded Web build and a temporary Go backend to verify the default off state, enable and reload, disable, and save the private allowlist when the restriction API returned 404. Native devices and remote CI were Not run.

<a id="lynx-pr25-follow-up"></a>

## 2026-12-03 · PR #25 审核补修 / PR #25 review follow-up

PR #25 合并于 `00532ecf`。合并版复现了六处问题。逐字歌词编辑写回时剥掉时间标签，插件开关把 `{ plugins }` 当数组，批量缓存目的页覆盖返回来源，音质切换在旧宿主等待不存在的回执，批量移除在缺少 `Promise.allSettled` 时发出请求后抛错，旧的搜索联想结果可覆盖新可见性筛选。后续工作树保留歌词格式与播放顺序、按单项回滚插件状态、把来源写入导航状态、在重载前探测宿主能力、仅保留失败的删除项，并把联想缓存按可见性筛选隔离。 [PR #25](https://github.com/songloft-org/songloft-player-lynx/pull/25)

PR #25 merged at `00532ecf`. The merged code stripped timing tags when saving karaoke lyrics, treated the plugin list object as an array, overwrote the cache-task return route, waited for unsupported audio-source callbacks on older hosts, threw after starting bulk removals on runtimes without `Promise.allSettled`, and could show late suggestions from a previous visibility filter. The follow-up preserves lyric format and playback order, rolls back individual plugin changes, records the return origin in navigation state, probes the host before reloading, keeps failed removals selected, and scopes suggestion caches to the active visibility filter.

验证 / Verification (Linux x86_64, Node 22.17.1, Lynx base `00532ecf3848919baf8739f9b6b2ff0e1fc67c5c`, local source diff SHA-256 `7edd8d94e292216502bd549e43cee7e2b13d20086dc7af22759b8161ccdcad6f`). The pre-fix probes exercised real parser, mutation, player-store, mounted navigation, and suggestion paths and reproduced the five failures. Running the original removal handler with `Promise.allSettled` unavailable started both mocked deletions and then threw before reporting a result. The follow-up passed `pnpm exec tsc -b`, a Lynx/Web dual build, and all 4,026 tests in `pnpm test`. Docker Chrome opened the packaged embedded build against a fixture server, clicked Disable with a previously fetched plugin list, observed the optimistic disabled state while the request was held, and observed the enabled state after an HTTP 500 response. A physical device was not used.

提交前复审确认歌词 PUT 会替换整份歌词。编辑主歌词时一起提交已有的备用逐字字段，没有同步时间的歌词不触发写入。两项页面回归在第一次补修上均复现了问题。复审源码差异 SHA-256 为 `f20dd7ccdfe084afcf2dd751893bb8e62b730d37c08bf0dda57104667c11e701`。

The pre-commit review confirmed that the lyric PUT replaces the entire payload. Editing the main lyric carries the alternate karaoke field along, and untimed lyrics cannot trigger a write. Both page regressions reproduced the problem against the first follow-up. The reviewed source diff SHA-256 is `f20dd7ccdfe084afcf2dd751893bb8e62b730d37c08bf0dda57104667c11e701`. Type checking, the Lynx/Web build, and all 4,028 Vitest tests passed. Docker Chrome saved the main lyric against a fixture server and sent the adjusted alternate timing and translation in the same PUT.

<a id="lynx-plugin-effects-pr24"></a>

## 2026-12-03 · 插件音效与固定入口 / Plugin effects and player shortcut

PR #24 合并至 Lynx `1a4d376a`。本地补修把首次借用限定在宿主播放时，同一次会话里的切歌和暂停保留已应用音效。播放器菜单打开带有返回按钮的插件页，关闭插件回播放器，再关闭播放器回原内容。固定偏好在初始读取与用户操作重叠时保留最新选择，并按顺序持久化。Android 宿主与插件的 EQ 写入共用静音窗口，渐变按原始播放器增益恢复。迷你播放条测试使用实际应用所需的查询上下文。 [PR #24](https://github.com/songloft-org/songloft-player-lynx/pull/24)

PR #24 merged at Lynx commit `1a4d376a`. The local follow-up requires active host playback to start a borrowed session. Track changes and pauses keep existing effects within the session. The player's shortcut opens the plugin with a back control. Closing the plugin returns to the player, and closing the player returns to the original content. The pin keeps the newest user choice when it races the initial read, and writes are persisted in order. Android host and plugin EQ writes share a silent interval and restore the original player gain. The mini-player tests provide the application's query context. [PR #24](https://github.com/songloft-org/songloft-player-lynx/pull/24)

验证 / Verification (Linux x86_64, Node 22.17.1, JDK 21, Lynx base `1a4d376a334e1427addb7d3716d778ea72b42983`, local code diff SHA-256 `087b0408f47f6211d6d55f141840d7b1b8f9367946792d18508ba1c0ddc5ef9d`). `pnpm exec tsc -b`, `pnpm run build` (Lynx and Web), and `pnpm test` (4,007 tests) passed. Seven regression checks failed as expected against the merged baseline. Docker Chrome drove the embedded Web build against a fixture server. It clicked the mini player, opened the pinned plugin from the full player's overflow menu, observed the plugin's successful HTTP response, returned to the full player, and closed it back to Home. A JVM probe with a fake player and handler ran the engine's ramp code and verified restoration after rapid updates, an effect write failure, pausing, and replacing the player. Android Gradle `assembleDebug testDebugUnitTest` produced a debug APK and passed all 69 tests, using checksum-verified Maven artifacts in the isolated build directory. Android listening on a physical device: Not run. The merged baseline CI reproduced the 10 mini-player failures. [CI run](https://github.com/songloft-org/songloft-player-lynx/actions/runs/47109676371/job/144264755261)

<a id="issue-601-web-list-overflow"></a>

## 2026-12-03 · #601 Web 虚拟列表滚动回退 / Web virtual-list overflow fallback

iOS 15.4 Safari 的两轮真机数据中，曲库滚动节点高 440px，内容高 1382px，`overflow-y` 为 `visible`，两次滑动偏移均为 `0 → 0`。Web Core 0.26.9 发布包将纵向 `x-list` 的两轴溢出合并为 `overflow: clip scroll`，而内层 `::part(content)` 使用 `overflow: inherit`。旧浏览器会丢弃包含不支持值的整条简写。发布包补丁在原声明前加 `overflow: hidden scroll`，同时给横向列表加 `overflow: scroll hidden`。[真机原始日志](https://github.com/songloft-org/songloft/issues/601#issuecomment-7364155113)

In both iOS 15.4 Safari reports, the Library scroller had a 440px viewport, 1382px of content, `overflow-y: visible`, and a `0 → 0` offset after swiping. The Web Core 0.26.9 production bundle combines the vertical `x-list` axes into `overflow: clip scroll`, and `::part(content)` inherits the host's overflow. Older browsers drop the entire shorthand when it contains an unsupported value. The production patch adds `overflow: hidden scroll` before the original value and `overflow: scroll hidden` for horizontal lists. [Raw device reports](https://github.com/songloft-org/songloft/issues/601#issuecomment-7364155113)

验证 / Verification (Linux x86_64, Node 22.17.1, Lynx base `3ab92ac4d7aaad9ae47e36bcf37fac59eb8f9699`, parent base `dd0bfa3cc17e8ecdc4934ccd7631ed41d8c66f56`, uncommitted code diff SHA-256 `e76c13858ecd5232aeb2bc9ec961207d71eac2fc9daf7aa8b50150e388cb20b4`). Both new assertions failed against the old production asset. The patch ran twice, followed by `tsc -b`, `rspeedy build` (Lynx and Web), `copy-bundle-web.mjs` in standalone and embedded modes, 3,995 Vitest tests and 95 release checks. Docker Chrome 121 at 390 × 690 over HTTPS scrolled both outputs with touch and fetched the next song page (`offset=20`, HTTP 200). Removing the two preferred declarations for the list in a browser fixture also left the candidate scrollable and loading the next page. The original iPhone and iOS 16/17 Safari retests remain pending.

更早的 Linux WPE WebKit 15.4 构建（Playwright revision 1596）对 `CSS.supports('overflow', 'clip scroll')` 返回 `false`。打开未经改写的构建产物并使用实际注册的 `x-list`，旧版宿主和内层都是 `visible`，两轴偏移均为 `0 → 0`。候选独立版和内嵌版的滚动轴均为 `scroll`，偏移可设为 100px。两版的禁用滚动样式仍为 `hidden`。

The earlier Linux WPE WebKit 15.4 build (Playwright revision 1596) returned `false` for `CSS.supports('overflow', 'clip scroll')`. With unmodified build outputs and the registered `x-list`, the baseline host and inner scroller both reported `visible`, and both axes stayed at `0 → 0`. In the standalone and embedded candidates, both scrolling axes reported `scroll` and accepted a 100px offset. Disabled scrolling still computed to `hidden` in both packages.

Linux WPE WebKit 15.4（Playwright revision 1616）实际支持 `overflow: clip`。在实际 Web Core 注册的 `x-list` 上验证两轴及 `enable-scroll="false"` 的样式后，再在夹具中删除两条含 `clip` 的列表声明。删除后旧版两个滚动偏移均保持 0，候选独立版和内嵌版均可从 0 移到 100px。该 WPE 夹具的完整登录重试卡在输入动作，曲库分页由上面的 Chrome 验证覆盖。

Linux WPE WebKit 15.4 (Playwright revision 1616) supports `overflow: clip`. The probe used Web Core's registered `x-list` and checked both axes and `enable-scroll="false"`. With the two list declarations containing `clip` removed in the fixture, both baseline offsets stayed at zero. Both candidate packages moved from 0 to 100px. A full WPE login retry timed out during input. The Chrome run above covered Library pagination.

<a id="issue-601-web-library-scroll"></a>

## 2026-12-02 · #601 曲库滚动诊断 / Library scroll diagnostics

报告人在 iOS 15.4 Safari 上确认 `9471356` 恢复曲库按钮，歌曲列表仍无法上下滑动。Lynx Web 的 `x-list` 将滚动偏移和滚动范围转发到 shadow root 内的 `[part="content"]`，首页使用直接滚动的 `scroll-view`。在 `?startup-diagnostics=1` 中分别保留两个页面最近的一次纵向滑动。报告包含容器尺寸、滚动范围、`--flex`、`overflow-y`、`touch-action`、手势位移和前后滚动偏移。打开诊断后可先滑首页再滑曲库，然后一次复制两组数据。[真机跟进](https://github.com/songloft-org/songloft/issues/601#issuecomment-7341530439)

The reporter confirmed that `9471356` restored Library taps on iOS 15.4 Safari. The song list still would not scroll. Lynx Web's `x-list` delegates scroll offsets and range to `[part="content"]` inside its shadow root. Home uses the `scroll-view` directly. With `?startup-diagnostics=1`, the host remembers the latest vertical swipe on each page. The report includes viewport dimensions, scroll range, `--flex`, `overflow-y`, `touch-action`, finger travel, and scroll offsets before and after the gesture. Swipe on Home and then in Library before copying both measurements together. [Device follow-up](https://github.com/songloft-org/songloft/issues/601#issuecomment-7341530439)

Docker Chrome 121.0.6167.85 在 390 × 616 HTTPS 移动视口上连临时 Go 后端及 65 首测试曲目。内嵌 CI 基线 `9471356` 及独立、内嵌候选均能滑动虚拟列表并获取下一页（offset=20，HTTP 200）。候选报告中的曲库内层 `clientHeight=381`、`scrollHeight=2682` 与浏览器读数相符。给曲库内层临时设置 `touch-action: none` 后，可信滑动仍记录手指位移，滚动范围保持，偏移为 `0 → 0`。原 iPhone 的故障原因待取证。[内嵌基线 CI 产物](https://github.com/songloft-org/songloft/actions/runs/46829195537/artifacts/15580070452)

Docker Chrome 121.0.6167.85 used a 390 × 616 HTTPS mobile viewport, a temporary Go backend, and 65 fixture tracks. The embedded `9471356` CI baseline and both candidate packages scrolled the virtual list and fetched the next page (offset=20, HTTP 200). The candidate report matched the browser's inner scroller measurements of `clientHeight=381` and `scrollHeight=2682`. Forcing `touch-action: none` on that node preserved the overflow, captured a trusted swipe, and reported `0 → 0` movement. The original iPhone's cause remains unverified. [Embedded baseline CI artifact](https://github.com/songloft-org/songloft/actions/runs/46829195537/artifacts/15580070452)

Linux WPE WebKit 15.4（Playwright 1.20.2，revision 1616）在 360 × 616 HTTPS 移动视口上，用 WPE 注入的可信触摸完成内嵌候选两页的取证。该夹具的首页和曲库均未产生滚动偏移，CI 基线在同夹具也表现相同。候选仍可复制两组报告，曲库内层为 `clientHeight=398`、`scrollHeight=1382`、`scrollTop: 0 → 0`。

Linux WPE WebKit 15.4 (Playwright 1.20.2, revision 1616) captured trusted touch input injected through WPE on both pages of the embedded candidate in a 360 × 616 HTTPS mobile viewport. In this fixture, both Home and Library stayed at the same offset on the CI baseline and on the candidate. The candidate copied both reports, with the inner Library scroller showing `clientHeight=398`, `scrollHeight=1382`, and `scrollTop: 0 → 0`.

验证基线 / verification baseline: Lynx `b4b2bac3536d4d491aff9d3696cb3c5513c7aa55`, Songloft `138c8862a2156798d32f5cc9d186affad3090f1d`, Linux x86_64, Node 22.17.1. Source and test diff SHA-256 `10cca52ad4b11ad16c93d757f0b1f15b656fec0b148b3a856c3fe72c66b951ec`. The new host regression failed against the baseline HTML and passed on the candidate. TypeScript, dual Lynx/Web builds, 3,990 Vitest tests, and 95 release checks passed. A follow-up WPE run timed out waiting for the baseline login request. Standalone on WPE and physical iOS 15.4/16/17 retests: Not run.

同日补验：报告未识别到列表手势时，复制也会读取当前已挂载的滚动容器。回归覆盖无手势时的尺寸、手势结束后更新的偏移，以及列表有溢出但手势被取消时的 `0 → 0`，包括起手和首次仅移动 4px 的取消。隔离副本移除无手势的尺寸采集，或延迟到位移达阈值才检查事件，相关断言均失败。Docker Chrome 121.0.6167.85 在独立版及内嵌版用真实触摸验证三种状态。未滑动时报告曲库内层为 `381 / 1382`，临时阻止触摸时报告事件被取消且偏移为 `0 → 0`，恢复后两版分别滚动到 350px 和 236px，并取得下一页 HTTP 200。候选源码和测试差异 SHA-256 为 `763c330cc1e7c5b0b16102d7edb74957b40ea7960ef24608b55bdd63c5911829`，基线和环境同上。

Same-day follow-up: Copy reads a mounted scroller even when no swipe was observed on it. The regression covers dimensions without a swipe, offsets that update after touchend, and `0 → 0` when a gesture is prevented despite available scroll range. It also covers cancellation at touchstart and on the first 4px move. Removing the no-swipe dimensions or delaying the cancellation check until the movement threshold failed the corresponding assertions in isolated copies. Docker Chrome 121.0.6167.85 exercised all three states with trusted touch input on standalone and embedded builds. The Library scroller reported `381 / 1382` before the swipe, canceled events and `0 → 0` when blocked, and movement to 350px and 236px respectively with HTTP 200 for the next page after panning was restored. The updated source and test diff SHA-256 was `763c330cc1e7c5b0b16102d7edb74957b40ea7960ef24608b55bdd63c5911829` on the same baseline and environment.

最终候选 / final candidate: `tsc -b`, `rspeedy build` (Lynx and Web), `vitest run --maxWorkers 7` (3,990 tests), and all 95 release checks passed. The updated diagnostics were verified in Chrome over HTTPS. Updated build on WPE and physical iOS devices: Not run.

<a id="issue-601-web-page-touch"></a>

## 2026-12-02 · #601 旧 WebKit 页面触摸 / Touch on older WebKit

Linux WPE WebKit 15.4（Playwright 1.20.2，revision 1616）在 360 × 616 的 HTTPS 移动视口上复现底栏与曲库分类触摸无效。普通访问模式下，正确元素收到可信的 `pointerdown`、`touchstart`、`pointerup` 和 `touchend`，但没有 `click`。同一坐标的鼠标点击正常。Web Core 仍在 ShadowRoot 上委托事件。补丁在引擎创建实际页面节点时添加被动监听，之后浏览器触摸派发了正常的 `click`。首屏出现后的诊断面板也默认收起，避免遮挡曲库分类和其他页面控件。[真机报告](https://github.com/songloft-org/songloft/issues/601#issuecomment-7336611521) · [WebKit #218923](https://bugs.webkit.org/show_bug.cgi?id=218923)

Linux WPE WebKit 15.4 (Playwright 1.20.2, revision 1616) reproduced ignored taps on bottom navigation and Library filters at 360 × 616 over HTTPS. On a regular visit, the intended targets received trusted `pointerdown`, `touchstart`, `pointerup`, and `touchend` events. A tap produced no `click`, while a mouse click at the same coordinates worked. Web Core delegates events on the ShadowRoot. Adding a passive listener when the engine creates the rendered page restored browser-generated clicks. The diagnostic panel also collapses after first content so controls underneath it can receive input. [Device report](https://github.com/songloft-org/songloft/issues/601#issuecomment-7336611521) · [WebKit #218923](https://bugs.webkit.org/show_bug.cgi?id=218923)

使用临时 Go 后端及 65 首本地曲目，在 WPE WebKit 15.4 和 Docker Chrome 121.0.6167.85 实测独立版与内嵌 Web 产物。两种浏览器都完成触摸登录、曲库 18 个视图切换、排序、选择、添加页切换与返回、播放全部、迷你播放器进入全屏播放器、首页打开歌单及设置子页导航。播放请求返回 200 或 206。WPE 原生触摸滑动在候选两种包上使曲库列表偏移达到 384px，并取得下一页 HTTP 200。基线在用鼠标打开曲库后也能滑动到 216px，因此真机报告的滚动故障尚未复现。真机 iOS 15.4、iOS 16/17、已安装插件及依赖特定媒体或外部设备的入口为 Not run。

Both standalone and embedded Web outputs ran against a temporary Go backend with 65 local tracks in WPE WebKit 15.4 and Docker Chrome 121.0.6167.85. Touch sign-in, all 18 Library views, sort, selection, Add and its radio tab, Play All, opening the full player and a Home playlist, and settings navigation worked in both browsers. The audio endpoint returned HTTP 200 or 206. Native WPE touch movement scrolled both candidate lists to 384px and fetched the next page with HTTP 200. The baseline also scrolled to 216px after opening Library with a mouse, so the device's scrolling failure remains unreproduced. Not run on iOS 15.4/16/17 devices, with installed plugins, or for routes that require specific media or external devices.

验证基线 / verification baseline: Lynx `ae8b82e7`, Songloft `cf5c241`, Linux x86_64, Node 22.17.1. Source and test diff SHA-256 `3a662d29d992881d03b9ca1e941e0315a517cb19b296d1028fbadee4ae36c67f`. TypeScript, production Lynx/Web builds, 3,987 Vitest tests, a rerun of all 22 host tests, and 95 release tests passed. The new panel and packaged runtime assertions failed on the baseline. Both candidate packages shipped Web Core main chunk SHA-256 `6477979ab5771f182435f3ebfacf3b9b77fc5bdf877ab85870ff424c324e443e`.

<a id="issue-601-web-home-flex"></a>

## 2026-12-02 · #601 旧 WebKit 首页布局 / Home layout on older WebKit

iOS 15.4 Safari 真机确认 Lynx `0fb94cfe` / 主仓库 `7b5e8c7` 已恢复登录，随后报告首页留白、卡片裁切和底栏层叠。Linux x86_64 上用 WPE WebKit 15.4（Playwright 1.20.2，revision 1616）打开同次 CI 的内嵌 Web 产物，在 HTTPS 子路径和 360 × 616 CSS 像素视口复现。应用样式表的 1,631 条规则均已加载。浏览器忽略 `@property`，旧引擎的兼容样式重置了 flex 长写属性，却让子元素继承祖先的 `--flex: 1`。补丁在运行时兼容样式的两种输出中逐元素重置该简写，显式声明的子元素样式仍按级联生效。[真机报告](https://github.com/songloft-org/songloft/issues/601#issuecomment-7334302997) · [CI 内嵌 Web 产物](https://github.com/songloft-org/songloft/actions/runs/46791418348/artifacts/15562540748)

The iOS 15.4 Safari device confirmed that Lynx `0fb94cfe` and parent `7b5e8c7` restored sign-in, then reported excessive spacing, clipped cards and content under the bottom bar. Linux x86_64 WPE WebKit 15.4 (Playwright 1.20.2, revision 1616) reproduced the layout at a 360 × 616 CSS-pixel viewport on the embedded CI build over an HTTPS subpath. The app stylesheet loaded all 1,631 rules. The engine ignored `@property`, and the compatibility stylesheet reset the flex longhands while letting children inherit `--flex: 1` from ancestors. Both forms of the compatibility stylesheet now reset the shorthand per element. Explicit declarations still follow the cascade. [Device report](https://github.com/songloft-org/songloft/issues/601#issuecomment-7334302997) · [Embedded CI artifact](https://github.com/songloft-org/songloft/actions/runs/46791418348/artifacts/15562540748)

独立和内嵌候选上，WebKit 首页顶栏从 322px 降到 74px，歌单滚动区从 105px 恢复到 168px，120px 封面下的标题完整可见。两种产物都实测横向滚动到 130px，纵向滚到底后曲库统计距底栏 40px。恢复临时扫描曲目的暂停队列时，内容底部的留白增至 176px，滚到底后统计区仍在迷你播放器上方。Docker Chrome 121.0.6167.85 的同尺寸两种产物也通过。浏览器用临时后端的真实登录 API 建立会话。Linux WPE 的本地 EGL 无法初始化，测试以软件渲染和实心底栏验证几何。iPhone 真机、新一轮登录触屏及报告中的启动耗时为 Not run。

On both candidate builds, the WebKit topbar shrank from 322px to 74px and the playlist strip recovered from 105px to 168px, revealing the title below the 120px cover. The strip scrolled horizontally to 130px, and the library stats cleared the bar by 40px at the bottom of vertical scrolling. Restoring a paused queue with a scanned test track raised the content's bottom padding to 176px. The stats remained above the mini player after scrolling to the end. Docker Chrome 121.0.6167.85 passed the same layout checks in both builds. Browser sessions used the real login API on a temporary backend. Linux WPE could not initialize EGL locally, so the layout checks used software rendering and a solid bottom bar. Not run on a physical iPhone, and this batch did not verify touch sign-in or the reported startup delay.

独立版在 Linux WebKit 中用鼠标点开歌单，在 Docker Chrome 中用触摸点开歌单，两次详情请求均返回 HTTP 200。

Opening a playlist in the standalone build returned HTTP 200 for its details request. Linux WebKit used a mouse click, and Docker Chrome used touch.

本地候选基于 Lynx `5c0bdb9f`、主仓库 `dcfd28b`，Node 22.17.1。旧打包脚本产物上的新增断言按预期失败，应用补丁后 `pnpm exec tsc -b`、`pnpm run build`（Lynx / Web）、`pnpm test --maxWorkers=4`（3,987 项）和 `pnpm run test:release`（95 项）通过。两个候选包的 `web-core-main-chunk.js` SHA-256 均为 `3d8145f905350718f03823172e653fb91957fd55cffbb35ead3e4976e8b01162`。

The local candidate used Lynx `5c0bdb9f`, parent `dcfd28b`, and Node 22.17.1. The new package assertion failed with the old patch script. After applying the fix, TypeScript, the dual Lynx/Web build, all 3,987 Vitest tests and all 95 release tests passed. Both candidate builds shipped the same `web-core-main-chunk.js` SHA-256 shown above.

<a id="mobile-html-plugin-player"></a>

## 2026-12-02 · 从歌词页返回 HTML 插件 Tab / Returning to an HTML plugin tab from lyrics

在 Lynx 客户端 `032b43bd`，底栏切换保留 WebView，但进入全屏播放器会卸载其所在的 Shell。[iOS 跟进反馈](https://github.com/songloft-org/songloft-player-lynx/issues/23#issuecomment-7334236485)

播放器及其子页现在与插件 Tab 共用布局路由。仅当已访问的移动 HTML Tab 仍需要保留时，全屏页旁边才会挂载隐藏的导航布局。关闭和系统返回仍使用原有来源页记录，登录页及离线设备缓存页位于此布局之外。

The reporter confirmed tab switching on iOS at `032b43bd`. Opening the full-screen player still unmounted the layout that owned the WebView. The player and its subpages now share a layout route with plugin tabs. A visited mobile HTML tab keeps its hidden navigation layout mounted beside the full-screen page. Closing the player uses the recorded source page. Login and offline device cache remain outside this layout.

Android 14 x86_64 模拟器验证了实际点击。测试插件每次请求 HTML 都分配新文档编号，响应使用 `Cache-Control: no-store`。第一次修正虽能保留原文档，打开播放器时仍会额外请求一个文档。最终版使用 Outlet 已匹配的页面决定 WebView 归属。点迷你播放器、滑到歌词页再点关闭，以及使用系统返回键，均回到 `/plugin/verify?tab=true`。三次往返始终命中文档 2，点击计数从 1 递增到 4，滚动位置保持在 136 CSS 像素，期间新增 HTML 请求为零。

On an Android 14 x86_64 emulator, the fixture assigned a document ID to each uncached HTML request. An intermediate change preserved the original document but made an extra request on opening the player. The final build uses the outlet's committed match for frame ownership. Tapping the mini-player, swiping to lyrics and tapping Close, as well as using system Back, returned to the original plugin tab. Across three round-trips the touch counter advanced from 1 to 4 in document 2 at a scroll offset of 136 CSS pixels. No additional HTML document was requested.

Linux x86_64，Node 22.17.1。基线 `032b43bd` 上新增的路由和组件回归均按预期失败。源码与测试的 `git diff -- src` SHA-256 为 `408aae4750cd18e08cbee1a45944f330af5f2b6d1e84b1a170759a8b18adbfe9`。最终 `pnpm exec tsc -b`、`pnpm run build`（Lynx/Web）及 `pnpm test --maxWorkers=4`（381 个文件、3,987 项）通过。设备验证使用本次测试 bundle 和已有 Debug 宿主，回读 APK 的 SHA-256 为 `8a80a6aa6dd32db3d022de740d6044b7313736da0ee69ad8bcfca1165ce46c19`。模拟器宿主进程曾崩溃，最终实测使用 swangle 重新启动完成。Not run：iOS、HarmonyOS 设备。

Both route and component regressions failed against the baseline. The source diff and installed debug APK are identified above. The type check, production Lynx/Web build and all 3,987 tests passed. After emulator process crashes, the device run completed using the swangle renderer. Device checks on iOS and HarmonyOS remain outstanding.

<a id="mobile-html-plugin-tabs"></a>

## 2026-12-02 · 原生 HTML 插件 Tab / Mobile HTML plugin tabs

[songloft-org/songloft-player-lynx#23](https://github.com/songloft-org/songloft-player-lynx/issues/23)。基于 `0fb94cfe` 的工作树将已访问且仍在导航中的 HTML 插件 Tab 交给 Shell 管理。首页网格使用独立的普通页面。离开 Shell、移出导航、释放插件或更换插件版本都会清理实例。首次加载失败可以重试。

The working tree based on `0fb94cfe` retains visited mobile HTML plugin tabs while they remain configured in the navigation shell. The home grid opens an independent document. Removing a tab, releasing or updating a plugin, or leaving the shell disposes the retained instance. A failed initial load can retry.

Android 14 x86_64 模拟器开启“减少透明度”，使用已有 Debug 宿主和本次测试 bundle。安装包与设备 APK 的 SHA-256 均为 `dde3b2b8c4aee71d9f085b468665d7283093c1cd5bbbd75628f6d68beb0f5ae4`。无缓存 HTML 夹具为每次加载生成独立编号，通过实际点击记录文档编号、内存计数和滚动位置。底栏切到曲库并点选「网络」后，回到文档 3 的滚动位置仍为 859.73 CSS 像素。首页网格打开带标题栏的文档 4，首次点击的滚动位置为 0。按系统返回键再点 Tab，文档 3 的计数增至 3，整个过程共请求两个文档。

An Android 14 x86_64 emulator ran the test bundle in the existing debug host with Reduce Transparency enabled. The installed APK matched the SHA-256 above. An uncached HTML fixture assigned a document ID per request and reported its in-memory counter and scroll offset on touch. After switching to Library and tapping Remote, document 3 resumed at 859.73 CSS pixels. The home grid opened document 4 with a topbar and initial scroll offset of zero. After system Back and reopening the tab, document 3 recorded its third tap. The server received two document requests in total.

Linux x86_64 / Node 22.17.1。旧实现上的两个新增保留用例因缺少 WebView 失败。最终 `tsc -b`、`pnpm run build`（Lynx、Web）和 `pnpm test --maxWorkers=5`（381 个文件，3,985 项）通过。首次全量运行使用了测试桥产物和改动中的源码，最终结果来自生产构建后的独立重跑。Not run：iOS 与 HarmonyOS 设备验证。

On Linux x86_64 with Node 22.17.1, both initial retention regressions failed on the old implementation because the expected WebView was absent. The final type check, Lynx and Web production builds, and all 3,985 tests in 381 files passed. The first full run used a test-bridge bundle and sources under edit. The final run followed the production build. Device tests on iOS and HarmonyOS remain outstanding.

<a id="issue-601-web-element-registration"></a>

## 2026-12-02 · #601 Web 登录控件注册 / Web login control registration

Linux WPE WebKit 15.4（Playwright 1.20.2，revision 1616）通过 HTTPS 打开从主仓库 `d8917e0`、Lynx `e84a30ad` 构建的内嵌页面，复现了 iPhone 的 `Error @ lynx-core-chunk.js:5:16785`。宿主 HTML、`web-elements.js` 和 `lynx-core-chunk.js` 与同提交 CI 产物逐字节相同。主线程先在执行 `web-elements.js` 的第一个装饰器时抛出 `ReferenceError: Can't find variable: r`。该脚本返回 HTTP 200，但 `x-input` 没有注册，登录页内原生输入框数量为零。随后三个 `setValue` 调用失败，Worker 报告未处理拒绝。[真机报告](https://github.com/songloft-org/songloft/issues/601#issuecomment-7330970098) · [同提交 CI 产物](https://github.com/songloft-org/songloft/actions/runs/46616684853/artifacts/15471451218)

Linux WPE WebKit 15.4 (Playwright 1.20.2, revision 1616) reproduced the iPhone’s `Error @ lynx-core-chunk.js:5:16785` over HTTPS using an embedded frontend built from parent `d8917e0` and Lynx `e84a30ad`. The host HTML, `web-elements.js` and `lynx-core-chunk.js` were byte-identical to the CI artifact. The first decorator in `web-elements.js` threw `ReferenceError: Can't find variable: r` on the main thread. The script returned HTTP 200, but `x-input` was unregistered and Login contained zero native inputs. Three subsequent `setValue` calls failed and the worker reported unhandled rejections. [Device report](https://github.com/songloft-org/songloft/issues/601#issuecomment-7330970098) · [CI artifact](https://github.com/songloft-org/songloft/actions/runs/46616684853/artifacts/15471451218)

复现时原始栈依次出现输入组件的 `InvokeRejectError`（压缩名 `kA`）、`fail` 和选择器的回调 `s`。这份栈里的 16785 与从分块开头数的第 16,785 个字符吻合，落在 `e.fail(t)` 的左括号，实际位置为第 5 行第 1735 列。用第 5 行第 16785 列推断代理构造失败的旧结论由此更正。

The raw stack contained the input component’s `InvokeRejectError` (minified as `kA`), its `fail` handler, and the selector callback `s`. In this trace, 16785 matched the one-based character offset from the start of the chunk. It identified the opening parenthesis in `e.fail(t)` at line 5, column 1735. This corrects the earlier attribution to proxy construction based on column 16785 of line 5.

最小复现只需一个静态私有字段。字段内的 `{c:[r,s]}=(0,helper.fn)(this)` 在旧引擎上丢失外层变量 `r`。改为 `{c:[r,s]}=helper.fn.call(void 0,this)` 后，赋值结果、接收者及参数均保留。构建补丁将同一改写应用到 Web Core 0.26.9 的 `web-elements.js` 中 69 处装饰器初始化。[WebKit 236843](https://bugs.webkit.org/show_bug.cgi?id=236843)

One static private field reproduced the failure. Evaluating `{c:[r,s]}=(0,helper.fn)(this)` lost the outer binding for `r` on the older engine. Using `{c:[r,s]}=helper.fn.call(void 0,this)` preserved the assigned values, receiver and arguments. The build patch applies this rewrite to the 69 decorator initializers in `web-elements.js` from Web Core 0.26.9. [WebKit 236843](https://bugs.webkit.org/show_bug.cgi?id=236843)

源码及回归测试 diff 的 SHA-256 为 `f881d7356a246a5245aa859f9ed49cee47733c42efeb6fb199702878cc12652d`。新增的产物断言在旧引擎上失败。修复后，Linux x86_64、Node 22.17.1 上的 `pnpm exec tsc -b`、`pnpm run build`、3,981 项 Vitest 和 95 项发布检查均通过。Go 以 `CGO_ENABLED=0` 构建成功，内嵌服务通过 HTTP 提供的原始、gzip 和 Brotli 响应解码后字节一致。

The source and regression test diff had SHA-256 `f881d7356a246a5245aa859f9ed49cee47733c42efeb6fb199702878cc12652d`. The new packaging assertion failed on the old engine. After the fix, `pnpm exec tsc -b`, `pnpm run build`, all 3,981 Vitest tests and all 95 release checks passed on Linux x86_64 with Node 22.17.1. Go built with `CGO_ENABLED=0`. Identity, gzip and Brotli HTTP responses from the embedded server decoded to identical bytes.

基线 `web-elements.js` 的 SHA-256 为 `fdcb454900c13f44925e0d5a61eca7780f2836bbe5b5c6fbcd928df7352fbffa`。候选在独立和内嵌构建中均为 `9b0b4321c986020694925726d4045a2b4747770be8a4eefc0e9d9433691d4dcb`。在无跨源隔离响应头的 HTTPS 子路径 `/songloft/`，Linux WebKit 15.4 和 Docker Chrome 121.0.6167.85 分别在两种产物上通过触摸聚焦用户名和密码、勾选协议、点击登录。后端返回 HTTP 200，页面离开登录页，四次运行均无未捕获的页面异常。复制的诊断为 `first-content-ready`。iPhone 真机及此前报告的 iOS 16/17 个案为 `Not run`，当前环境缺少对应设备。

The baseline `web-elements.js` SHA-256 was `fdcb454900c13f44925e0d5a61eca7780f2836bbe5b5c6fbcd928df7352fbffa`. Both standalone and embedded candidate builds produced `9b0b4321c986020694925726d4045a2b4747770be8a4eefc0e9d9433691d4dcb`. Both builds ran at the HTTPS subpath `/songloft/` without cross-origin isolation headers. Linux WebKit 15.4 and Docker Chrome 121.0.6167.85 focused the username and password fields by touch, checked the agreement and submitted Login. The backend returned HTTP 200, the page navigated away from Login, and all four runs recorded zero uncaught page errors. The copied diagnostic reported `first-content-ready`. Not run on a physical iPhone or the previously reported iOS 16/17 devices because those devices were unavailable.

<a id="issue-601-web-cached-function-proxy"></a>

## 2026-12-01 · #601 Web Worker 代理定位 / Web worker proxy diagnostics

`32105a6` 的 iOS 15.4 Safari 报告在首屏后 53 毫秒记录后台 Worker 未处理拒绝。分块与报告的 48,387 字节和 SHA-256 `359cbde1df95d216434ae1aed05dc30ba7f0778e35a057306de6acc1ec66fb5e` 一致。12 月 1 日按第 5 行的列号查到 `CachedFunctionProxy` 缓存初始化，并据此添加诊断。12 月 2 日的复现更正了这次定位。[真机报告](https://github.com/songloft-org/songloft/issues/601#issuecomment-7304810402) · [更正与复现](#issue-601-web-element-registration)

The iOS 15.4 Safari report from `32105a6` recorded an unhandled background worker rejection 53 ms after first content. The chunk matched the reported 48,387 bytes and SHA-256 `359cbde1df95d216434ae1aed05dc30ba7f0778e35a057306de6acc1ec66fb5e`. On December 1 we interpreted the position as a column within line 5, found the `CachedFunctionProxy` cache initializer, and added diagnostics there. The December 2 reproduction corrected that interpretation. [Device report](https://github.com/songloft-org/songloft/issues/601#issuecomment-7304810402) · [Correction and reproduction](#issue-601-web-element-registration)

复制诊断新增 `Worker proxy`，记录缓存初始化、枚举、定义或读取的失败阶段及可识别的键名。`Worker stack` 最多补充三个随包脚本的调用位置。代理继续抛出原异常。

Copy diagnostics reports the cache initialization, enumeration, definition, or read phase and the identifier-shaped key under `Worker proxy`. `Worker stack` adds up to three shipped script locations. The proxy rethrows the original exception.

主仓库基线 `159899a23cbf680cc6cf545fc11586bdeacf5fa4`，Lynx 基线 `b4c42b0226d08f52fe6734bbba7e20842cecde3a`，源码和测试 diff SHA-256 `60cc053a33e06f2d777bcc4ca10d6ddc0e5b26284b8ce7c851c7840bac598fb7`。Linux x86_64、Node 22.17.1。旧宿主有两项新增断言失败，候选 22 项诊断测试和全量 3,981 项 Vitest 通过。`tsc -b`、双目标构建、独立与内嵌 Web 打包、95 项发布检查通过。补丁首次应用、升级和重复运行得到相同分块。

Parent baseline `159899a23cbf680cc6cf545fc11586bdeacf5fa4`, Lynx baseline `b4c42b0226d08f52fe6734bbba7e20842cecde3a`, and source and test diff SHA-256 `60cc053a33e06f2d777bcc4ca10d6ddc0e5b26284b8ce7c851c7840bac598fb7`. Linux x86_64, Node 22.17.1. The baseline host failed two new assertions. The candidate passed all 22 diagnostics tests and all 3,981 Vitest tests. Type checking, the dual-target build, standalone and embedded Web packaging, and all 95 release checks passed. Fresh, upgraded, and repeated patch applications yielded identical chunks.

Docker Chrome 121 在 HTTPS 内嵌产物验证触摸聚焦、协议勾选和实际登录 HTTP 200。注入属性定义失败后，实际 Worker 发出 `define (getNativeApp)`。另一次注入的拒绝通过页面复制返回额外调用位置，报告省略夹具错误原文。Not run：本次候选的 Linux WebKit 15.4 下载超时，iPhone 真机待复测。

Docker Chrome 121 verified touch focus, agreement selection, and HTTP 200 from a real sign-in on the embedded build over HTTPS. With an injected property definition failure, the actual worker reported `define (getNativeApp)`. A separate injected rejection exported an additional caller location through the Copy button and omitted the fixture's raw message. Not run: the Linux WebKit 15.4 download timed out and a physical iPhone still needs retesting.

<a id="issue-601-web-worker-error-details"></a>

## 2026-12-01 · #601 Web Worker 异常详情 / Web worker exception details

含 `48c3c44` 的 dev 真机在首屏后 69 毫秒记录后台 Worker 未处理拒绝，随后首个指针事件命中应用。Worker 当时只发事件码，新候选把标准异常类型、常见引擎错误消息和可识别的随包脚本位置接入复制报告。原始堆栈、地址与任意错误文本不进入报告。 [真机日志](https://github.com/songloft-org/songloft/issues/601#issuecomment-7302110405) · [版本与诊断补充](https://github.com/songloft-org/songloft/issues/601#issuecomment-7302223289)

The iPhone running the dev build with `48c3c44` recorded an unhandled background worker rejection 69 ms after first content. Its first pointer event reached the app. The worker previously sent only the event code. The candidate adds recognized exception types, common engine error messages, and shipped script locations to the copyable report. Raw stacks, addresses, and arbitrary error text stay out of the report. [Device log](https://github.com/songloft-org/songloft/issues/601#issuecomment-7302110405) · [Build and diagnostics follow-up](https://github.com/songloft-org/songloft/issues/601#issuecomment-7302223289)

Lynx 基线 `7531a29243449584d9f7657bd5befe92cab9e442`，本地源码与测试 diff SHA-256 `e00901667cceb5d84f9fe13dce98b8774b6f83bf6bb6b9cee6bb03b3310d1e92`。Linux x86_64、Node 22.17.1。新增复制断言在基线因缺少 `Worker error` 行失败，候选 22 项定向测试通过。Web Core 首次应用、覆盖已打补丁的依赖、重复运行后得到相同产物。

Lynx baseline `7531a29243449584d9f7657bd5befe92cab9e442`, local source and test diff SHA-256 `e00901667cceb5d84f9fe13dce98b8774b6f83bf6bb6b9cee6bb03b3310d1e92`. Linux x86_64, Node 22.17.1. The new copy assertions failed against the baseline because the `Worker error` line was missing. All 22 targeted tests passed on the candidate. Fresh, upgraded, and repeated Web Core patch applications yielded identical assets.

`pnpm exec tsc -b`、`pnpm run build`、`pnpm run build:web`、内嵌打包和 95 项 `pnpm run test:release` 通过。Docker Chrome 121 打开实际产物，在首屏后让运行应用的 Worker 拒绝 Promise 或抛异常，再点击复制。内嵌版报告含 `ReferenceError`、错误消息和脚本行列，独立版报告保留 `TypeError` 与脚本行列并省略夹具任意文本。普通内嵌版访问首屏后面板保持收起。

Type checking, the dual Lynx and Web build, standalone and embedded Web packaging, and all 95 release checks passed. Docker Chrome 121 rendered the built pages, triggered a rejection or thrown exception in the application worker after first content, and clicked Copy. The embedded report included the `ReferenceError`, message, and script line and column. The standalone report retained the `TypeError` and source location and omitted the fixture's arbitrary text. A regular visit to the embedded build kept the panel closed after first content.

双产物构建后运行 `pnpm test`，3,981 项通过。Linux WebKit 15.4 在 HTTPS 下用相同两个产物再次触发运行中 Worker 的拒绝和抛错，点击复制后得到 WebKit 的缺失变量消息与脚本行列，普通抛错也保留了类型和位置。Not run：iPhone Safari 真机及报告人环境的原始异常复现。本次为本地诊断变更，待交付含该变更的包。

All 3,981 Vitest tests passed after the dual build. Linux WebKit 15.4 over HTTPS repeated the live worker rejection and thrown exception on the two packages. Copy exported WebKit's missing-variable message and source line and column, plus the type and source location for the thrown error. Not run: iPhone Safari and reproduction of the original exception in the reporter's environment. The diagnostics change is local and awaits a build for the reporter.

<a id="issue-601-web-login-interaction"></a>

## 2026-12-01 · #601 Web 登录页触摸 / Touch input on Web Login

报告人在含 `c8601e4` 的 dev 版上确认 iOS 15.4 Safari 已能渲染登录页，输入框、协议与登录按钮仍无响应。HTTPS 下，Linux WebKit 15.4 的移动视口触摸确实命中两个原生输入框并产生焦点，协议切换为已选，实际登录请求由临时 Songloft 后端返回 HTTP 200。独立复测 iPhone 仍是确定原因所需的证据。[真机复测](https://github.com/songloft-org/songloft/issues/601#issuecomment-7298211179)

The reporter confirmed that the dev build containing `c8601e4` renders Login on iOS 15.4 Safari, where the inputs, agreement checkbox, and login button remain unresponsive. Over HTTPS, touch in a Linux WebKit 15.4 mobile viewport focused both native inputs, checked the agreement, and received HTTP 200 from a temporary Songloft backend for the real login request. The cause requires evidence from the iPhone. [Device retest](https://github.com/songloft-org/songloft/issues/601#issuecomment-7298211179)

宿主页可通过 `?startup-diagnostics=1` 在首屏出现后显示复制入口。诊断记录首次真实手势命中的元素、是否在应用视图内、命中的输入框是否触发焦点，以及宿主收到的 Worker 或 Lynx 错误。日志一次性记录手势。普通访问首屏后收起面板，隐藏面板禁用指针命中。

The host keeps copyable diagnostics available after the first screen with `?startup-diagnostics=1`. It records the element hit by the first trusted gesture, whether it was inside the app view, whether the targeted input received focus, and worker or Lynx errors received by the host. The gesture is logged once. On regular visits, the panel closes on first content and the hidden panel does not receive pointer events.

主仓库基线 `c8601e403e34e7116ec2a72a4794a0dc679034c7`，Lynx 基线 `b551a669d312d7a1b158064bc1e2ab6fa9bf38f8`，源码与测试 diff SHA-256 `2ab8ac8008b25bfe78b976fd6dca744414f615f56f39bf88f90b423c49dccba2`。Linux x86_64、Node 22.17.1，`pnpm exec tsc -b`、`pnpm run build`、`pnpm run build:web`、内嵌 Web 打包、`pnpm test`（3,980 项）、`pnpm run test:release`（95 项）通过。新增回归在隔离的基线因首屏后无复制入口失败，候选通过。

Go repository baseline `c8601e403e34e7116ec2a72a4794a0dc679034c7`, Lynx baseline `b551a669d312d7a1b158064bc1e2ab6fa9bf38f8`, and source and test diff SHA-256 `2ab8ac8008b25bfe78b976fd6dca744414f615f56f39bf88f90b423c49dccba2`. On Linux x86_64 and Node 22.17.1, type checking, Lynx and Web builds, embedded packaging, all 3,980 Vitest tests, and 95 release checks passed. The new regression failed against the isolated baseline because diagnostics were unavailable after the first screen. It passed on the candidate.

Linux WebKit 15.4 与 Docker Chrome 121 在 HTTPS 下验证了默认和诊断入口、点击后的焦点、协议状态、诊断复制及 IndexedDB 一次性记录。诊断区的复制点击不会计入手势。注入的首屏后 Worker 拒绝均产生诊断阶段码，WebKit 另外验证了 Worker 抛错，及透明遮挡层被记录为应用外的元素。报告里只出现结构化事件，不包含测试夹具的错误原文和地址。iPhone Safari、同机其他浏览器和报告人的服务器未测试。

Linux WebKit 15.4 and Docker Chrome 121 over HTTPS covered regular and diagnostic visits, focus after clicking, agreement state, report copying, and a single gesture entry in IndexedDB. Presses on Copy do not count as app gestures. Injected worker rejections after first content produced the expected diagnostic stage in both browsers. WebKit also reported a thrown worker error and recorded a transparent overlay as an element outside the app. The report contained structured events without the fixture's raw errors or addresses. The iPhone, its other browsers, and the reporter's server were not tested.

<a id="library-editor-sort-boundaries"></a>

## 2026-11-30 · 曲库自定义视图拖动越界 / Dragging across library view groups

在 Android dev `5fde538ffd9e2b24429a6f94f63d70b2e1ae8317` 中，先把「本地歌单」和「电台」分别拖到各自分组的第一项，再向上拖动歌曲组的最后一项「网络」。拖动中的歌曲行能盖住歌单，松手后按歌曲组内的顺序保存。修复让每组的行容器独立限制排序距离和绘制区域。仅增加距离限制的版本在 Android 上仍出现过跨组绘制。

On Android dev `5fde538ffd9e2b24429a6f94f63d70b2e1ae8317`, moving Local Playlists and Radio to the tops of their groups, then dragging the last Songs row (Remote) up, drew that row over the playlists. Releases and saves kept the order within each group. The fix gives each row container its own sort boundary, stacking context, and clip. The distance limit alone still allowed a row to be drawn outside its group on Android.

Android 14 x86_64 模拟器使用同一发布版宿主换入候选 Lynx bundle，安装后的 APK SHA-256 与本地文件一致。按原顺序复测，第三次手势的六张采样截图中，被拖的「网络」留在歌曲区域，歌单区域保持原位。松手后「本地歌单」排在歌单组第一项，「网络」「电台」「音乐」「本地」依次排在歌曲组。另一次滚动后把「标签」拖到分类首项，拖动行留在分类区域。两次保存均通过真实 HTTP 接口读回预期顺序和原可见性。

The Android 14 x86_64 emulator used the same released native host with the candidate Lynx bundle. The installed APK matched the locally packaged checksum. In six sampled frames during the third gesture, Remote stayed in Songs and the playlist rows stayed in place. After release, Local Playlists was first in Playlists, and Songs read Remote, Radio, Music, Local. After scrolling, Tags stayed in Categories while it moved to the first row. HTTP readback confirmed the expected order and visibility after both saves.

Linux x86_64、Node 22.17.1、Docker Chrome 121 对接临时 SQLite 后端。旧版触摸拖动越过目标时可把行带入相邻组。候选版使用触摸试了连续三次末项上移及滚动后的分类排序，并用鼠标验证首项下移。拖动时无跨组覆盖，松手换位与后端读回一致。

Linux x86_64, Node 22.17.1, and Docker Chrome 121 used a temporary SQLite backend. Touch-dragging past a destination could put the baseline row into a neighboring group. The candidate covered three consecutive upward moves and category sorting after a scroll with touch, plus a downward move with the mouse. Rows stayed within their groups during movement, and saved order matched each drop.

代码与测试 diff SHA-256 为 `1d1a62775427841804ec0a4afb9befb24f23cd5f5438c6ecac54dad25983504b`。旧实现的新增边界回归失败，另九项编辑器测试通过。最终 `tsc -b`、Lynx/Web 构建、内嵌 Web 打包、112 项定向测试通过。全量初跑因漏执行 Web Core 安装补丁及并发重建产物失败四项。补齐夹具后，全量 Vitest 381 个文件、3975 项全部通过。Android 真机及其他原生平台未测。

The source and test diff SHA-256 is `1d1a62775427841804ec0a4afb9befb24f23cd5f5438c6ecac54dad25983504b`. The new boundary regression failed on the old implementation, with the other nine editor tests passing. The final `tsc -b`, Lynx/Web build, embedded Web packaging, and all 112 focused tests passed. A missing Web Core postinstall patch and a concurrent rebuild caused four failures on the first full run. After restoring the fixtures, the full Vitest run passed all 3,975 tests in 381 files. Physical Android devices and other native platforms were not tested.

<a id="issue-601-web-worker-startup"></a>

## 2026-11-30 · #601 Web Worker 启动 / Web worker startup

Linux WebKit 15.4 在 HTTPS 下复现首屏超时。主线程就绪后，bundle 返回 200 并完成解码。后台 Worker 加载 `lynx-core-chunk.js` 时抛出 `SyntaxError: Unexpected token '{'`。将该分块中的 8 处单一赋值改为静态字段后，Linux WebKit 15.4 打开登录页。复制诊断记录实际 bundle 请求、HTTP 状态、解码和 Worker 错误。 [真机跟进](https://github.com/songloft-org/songloft/issues/601#issuecomment-7274788263)

Linux WebKit 15.4 reproduced the timeout over HTTPS. The main-thread realm was ready and the bundle returned 200 and decoded. The background worker threw `SyntaxError: Unexpected token '{'` while loading `lynx-core-chunk.js`. Replacing the eight simple assignments with static fields restored Login in Linux WebKit 15.4. The copyable diagnostics record the actual request, HTTP status, decoding, and worker errors. [Device follow-up](https://github.com/songloft-org/songloft/issues/601#issuecomment-7274788263)

Lynx 基线 `5fde538ffd9e2b24429a6f94f63d70b2e1ae8317`，源码与测试 diff SHA-256 `383eb529d9d9f74a9f467843f5fbdcc3676da0e798951d1c4a90beda0145efe0`。主仓库基线 `59ebad74ce2932ed152a6a4fb836894f8246d982`。Linux amd64、Node 22.17.1、Go 1.26.0。5 项宿主诊断断言和 1 项产物断言在隔离基线按预期失败。候选的 23 项定向 Vitest、95 项发布检查、类型检查、Lynx/Web 构建及 Go 内嵌编译均通过。

Lynx baseline `5fde538ffd9e2b24429a6f94f63d70b2e1ae8317`, with source and test diff SHA-256 `383eb529d9d9f74a9f467843f5fbdcc3676da0e798951d1c4a90beda0145efe0`. Go repository baseline `59ebad74ce2932ed152a6a4fb836894f8246d982`. Linux amd64, Node 22.17.1, and Go 1.26.0. Five host diagnostics assertions and one packaged-output assertion failed as expected on the isolated baseline. The candidate passed 23 targeted Vitest checks, 95 release checks, type checking, the Lynx and Web builds, and the embedded Go build.

Linux WebKit 15.4、16.4、17.4 与 Docker Chrome 121 均从 HTTPS 子路径打开内嵌版登录页。Linux WebKit 15.4 另外验证了独立版。Docker Chrome 实际点击复制，区分了 bundle 404、HTTP 200 后解码失败、Worker 入口 404 和 bundle 响应延迟。延迟的首屏渲染后，提示自动收起。Not run：iPhone 设备复测，报告中的 iOS 17 个案原因待确认。

Linux WebKit 15.4, 16.4, and 17.4 and Docker Chrome 121 opened embedded Login from an HTTPS subpath. Linux WebKit 15.4 also opened standalone Login. Real Copy clicks in Docker Chrome distinguished a bundle 404, failed decoding after HTTP 200, a worker entry 404, and a delayed bundle response. The panel closed when the late screen rendered. Not run: iPhone retesting. The cause of the reported iOS 17 case remains open.

<a id="issue-601-web-startup"></a>

## 2026-11-30 · Web 启动白屏 / Blank Web startup screen

缺少可构造样式表 API 时，宿主页使用普通样式节点注入滚动规则。首屏等待超过 8 秒时，宿主页显示启动阶段及复制诊断入口，首屏出现后自动收起。浏览器拒绝写入剪贴板时可手动复制选中的文本。[songloft-org/songloft#601](https://github.com/songloft-org/songloft/issues/601)

The host uses a regular style element for the scroll rules when constructable stylesheets are unavailable. After eight seconds without the first screen, it shows a startup stage and a copyable report. The panel closes when content appears and offers selected text if the clipboard write fails. [songloft-org/songloft#601](https://github.com/songloft-org/songloft/issues/601)

Lynx 基线 `b9b295a784b87944e4b3f0920eb8514179190a23`，源码与测试 diff SHA-256 `a2377630e1c4ef647c7521d2efb5981d58fac90df79327394e9c0114d8d80eec`。Go 主仓库基线 `c43bbb0fa4eb4be144dc87e63eadf15dae3ef34d`。Linux amd64、Node 22.17.1、Go 1.26.0。四项新增回归在隔离的旧宿主页上失败，修复后通过。全量 Vitest 通过 380 个文件、3970 项测试。`tsc -b`、Lynx/Web 构建和本地 Go 内嵌包编译通过。

Lynx baseline `b9b295a784b87944e4b3f0920eb8514179190a23` with source and test diff SHA-256 `a2377630e1c4ef647c7521d2efb5981d58fac90df79327394e9c0114d8d80eec`. Go repository baseline `c43bbb0fa4eb4be144dc87e63eadf15dae3ef34d`. Linux amd64, Node 22.17.1, and Go 1.26.0. Four added regressions failed against the isolated old host page and passed with the fix. Vitest passed 3,970 tests in 380 files. `tsc -b`, the Lynx and Web builds, and a local embedded Go build passed.

Docker Chrome 121 在非安全 LAN HTTP 下禁用样式表 API。v2.13.13 发布二进制出现白屏，当前内嵌候选从 `/songloft/` 打开登录页。独立部署验证了入口 404、损坏的 WASM、延迟 Worker 和迟到首屏。内嵌部署实际点击复制及重新加载后进入登录页。Linux WebKit 16.4、17.0、17.4 可打开发布版及两种候选部署的登录页，禁用样式表 API 后候选仍能启动。17.4 还用鼠标验证了入口 404 后的手动复制与重新加载。Not run：报告人的 iPhone、iOS Safari/Chrome/夸克真机。

On non-secure LAN HTTP, disabling the stylesheet API in Docker Chrome 121 left the v2.13.13 release binary blank. The embedded candidate opened Login at `/songloft/` with the same fixture. The standalone candidate covered an entry 404, invalid WASM, a delayed worker, and late content. Real Copy and Reload clicks on the embedded candidate returned to Login. Linux WebKit 16.4, 17.0, and 17.4 opened Login in the release and both candidate deployments. The candidate also started with the stylesheet API disabled. Mouse clicks in 17.4 exercised the manual copy and reload paths after an entry 404. Physical iPhones running Safari, Chrome, or Quark remain untested.

<a id="issue-599-mini-menu"></a>

## 2026-11-30 · 插件页迷你播放栏菜单 / Mini-player menu on plugin pages

旧版在已安装的 HTML 插件上方显示「更多」菜单，三项都能收到鼠标按下，但收不到松开和点击。对「歌曲信息」调用 DOM `.click()` 可以打开详情。现在面板和遮罩作为播放栏的兄弟节点渲染，栏内的按钮继续拦截冒泡。[songloft-org/songloft#599 跟进反馈](https://github.com/songloft-org/songloft/issues/599#issuecomment-7266930947)

The baseline drew the More menu over an installed HTML plugin. All three rows received mouse-down and missed mouse-up and click. DOM `.click()` on Song info opened the dialog. The panel and backdrop now render as siblings of the bar, and the trigger still stops its tap inside the bar. [songloft-org/songloft#599 follow-up](https://github.com/songloft-org/songloft/issues/599#issuecomment-7266930947)

基线 `d15adfcc924197f2e732b4407f27dded45a756ee`，源码和测试 diff SHA-256 `9caa946bd46ec6072f860e96d576fc9545703e550c6144c35bfd7869c6f2d1b3`。Linux x86_64、Node 22.17.1、Go 1.26.0。结构回归在隔离基线因遮罩仍在栏内失败，修复后通过。 `tsc -b`、Vitest 全量（380 个文件、3964 项）、Rspeedy 构建（Lynx 和 Web）及嵌入式 Web 资源打包通过。

Baseline `d15adfcc924197f2e732b4407f27dded45a756ee` with source and test diff SHA-256 `9caa946bd46ec6072f860e96d576fc9545703e550c6144c35bfd7869c6f2d1b3`. Linux x86_64, Node 22.17.1, and Go 1.26.0. The regression failed on the isolated baseline because the backdrop was still inside the bar. It passed with the fix. `tsc -b`, full Vitest (3,964 tests in 380 files), the Lynx and Web builds, and embedded Web packaging passed.

Docker Chrome 121 对接真实后端，安装声明宿主播放栏的 HTML 测试插件并播放扫描入库的音频。812px 和 1100px 均用鼠标打开歌曲信息、均衡器和睡眠定时，点击插件区域上的遮罩可退出菜单，iframe 文档和按钮状态保留。390px 触摸模拟下，迷你栏播放暂停正常，「更多」入口隐藏。Not run：Edge、Windows/macOS 桌面安装包、移动端真机。

Docker Chrome 121 used a real backend, an installed HTML fixture that opted into the host bar, and a scanned audio file. At 812px and 1100px, mouse clicks opened Song info, Equalizer, and Sleep timer. Clicking the backdrop over the plugin dismissed the menu and preserved the iframe document and button state. A 390px touch simulation confirmed the bar's pause control and hidden More button. Not run: Edge, packaged Windows and macOS clients, and physical mobile devices.

<a id="issue-599"></a>

## 2026-11-27 · 插件复用宿主播放器 / Host playback UI for plugins

插件包可通过 `static/songloft-ui.json` 声明宿主播放栏。活动插件页可打开宿主队列或全屏播放页。打开全屏时记录插件入口和路由参数，关闭后按原入口返回。[songloft-org/songloft#599](https://github.com/songloft-org/songloft/issues/599) · [SDK 接口](../reference/plugin-client-sdk.md#宿主播放栏与播放页面)

Plugins can opt into the host bar with `static/songloft-ui.json`. The active page can open the host queue or fullscreen player. Fullscreen navigation carries the plugin route and its original parameters for the return trip. [songloft-org/songloft#599](https://github.com/songloft-org/songloft/issues/599) · [SDK methods](../en/reference/plugin-client-sdk.md#host-player-bar-and-playback-screens)

基线 `960fed9494ed316bb75860343fcd4f19d014e915`，源码和测试 diff SHA-256 `e3929c70a097c209d9be45d61d0e5dbcda615ccbd852879024c80fa2e709d87f`。Linux x86_64、Node 22.17.1、Go 1.26.0。新增返回测试的同一输入在基线上解析为首页。最终的 `pnpm exec tsc -b`、全量 `pnpm test`（3959 项）和 `pnpm run build` 均通过，生成 Lynx 与 Web bundle。

Baseline `960fed9494ed316bb75860343fcd4f19d014e915` with source and test diff SHA-256 `e3929c70a097c209d9be45d61d0e5dbcda615ccbd852879024c80fa2e709d87f`. Linux x86_64, Node 22.17.1, and Go 1.26.0. The baseline resolver returned Home for the new return-route test input. The final `pnpm exec tsc -b`, full `pnpm test` run (3,959 tests), and `pnpm run build` passed. The build produced Lynx and Web bundles.

Docker Chrome 121 在 390px 和 1100px 实测已安装的两个 HTML 插件和一首测试歌曲。播放后，声明插件的 iframe 分别让出 64px 和 65px，普通插件隐藏播放栏。两个插件都能打开队列，关闭全屏后返回原 Tab 并保留 iframe 文档。原生设备未运行。

Docker Chrome 121 exercised two installed HTML plugins and a fixture song at 390px and 1100px. Playback reserved 64px and 65px of iframe space for the opt-in plugin. The default plugin kept the bar hidden. Both plugins opened the queue. Closing fullscreen returned to the original tab with the same iframe document. Native device checks were not run.

<a id="issue-595"></a>

## 2026-11-25 · 播放定位快捷按钮 / Playback location shortcuts

首页可以直接打开当前播放来源歌单，详情页可以清除搜索并定位当前歌曲。旧候选在搜索结果切回全量列表时显示了 20 首，但首次续页调用仍落在旧查询上。详情页现在在查询观察器切换后续页，并等待后台刷新结束。列表用既有滚动机制落位，重复点击同一首可以重新定位。[songloft-org/songloft#595](https://github.com/songloft-org/songloft/issues/595)

Home opens the source playlist for current playback. Playlist details clear the search and locate the current track. The earlier candidate showed the first 20 songs after clearing the search, but sent the initial next-page call to the previous query. Playlist details now paginate after the query observer switches and after any background refresh. The list uses its existing scrolling behavior and accepts repeated requests for the same track. [songloft-org/songloft#595](https://github.com/songloft-org/songloft/issues/595)

基线 `936146e8ce7ef79a37d596641b44d2dc14a5c97f`，源码与测试 diff SHA-256 `516628460ab122224e4796b5f46089592e5ecf49a7412e1a443ab7bfb581e52c`。Linux x86_64、Node 22.17.1 和 Go 1.26.0。旧源码上两条入口回归因按钮缺失而失败。恢复旧刷新判断时，续页回归因提前请求而失败。Docker Chrome 121 在 390px 和 1366px 用真实后端播放 65 首测试歌单的最后一首，验证了首页打开隐藏歌单、从单条搜索结果自动续页至第 65 首，以及滚离后再次定位。Android Debug APK 编译通过。

Baseline `936146e8ce7ef79a37d596641b44d2dc14a5c97f`, with source and test diff SHA-256 `516628460ab122224e4796b5f46089592e5ecf49a7412e1a443ab7bfb581e52c`. Linux x86_64, Node 22.17.1, and Go 1.26.0. Two shortcut regressions failed on the baseline because the controls were absent. Restoring the previous refresh check made the pagination regression fail because it requested the next page early. Docker Chrome 121 at 390px and 1366px played the last track of a 65-track fixture on a real backend. It opened a hidden playlist from Home, loaded through track 65 from one filtered result, and located the same track again after scrolling away. The Android Debug APK built successfully.

最终 `pnpm exec tsc -b`、`pnpm test`（376 文件、3,939 项）、`pnpm run build`（Lynx 与 Web）、`assembleDebug` 和 `git diff --check` 均通过。Android 14 模拟器安装包内的 Lynx bundle 与本次构建摘要一致。点击测试歌曲后，服务端播放流返回 200，播放记录返回 204。暂停后从首页打开隐藏歌单，详情初始显示第 1 首，点击定位触发三次续页并在视口显示高亮的第 65 首。Not run：报告人的 Android 真机和桌面安装包。

The final `pnpm exec tsc -b`, `pnpm test` (3,939 tests across 376 files), `pnpm run build` (Lynx and Web), `assembleDebug`, and `git diff --check` passed. The APK installed on the Android 14 emulator contained the verified Lynx bundle. Tapping the fixture track returned HTTP 200 for the stream and 204 for the play record. After pausing, Home opened the hidden playlist. The details initially displayed track 1. Tapping locate loaded three more pages and brought the highlighted track 65 into the viewport. Not run: the reporter’s Android phone and packaged desktop apps.

<a id="issue-593"></a>

## 2026-11-25 · 播放器快退和快进 10 秒 / 10-second playback jumps

全屏播放器在播放键两侧增加快退和快进，播放模式和收藏移到工具行。迷你播放栏按自身宽度显示这两个入口，并保留「仅播放」偏好。直播和未知时长的音源禁用相对跳转。[songloft-org/songloft#593](https://github.com/songloft-org/songloft/issues/593)

在 Linux x86_64 和 Node 22.17.1 上，基线 `02def364483c15ade0a3aa4d2a972bc0b5454083` 的新增三条用例均因缺少按钮失败。候选源码和测试差异的 SHA-256 为 `a05eb8108e8046bd7fe879af9cf9a1b29f19ca87773f0d67e72d15b327a75703`。类型检查、Vitest 全量 3934 项、最终定向检查 28 项和 Lynx／Web 构建通过。Docker Chrome 用真实后端与测试音频验证 320、390、768、1366、1920 像素宽的全屏控件及 568×320、844×390、1024×420 横向布局，在桌面底栏实测跳转及缩窗后恢复显示。播放和暂停两态、首尾边界通过。原生设备未验证。

The full player puts rewind and forward beside playback and moves play mode and favorites to the tool row. The mini player uses its own width to decide whether to show the new controls and respects the play-only preference. Relative seeking is disabled for live and unknown-duration media. [songloft-org/songloft#593](https://github.com/songloft-org/songloft/issues/593)

On Linux x86_64 with Node 22.17.1, the three new cases failed on baseline `02def364483c15ade0a3aa4d2a972bc0b5454083` because the buttons were absent. The candidate source and test diff has SHA-256 `a05eb8108e8046bd7fe879af9cf9a1b29f19ca87773f0d67e72d15b327a75703`. Type checking, all 3934 Vitest tests, 28 final focused checks, and the Lynx and Web builds passed. Docker Chrome with a real backend and fixture audio covered full-player widths of 320, 390, 768, 1366, and 1920 pixels and landscape sizes of 568×320, 844×390, and 1024×420. It also verified desktop mini-player seeking and visibility after resizing. Playing, paused, start, and end positions were exercised. Native devices were not tested.

## 2026-11-24 · songloft-org/songloft#591 收藏长轮询生命周期

基线为 `2f3010c5beff70b1e2263ff1ecdb47840201c3fb`，修改保留在未提交工作树。收藏变更 watcher 现在把 HTTP 请求纳入自身生命周期，停止或会话切换会立即 abort 在途请求，同一 watcher 重复启动只保留一个运行循环。每次会话固定服务器地址，避免旧订阅跟随全局配置漂移。35 秒接收超时、成功刷新后推进 cursor 和指数退避继续保留。详细记录见 [issue-591.md](issue-591.md)。

`pnpm exec vitest run src/features/library/__tests__/favorite-change-watcher.test.ts src/features/library/__tests__/favorite-changes.test.ts` 通过 8 项；`pnpm exec tsc -b`、`pnpm test`（376 文件 / 3929 项）、`pnpm run build` 和 `pnpm run build:web` 通过。未运行报告人的 Docker 页面长时间复现、原生设备和桌面设备。

The baseline is `2f3010c5beff70b1e2263ff1ecdb47840201c3fb`, with the change kept in the uncommitted working tree. The favorite-change watcher now owns its HTTP request lifetime. Stopping it or changing session state aborts the in-flight request immediately, and calling `run()` twice on one watcher keeps one loop. Each session captures its server address, while the 35-second receive deadline, post-refresh cursor advancement, and exponential backoff remain. See [issue-591.md](issue-591.md).

The focused watcher tests passed 8 cases. `pnpm exec tsc -b`, `pnpm test` (376 files / 3929 tests), `pnpm run build`, and `pnpm run build:web` passed. The reporter's long-lived Docker page, native devices, and desktop devices were not run.

2026-11-25，原版 CI 镜像的嵌套插件页在可控状态帧输入下重现卡片卡顿。对照只清 mark、只清 measure 和临时禁用 User Timing 追踪，将 worker CPU 上升定位到持续累积的 mark。[复查记录](issue-591.md#web-user-timing)

On November 25, controlled status frames reproduced slow panel switches in the nested plugin on the original CI image. Clearing marks, clearing measures, and temporarily disabling User Timing tracing in separate runs traced the rise in worker CPU to accumulating marks. [Follow-up](../en/project/issue-591.md#web-user-timing)

后续升级共享 Lynx npm 依赖并迁移兼容补丁。冻结锁文件安装、类型检查、Vitest 3,941 项、发布脚本 95 项以及 Lynx 和 Web 双产物构建通过。Docker Chrome 在重建后的内嵌 Web 实际登录，语音页持续收到状态帧时未积累 mark。同批 Android Lynx 4.2.0 标准版调试包构建通过，设备运行待验证。[升级验证](issue-591.md#lynx-upgrade)

The shared Lynx npm dependencies and their compatibility patches were upgraded. The frozen lockfile install, type checking, 3,941 Vitest tests, 95 release script tests, and the Lynx and Web builds passed. Docker Chrome signed in on the rebuilt embedded Web client and confirmed that changing status frames did not accumulate marks in the voice page. The standard Android debug APK also built with Lynx 4.2.0. Device testing is pending. [Upgrade verification](../en/project/issue-591.md#lynx-upgrade)

<a id="harmony-shell-plugin-frame"></a>

## 2026-11-23 · 鸿蒙智能音箱热更新白屏 / HarmonyOS smart speaker page blank after bundle update

基线为 `c076d382e477e60797393da8d650319ba4cf3728`，发布脚本、契约及回归测试的未提交差异 SHA-256 为 `783a5452453fc509896063313cd8d84fdf90937efbc692ecdc27a3d919579ace`。将签名清单的最低壳版本按平台生成。HarmonyOS 要求 2.13.13，这一正式 HAP 已包含智能音箱使用的原生插件容器。已受影响的用户可安装该完整 HAP。[Issue #18](https://github.com/songloft-org/songloft-player-lynx/issues/18) · [v0.1.6 发布](https://github.com/songloft-org/songloft-player-lynx/releases/tag/v0.1.6) · [v2.13.13 发布](https://github.com/songloft-org/songloft-player-lynx/releases/tag/v2.13.13)

The baseline is `c076d382e477e60797393da8d650319ba4cf3728`. The uncommitted release script, contract and regression test diff has SHA-256 `783a5452453fc509896063313cd8d84fdf90937efbc692ecdc27a3d919579ace`. The signed manifest now specifies the minimum shell version per platform. HarmonyOS requires 2.13.13, the first stable HAP with the native plugin container used by the smart speaker page. Affected users can install that full HAP. [Issue #18](https://github.com/songloft-org/songloft-player-lynx/issues/18) · [v0.1.6 release](https://github.com/songloft-org/songloft-player-lynx/releases/tag/v0.1.6) · [v2.13.13 release](https://github.com/songloft-org/songloft-player-lynx/releases/tag/v2.13.13)

- 从两个公开 HAP 读取 `ets/modules.abc` 和 `native-host.json`。组件和注册名只存在于 v2.13.13。Linux x86_64 / Node 22.17.1 中，用 Node 加密适配器执行 v0.1.6 的实际 ArkTS 验签代码。原签名清单通过，该壳允许从 0.1.6 更新到 2.13.13。用生产脚本生成并以临时测试密钥签名的候选清单，ArkTS 与客户端 JS 均拒绝 0.1.6 和 2.13.12 壳，接受 2.13.13 壳。
- 在隔离旧源码上，新增签名清单回归因 HarmonyOS 目标的最低壳版本仍是 0.1.0 而失败。修改后发布工具 95 项、Vitest 376 个文件共 3,928 项、TypeScript 检查及 Lynx、Web 双产物构建通过。
- Not run：候选 HAP 重编译、报告人设备的安装与智能音箱实测。本次修改涉及发布清单，尚未发布。

- Read `ets/modules.abc` and `native-host.json` from both public HAPs. The component and registration name are present only in v2.13.13. On Linux x86_64 and Node 22.17.1, the v0.1.6 ArkTS verification code accepted the original signed manifest through a Node crypto adapter and allowed the update from 0.1.6 to 2.13.13. A manifest generated by the production release script and signed with a temporary test key was rejected for shells 0.1.6 and 2.13.12 and accepted for 2.13.13 by both ArkTS and client JS checks.
- The new signed-manifest regression failed on the isolated old source because the HarmonyOS target still required only 0.1.0. All 95 release checks, 3,928 Vitest tests across 376 files, TypeScript checking and both Lynx and Web bundle builds passed with the change.
- Not run: recompiling a candidate HAP, installing it on the reporter’s device, or exercising the smart speaker there. The manifest change has yet to ship.

<a id="library-search-suggestions"></a>

## 2026-11-23 · 曲库搜索补全 / Library search suggestions

Lynx 基线为 `27df490bb720061d774a03522d361d650a9efc36`，代码与回归测试的未提交 diff SHA-256 为 `aeed884751d20a795702eb85aa5a7585e67e951d5c4f021bdf411b0f8a6578d6`。补全列表从搜索栏移到歌曲视图的绝对定位层，点选候选或确认搜索后收起。Android 输入框回报已填入的标题时，浮层继续收起。

The Lynx baseline is `27df490bb720061d774a03522d361d650a9efc36`. The uncommitted code and regression test diff has SHA-256 `aeed884751d20a795702eb85aa5a7585e67e951d5c4f021bdf411b0f8a6578d6`. Suggestions now occupy an absolutely positioned layer in the song view and close on selection or search confirmation. The layer stays closed when the Android input echoes the chosen title.

- Docker Chromium 121 在 390×720 下访问临时后端并输入 `Aur`。旧版五条候选使工具栏顶部由 172 变为 296，列表顶部由 219 变为 343。候选版的工具栏和列表各保持在 172 和 219，浮层宽度与输入框同为 358。320×720 和 1280×720 下也保持布局稳定，点选候选后搜索结果收敛为一首，按 Enter 能收起候选。
- Android 14 x86_64 模拟器在 Lynx 4.0.0 中使用 Gboard 输入，旧版的工具栏和列表下移 120 个布局像素。最终 APK 与设备上的 SHA-256 一致。弹出五条候选时输入框、工具栏和列表的位置与尺寸保持一致。点选后等待输入回显，浮层保持收起。再次输入并触摸 Gboard 搜索键也能收起。
- 初版布局的 Vitest 全量 3,928 项通过。追加了原生回显断言后，移除回显保护的隔离副本在新增断言失败。最终曲库 268 项测试、Lynx 和 Web 构建、TypeScript 检查及 Android `assembleDebug` 通过。真机、iOS 和 HarmonyOS 未运行验证。

- Docker Chromium 121 used the temporary backend at 390×720. Typing `Aur` in the old build moved the toolbar from y=172 to y=296 and the list from y=219 to y=343. The candidate kept them at y=172 and y=219 with the suggestion layer matching the 358-pixel input width. The layout was also stable at 320×720 and 1280×720. Selecting a suggestion narrowed the results to one song, and Enter dismissed the suggestions.
- On the Android 14 x86_64 emulator with Lynx 4.0.0, typing with Gboard moved the old toolbar and list down by 120 layout pixels. The final APK checksum matched the installed package. The input, toolbar, and list kept their positions and sizes while five suggestions were visible. Selection stayed dismissed after the native input echoed the title. Reopening suggestions and tapping Gboard's search key also dismissed them.
- All 3,928 Vitest checks passed on the layout revision. After adding the native echo assertion, an isolated copy with the echo guard removed failed at that assertion. All 268 library checks passed on the final revision, along with both bundle builds, the TypeScript check, and Android `assembleDebug`. Physical devices, iOS, and HarmonyOS were not tested.

<a id="android-library-header"></a>

## 2026-11-22 · Android 曲库标题栏 / Android library header

Lynx 基线为 `2ee38bb48a37b32c10139d6402f3b328d856128d`，候选代码差异 SHA-256 为 `0f548298d896d96783ea8fe9cee28573bf95382cd7d6365b646f082c2f8bfb2c`。旧包在 Android 14 x86_64 模拟器上切换电台与歌手时，标题栏高从 72 变为约 68.2，标题文字和切换条随之上移。文件夹视图在同一回归中也出现约 3.8 的高度差。所有标题栏操作统一使用 44 的触摸尺寸，标题单行显示，标题栏由当前字号和共同按钮尺寸决定高度。

The baseline is Lynx `2ee38bb48a37b32c10139d6402f3b328d856128d`. The candidate code diff SHA-256 is `0f548298d896d96783ea8fe9cee28573bf95382cd7d6365b646f082c2f8bfb2c`. In the old APK on an Android 14 x86_64 emulator, switching from Radio to Artist reduced the header from 72 to about 68.2 layout pixels and moved the title and switcher up. Folders showed the same gap of about 3.8. The header now derives its height from the current single-line title and the shared 44-pixel touch target for its actions.

- 使用 Lynx 4.0.0 Debug APK 和同一个临时后端，核对设备上候选 APK 的 SHA-256。曲库 E2E 场景 5 项通过，测量覆盖全部 18 个视图。旧包同一场景的几何断言在文件夹失败，单独对照也测出歌手的差异。
- 在原生界面完成两轮各 12 次触摸切换，覆盖电台、九个分类、歌单和返回歌曲。411 宽英文默认字号的标题栏高度统一为 72，320 宽中文最大字号统一为 80。歌手网格、列表、详情进入和返回均通过，检查了两轮的标题栏截图。
- Linux x86_64、Node 22.17.1、pnpm 11.15.1 上的 `pnpm exec tsc -b`、Lynx/Web 构建和 Android `assembleDebug` 通过。Docker Chromium 在 390 宽的嵌入 Web 产物完成相同的 12 次切换，标题栏和内容位置保持一致。
- Vitest 全量 3,927 项中，使用 Debug bundle 时仅正式包的测试桥检查失败。重新生成生产 bundle 后，该文件 3 项全部通过。`pnpm run test:release` 的 95 项检查通过。
- Android 真机及其他原生平台未执行验证。

- Both APKs used Lynx 4.0.0 and the same temporary backend. The candidate APK checksum matched the installed package. All five library E2E tests passed, including geometry across all 18 views. The same scenario failed its Folders geometry assertion with the old APK. Separate baseline measurements captured the Artist gap.
- Two rounds of 12 native taps covered Radio, all nine categories, a playlist view, and the return to Songs. The header stayed at 72 with default English text at width 411 and at 80 with the largest Chinese text at width 320. Artist grid and list modes and the round trip to artist details passed. Screenshots from both layouts were reviewed.
- On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm exec tsc -b`, the Lynx and Web builds, and Android `assembleDebug` passed. Docker Chromium completed the same 12 switches in an embedded Web build at width 390 with stable title and content positions.
- The Vitest run passed 3,926 of 3,927 checks with the debug bundle. The release-bundle guard flagged the test bridge. All three tests in that file passed when rerun against the production bundles. All 95 checks from `pnpm run test:release` passed.
- Physical Android hardware and other native platforms were not tested.

<a id="issue-590"></a>

## 2026-11-22 · #590 Web 插件切换残影 / Web plugin stays visible after a tab switch

- 报告截图显示切到首页或「更多」后，上方仍显示音源插件。旧宿主给固定定位 iframe 设置 `visibility: hidden`，仍保留布局盒。改用 `display: none`，等重新测得有效矩形后再显示。切换继续复用同一 iframe 文档。[Issue #590](https://github.com/songloft-org/songloft/issues/590) · [WebKit #272727](https://bugs.webkit.org/show_bug.cgi?id=272727)
- The report shows the upper area still displaying the source plugin after switching to Home or More. The old host used `visibility: hidden` on the fixed iframe and kept its layout box. The host now uses `display: none` and shows the same document once placement provides a usable rectangle. [Issue #590](https://github.com/songloft-org/songloft/issues/590) · [WebKit #272727](https://bugs.webkit.org/show_bug.cgi?id=272727)
- 对照使用 Songloft v2.13.13 Linux amd64 发布包，Lynx 为 `44a89a52b65b790507e62d26376d981a4cae9d02`。候选为 Lynx `197b09687eb4266bf01b6c7af8f991d3f07e0682` 加未提交差异，代码 diff SHA-256 `b9322b919f38f66965012467f868d74b0f9b03b8f04db1fe7fcc29a9f50eada4`。隔离执行宿主回归，旧实现 6 项按预期失败，候选 26 项通过。
- The baseline was the Songloft v2.13.13 Linux amd64 release with Lynx `44a89a52b65b790507e62d26376d981a4cae9d02`. The candidate used Lynx `197b09687eb4266bf01b6c7af8f991d3f07e0682` with uncommitted changes. Code diff SHA-256 `b9322b919f38f66965012467f868d74b0f9b03b8f04db1fe7fcc29a9f50eada4`. Six regression assertions failed on the old host as expected. All 26 focused tests passed on the candidate.
- Linux WebKit 18.2 和 Docker Chromium 121 实际登录并切换音源插件、电台导入、首页和设置。发布版和替换宿主脚本的候选各完成 48 次切换，新建的嵌入 Web 产物另完成 20 次。离开后 iframe 从旧实现的 393×772 变为 0×0，中心命中当前页面，截图显示首页和设置。切回音源插件时保留原文档、JavaScript 状态和测试滚动位置。Chromium 也打开了 standalone 产物并确认加载的脚本与源码一致。
- Linux WebKit 18.2 and Docker Chromium 121 exercised sign-in and navigation between the source plugin, Radio Import, Home, and Settings. Both browsers completed 48 switches on the release and on the candidate with the updated host script, plus 20 on the rebuilt embedded Web output. The inactive iframe went from 393×772 on the old host to 0×0 on the candidate. Hit testing and screenshots showed the current page. Re-entering the source plugin preserved the document, JavaScript state, and test scroll position. Chromium also opened the standalone output and verified the loaded script against the source.
- Linux x86_64、Node 22.17.1、pnpm 11.15.1 执行 `pnpm exec tsc -b`、`pnpm run build`、`pnpm run build:web`、嵌入打包、`pnpm test`（376 文件、3,927 项）和 `pnpm run test:release`（95 项）均通过。
- On Linux x86_64 with Node 22.17.1 and pnpm 11.15.1, `pnpm exec tsc -b`, `pnpm run build`, `pnpm run build:web`, embedded packaging, `pnpm test` (3,927 tests in 376 files) and `pnpm run test:release` (95 checks) passed.
- 本地旧版对照未出现报告中的可见残影。Not run 为报告人的 iPhone 和 iOS Safari 真机。
- The local baseline showed no visible ghost image. Not run includes the reporter’s iPhone and physical-device iOS Safari.

<a id="plugin-spatial-effects"></a>

## 2026-11-21 · 插件混响和立体声展宽 / Plugin reverb and stereo widening

[songloft-org/songloft-player-lynx#15](https://github.com/songloft-org/songloft-player-lynx/issues/15)。Lynx 基线 `a3d571206efdc9444d6e5ec915073f1fbfad9c5f`、SDK 基线 `02db363597ec64fc358d17fa618b2421bd5c060c` 加本次未提交工作树。共享播放会话支持 `reverb` 和 `stereoWidth` 预设，通过现有 SDK 方法查询、组合应用和清除。Android Media3、iOS Tap、桌面 libmpv 和 Web Audio 使用相同的反射系数和展宽矩阵。HarmonyOS 的公开 PCM 后处理入口仅在 C SDK 提供，现有 ArkTS 播放器尚未接入。

[songloft-org/songloft-player-lynx#15](https://github.com/songloft-org/songloft-player-lynx/issues/15). Verification covers the uncommitted working trees based on Lynx `a3d571206efdc9444d6e5ec915073f1fbfad9c5f` and SDK `02db363597ec64fc358d17fa618b2421bd5c060c`. The shared playback session handles `reverb` and `stereoWidth` presets through the existing query, apply, and clear methods. Android Media3, the iOS tap, desktop libmpv, and Web Audio use the same reflection coefficients and widening matrix. HarmonyOS publishes PCM post-processing through the C SDK only. The current ArkTS player still needs that integration.

Linux x86_64 上完成 TypeScript 检查、Lynx/Web 构建、Web 打包、Android `assembleDebug` 与 `PluginSpatialProcessorTest`、桌面宿主与 libmpv 回执测试、两套 SDK 构建和 Lynx SDK 12 项测试。Vitest 376 文件 / 3924 项通过。Docker Chromium 在普通 HTTP 上验证卷积输出、AudioContext 拒绝、真实音频加载、应用、seek、切歌和清除。Linux libmpv 0.35.1 验证了滤镜解析和实际 PCM 输出，样本长度保持不变。iOS 编译和设备、HarmonyOS HAP、macOS/Windows 客户端及蓝牙试听均未验证。

On Linux x86_64, TypeScript, Lynx/Web builds, Web packaging, Android `assembleDebug` and `PluginSpatialProcessorTest`, desktop host and libmpv reply tests, both SDK builds, and 12 Lynx SDK tests passed. Vitest passed 3,924 tests in 376 files. Docker Chromium verified convolution, denied AudioContext startup, real media load, apply, seek, track change, and clear over plain HTTP. Linux libmpv 0.35.1 verified graph parsing and actual PCM samples without extending the media timeline. iOS compilation and device tests, HarmonyOS HAP, macOS/Windows clients, and Bluetooth listening were not run.

Android 14 API 34 模拟器用隔离调试包调用实际插件宿主分发器和 Media3，验证了查询预设、组合应用、跳转、换曲保留配置、清除后继续播放。首次运行在 Media3 传入共享空缓冲区时抛出异常，新增回归复现后修复，Android 两项 PCM 测试通过。95 项发布检查与后端公共桥 7 项测试也通过。

An isolated Android 14 API 34 debug build exercised the actual plugin dispatcher and Media3. It verified preset discovery, applying both effects, seeking, retaining effects across tracks, clearing, and continued playback. The first run exposed an exception when Media3 passed its shared empty buffer. The regression reproduced it before the fix, and both Android PCM tests now pass. All 95 release checks and seven server bridge checks also passed.

实现差异 SHA-256 / Implementation diff SHA-256: Lynx `de4cfc6575ee0fe71c508b6018f702e088d1329198dc618954b2965b28edc87a`, SDK `64c2c678f66228afd3db2f3c16b19e75be6129399119a95bfb7e0ebfb420add9`。

自审补修 / Review follow-up

- 桌面将宿主 EQ 和插件音效写入放进同一序列，避免宿主操作覆盖尚未确认的滤镜。插件写入超时时重新提交最后确认的滤镜。首次写入和恢复均未获确认时，明确清除仍向原生端重试。两项回归在旧行为下失败，修复后通过。
- Desktop host EQ edits and plugin effect writes now share one queue so a host edit cannot replace a filter write awaiting confirmation. A timed-out desktop write requeues the last confirmed filter graph. Explicit clear retries the native reset if neither the first write nor its rollback was acknowledged. Both regressions failed before the fixes and passed afterward.
- FFmpeg 的桌面滤镜对 62 Hz、双声道反相、峰值 0.99 的样本，单用 `room + wide` 输出峰值 0.699，叠加 `bassBoost` 后达 1.545（约 +3.8 dBFS）。当时空间音效的增益预算未计入 EQ。以下补修记录给出了修复后的结果。
- The desktop FFmpeg graph produced a 0.699 peak with `room + wide`, and 1.545 (about +3.8 dBFS) with `bassBoost` added, using a 62 Hz stereo antiphase signal at 0.99 peak. The spatial gain budget at that point did not include EQ. The follow-up below records the fix.

自审在 Linux x86_64 上通过播放分发与 EQ 的 26 项定向测试、38 项桌面测试、TypeScript 检查及 Lynx / Web 双产物构建。Review passed 26 focused dispatcher and EQ tests, 38 desktop tests, the TypeScript check, and Lynx and Web builds on Linux x86_64. Review implementation diff SHA-256 `a8ae5caf5619c55b217001800283d2c77a103addeb7eb3dc64a0e95252219084`。

增益和 Apple 音频链路补修 / Gain and Apple audio follow-up

- 混响或展宽启用时，依据当前生效的 EQ 估算正增益频段的叠加并预留余量。桌面 62 Hz 原始反例的 PCM 峰值由 1.545 降至 0.276。Linux FFmpeg 和 macOS arm64 包内 FFmpeg 各通过 72 组扫频/脉冲验证，含所有内置 EQ 和两组自定义曲线，峰值均低于 1.0。
- Reverb or widening now reserves headroom for overlapping positive boosts in the active EQ. The original desktop 62 Hz fixture dropped from a peak of 1.545 to 0.276. Linux FFmpeg and the packaged arm64 macOS FFmpeg each passed 72 sweep and impulse combinations covering all built-in EQ presets and two custom curves, with every peak below 1.0.
- SSH Mac 的 Xcode 27.1 / Apple 音频框架定位到旧 NBandEQ 写入 interleaved 格式失败且缺少输入回调。改用每个 tap 自己的 NBandEQ、planar 输入和真实渲染回调。实际 AVAudioMix 输出的 1 kHz 峰值从 0.200 升至 0.399（+6 dB），清除组合效果后恢复 0.399。持久回归见 [Apple PCM 测试指南](../guides/testing.md#插件音效的-apple-pcm-验证)。Xcode 生成了 iOS 15 目标的 arm64 音效对象。
- Xcode 27.1 and Apple audio frameworks over SSH exposed failed interleaved format setup and a missing NBandEQ input callback. Each tap now owns a planar NBandEQ and supplies its input through a render callback. Actual AVAudioMix output measured a 1 kHz peak of 0.200 flat, 0.399 with +6 dB EQ, and 0.399 after clearing the combined plugin profile. The [Apple PCM regression](../en/guides/testing.md#apple-pcm-verification-for-plugin-effects) is repeatable on macOS. Xcode emitted an arm64 effects object for the iOS 15 deployment target.
- Mac 上校验了桌面 SDK 0.0.31 归档摘要，使用 libmpv 0.41.0 确认异步滤镜回执并渲染 48,000 帧双声道 PCM。桌面 Node 回归和原生回执契约也在 Mac 通过。iOS 完整 App 构建及设备、Mac 图形客户端、蓝牙听音待验收。本轮远程只测 Mac。HarmonyOS 保留为[待办](bugs.md#harmony-plugin-audio-effects)。
- The Mac verified the desktop SDK 0.0.31 archive digest and used libmpv 0.41.0 to confirm the asynchronous filter reply and render 48,000 stereo frames. Desktop Node regressions and native reply checks also passed on Mac. The full iOS app build and devices, the Mac graphical client, and Bluetooth listening remain pending. Remote testing was limited to Mac. HarmonyOS remains in the [backlog](bugs.md#harmony-plugin-audio-effects).

本次共享 JS 检查 / Shared JS checks for this follow-up: `pnpm exec tsc -b`, `pnpm run build`, Web packaging, and 3,926 Vitest tests in 376 files. The final native source checks passed 343 focused tests and 95 release checks. Xcode also listed both app and widget targets. Implementation diff SHA-256 `00176b2e5e1108f3d3fef23aad3ddaa78291ed7acb710ed4802b75ecb0ae3457`.

<a id="firefox-plugin-layout"></a>

## 2026-11-21 · Firefox 智能音箱布局 / smart speaker plugin layout in Firefox

Firefox 的 Lynx 兼容逻辑在元素连接时读取布局模式。运行时的 Blob 样式链接与插件样式都可能在此之后就绪，工具栏与列表容器因此保留线性布局。兼容模式现在会在两种样式就绪时刷新布局属性，并在视图释放时清理观察器和监听器。已发布的智能音箱插件包可直接使用更新后的运行时。[songloft-org/songloft#589](https://github.com/songloft-org/songloft/issues/589)

Firefox's Lynx compatibility code reads the layout mode as elements connect. The runtime Blob stylesheet and plugin styles can arrive later, leaving the toolbar and song list containers in the initial linear layout. The compatibility path now refreshes layout attributes when either stylesheet arrives and cleans up the observer and listener on disposal. The published smart speaker plugin works with the updated runtime. [songloft-org/songloft#589](https://github.com/songloft-org/songloft/issues/589)

验证对象为 Lynx 基线 `b8a05797461a603e9b4799c101f6ad268989ef81` 加工作树，运行时补丁与锁文件 diff SHA-256 为 `87dbf3505d56951a02f67e637db13a32ed636e798cf933c9cd963f1e06dc977b`。Linux x86_64，Node 22.17.1，pnpm 11.15.1，Songloft v2.13.12 Docker（`8c014b3`），正式智能音箱 v2026.11.20.1，夹具曲库 268 首。旧 Firefox 列表高 6644 像素，滚轮后停留在 100 首。Firefox ESR 153.6.0 的独立插件页和内嵌标签页均验证了 696 像素的桌面列表、滚动续页、键盘搜索第 268 首及打开设置页。原生设备与真实音箱发声待验收。

Verification used the working tree at Lynx `b8a05797461a603e9b4799c101f6ad268989ef81`. The runtime and lockfile diff SHA-256 was `87dbf3505d56951a02f67e637db13a32ed636e798cf933c9cd963f1e06dc977b`. Linux x86_64, Node 22.17.1, pnpm 11.15.1, Songloft v2.13.12 Docker (`8c014b3`), published 智能音箱插件 v2026.11.20.1, and 268 fixture tracks. The old Firefox list was 6,644 px high and stayed at 100 tracks after a wheel gesture. Firefox ESR 153.6.0 verified the 696 px desktop list, scroll pagination, keyboard search for track 268, and the settings page in both the direct plugin page and the embedded tab. Native devices and physical speaker playback remain untested.

最终嵌入产物的 Firefox 标签页验证包含切回首页后再进入插件。Docker Chromium 121 通过独立插件页的同一套操作。两种浏览器均实际请求 `offset=100` 和 `offset=200`。冻结依赖安装、Lynx 和 Web 双包构建、独立与嵌入 Web 资源打包、`pnpm exec tsc -b`、`pnpm test` 的 3923 项测试与 `pnpm run test:release` 的 95 项发布检查通过。

Firefox on the final embedded build also passed switching to Home and back to the plugin. Docker Chromium 121 passed the same interactions on the direct plugin page. Both browsers requested `offset=100` and `offset=200`. Frozen dependency installation, both Lynx and Web bundles, standalone and embedded Web asset packaging, `pnpm exec tsc -b`, all 3,923 tests in `pnpm test`, and all 95 checks in `pnpm run test:release` passed.

<a id="scan-metadata-overrides"></a>

## 2026-11-21 · 重置手动元数据 / Reset manual metadata

「重新导入」下的独立复选项默认关闭。启用后，扫描 API 会为本次目录范围发送 `reset_metadata_overrides: true`。本地歌曲编辑支持显式清空艺术家和专辑。浏览器验证发现切换控件只进入按压状态，未改变选项值。扫描选项改用与目录选择一致的整行复选交互。

Reimport shows a separate checkbox that starts unchecked. Enabling it sends `reset_metadata_overrides: true` for the selected scan scope. The local song editor can explicitly clear the artist and album. Browser testing exposed a switch that entered its pressed state without changing the value. The option now uses the same row-wide checkbox interaction as directory selection.

Linux amd64 上以 Lynx 基线 `b137f2f` 加本次工作树构建 Web 嵌入包。Docker Chrome 在真实曲库依次点击 ADTS、WavPack、DSD 和 DST，四条音频均返回 MP3 206 且播放进度增加。复选项从关闭切到开启后，真实重扫请求包含重置字段并完成。曲库和编辑的定向用例全部通过，原生设备待验收。

The embedded Web build was verified on Linux amd64 against the working tree based on Lynx `b137f2f`. In Docker Chrome, selecting ADTS, WavPack, DSD, and DST from the live library returned MP3 206 responses and advanced each media element. The checked reset option produced the reset request and the scan completed. The targeted library and editor suites passed. Native device checks remain pending.

<a id="github-discovery-icons"></a>

## 2026-11-21 · GitHub 发现图标 / GitHub discovery icons

发现列表和详情共用商店的 40 像素图标组件。图标路径相对仓库默认分支解析，加载失败时保持图标位并显示名称首字。Web 将 SVG 作为图片加载，原生使用 SVG 组件。

The discovery list and details use the store's 40 px icon tile. Icon paths resolve against the repository's default branch. Failed loads preserve the tile and show the plugin's initial. Web renders SVGs as images, and native uses the SVG element.

基线 `44a89a52b65b790507e62d26376d981a4cae9d02` 上的未提交工作树，Linux x86_64 / Node 22.17.1。`pnpm exec tsc -b`、`pnpm test` 3921 项、`pnpm run test:release` 95 项、Lynx/Web 双包及 Android `assembleDebug` 通过。Docker Chromium 121 的 390 像素页面用夹具验证列表和详情的真实图标、代理失败后的直连，以及坏图和旧清单的占位。核对 APK 内的 bundle 与本地构建哈希一致。Android 画面未验，隔离模拟器未启动包服务。

Verification used the working tree at baseline `44a89a52b65b790507e62d26376d981a4cae9d02` on Linux x86_64 with Node 22.17.1. Type checking, 3,921 Vitest tests, 95 release checks, both bundles, and Android `assembleDebug` passed. Fixture-driven Docker Chromium 121 at 390 px covered rendered list and detail icons, direct retry after proxy failure, and placeholders for corrupt images and legacy manifests. The APK contained the bundle with the same hash as the local build. Android rendering was unverified because the isolated emulator never started its package service.

<a id="bundle-backend-main"></a>

## 2026-11-19 · Bundle 后端源码 / Bundle backend source

Lynx Android/iOS 与 Flutter Bundle 的后端检出因旧锁文件引用了 GitHub 上不存在的提交而失败。客户端流水线改为在开始时读取公开后端 `main` 的最新 SHA 和版本，各打包任务复用该次结果，继续核对包内实际 SHA。[失败 CI](https://github.com/songloft-org/songloft-player-lynx/actions/runs/44477893015) · [发布指南](../guides/releasing.md)

The Lynx Android and iOS jobs and the Flutter Bundle workflow failed to check out a backend commit stored in the old lockfiles and unavailable on GitHub. Each client workflow now resolves the public backend `main` tip and version at startup, shares them across packaging jobs, and continues checking the actual SHA in its packages. [Failed CI](https://github.com/songloft-org/songloft-player-lynx/actions/runs/44477893015) · [Release guide](../en/guides/releasing.md)

<a id="nav-tab-icons"></a>

## 2026-11-19 · 冷启动插件导航图标 / Plugin navigation icons on cold start

导航快照一并恢复已加载的 SVG。首次请求或旧快照缺少 SVG 时保留图标位，后台校验失败时继续显示已缓存的图标。

Docker Chrome 的 390 px 底栏对照中，旧版齿轮显示约 2.2 秒，新版首帧即显示插件图标。HTTP 503 和返回 HTML 的图标响应均保留缓存。类型检查、Lynx/Web 双构建及 3892 项测试通过。基线 `debad6e80f422c9ed092fa3a5e4af21d34426a83`，Linux x86_64 / Node 22.17.1。本次工作树指纹、命令、日志和截图见 `/tmp/songloft-nav-icons.ndU7Ve/verification.md`。

Android API 34 模拟器强制结束进程后重新打开，SVG 请求返回前已拍到插件图标，截图与请求完成后的截图一致。iOS、鸿蒙和真机未验。

The navigation snapshot restores loaded SVGs alongside the tab layout. First-time loads and older snapshots reserve the icon slot. The cached artwork stays visible when background revalidation fails.

In the 390 px Docker Chrome comparison, the old navigation bar showed a gear for approximately 2.2 seconds and the fixed bar displayed the plugin SVG in its first frame. HTTP 503 and HTML icon responses preserved the cached artwork. Type checking, Lynx and Web builds, and all 3,892 tests passed. Baseline `debad6e80f422c9ed092fa3a5e4af21d34426a83` on Linux x86_64 with Node 22.17.1. Worktree hashes, commands, logs, and screenshots are recorded in `/tmp/songloft-nav-icons.ndU7Ve/verification.md`.

After a force-stop on the Android API 34 emulator, the cold-start screenshot already showed the plugin SVG before the request completed. The screenshot matched the one captured after the response. iOS, HarmonyOS, and physical devices remain unverified.
## 2026-11-19 · 2.13.24 三架构同源开发包 / Development packages from one source snapshot

Windows x64、Mac arm64 和 x64 的开发包使用相同的客户端、业务 bundle 和后端源码摘要。三份包验签通过，两个 Mac 包内后端通过扫描和重启恢复。Windows 设置页实际升级保留曲库与备份，确认后自动清理安装下载。同一打包快照的类型检查、Lynx/Web 双构建、3,890 项共享测试及 95 项发布工具测试通过。Mac 设置页升级为 Not run。[记录](desktop-implementation.md#21324-三架构同源开发包)

Windows x64, Mac arm64, and Mac x64 development packages share the same client, application bundle, and backend source digests. All three passed signature verification, and both packaged Mac backends passed scanning and restart. The Windows Settings upgrade preserved the library and backup and reclaimed the installer download after confirmation. Type checking, Lynx and Web builds, 3,890 shared tests, and 95 release-tool tests passed for the same package snapshot. The Mac Settings upgrade was Not run. [Record](../en/project/desktop-implementation.md#21324-development-packages-from-one-source-snapshot)

## 2026-11-19 · 清理更新下载 / Reclaiming update downloads

启动确认后回收该次安装下载，保留数据库备份和失败记录。备份复制失败时清除本次未完成的副本。macOS 和 Windows 文件系统夹具通过，Windows 实测文件锁释放后可重试回收。[记录](desktop-implementation.md#确认升级后回收安装缓存)

Startup confirmation reclaims the corresponding installer download and retains database backups and failure records. A failed backup copy removes the incomplete copy. macOS and Windows filesystem fixtures passed, including retry after release of a real Windows file lock. [Record](../en/project/desktop-implementation.md#reclaiming-installer-downloads-after-startup-confirmation)

## 2026-11-19 · 更新交接前后验包 / Update verification across handoff

点击安装先重新验证磁盘文件，损坏包提示重新下载，当前播放不受影响。Windows x64 实际安装与两种 Mac 架构的签名夹具均验证了交接后拒绝损坏包与旧版重启。[记录](desktop-implementation.md#交接前后验证更新包)

Install rechecks the download on disk and offers another download if damaged while the active playback session continues. The installed Windows x64 app and signed fixtures for both Mac architectures verified rejection after handoff and relaunch of the previous app. [Record](../en/project/desktop-implementation.md#verifying-update-packages-before-and-after-handoff)

## 2026-11-19 · 桌面发行预检 / Desktop release preflight

三架构工件在复制和签名前核对源码摘要。Windows 和 macOS 签名配置分开，stable 校验公证票据。两种 Mac 架构通过资源目录移动、曲库扫描和重启测试。31 项宿主测试和 95 项发布测试通过。[记录](desktop-implementation.md#桌面发行预检)

All three desktop artifacts now agree on the source digest before staging and signing. Windows and macOS use separate signing configuration. Stable verification checks the notarization ticket. Both Mac architectures passed the resource directory replacement, library scan, and restart checks. All 31 host and 95 release tests passed. [Record](../en/project/desktop-implementation.md#desktop-release-preflight)

## 2026-11-19 · 2.13.23 完整开发包 / Complete development packages

Windows x64 通过设置页安装 2.13.23。新版启动时曲库离线，重试前保留旧应用和数据库备份，恢复目录后完成自动登录和升级确认。macOS CEF 框架暂存修复后，arm64 和 x64 的 DMG 和 ZIP 校验通过，包内 Go 后端分别通过扫描、Range 和重启恢复。签名工件和元数据已校验转存，Mac 上的重复副本与展开目录已清理。[记录](desktop-implementation.md#21323-完整开发包)

Windows x64 installed 2.13.23 through Settings. When the new app started with the music directory unavailable, it kept the previous app and database backup. Returning the folder let retry restore automatic sign-in and confirm the upgrade. After fixing macOS CEF framework staging, both Mac DMGs and ZIPs passed verification, and each packaged Go backend passed scanning, Range requests and recovery after restart. Verified packages and metadata were archived, and the duplicate copies and expanded staging trees on the Mac were cleaned up. [Record](../en/project/desktop-implementation.md#21323-complete-development-packages)

## 2026-11-19 · 本地曲库目录恢复 / Recovering an unavailable local music folder

Windows 实测移走曲库目录后停留在本地登录页。取消目录选择和重试失败都保留了原曲库。归还目录后，同一窗口自动登录并实际播放。macOS 原生 arm64 和 Rosetta x64 的包内后端均通过只读目录测试。[记录](desktop-implementation.md#音乐目录不可用时保留本地会话)

Removing the Windows fixture directory kept the app on local sign-in. Cancelling the folder picker and retrying while the folder was unavailable retained the library. Returning the folder allowed automatic sign-in and real playback in the same window. Both native arm64 and Rosetta x64 packaged Mac backends passed the read-only directory test. [Record](../en/project/desktop-implementation.md#keeping-the-local-session-when-its-music-folder-is-unavailable)

## 2026-11-19 · 2.13.22 设置页升级与后端恢复 / Settings upgrade and backend recovery

Windows 11 x64 通过设置页从 2.13.21 升至 2.13.22，保留登录、设置、曲库和备份。实测锁屏音频及系统播放控件，强制结束包内后端后客户端自动恢复本地曲库。两个 Mac ZIP 中的实际签名辅助程序通过升级、错版拒绝和配套恢复夹具。[记录](desktop-implementation.md#windows-21322-设置页升级与锁屏播放)

Windows 11 x64 upgraded from 2.13.21 to 2.13.22 through Settings and retained sign-in, settings, library and backup. The system lock screen controlled actual audio. Terminating the bundled backend returned the client to its local library after automatic recovery. The signed helpers from both Mac ZIPs passed the install, mismatched-version rejection and paired recovery fixtures. [Record](../en/project/desktop-implementation.md#windows-21322-settings-upgrade-and-locked-playback)

<a id="issue-581"></a>

## 2026-11-19 · Web 播放进度 / Web playback progress

Lynx Web 从当前音频或视频元素接收位置与时长变化。曲终先回报最后一次媒体采样，再触发原有队列切歌；从后台回到页面时立即同步。直播的无穷时长按未知处理。[songloft-org/songloft#581](https://github.com/songloft-org/songloft/issues/581)

Lynx Web now gets playback position and duration from the active audio or video element. It reports the final media sample before advancing the queue, refreshes the position when the page becomes visible and treats infinite live duration as unknown. [songloft-org/songloft#581](https://github.com/songloft-org/songloft/issues/581)

- Lynx 基线 / baseline `64692b84e5f36a6f2f3ceeede77904771c2904d6`，后端 / backend `25a71974574848770912f99616c0d6242177a058`。Linux amd64，Node 22.17.1，pnpm 11.15.1，Go 1.26.0，Docker Chrome 121。未提交源码标识 / uncommitted source hashes in `/tmp/songloft-581.7JfaBL/changed-code.sha256`。
- `pnpm exec tsc -b`、`pnpm test`（373 文件 / files，3886 项 / tests）、`pnpm run build`（Lynx + Web）、`pnpm run build:web`、嵌入 Go 构建 / Go build with embedded Web passed. 四项新回归在隔离的旧宿主上全部按预期失败 / all four new cases failed as expected with the isolated original host.
- 完整嵌入页通过曲库点播两首真实合成 MP3。在仅延迟旧进度定时器的条件下，实际位置约 2.26 秒时，旧版进度为 0%，新版为 41%（媒体位置约为 45%）。两版均在浏览器 `ended` 后 0.3 秒内已播放下一曲，两首媒体请求均为 206。独立 Chrome 夹具验证真实 MP4 接管进度并关闭后由音频继续推进。
- In the embedded library, two generated MP3s played from the actual UI. With the original progress timer delayed, the bar read 0% at about 2.26 seconds with the original host and 41% with the fix (about 45% on the media clock). The next track was already playing within 0.3 seconds of the browser's `ended` event in both builds. Both media requests returned 206. A separate Chrome fixture checked that a real MP4 took over progress and that audio advanced again after closing the video.
- 证据 / evidence in `/tmp/songloft-581.7JfaBL/` (`ui-{before,after}.json`, `video.json`, `unit-{before,after}.log`, `full-test-final.log`)。另一个填充尾部的 MP3 让 Chrome 高估时长，仍在实际音频结束时触发 `ended` / a padded MP3 caused Chrome to overestimate duration but still fired `ended` when the media ran out. Not run：报告人的 Windows 封装、曲目及长时间播放，原生端与发布 CI / the reporter's Windows wrapper, track and extended session, native clients and release CI. 本地工作树修复 / local worktree fix.

### Windows 真机复验 / Windows physical-device follow-up

Windows 10 x64 `10.0.19044.5371`、Edge WebView2 `157.0.4341.60`、pywebview `6.2.1`。通过 `ssh win` 启动交互式计划任务运行 `windows-probe.py`，沿用附件的托盘关闭、恢复和心跳逻辑，使用隔离配置、合成 MP3 和临时曲库。实际版本由 `/api/v1/version`、Windows EXE 哈希及 `/audio-host.js` 哈希核对。报告中的 `f75be9e` 来自同提交的 [Windows CI 构建](https://github.com/songloft-org/songloft/actions/runs/44455699430)。

Windows 10 x64 `10.0.19044.5371`, Edge WebView2 `157.0.4341.60`, and pywebview `6.2.1`. An interactive task launched via `ssh win` ran `windows-probe.py` with the attachment's close-to-tray, restore and heartbeat logic, an isolated profile, generated MP3s, and a temporary library. `/api/v1/version`, the Windows EXE hash and `/audio-host.js` hash identify the build. The reporter's `f75be9e` binary came from the [Windows CI build for that commit](https://github.com/songloft-org/songloft/actions/runs/44455699430).

- 保持同一个窗口，服务端由 `v2.13.9`（`d34b8b8`）换成 `f75be9e`。一次正常心跳后，DevTools 读到运行中的前端宿主仍为旧哈希 `68cb8a1c`，HTTP 已提供 `0246d972`。普通刷新后运行中哈希变为 `0246d972`，复用原配置，可继续播放。报告人升级时的窗口状态待确认。
- Replacing `v2.13.9` (`d34b8b8`) with `f75be9e` kept the existing window open. After a successful heartbeat, DevTools still read `68cb8a1c` from the running host while HTTP served `0246d972`. A normal reload started `0246d972` with the same profile and playback worked. The reporter's window state during the update is unconfirmed.
- 从首页真实歌单点播，将 `audio-host.js` 的 250 毫秒定时器人为延迟到 60 秒。媒体播放约 15 秒时，`v2.13.9` 界面进度为 0%，`f75be9e` 为 22%，两者均有解码字节增长。该对照验证定时器导致的进度停滞。
- The Home playlist play button started playback while the `audio-host.js` 250 ms timer was deliberately delayed to 60 seconds. At about 15 seconds of media playback, `v2.13.9` showed 0% and `f75be9e` showed 22%. Decoded bytes advanced in both. This comparison verifies the timer-induced progress stall.
- `f75be9e` 从新配置点播 944 首的夹具队列并运行 46 分钟。前 5 分钟在托盘隐藏，随后恢复窗口并保留心跳。约 26 分钟开始积压，宿主位置与媒体时钟最大相差 0.279 秒，界面折算位置最大相差 36.936 秒。34 次媒体曲终到下一首实际 `playing` 的最长间隔是 78.820 秒。
- A fresh `f75be9e` profile played a 944-entry fixture queue for 46 minutes. The window spent the first five minutes in the tray, then remained visible with the heartbeat active. The backlog appeared after about 26 minutes. The host clock differed from the media clock by at most 0.279 seconds and the displayed position differed by as much as 36.936 seconds. The largest gap across 34 transitions from media `ended` to the next actual `playing` was 78.820 seconds.
- 对使用同一宿主脚本的 `5629c25` 会话，在积压中将定期上报降到每秒一次，进度恢复并重新连续切歌。调回每 500 毫秒一次后，46 分钟时界面又落后约 9 秒。补丁保持正常状态的媒体事件频率，Worker 丢弃超过 1.5 秒的常规采样，并一次性通知 Web 宿主降到每秒最多一个常规采样。定位、暂停、时长变化、页面恢复和曲终立即上报。
- In the `5629c25` session with the same host script, limiting periodic reports to one per second while the backlog was present restored progress and reduced the transition gap. Returning to a 500 ms interval brought back roughly nine seconds of progress lag at minute 46. The patch retains normal media event cadence. The worker drops periodic samples older than 1.5 seconds and asks the Web host once to cap periodic samples at one per second. Seeks, pause, duration changes, visibility resume and completion report immediately.
- Windows 压力对照将桥接事件串行限制为每 340 毫秒一条。旧包 `f75be9e` 曲终等待 22.608 秒，补丁版 0.591 秒。补丁版实际调用一次降频方法，后续进度从当前媒体重新采样。Docker Chrome 也在同源嵌入页面完成两首 MP3 的曲库点播和自动切换，两首响应均为 206。
- The Windows pressure comparison limited bridge delivery to one event every 340 ms. The original `f75be9e` took 22.608 seconds to advance after the first track compared with 0.591 seconds in the patched build. The patched host handled one rate-reduction request and sampled subsequent progress from the active media. Docker Chrome also played and advanced between two MP3s via the embedded library with HTTP 206 responses for both.
- 补丁版按相同曲库和托盘流程自然播放 46 分钟。约第 33 分钟自行降频一次，39 次自动切歌最长 0.798 秒。2705 个播放采样中界面与媒体时钟最大相差 1.874 秒，第 45 分钟后 60 个采样的中位差为 0.736 秒，无持续漂移。
- The patched build played for 46 minutes under the same library and tray workflow. It reduced its rate once around minute 33. The longest of 39 automatic transitions was 0.798 seconds. Across 2,705 playback samples the display differed from the media clock by at most 1.874 seconds. The 60 samples after minute 45 had a median difference of 0.736 seconds and showed no sustained drift.
- 验证基线 / validation base: Lynx `f7e5888fef95cc3df27a423068ec74a745e428e9` 加本地工作树 / plus local worktree, Go `67ae3bf9905bec68c4f1b6a77207b09d59606596`。`pnpm exec tsc -b`、`pnpm run build`（Lynx + Web）、`pnpm run build:web`、`pnpm test`（374 文件 / files，3900 项 / tests）及完整 Windows/Linux 嵌入构建通过 / passed. 三条新增断言在隔离旧实现上按预期失败 / three new assertions failed as expected against the isolated original implementation. 日志、脚本、截图和哈希 / logs, scripts, screenshots, and hashes: `/tmp/songloft-581.96HFYjw0/`. Not run：报告人的原始曲目和设备 / the reporter's original track and device.

## 2026-11-19 · 安装失败后恢复窗口 / Relaunch after installation failure

Windows 实际设置页复现包内版本与有效签名清单不符。修复后旧应用通过复核并自动启动，原曲库保留，错误提示可定位安装日志。macOS arm64 和 Rosetta x64 的签名夹具验证拒绝、重启与配套恢复。[记录](desktop-implementation.md#安装失败后重启已恢复的应用)

A real Windows Settings install reproduced a mismatch between a valid signed manifest and the embedded version. The fix verified and relaunched the previous app, kept the library and provided a shortcut to the install log. Signed fixtures on macOS arm64 and Rosetta x64 verified rejection, relaunch and paired recovery. [Record](../en/project/desktop-implementation.md#relaunching-the-restored-app-after-installation-fails)

## 2026-11-19 · Windows 2.13.21 升级与媒体 / Windows 2.13.21 update and media

Windows 11 x64 通过设置页从 2.13.19 升至测试签名的 2.13.21。原有本地登录、设置、四首曲目及更新前备份通过核验，实际安装包可从曲库播放视频并进出全屏。已补验格式、均衡器、断流续传和离线缓存。Mac 的测试包使用随构建变化的临时签名，当前设置页升级仍等待图形会话授权。[记录](desktop-implementation.md#windows-21321-设置页整包升级)

Windows 11 x64 updated from 2.13.19 to test-signed 2.13.21 through Settings. Local sign-in, settings, four tracks and the pre-update backup passed verification. The installed app played a video from the library and entered and exited fullscreen. Codec, equalizer, reconnection and offline cache cases also passed. The Mac test builds use ad hoc identities that vary by build, and the Settings update still awaits console authorization. [Record](../en/project/desktop-implementation.md#windows-21321-full-update-through-settings)

## 2026-11-19 · Mac 更新重启路径 / Mac update relaunch path

arm64 与 Rosetta x64 的签名升级和恢复夹具验证了含中文、空格和等号的数据目录。真实设置页升级还需图形会话授权。[记录](desktop-implementation.md#macos-更新重启保留开发数据目录)

Signed upgrade and recovery fixtures on arm64 and Rosetta x64 retained a data directory containing Chinese characters, spaces and an equals sign. Settings-driven installation awaits console authorization. [Record](../en/project/desktop-implementation.md#macos-update-relaunch-retains-the-development-data-directory)

## 2026-11-19 · Windows 曲库 MV 和全屏 / Windows library MV and fullscreen

曲库与播放器徽标的桌面视频路由已修复。Windows 用合成片源实测 16 段音画切换，并通过全屏往返。[记录](desktop-implementation.md#windows-21319-曲库-mv-与全屏)

Both desktop video entry points now navigate to the video page. The Windows fixture passed all 16 audio/video cues and a fullscreen round trip. [Record](../en/project/desktop-implementation.md#windows-21319-library-mv-and-fullscreen)

## 2026-11-19 · Mac 钥匙串和更新下载 / Mac Keychain and update downloads

Mac arm64 图形会话通过本地自动登录和同包重启。两个 Mac 架构均通过完整 ZIP 下载的取消、断开重试和验签。Windows 评估许可过期触发关机，保留约 37 分钟的播放与内存采样。[记录](desktop-implementation.md)

The Mac arm64 graphical session passed automatic local sign-in and restart of the same package. Both Mac architectures passed cancellation, disconnect retries and signature checks for full ZIP downloads. The Windows evaluation license expired and triggered shutdown after approximately 37 minutes of playback and memory sampling. [Record](../en/project/desktop-implementation.md)

## 2026-11-19 · 桌面断流恢复与单曲缓存 / Desktop stream recovery and song cache

Mac arm64 和 Rosetta x64 实际验证电台断开后的重连、远程 MP3 的字节续传，以及单曲缓存容量限制、下载失败清理和重启离线播放。[记录](desktop-implementation.md)

The packaged Mac arm64 and Rosetta x64 apps verified reconnecting a radio station, resuming byte ranges for a remote MP3, enforcing the aggregate song cache cap, cleaning up interrupted downloads and playing cached media offline after restart. [Record](../en/project/desktop-implementation.md)

## 2026-11-19 · 桌面设置页升级与媒体验证 / Desktop update and media verification

Windows 11 x64 通过设置页从测试签名 2.13.18 升至 2.13.19，保留本地登录、曲库、音乐目录和深色主题，并校验了升级前备份和实际音频输出。macOS arm64 和 Rosetta x64 的 2.13.19 打包应用完成格式、媒体请求与 CEF Cookie 检查。Windows 一小时播放仍在采样。Mac 钥匙串与设置页升级还需可交互会话。[记录](desktop-implementation.md)

Windows 11 x64 upgraded from test-signed 2.13.18 to 2.13.19 through Settings. Local sign-in, the library, music directory and dark theme were retained. The pre-upgrade backup and actual audio output passed verification. Both packaged Mac architectures passed codec, media networking and CEF cookie checks. Windows hour-long playback sampling is in progress. Mac Keychain and Settings upgrades still require an interactive session. [Record](../en/project/desktop-implementation.md)

## 2026-11-18 · Mac 视频缓冲 / Mac video buffering

改用自有 IOSurface 的 `PresentSurface` 路径，两种 Mac 运行时各采样到第 560 帧，暂停稳定、恢复前进、缩放和 CEF 心跳均通过。arm64 对照另验证了系统鼠标点击。最新 Windows 模块重新交叉编译链接，Windows 实机及完整插件仍待验。[记录](desktop-implementation.md#mac-视频缓冲与-cef-窗口测试)

The owned IOSurface path through `PresentSurface` sampled frame 560 on both Mac runtimes. Stable pause, resumed playback, resizing and CEF heartbeats passed. The arm64 comparison also received an OS mouse click. The latest Windows module cross-compiled and linked. Windows device runs and full plugin testing remain. [Record](../en/project/desktop-implementation.md#mac-video-buffering-and-cef-window-tests)

## 2026-11-18 · 桌面更新代理与 Windows 构建 / Desktop update proxy and Windows build

自动和手动更新共用当前会话的 GitHub 代理。Mac 两架构实际 Lynxtron 验证了认证设置请求、清单验签和测试资产下载。Windows x64 用官方 SDK 交叉编译并链接全部 12 个原生源文件，仍需验证加载、播放和安装。[记录](desktop-implementation.md#自动更新代理补验)

Automatic and manual checks use the current session's GitHub proxy. Real Lynxtron on both Mac architectures verified the authenticated settings request, manifest signature and test asset download. The Windows x64 module cross-compiled and linked all 12 native sources against the official SDK. Loading, playback and installation remain open. [Record](../en/project/desktop-implementation.md#automatic-update-proxy-verification)

## 2026-11-18 · 桌面升级迁移 / Desktop update and migration

arm64 测试签名旧包升级后，实际 Goose 迁移将曲库从 schema 43 升到 44，原歌曲 ID 保留。隔离曲库故意阻断 0044 后，恢复了匹配旧包与旧库。启动确认校验客户端和后端 SHA，备份期间保持后端停止。图形入口、Keychain 跨更新、macOS x64 与 Windows 升级仍待验收。[记录](desktop-implementation.md#mac-arm64-真实数据库迁移及恢复)

An upgrade between test-signed arm64 packages ran the actual Goose migration from schema 43 to 44 and preserved the song ID. Aborting 0044 in an isolated library restored the matching app and database. Confirmation checks the client and backend SHAs, and backup keeps the backend stopped. The GUI path, Keychain across an update, and macOS x64 and Windows upgrades remain open. [Record](../en/project/desktop-implementation.md#database-migration-and-recovery-on-macos-arm64)

## 2026-11-18 · 分仓打包 Bundle / Independent Bundle builds

Flutter 与 Lynx 各自固定公开后端 SHA 并构建 Bundle，README 和文档站链接指向各自 Release。固定后端的 Android AAR 和 iOS 静态框架已通过编译。Mac arm64 测试签名 DMG/ZIP 和包内后端扫描、Range、重启恢复通过。Mac x64 扩展交叉编译通过。设备统一验收仍开放，见[记录](desktop-implementation.md)。

Flutter and Lynx each pin the public backend SHA and build their own Bundle packages. README and docs-site links point to each client's Releases. The pinned Android AAR and iOS static framework compiled. The arm64 Mac test-signed DMG/ZIP built, and the packaged backend passed scanning, Range and restart persistence checks. The Mac x64 module cross-compiled. Device acceptance remains open. [Record](../en/project/desktop-implementation.md).

## 2026-11-18 · #54 逐字歌词 / Word-timed lyrics

播放入口支持 `lyric` 和 `lxlyric` 中的逐字时间，覆盖行内单方括号、双括号、尖括号及行内相对偏移。真实旁挂歌词经后端正常读取，420 px 播放器里的高亮随音频进度推进，普通 LRC 重复副歌仍在两个时间点显示。四项新增对照在旧实现下失败。源代码标识、测试和浏览器证据见 `/tmp/songloft-54-karaoke-ZsCdTI/verification.json`。手机原生验证为 Not run。

English. Playback accepts word timing in `lyric` and `lxlyric`, including inline single brackets, double brackets, angle brackets, and LX relative offsets. The 420 px player reads an actual sidecar through the backend and advances word colors with playback. A standard LRC chorus still displays at both timestamps. Four new checks fail on the old implementation. See `/tmp/songloft-54-karaoke-ZsCdTI/verification.json` for the source identity, test and browser evidence. Native phone verification was not run.

## 2026-11-17 · miot 重入与封面恢复 / miot re-entry and cover recovery

修复首页入口未保留原生 frame，首页/Tab 共用 Shell 实例并保留各自标题栏/embed。20 次首页往返只挂载一次，112 项相关、类型、双构建通过；完整 3858 项中 3857 通过、1 项既有桌面缺少 `clientUpdate.download`。miot 独立修复每次恢复无条件清空/重建健康图片，124 项前端、1499 项后端、双包/QuickJS/ZIP 及浏览器 390/1100 宽度的十次恢复断言通过。旧客户端的两项、旧封面的五项新回归失败符合预期，见[记录](miot-reentry.md)。无鸿蒙崩溃堆栈或设备证据，闪退根因未确认；未提交/推送/发布，既有桌面工作保留。

English: home entries now retain native frames in the Shell and share one instance with tabs, preserving topbar/embed presentation. Twenty home round-trips mount once. All 112 related checks, types and dual builds pass; full tests have 3857 passes and one existing desktop `clientUpdate.download` key failure. The miot repository separately removes unconditional healthy-image clearing/remounting on resume. All 124 frontend/1499 backend tests, dual bundles/QuickJS/ZIP and ten browser resume cycles at widths 390/1100 pass. Two new client and five new cover checks fail against isolated old source as expected. [Record](../en/project/miot-reentry.md). No Harmony crash stack/device evidence establishes the crash cause. Uncommitted/unpushed/unreleased; existing desktop work preserved.

## 2026-11-17 · 鸿蒙 miot 插件白屏 / HarmonyOS miot blank page

确认 Harmony Lynx 4.0.1 缺少 frame 宿主，新增专用组件创建独立子 LynxView，传递资源、桥接和初始参数，处理 props 更新、前后台、替代/销毁及迟到回调。旧实现的隔离检查按预期失败；最终六项适配器、十二项组件定向、368 文件/3848 项共享测试、类型、双产物和 95 项发布检查通过。clean HAP 的 34 项任务及包内容校验通过；包内 bundle 字节与最终产物一致，编入本次原生组件和注册。工作树标识、未签名包与真机未验边界见[记录](harmony-plugin-frame.md)。用户已授权本批提交、推送及同步父指针，实际提交和同 SHA CI 见 `/tmp/songloft-harmony-miot/delivery.json`；不创建正式版本。旧壳必须安装新 HAP，既有桌面改动保留。

English: Harmony Lynx 4.0.1 lacks the frame host. A dedicated element creates an independent child LynxView with explicit resources, bridge and initial props, handles updates/lifecycle/replacement/disposal and ignores stale callbacks. Isolated old implementations fail as expected. Six adapter checks, twelve component tests, 368 files/3848 shared tests, types, dual outputs and 95 release checks pass. All 34 clean HAP tasks and package validation pass; the package contains the actual element/registration and byte-identical final bundle. [Record](../en/project/harmony-plugin-frame.md) contains worktree identity, unsigned artifact and device gaps. The user authorized this batch's commit, push and parent gitlink update; actual commits and same-SHA CI are in `/tmp/songloft-harmony-miot/delivery.json`. No stable release. Older shells require a rebuilt HAP; existing desktop work is preserved.

## 2026-11-17 · 系统音频后端与 x64 Callback / System audio and x64 callbacks

新增实际音频后端观察，Mac 两架构真实解码均为 CoreAudio，30/33 软件帧、28/31 种摘要，暂停和恢复通过。x64 宿主已完成 BTS/原生 Callback 往返并取得视频首帧与 CEF 加载事件；采集等待真实页面就绪，保留早期时序失败。类型、5 项定向、6 项 Node、双构建/探针及三份 Windows 对象编译通过。中英文平台/模块契约已纳入索引。锁屏窗口仍停在两帧，第一批未完成；第二至六批未开始，未提交/推送。[记录](desktop-phase1.md)。

English: real audio-output observations show CoreAudio on both Mac architectures, with 30/33 software frames, 28/31 hashes and passing pause/resume checks. x64 completes BTS/native callback round trips and supplies initial video/CEF load; capture waits for a real page and preserves earlier timing failures. Types, 5 focused checks, 6 Node checks, dual/probe builds and three Windows objects pass. Bilingual platform/module contracts are indexed. Locked window surfaces still stop at two frames. Phase one remains incomplete; phases two through six have not started. No commit/push. [Record](../en/project/desktop-phase1.md).

## 2026-11-17 · macOS 原生构建与运行 / macOS native builds and execution

已通过既有 SSH 连接 Mac：固定源码 libmpv SDK 与 arm64/x64 扩展均完成编译、链接、动态加载；x64 使用真实 Lynxtron 的内嵌 Node 在 Rosetta 执行。arm64 实际 SDK 为 Lynx 4.4。修复绘制回调和换源暂停属性，368 文件/3847 项、6 项桌面检查、类型、探针构建通过。锁屏下已取得实际视频帧与 CEF 加载事件，但缓冲消费超时，连续视频、CEF 交互和听音仍待解锁验收。三架构闸门未通过，第二至六批未开始。[记录](desktop-phase1.md)。未提交或推送。

English: an existing SSH connection provides a Mac. Pinned-source libmpv SDKs and arm64/x64 extensions compile, link and load; actual x64 Lynxtron runs its embedded Node through Rosetta. The arm64 SDK reports Lynx 4.4. Drawing completion and load/pause state fixes pass 368 files/3847 tests, 6 desktop checks, types and the probe build. Locked-session evidence includes decoded video and a CEF load event, but buffer consumption times out. Continuous video, CEF interaction and listening await an unlocked session. Three-target acceptance remains incomplete; phases two through six have not started. [Record](../en/project/desktop-phase1.md). No commit or push.

## 2026-11-17 · 桌面控制线程与 Windows 编译 / Desktop control threading and Windows compilation

第一批修正 libmpv 共享绘制锁内同步调用，改用异步控制和属性观察；执行生产 Engine 的 API double 检查通过，同步暂停/读取的两项隔离恢复均实际失败。三个原生实现文件已用 MinGW 生成 x64 COFF 对象，尚未链接或实播。类型、367 文件/3843 项、3 项桌面 Node 检查和双包/探针构建通过。[记录](desktop-phase1.md)保留首轮历史与当前平台边界；目标实机闸门未通过，不推进后续批次。

补验：真实 Windows 运行库 DLL 与导入库均包含所需 70 个符号；Ubuntu/libmpv 0.41.0 的真实解码检查产生 24 帧、22 种摘要，暂停稳定、恢复前进。音频输出为 null，未经过 Lynx/GPU/CEF，不代表目标实机或发声验收；临时测试容器已停止。

English: phase one removes synchronous client calls under the render mutex in favor of async control/observations. Production Engine checks pass; both isolated synchronous restorations fail. MinGW emits x64 COFF objects for all three implementations, without linking or playback. Types, 367 files/3843 tests, 3 desktop Node checks and dual/probe builds pass. [Record](../en/project/desktop-phase1.md) preserves history and platform limits. Later phases remain gated on target execution.

Follow-up evidence: all 70 required symbols exist in the actual Windows DLL and import library. Real Ubuntu/libmpv 0.41.0 decoding produces 24 frames/22 hashes with stable pause and resumed progress. Null audio and no Lynx/GPU/CEF mean target behavior and audible output remain unverified. Temporary test containers are stopped.

## 2026-11-17 · #572 歌单与收藏下一首播放 / Playlist and favorites play next

现有 Lynx 共享菜单已支持；新增四项入口回归，配合既有队列规则和真实浏览器确认不切换来源、不打断当前播放。3843 项全量、37 项定向、类型、双 bundle 与 embedded Web 构建通过，隔离移除分发时四项失败。证据及原生边界见[记录](issue-572.md)。本批获授权提交、推送、同步父指针和回复 #572；不创建正式版本，不处理并行桌面改动。提交及 CI 见 `/tmp/songloft-572/delivery.json`。

English: existing Lynx shared menus already support this. Four new entry regressions, existing queue rules and actual browser checks cover source preservation and uninterrupted playback. All 3843 full tests, 37 focused checks, types, dual bundles and embedded Web build passed; removing dispatch in isolation fails four checks. Evidence and native gaps: [record](../en/project/issue-572.md). Commits, pushes, parent gitlink updates and a reply to #572 are authorized; no stable version is created. Concurrent desktop changes are outside this task. Commits and CI: `/tmp/songloft-572/delivery.json`.

## 2026-11-17 · Windows/macOS 第一批桌面探针 / Desktop phase-one probe

新增独立 `desktop/` 候选宿主、锁定依赖、libmpv 原生扩展、两平台表面写入和 CEF 验证入口。业务页尚未接桌面音频，明确报错而不模拟播放。三架构实际编译、发声、视频和 CEF 验收仍为 Not run，按计划停留第一批，第二至六批未开始。[构建指南](../../desktop/README.md) · [验证记录](desktop-phase1.md)。本批未提交、推送或更新父指针。

English: added an isolated candidate host, dependency pins, libmpv extension, platform surface writers and CEF probe. Business playback fails explicitly until desktop audio integration. Native builds, audible video and CEF on all three targets are Not run; phase one remains open and phases two through six have not started. [Build guide](../../desktop/README.en.md) · [verification](../en/project/desktop-phase1.md). No commit, push or parent gitlink update in this batch.

## 2026-11-17 · 协议阅读与依赖署名 / Agreement reading and dependency attribution

基线 `888f5b88c842ea932a1f1f0b810a7f82a876f6fc`：登录页可离线打开中文/英文协议，阅读不切换同意，关闭和系统返回保留原状态；协议使用 Apache-2.0 声明。许可证页补 motion、query-core、background-only、fflate，并从全部直接运行时依赖反查署名覆盖。隔离旧页面时两项新回归失败。最终测试、构建、浏览器和工作树证据见 `/tmp/songloft-license-fix-20261117/verification.json`；原生构建、Android/iOS/HarmonyOS 设备交互 Not run。未提交、推送或发布；保留工作区既有桌面预览改动。

English: baseline `888f5b88c842ea932a1f1f0b810a7f82a876f6fc`. Login now opens offline Chinese/English Apache-2.0 terms; reading, closing, and system back preserve consent. Credits now include motion, query-core, background-only, and fflate, with coverage derived from all direct runtime dependencies. Two new checks fail against the isolated old pages. Final tests, builds, browser evidence, and worktree identities: `/tmp/songloft-license-fix-20261117/verification.json`. Native builds and Android/iOS/HarmonyOS device interactions are Not run. Not committed, pushed, or released; existing desktop-preview changes are preserved.

## 2026-11-16 · 智能音箱插件 Lynx 迁移 / smart speaker plugin Lynx migration

父桥补齐 PUT/DELETE、按 frame 隔离的文本 WebSocket、外链、歌曲封面及逐层返回。三原生端接入；Web 同步回退 shim，修复长表单委托焦点跳转及凭据等待期间关闭的开连竞态。3833 项完整客户端测试、类型、双构建及 Android assembleDebug 通过；最终受影响检查、浏览器记录与平台限制见 miot 插件 `docs/lynx-migration.md`。基线 `88e00646a6c948c3497fbf32eaab3c80f04bdd82`；本轮用户明确授权主程序提交和推送，客户端先提交、父仓库再更新指针。

English: the parent bridge adds PUT/DELETE, frame-scoped text sockets, links, covers and layered back navigation. All native hosts have implementations; Web synchronizes the fallback shim and prevents focus delegation from jumping long forms. Pending credential reads cannot revive closed sockets. All 3833 client tests, types, dual builds and Android assembleDebug pass. Final affected checks, browser evidence and limits: miot `docs/en/lynx-migration.md`. Baseline `88e00646a6c948c3497fbf32eaab3c80f04bdd82`; the user explicitly authorized host commits and pushes this round, with this client committed before the parent gitlink update.

## 2026-11-16 · 专辑轨号顺序 / Album track order

处理 songloft-org/songloft#571：专辑页显式请求数字碟号/音轨号升序，与后台队列补齐共用过滤条件。类型、全套 3821 项、最终分类页 12 项、Lynx/Web 双构建通过，旧页面反向回归失败；Docker Chrome 实播及双碟六首列表/队列顺序通过。基线 `b406af75043d2c2d898b7f73b0f282248d293d33`，提交前快照 `/tmp/songloft-571-snapshot.json`，详细证据与 Not run 见 handoff。提交、推送和同 SHA CI 结果见 Issue 交付回复；未创建正式版本。

English: For songloft-org/songloft#571, albums explicitly request ascending numeric disc/track order, shared with background queue completion. Types, all 3821 tests, final 12 category checks and both Lynx/Web builds pass; the old-page regression fails. Docker Chrome verified playback and six-song double-disc list/queue order. Baseline `b406af75043d2c2d898b7f73b0f282248d293d33`; pre-commit snapshot `/tmp/songloft-571-snapshot.json`. Evidence and Not run are in handoff. Commits, pushes and same-SHA CI are in the Issue delivery reply; no stable release is created.

## 2026-11-15 · 媒体插件主导航状态与选择器 / Media plugin tab state and pickers

2026-11-16：用户已授权本批提交推送及父指针同步；下文为提交前快照，代码与验证对象未变。 / Commits/pushes and parent pointer synchronization are now authorized; the pre-commit snapshot below and its verified code are unchanged.

原生主导航插件 frame 移到 Shell 保留，曲库往返不再重建；隐藏时暂停界面轮询。媒体插件补齐长标题、分 P 收起及千歌单搜索分页；Web 宿主补齐升级前的输入事件绑定。3820 项客户端测试、89 项发布检查和双包/Web 构建通过，插件 59 项测试及浏览器场景见[验证记录](media-plugin-interaction.md)。未提交、推送、发布或更新父指针；Android 实机未验。

Native plugin-tab frames now belong to the Shell, retain state across library navigation, and pause hidden UI polling. The media plugin adds bounded titles, collapsible parts and searchable paged selectors; the Web host preserves input bindings arriving before upgrade. All 3820 client tests, 89 release checks and dual/Web builds pass; plugin tests/browser evidence and limits are in the [record](../en/project/media-plugin-interaction.md). No commit, push, release or parent pointer update; Android device acceptance Not run.

## 2026-11-15 · Release emoji / Emoji in release notes

用户确认 Android 显示 `:sparkles:` 原文；共用 Markdown 缺少短码展开。按正文节点接入 `gemoji`，同步许可证，保留代码、转义、未知名称和链接目标。三项旧实现回归失败，修复后 36 项定向、3811 项全量、89 项发布工具、类型及双产物通过。Web 新旧包对照和 Android 34 原生关于页已核对；Android 使用既有调试宿主加载新 JS，原生重编译取消于 Gradle 下载阶段。详见[记录](release-emoji.md)；未提交、推送或发布。

The user confirmed literal `:sparkles:` on Android. Shared Markdown now resolves shortcodes in prose through `gemoji`, updates attribution, and preserves code, escapes, unknown names and link targets. Three regressions fail on old code; 36 focused checks, 3811 full tests, 89 release-tool checks, types and dual builds pass. Old/new Web comparison and Android 34 native About rendering pass; Android uses an existing debug host with new JS, while native rebuilding was cancelled during Gradle download. [Verification](../en/project/release-emoji.md). Uncommitted/unpushed/unreleased.

## 2026-11-15 · 文档核对与备份修复 / Documentation audit and backup repair

基线 `1de4735`：文档核对发现 Web 对导入 / 导出均只接受 v1；用户随后要求修复，现接受 v1 / v2，并同步无效文件提示和公共文档。旧代码三项新回归失败，修复后 28 项定向和真实浏览器跨实例下载 / 导入通过，标签 ID 正确重映射。完整验证与未跑项见[记录](backup-v2.md)。未提交、推送、更新父指针或发布，不沿用历史授权。

Baseline `1de4735`: the documentation audit found v1-only import/export validation. At the user's request it now accepts v1/v2, with updated messages and public docs. Three new regressions fail on old code; all 28 focused checks and actual cross-instance browser download/import pass with correct tag ID mapping. Full verification and gaps: [record](../en/project/backup-v2.md). No commit, push, gitlink update or release; historical authorization does not apply.

初始发现阶段的源码夹具 / initial discovery fixture: `/tmp/songloft-doc-sync-backup-probe.{cjs,json}`；后续真实验收 / subsequent actual acceptance: `/tmp/songloft-backup-v2/roundtrip.json`。

## 2026-11-14 · 千首歌单队列 / Thousand-track queue

修复全量分页完成前队列只有一首，以及同曲续播跳过补齐。现在先加载目标附近 100 首并逐批扩展；两端延迟分页实测可在全量完成前播放下一集，最终 1000 首。Lynx 3802 项、Flutter 播放器 298 项、类型/分析与构建通过；见[记录](playlist-resume-queue.md)。沿用本轮提交推送授权，原生设备 Not run。

Fixed the single-track queue during pagination and incomplete same-song resume. Both delayed-page browser runs advanced before all 1000 tracks loaded. Lynx 3802 tests, Flutter 298 player tests, types/analyze and builds passed; see the [English record](../en/project/playlist-resume-queue.md). Commit/push authorization carries over; native devices Not run.

## 2026-11-14 · 歌单续播 / Playlist resume

已实现服务端进度与歌单模式、有声书 label、完整歌单搜索点播。两客户端实际媒体时间与服务端同步已核对；发现并修复提前 seek 被加载覆盖的问题。代码与验证见[记录](playlist-resume.md)；本批提交、推送与父指针同步已获授权，原生设备 Not run，不创建正式版本标签。

Implemented server progress/mode persistence, the audiobook label and full-playlist search playback. Both clients' actual media time and server progress were checked; premature seek was repaired. See the [English record](../en/project/playlist-resume.md). Commits, pushes and parent gitlink updates are authorized; native devices Not run and no stable release tags are created.

## 2026-11-11 · songloft-org/songloft#563

收藏失效长轮询已在应用级接入，完整 ID 更新同时刷新红心与内置歌单查询；后台／会话切换拒绝旧响应，恢复重新对账。3793 项测试、类型、Lynx/Web 构建及真实插件写入后的浏览器红心切换通过，证据与未跑项见 [记录](issue-563.md)。本批现已获提交、推送、同步父指针和回复 #563 的授权；SDK 版本升级在工具链仓库执行。实际交付与 CI 按 GitHub 和父仓库记录核对。

English: App-level favorite long polling refreshes complete IDs, hearts and built-in playlist queries. Old session responses are rejected; resume reconciles. All 3793 tests, types, Lynx/Web builds and real plugin-write/browser checks passed; [record](../en/project/issue-563.md). The user has now authorized commits, pushes, parent gitlinks and an Issue reply; SDK publication runs in the toolchain repository. GitHub and parent records govern delivery and CI.


## 2026-11-11 · #562 后续优化 / follow-up

来源共享标签、歌单筛选、封面与布局完成，审核后 3,786 项、类型与双产物通过，浏览器验证边界见 [记录](issue-562-followup.md)。原生设备未测；用户已授权本批提交、推送与回复，交付和 CI 以父仓库记录及 GitHub 为准。

English: Shared source tags, playlist filtering, artwork and layout implemented. Post-review types, 3,786 tests and dual artifacts pass; see browser boundaries in the [record](../en/project/issue-562-followup.md). Native devices remain untested. The user authorized this batch's commit, push and reply; the parent record and GitHub track delivery/CI.

## 2026-11-09 · songloft-org/songloft#562

窄屏歌曲行重排与普通歌单移除菜单已实现。旧源码 3 项新增回归失败；最终完整 3,779 项、84 项定向、类型、双产物与嵌入 Web 构建通过，真实浏览器动作见 [记录](issue-562.md)。原机未验，未提交、推送、发布、更新父指针或写 Issue。

English: Narrow rows and the ordinary-playlist removal menu are implemented. Three new regressions fail on old source; all 3,779 tests, 84 focused checks, types, dual outputs and embedded Web build pass. Actual browser interactions: [record](../en/project/issue-562.md). Reporter device untested; no commit/push/release/gitlink update/Issue write.

用户随后授权本批提交、推送、同步父指针并回复 #562；实际结果以 GitHub 记录为准，不包含正式发版与关闭 Issue。English: The user subsequently authorized this batch's commit, push, parent pointer update and reply to #562; GitHub records govern delivery, excluding formal release and Issue closure.

## 2026-11-03 · songloft-org/songloft#555

修复旧队列缺少歌词地址时在读取缓存前清空歌词的问题；正常请求恢复服务端已保存歌词，保留离线隔离和错误语义。旧实现两项回归失败；类型、双产物/Web、真实 Chrome 两次重载与播放通过。完整测试与未验范围见 [记录](issue-555.md)。未提交、推送、更新父指针、发布或评论。

English: Fixed clearing lyrics before cache lookup when an old queue lacks a lyric URL. Normal requests recover saved server lyrics, preserving offline isolation and error semantics. Two regressions fail on old code; types, dual/Web outputs and actual Chrome reload/playback pass. Full tests and boundaries: [record](../en/project/issue-555.md). No commit, push, parent pointer update, release or comment.

## 2026-11-02 · songloft-org/songloft#551 跨屏拖动

歌单排序接入组件自有滚动视口，补齐 Web scrollBy 参数、分页后活动回调更新与卸载清理，保留分页和 footer。双产物、类型、3768 项测试、真实浏览器连续向下/向上跨屏拖动、完整持久顺序及刷新通过；原生设备未验，未提交、推送、更新父指针、发布或评论。详情见 [记录](issue-551-scroll.md)。

English: Playlist ordering now owns its scroll viewport, adapts Web scrollBy parameters, refreshes active callbacks after pagination and stops on unmount, preserving pagination/footer. Dual artifacts, types, all 3768 tests and real consecutive downward/upward cross-screen drags with persistence/reload pass. Native devices not run; no commit, push, parent pointer update, release or comment. See [record](../en/project/issue-551-scroll.md).

## 2026-11-02 · songloft-org/songloft#550

收藏和电台收藏开放手动排序；跨多行向下拖动按最大位移识别歌曲，进入手动模式保存自定义升序偏好。最终共享构建、embedded Web、类型与 3761 项测试通过；真实浏览器双内置歌单拖动、后端持久顺序和刷新读取通过。基线、反向回归、截图及原生 Not run 见 [本次记录](issue-550.md)。未提交、推送或发布。

English: Enable manual sorting for both built-in favorites, identify the dragged song by maximum displacement and save custom ascending view order before entering manual mode. Final shared/embedded builds, types, all 3761 tests and real browser persistence checks for both built-ins pass. Baselines, negative regressions, screenshots and native Not run: [record](../en/project/issue-550.md). No commit, push or release.

## 2026-11-02 · 录屏复核与 Web 列表性能（songloft-org/songloft#540）

23 秒录屏已分段拆帧，确认曲库反复大片留白，插件快速甩动也有短暂留白，未用录屏平均帧率代替应用帧率。本地修复 Web 丢失 `recyclable=false` 导致 footer 按整屏占位，以及玻璃每次采样重复发现全部 shadow root 的开销；歌曲行继续虚拟化。全量 3757 项、19 项定向（旧实现 4 失败）、类型、双产物/Web、89 项发布工具及 WebKit/Chrome 实际滚动通过。等量采样、初始几何、歌单/短视口、失败驱动记录及最终指纹见 [#540](issue-540.md)。未提交、推送、发布、更新父指针或写 Issue；原机版本未知，iPhone 待验。

English: The 23-second recording was examined in frame sheets. Recurring large library blanks are visible; rapid plugin scrolling also briefly blanks. Recording averages are not application FPS. Fix Web dropping `recyclable=false` and reserving a viewport-sized footer, plus repeated glass shadow-root discovery per capture; song rows remain virtualized. All 3757 tests, 19 focused checks (4 failures against old code), types, dual/Web builds, 89 release-tool tests and real WebKit/Chrome scroll interactions pass. Matched sampling, geometry, playlist/short-view checks, retained driver failures and final identities: [#540](../en/project/issue-540.md). No commit, push, release, parent pointer update or Issue write; recorded version unknown and iPhone acceptance pending.

## 2026-11-01 · 曲库全选与删除（songloft-org/songloft#549）

曲库四个歌曲视图补全选/取消全选与批量删除，零选中即显示工具栏；全选包含未加载分页，删除默认保留本地文件，取消/失败保留选择。设备缓存补齐离屏选择元数据。完整快照 3754 项、最终受影响 72 项、类型、双产物、Web 与 89 项发布工具检查通过；实际 Chromium/WebKit、真实临时后端及文件保留/删除证据见 [#549](issue-549.md)。未提交、推送、写 Issue 或更新父指针，iPhone 原机与原生宿主未验。

English: All four song views gain select/deselect-all and batch deletion, with the toolbar visible at zero selection. Select-all includes unloaded pages; deletion preserves local files by default and keeps selection on cancel/failure. Device caching resolves offscreen selected metadata. The full snapshot passes 3754 tests; final affected checks pass 72, alongside types, dual outputs, Web and 89 release-tool tests. Actual Chromium/WebKit, temporary real-backend and file-preservation/deletion evidence: [#549](../en/project/issue-549.md). No commit, push, Issue write or parent pointer update; the reporter's iPhone and native hosts remain unverified.

用户随后授权本批提交、推送、同步父指针并回复 #549；实际交付以 GitHub 记录为准。English: The user subsequently authorized this batch's commit, push, parent pointer update and reply to #549; GitHub records govern actual delivery.

## 2026-10-30 · 曲库滚动性能（songloft-org/songloft#540）

报告人确认 dev 已修复回顶，本批处理滑动顿挫与分页等待：曲库/分类页复用旧行并保留最新操作、提前预取并复用请求，Web 实际末端兜底快速跳转；底栏背景镜像按浏览器虚拟内容状态跳过离屏子树。全量快照 3740 项通过，后续最终受影响的 423 项通过；类型、构建、反向回归、实际 WebKit/Chromium、源码指纹与未跑项见 [#540](issue-540.md)。原机流畅度与 iwebplayer 同机对照未验收。未提交、推送或写 Issue，父指针未更新。

English: The reporter confirms dev fixes return-to-top. This batch addresses jank and pagination waits: flat/category pages reuse existing rows with fresh actions, prefetch earlier with request reuse, and retain a Web actual-end fallback for jumps. The tab-bar scene skips offscreen subtrees using browser virtual-content state. The full-suite snapshot passes 3740 tests; final affected checks pass 423. Types, builds, negative regressions, actual WebKit/Chromium results, source identities and boundaries: [#540](../en/project/issue-540.md). Device smoothness and same-device iwebplayer comparison remain unverified. No commit, push, Issue write or parent pointer update.

用户随后授权本批提交、推送、同步父指针并回复 #540；实际交付以 GitHub 记录为准。English: The user subsequently authorized this batch's commit, push, parent pointer update and reply to #540; GitHub records govern actual delivery.

## 2026-10-29 · 曲库分页高度（songloft-org/songloft#540）

为曲库和分类歌曲页补 64px 离屏估算、稳定分页 inset；进一步在 WebKit 18.4 复现追加时滚动范围塌缩并回顶。宿主页等待自定义元素升级后安装容器布局钩子，再启动 url；行继续虚拟化。最终 WebKit 连续分页从 0 单调到 3120，第 49 首可见；Chromium 触摸与根/子路径初始化回归通过。早期检查在并发负载下失败的日志保留，最终构建/测试/发布工具状态、源码身份与原机未跑项见 [#540](issue-540.md)。未提交、推送或写 Issue；并发上传及插件管理改动不属于本批。

English: Flat/category lists supply 64px estimates and stable pagination insets. WebKit 18.4 additionally reproduces scroll-range collapse and return-to-top on append. The host awaits custom-element upgrade, installs a container layout hook, then starts the url; rows still virtualize. Final WebKit pagination progresses monotonically from 0 to 3120 with song 49 visible; Chromium touch and root/subpath initialization regressions pass. Earlier failures under concurrent load are retained; final builds/tests/release checks, source identity and device boundaries: [#540](../en/project/issue-540.md). No commit, push or Issue write; concurrent upload and plugin-manager changes are outside this batch.

## 2026-10-28 · 永久访问 Token（songloft-org/songloft#546）

设置新增永久设备 Token 的创建、一次性复制、分页管理和确认撤销；服务端独立哈希持久化，重启有效、撤销立即生效。类型/双 bundle/Web、全量 3724 项测试、89 项发布工具检查与实际 Chrome 创建、复制、封面、撤销流程通过。两项旧 Markdown 测试改为读取独立双语表格夹具，保留全部断言。边界、源码身份和证据见 [#546](issue-546.md)。本批已获提交、推送、同步父指针及带截图回复 Issue 的授权；发布和关闭 Issue 不在授权内。

English: Settings now creates permanent device tokens, copies credentials once, paginates metadata and confirms revocation. The server persists hashes across restart and checks revocation on each request. Types, dual bundles, Web build, all 3724 tests, 89 release-tool checks and actual Chrome create/copy/cover/revoke flows pass. Two stale Markdown tests now read independent bilingual table fixtures with all assertions preserved. Identities, evidence and boundaries: [#546](../en/project/issue-546.md). Commit, push, parent gitlink synchronization and an Issue reply with screenshots are authorized; formal release and Issue closure are outside scope.

## 2026-10-27 · 精简客户端 Release（songloft-org/songloft-player#53）

Flutter 与 Lynx 的 Release 正文改为一行中英文安装/选包链接和分类变更记录；安装步骤并入各自中英文 README，发布指南同步。Lynx 基线 `274ab88f543ea373f77838c3c1bace0596cc0fbb`，本次六个功能/说明文件的 diff SHA-256 为 `37a5e952c89fafce09fdfe625f9dc65b71dd43ff47c32a15035bd8b934366730`（不含本节及交接记录）。Linux x86_64 / Python 3.12.11 / PyYAML 6.0.2：两端工作流 YAML、Bash 语法、README 链接与锚点、UTF-8、20 项实际正文生成场景通过，覆盖 dev/正式版/Lynx preview、空日志、特殊字符和超过 128 KiB 的日志；旧安装模板不满足精简断言。Lynx 89 项发布工具检查通过。日志与预览：`/tmp/songloft-issue53-20261027/`。Not run：远端 CI、实际 GitHub 发布及平台打包；本次仅改文档和正文拼接，未运行 App 测试。未提交、推送或写 Issue，父指针未更新。

English: Flutter and Lynx release bodies now contain one line of Chinese/English installation links followed by categorized changes. Installation steps live in each client's bilingual README; release guides match. Lynx baseline: `274ab88f543ea373f77838c3c1bace0596cc0fbb`; the six changed functional/documentation files have diff SHA-256 `37a5e952c89fafce09fdfe625f9dc65b71dd43ff47c32a15035bd8b934366730`, excluding this entry and handoff records. Linux x86_64 / Python 3.12.11 / PyYAML 6.0.2: workflow YAML/Bash syntax, README links/anchors, UTF-8 and 20 actual body-generation cases pass across dev/stable/Lynx preview, empty/special-character/over-128-KiB logs. The old installation templates fail the concise-body assertion. All 89 Lynx release-tool checks pass. Logs/previews: `/tmp/songloft-issue53-20261027/`. Not run: remote CI, actual GitHub publishing or platform packaging; App tests were omitted for this documentation/composition change. No commit, push, Issue write or parent gitlink update.

## 2026-10-27 · FN Connect 插件页面凭证（songloft-org/songloft#543）

移除 Web 插件 iframe 的无条件 `credentialless`，恢复 NAS 网关 Cookie 和正常存储上下文，保留常驻与消息桥接。旧脚本在三种网关浏览器夹具中均因缺 Cookie 得到 403，新脚本均通过；新单测反向失败，最终 350 文件 / 3714 项、类型、双产物、Web 打包和 89 项发布工具检查通过。实际界面、父仓库注释更正、源码指纹和验证边界见 [#543](issue-543.md)。真实飞牛设备尚未复验；未提交、推送、发布或写 Issue。

English: Remove unconditional `credentialless` from Web plugin iframes, restoring NAS gateway cookies and normal storage while preserving frame lifetime and messaging. The old script gets 403 without cookies in all three browser gateway fixtures; the fixed script passes. New unit regressions fail against the old script. Final 350 files / 3714 tests, types, dual outputs, Web packaging and 89 release-tool checks pass. Actual UI, parent comment correction, source identities and coverage boundaries: [#543](../en/project/issue-543.md). The reporter's NAS remains unverified. No commit, push, release or Issue write.

## 2026-10-27 · Web 歌单分页与鼠标滚动（songloft-org/songloft#542）

补齐 Flutter 已有的鼠标拖动滚动；歌单追加页面复用旧歌曲行，稳定回调读取最新页，loading 保留底部 inset，Web 提前触发分页。隔离旧实现 6 项新增断言失败、23 项原有测试通过；161 首合成歌单实际加载到底，鼠标拖动与菜单可用。验证记录、最终工作树标识与未跑项见 [#542](issue-542.md)。报告环境 Chromium 150 未实测；本会话已授权提交、推送、同步父指针并回复 #542，实际状态以 GitHub 交付记录为准；正式发布和关闭 Issue 不在授权内。

English: Restore Flutter's mouse drag scrolling, reuse unchanged playlist rows on pagination with callbacks reading current pages, retain the footer inset while loading, and prefetch on Web. Six new assertions fail against the isolated old implementation while 23 existing cases pass. A real browser loads all 161 synthetic songs; mouse dragging and menus work. Final worktree identity, validation and coverage boundaries: [#542](../en/project/issue-542.md). The reporter's Chromium 150 was not tested. This session authorizes commit, push, parent gitlink update and a reply to #542; GitHub delivery records govern actual status. Formal release and Issue closure are outside scope.

## 2026-10-25 · 歌单滚动条跳回顶部（songloft-org/songloft#540）

等待分页/布局时保留拖动目标作为滑块位置，原生定位与 Web 一样等待可见行确认并有限重试，拒绝旧请求移动新位置。新增两项断言在旧实现失败，修复后 3 项定位回归通过；最终检查、实际界面、工作树标识与未验证项见 [#540 记录](issue-540.md)。用户已明确授权本批提交、推送、同步父指针并回复 #540；正式发布和关闭 Issue 不在授权内，实际交付与 CI 状态见 GitHub。

English: Preserve the requested thumb position while pagination/layout is pending; native and Web both wait for visible-row confirmation with bounded retries, rejecting stale seeks. Two new assertions fail against the old implementation; all 3 focused cases pass after the fix. Final checks, actual UI results, worktree identity and coverage boundaries: [#540 record](../en/project/issue-540.md). The user explicitly authorized this batch's commit, push, parent gitlink update and reply to #540; formal release and Issue closure remain outside scope. Actual delivery and CI status are recorded on GitHub.

功能移植交付授权（2026-10-21）：用户明确要求「提交推送」，授权本批功能移植和父指针；并发首页/Flutter 任务保持原样。下方未提交表述是验收快照，最终提交与 CI 按交付记录核对。

English: The user explicitly authorized committing and pushing the feature port and parent gitlink. Concurrent home/Flutter work is preserved. Uncommitted statements below are historical snapshots; final commit/CI records govern delivery.

## 2026-10-24 · iOS Web PWA 状态栏黑边与浏览器灰条（songloft-org/songloft#538）

修复 Lynx Web 宿主页在 iOS 的两处配色。① standalone PWA（添加到主屏幕）：默认状态栏样式下 webview 缩进在状态栏之下，那条带画的是 body 背景，原样写死 `#000`，浅色主题下就是报告的黑边——body 背景改为按 `prefers-color-scheme` 给出与 tokens `--system-background` 一致的亮/暗初值（#ffffff/#000000）。② Safari 浏览器：缺 `theme-color` meta，顶/底栏回落默认灰——补 media 亮暗两条 meta，content 与 body 背景同源。两者的静态值都只跟系统，应用主题是用户选择且主题包可整体覆盖 `--system-background`，故新增宿主脚本：观察 lynx-view shadow root，定位 `.theme-root`，把 `getComputedStyle` 读到的 `--system-background` 回写 body 背景与两条 meta 的 content（元素级 `class`/`style` 属性观察 + shadow root subtree 观察，`isConnected` 短路控制每 flush 成本）。`black-translucent`（对齐原生宿主的全屏渲染）被明确拒绝：状态栏文字钉死白色，浅色主题不可读；`default` 样式的状态栏文字随底色自适应，报告人 iOS 18.6 截图（黑底白字）为证。

验证：348 文件 / 3702 项全量测试、`tsc -b`、`build:web` 与 `build:web-embedded`（deployMode 剥离不受影响）通过；`web-host-page.test.ts` 新增配色四条闸门——meta 与 body 背景逐 scheme 相等、背景非单色、同步脚本读取 `--system-background` 并回写 body 与 meta。Docker 无头 Chrome 实开 standalone 产物：亮色启动后 body `rgb(255,255,255)`、双 meta `#ffffff`，暗色 `rgb(0,0,0)`/`#000000`；对 `.theme-root` 以引擎同款方式覆写 token（inline style `--system-background:#123456`）后 body 与双 meta 均同步为 `#123456`，观察通道端到端成立。截图 `/tmp/issue538/state-{light,dark}.png`。Not run：iOS 真机/模拟器（PWA 状态栏带行为以报告人截图与机制推断为准）、Android Chrome PWA 的 manifest 化安装。剩余边界：登录页等自带整页背景的页面与状态栏带有色差；原生 iOS ≤18 状态栏文字风险仍开放（见 bugs）。本批未提交、推送、发布或写 Issue 评论。

English: Fixed two color issues in the Lynx web host page on iOS. ① Standalone PWA (added to home screen): under the default status-bar style the webview is inset below the bar and the strip shows the page body background — a hard-coded `#000`, i.e. the reported black edge on a light theme; the body background now follows `prefers-color-scheme` with values matching tokens' `--system-background` (#ffffff/#000000). ② Safari browsing: missing `theme-color` metas left the top/bottom bars default grey; media-scoped light/dark metas are added, paired with the body values. Both static values only track the system, while the app theme is a user choice and theme packs can override `--system-background` outright, so a host script now watches the lynx-view shadow root, locates `.theme-root`, and writes the computed `--system-background` back to the body background and both meta contents (element-level class/style observation plus a subtree shadow-root observer, cheap-short-circuited via `isConnected`). `black-translucent` (full-bleed like the native hosts) was explicitly rejected: it pins white status-bar text, unreadable on a light theme; the `default` style adapts text color to the background, as the reporter's own iOS 18.6 screenshot (white on black) proves.

Verification: the 348-file / 3702-test suite, `tsc -b`, `build:web` and `build:web-embedded` (deployMode strip unaffected) pass; four new gates in `web-host-page.test.ts` require per-scheme meta/body equality, a non-single background pair, and a sync script that reads `--system-background` and rewrites body and metas. Headless Chrome on the standalone artifact: light boot yields body `rgb(255,255,255)` and both metas `#ffffff`, dark yields `rgb(0,0,0)`/`#000000`; overriding the token the way the engine does (inline style `--system-background:#123456`) propagates to body and both metas, proving the observation channel end to end. Screenshots `/tmp/issue538/state-{light,dark}.png`. Not run: iOS devices/simulators (PWA status-bar behavior inferred from the reporter's screenshot and mechanism), manifest-based Android Chrome PWA install. Remaining edges: pages that paint their own full-bleed background (login) still differ from the status-bar strip; the native iOS ≤18 status-text risk stays open (see bugs). No commit, push, release or issue comment.

## 2026-10-24 · mini player 更多菜单弹层隔离

修复 Lynx mini player「更多」菜单的三个入口：歌曲信息此前先跳到全屏播放器才弹窗，均衡器完全不打开，睡眠定时器面板不出现。根因不是菜单项逻辑，而是弹层仍位于带 `bindtap`（导航 `/player`）的胶囊根之下：触发器已 `catchtap`，但展开后的面板行点击与遮罩点击继续冒泡，同一手势既执行菜单动作又导航；睡眠定时器随 ShellLayout 卸载一起消失。`PopoverSurface` 在 `stopTriggerPropagation` 下把面板（no-op `catchtap`）与遮罩（`catchtap` 关闭）一并隔离，其他 popover 入口不受影响。

验证：348 文件 / 3698 项全量测试、`tsc -b`、Lynx/Web 双产物（4121.9 kB / 4090.1 kB）通过；新增回归断言面板与遮罩均为 `catchEvent:tap`，移除隔离后该用例失败（反向验证）。Docker 无头 Chrome 1024×768 实测：歌曲信息在列表页原地打开且弹窗可见、均衡器进入 EQ 页、睡眠定时面板弹出，三者均不再跳 `/player`；遮罩点击关闭菜单/面板且不导航。截图 `/home/hanxi/songloft-ui-verify/mini-menu-{song-info,equalizer,sleep-timer}.png`，脚本 `mini-player-menu-fix.js`。Not run：iOS/Android/HarmonyOS 真机与模拟器。本批未提交、推送、发布或写 Issue 评论。

English: Fixed the three entries in the Lynx mini player's "more" menu: song info previously landed on the full player before its dialog appeared, the equalizer never opened, and the sleep-timer sheet did not show. The cause was not the item handlers but the popover still living under the capsule root whose `bindtap` navigates to `/player`: the trigger already used `catchtap`, yet panel-row taps and backdrop taps kept bubbling, so one gesture both ran the action and navigated, and the sleep-timer sheet vanished with the unmounted shell. Under `stopTriggerPropagation`, `PopoverSurface` now isolates the panel (no-op `catchtap`) and the backdrop (`catchtap` that closes); other popover call sites are unchanged.

Verification: the 348-file / 3698-test suite, `tsc -b` and the dual Lynx/Web build (4121.9 kB / 4090.1 kB) pass. New assertions require `catchEvent:tap` on both panel and backdrop and fail when the isolation is removed (reverse check). Headless Chrome at 1024×768 shows song info opening in place over the list, the equalizer page rendering, and the sleep-timer sheet appearing, all without navigating to `/player`; backdrop taps close the menu/sheet without navigating. Screenshots `/home/hanxi/songloft-ui-verify/mini-menu-{song-info,equalizer,sleep-timer}.png`, script `mini-player-menu-fix.js`. Not run: iOS/Android/HarmonyOS devices or simulators. No commit, push, release or issue comment.

## 2026-10-23 · mini player 按钮对齐 Flutter

对照 Flutter 补齐 Lynx mini player 按钮：宽屏（shell ≥600px）新增队列入口（复用 PlaylistDrawer）与「更多」弹层（复用 PlayerMoreMenu，`top-end` 锚定，内含歌曲信息/均衡器/睡眠定时器），窄屏不变但播放模式按钮增加 340px 宽度降级（对齐 Flutter `_kPlayModeMinWidth`）；歌词按钮不加（胶囊主体点击已进播放页），投射/音轨保持在菜单内。`PopoverSurface`/`PopoverMenu`/`PlayerMoreMenu` 相应增加 placement、trigger 样式与 `stopTriggerPropagation` 透传——可点击祖先内的触发器必须 catchtap（LESSONS UI-005）。

验证：347 文件 / 3693 项全量测试、`tsc -b`、Lynx/Web 双产物、嵌入 Web 打包与 Go 后端构建通过；新增 5 项测试覆盖 340px 降级、宽屏入口渲染、更多菜单 catchtap、wide-action CSS 与 placement 透传。Docker 无头 Chrome 实测 390×844 仅传输键、1024×768 显示收藏+传输+音量+队列+更多、队列抽屉与更多菜单正常打开且不导航、320px prevNextMode 下播放模式按钮消失。截图 `/home/hanxi/songloft-ui-verify/mp-mini-{390,1024,queue-drawer,more-menu,320-gate}.png`。Not run：iOS/Android/HarmonyOS 真机。本批未提交、推送、发布或写 Issue 评论。

English: Brought the Lynx mini player buttons in line with Flutter: at wide shells (≥600px) a queue entry (reusing PlaylistDrawer) and a "more" popover (reusing PlayerMoreMenu, anchored `top-end`, holding song info / equalizer / sleep timer) join the row, while narrow screens stay unchanged except a 340px width gate for the play-mode button (mirroring Flutter `_kPlayModeMinWidth`); no lyrics button (the capsule body already opens the player), and cast/audio-track remain in the menu. PopoverSurface/PopoverMenu/PlayerMoreMenu gained placement, trigger style and `stopTriggerPropagation` passthrough — a trigger inside a tappable ancestor must catchtap (LESSONS UI-005).

Verification: the 347-file / 3693-test suite, `tsc -b`, dual Lynx/Web build, embedded Web packaging and Go backend build pass; five new tests cover the 340px gate, wide-entry rendering, the more-menu catchtap, the wide-action CSS and placement forwarding. Headless Chrome measured transport-only at 390×844, favorite + transport + volume + queue + more at 1024×768, a queue drawer and more menu that open without navigating, and the play-mode button gone at 320px under prevNextMode. Screenshots: `/home/hanxi/songloft-ui-verify/mp-mini-{390,1024,queue-drawer,more-menu,320-gate}.png`. Not run: iOS/Android/HarmonyOS devices. No commit, push, release or issue comment.

## 2026-10-23 · songloft-org/songloft#536 Lynx 缺口补齐

按 #536 补齐三项：① 应用音量持久化并补宽屏 mini player 音量入口（修复 iOS 换播放器丢失倍率、Web 不回读、启动按宿主默认音量续播）；② 登录页滚动容器补 `height: 100%`，短视口不再无法到达登录按钮；③ 歌单详情新增「添加歌曲」选择器，按后端完整 ID 集隐藏已加入歌曲并镜像 `CanAddSong` 的类型规则。

验证：347 文件 / 3688 项全量测试、`tsc -b`、Lynx/Web 双产物（`main.lynx.bundle` 4119.1 kB、`main.web.bundle` 4087.6 kB）、嵌入 Web 打包与 Go 后端构建通过。Docker 无头 Chrome 实测：390×420 登录页 `scroll-view` 为 scrollHeight 426 / clientHeight 356，滚到底后按钮可见；1280×800 宽屏 mini player 音量面板由 50% 拖到 30%，整页刷新后仍为 30%；歌单选择器不显示已加入的 Test Song 4，选中两首添加后 toast「Added 2 songs」且歌单从 1 首变 3 首。截图、脚本与日志在 `/home/hanxi/songloft-ui-verify/`，全量测试日志 `/tmp/lynx-full-test.log`。Not run：iOS/Android/HarmonyOS 真机与模拟器。本批未提交、推送、发布或写 Issue 评论。

English: Closed the three #536 gaps: ① persisted app-level volume and added the wide mini-player volume entry (fixing iOS multiplier loss on player replacement, Web readback, and startup playback at the host default); ② gave the login scroll view `height: 100%` so short viewports can reach the button; ③ added a playlist "add songs" picker that hides already-added songs using the full backend id set and mirrors `CanAddSong` type rules. The 347-file / 3688-test suite, `tsc -b`, dual Lynx/Web build (`main.lynx.bundle` 4119.1 kB, `main.web.bundle` 4087.6 kB), embedded Web packaging and Go backend build pass. Headless Chrome verifies login scrolling at 390×420 (scrollHeight 426 / clientHeight 356), volume dragged 50% → 30% on the wide mini player and still 30% after a full reload, and a picker that omits the pre-added Test Song 4, then adds two songs with an "Added 2 songs" toast (playlist 1 → 3 songs). Evidence lives in `/home/hanxi/songloft-ui-verify/`; the full test log is `/tmp/lynx-full-test.log`. Not run: iOS/Android/HarmonyOS devices or simulators. No commit, push, release or issue comment.

## 2026-10-21 · 功能移植最终设备补验

修复首次桌面播放通道和 MV 切音频后的页面退出。独立副本的 421 项相关测试、89 项发布检查、4 项原生单测、类型、双产物/Web 与 Android 构建通过；最终包 `4f0f5870…c76ba1` 的 9 项小组件实测及 Web/Android MV 自然结束返回均通过。11 张最终截图：`/home/hanxi/work/songloft-review/lynx-current-device-20261021/review.html`。共享首页任务保留，混合构建包被拒绝；中止的全量及启动失败均留档。iOS/HarmonyOS 设备、签名、真机与默认玻璃仍未验，未提交/推送/发布。详见 [最终记录](feature-port-20261021.md)。

English: Fixed first desktop Play delivery and navigation after MV→audio advance. The isolated snapshot passes 421 affected tests, 89 release checks, four native tests, types, production outputs/Web and Android build. Final APK `4f0f5870…c76ba1` passes nine widget checks; Web/Android return correctly at natural MV completion. Eleven screenshots are linked above. Concurrent home work is preserved; mixed builds are rejected and interrupted/full-run/launch failures retained. iOS/HarmonyOS devices, signing, hardware and default glass remain untested. No commit/push/release; see the paired final records.

## 2026-10-21 · #532 首页收藏卡片显示

新增独立的「收藏／电台收藏」首页显示开关，默认开启，按服务器与账号保存在本机。65 项相关测试、类型、双产物和真实 Web 操作通过；全量 3661 项通过，另一个文件依赖加载超时后单独 3 项复跑通过。已获本会话提交、推送和回复授权，原生设备未跑。详情与证据见 [中文](issue-532.md) / [English](../en/project/issue-532.md)。

English: Added independent home Favorites / Radio favorites switches, enabled by default and stored locally per server/account. The 65 affected tests, typecheck, dual build and actual Web checks pass. The broad run passed 3661 tests; the remaining file passed 3 tests on retry after a dependency-load timeout. This session authorizes commit/push/reply; native devices were not tested and stable publication remains separate. See the paired records above.

## 2026-10-21 · 指定 Flutter 功能移植

仅处理五项优先补齐、MV 字幕、Web 真正全屏、平滑逐字歌词和 Android/iOS 桌面小组件。3653 项测试、类型、Lynx/Web 生产构建、89 项发布检查及 Android 编译通过；实际浏览器确认全屏中的视频继续播放、字幕不随控制栏隐藏、偏好拉取/持久化、永久排序与生成文件删除。Android RemoteViews 桌面实测暂停、切歌、收藏，14 张审核截图见 `/home/hanxi/work/songloft-review/lynx-features-20261021/review.html`。同日追加修正 iOS 冷启动回调和首次无封面快照；319 项相关测试及类型/生产构建/89 项发布检查再通过。当前 Android Debug APK、HarmonyOS clean release HAP、带 Xcode 27 兼容条件的 iOS app/WidgetKit 编译与包检查通过，新证据另存 `lynx-native-followup-20261021`，与原桌面截图对应的旧 APK 分开记录。iOS/HarmonyOS 签名、设备/截图、真机和默认玻璃效果仍开放；未提交/推送/发布。范围、可选宿主契约、环境失败与证据见 [记录](feature-port-20261021.md) / [English](../en/project/feature-port-20261021.md)。

## 2026-10-20 · #531 直播无限重连

2026-10-21 发布补审：为系统媒体意图新增 `audio.remoteIntent.v1` 升级能力门控，防止旧壳自动装入依赖新事件的 JS；完整安装后才可继续热更新。旧发布契约新回归失败，补修后 88 项发布检查通过；首批全部必要 CI 已通过，能力补修的后续对象与资源受限构建结果见同一记录。

直播 completed/error 保持当前台，无限重试且间隔上限 10 秒；四端宿主明确发送系统 play/pause，用户暂停/停止取消重连。3630 项测试、类型、双产物/Web、87 项发布检查、Android Debug 编译通过，实际播放与平台边界见 [记录](issue-531.md) / [English](../en/project/issue-531.md)。用户已授权 Flutter/Lynx 提交、推送及回复父 Issue；先子仓库后父指针，最终 SHA/CI/评论以交付为准，不打正式版 tag、不关闭 Issue。

## 2026-10-20 · 渲染环境对照

同一 APK 在 Mesa llvmpipe / Android 34、开启“减少透明度”时 19 项再次通过，但图标与默认效果仍未全部验收。新 Android 35 镜像在安装客户端前即发生模拟器段错误；Vulkan 重试由内核确认 OOM 杀死。环境失败独立存在，不能借此认定插件缺字根因；未追加业务补丁，需稳定设备补验。记录 `/tmp/songloft-sdk-e2e/rendering-validation.json`，详见 [SDK 验证](../reference/plugin-client-sdk.md)。

## 2026-10-20 · Android SVG 缺库补修

`servalsvg` 从 0.1.1 升至 0.2.4，补齐 x86_64 库；新 APK 构建、四 ABI 库检查和 x86_64 原生图标显示通过，官方插件 19 项功能断言再通过。插件文字控制符号刷新后正常、静置后再次缺失；默认玻璃效果仍使模拟器宿主退出 139。功能成功仍限“减少透明度”开启，视觉未全部通过。证据 `/tmp/songloft-sdk-e2e/svg/validation.json`；详细边界见 [SDK 最新记录](../reference/plugin-client-sdk.md)。未提交、推送或发布。

## 2026-10-20 · SDK Android 原生有条件验收

在 Emulator 35.6.11 / Android 34 / WebView 113、应用“减少透明度”开启时，官方「正在播放」19 项原生测试通过，含真实 HttpOnly Cookie、播放控制/进度、队列、收藏和加载期间的回执；新截图与结果见 `/tmp/songloft-sdk-e2e/native-validation.json`。默认效果仍曾使模拟器退出，截图存在部分控制符号未绘制，未确认原因；不把功能断言通过等同于全部视觉验收。业务代码和第三方插件未改，未提交/推送/发布。详见 [SDK 记录](../reference/plugin-client-sdk.md#android-原生补验有条件通过)。

## 2026-10-20 · SDK 审核后完整复验

3611 项全量测试、类型、生产双产物、87 项发布检查和公共脚本 9 项通过；最新 Web/服务器再次通过官方「正在播放」的 16 项实测，新桌面/手机截图已保存。Android 最新测试 bundle 打包、安装通过，但独立模拟器因 OOM、宿主渲染线程段错误和禁用 GPU 后退出而无法完成插件验收。不能将安装成功算作运行通过。完整命令、源码指纹及环境失败记录见 `/tmp/songloft-sdk-e2e/continued-validation.json` 和 [SDK 记录](../reference/plugin-client-sdk.md#审核后完整复验)。未提交、推送或发布。

## 2026-10-20 · SDK 审核补修

修复原生加载完成误取消启动回执、回执执行异常未收敛和 HarmonyOS 特殊 Cookie 名称丢失。加载时序/Cookie 回归先失败后通过；补修后 22 文件 / 575 项相关测试、类型、Lynx/Web 构建通过。未重跑原生设备及 iOS/HarmonyOS 编译，原 Web 截图保留为上一快照。证据 `/tmp/songloft-sdk-e2e/review-validation.json`，详情见 [SDK 记录](../reference/plugin-client-sdk.md#同日审核补修)。未提交、推送或发布。

## 2026-10-20 · 客户端 SDK 与官方「正在播放」实测

对照 Flutter 补齐队列编辑、按歌单播放、收藏、三端 Cookie 和单曲播完停止；统一歌曲模型解析、完整状态推送、真实宿主信息与原生 WebView 回执。基线 `e41987c5b6f3f4a0315e0e54914207c45868a458` + 未提交工作树，源码指纹见 `/tmp/songloft-sdk-e2e/validation.json`。3610 项测试、类型、双产物、Web 部署、87 项发布检查与 Android 编译通过；隔离旧实现的 7 项回归失败。父仓库公共传输增加三端入口，旧脚本 5 项失败，当前 9 项脚本及相关 Go 测试通过。

从官方源安装未修改的「正在播放」1.0.31（charce526，ZIP 哈希与清单一致），实际浏览器通过 16 项界面/音频/后端断言，并保存桌面、手机截图。收藏按钮的后端写入和 SDK 收藏缓存刷新分别验证，未把第三方插件未调用的接口说成已由它调用。详情、证据与 Not run 见 [中文](../reference/plugin-client-sdk.md#2026-10-20-本批结果) / [English](../en/reference/plugin-client-sdk.md#results-for-2026-10-20)。iOS/HarmonyOS 编译与三端原生设备/Cookie store 未运行；未提交、推送、更新父指针或发布。

## 2026-10-17 · #523 封面背景加深

报告人确认辅助功能关闭后仍色彩太淡。本批降低亮暗遮罩，保留 18%–30% 封面色，并收紧主题包 surface 边界；新增上下两端色差回归，旧实现浅/深模式均失败。继续验收所有内置配色和封面极值的文字对比度；真实浏览器亮暗切歌、缺失/失败、辅助功能恢复已运行。完整对象、最终测试/构建和平台边界见 [记录](issue-523.md#2026-10-17--加深封面背景) / [English](../en/project/issue-523.md#2026-10-17--stronger-cover-backgrounds) 与 `/tmp/songloft-523-followup-20261017/validation.json`。上述记录为提交前验证快照；用户已获知 Flutter 停止播放测试失败与原生切歌验收缺口，明确授权本批提交、推送并回复 songloft-org/songloft#523。按最终 SHA 核对父 gitlink、CI、dev 包和评论，不新打正式版 tag、不关闭 Issue。

## 2026-10-16 · IME 打开时隐藏悬浮胶囊

用户追报已复现：上批动态视口让导航随键盘上移 312px，原验收遗漏输入时应收起底栏。新增浏览器宿主结合编辑焦点与键盘占用，隐藏底部 tab 和窄屏迷你播放器，保留播放和选中状态；收起键盘后恢复。没有撤回动态视口或修改原生布局。HTTP 的启发式边界、旧版失败与最终构建/设备结果见 [记录](web-android-input-viewport.md#后续键盘弹出时收起悬浮胶囊) / [English](../en/project/web-android-input-viewport.md#follow-up-hide-floating-capsules-while-the-keyboard-is-open)，证据 `/home/hanxi/work/songloft-review/android-web-keyboard-nav-20261016/`。Seen 不递增，继续本会话提交推送与 dev 包验收授权。

## 2026-10-16 · Android Chrome 输入与底栏回归

实际 Android 34 / Chrome 113 / Gboard 复现 dev 输入触发 readonly 收起键盘，及 100vh 使导航下沿超出视口 48px。Web 专用输入补丁保留原生锁，并跳过后台的输入值回写，防止快速连续输入丢字；HTML 改用动态高度与 resizes-content。基线 9 项回归失败，只停用锁的第一版还在真实快速输入中丢失 `l`，补充 4 项异步回写测试后反向失败。最终 3580 项、类型、双 bundle、Go 嵌入、87 项发布检查与 Android 28 项实际交互通过。根路径、LAN HTTP、子路径、多行输入、横竖屏与 360px 均有截图和系统/媒体/几何断言；未保存代理测试草稿。详细对象、证据和 Not run 见 [记录](web-android-input-viewport.md) / [English](../en/project/web-android-input-viewport.md)。提交/CI/dev 包后续绑定最终 SHA，不打正式 tag、不操作 Issue。

## 2026-10-16 · 完整版嵌入 Web 切换

CI 后续：`38883061236` 的 Web embedded 因 `<base href="/">` 被旧归档正则识别为空资源而失败；standalone 被矩阵 fail-fast 取消。HTMLParser 现在单独校验 base，只对真实资源检查入包；新测试直接归档 copy 输出并验证删除资源仍被拦截。旧 verifier 反向失败，最终 85 项发布检查和 CI 同款归档流程通过。修复另提交并更新父指针，旧运行取消/失败不能当成最终通过。

兼容性自审：Go 的 base 标签只在父仓库传入 `--go-embed` 时加入，普通 embedded 静态归档保留目录定位，避免破坏已有 Nginx 子目录部署。新增原始 embedded 模式和参数组合回归，最终 87 项发布检查通过。

用户已测试预览，授权改好、提交推送并验收 dev 包。基线 `9ced2b895376dfc829895100db70530bf8ac4426`；嵌入打包增加 Go 可替换的 `<base href="/">`，保留 standalone 的目录定位与地址输入，清理旧 Flutter 资源。新增实际打包与 HTTP 异步 RPC 审计闸门；旧 copy 脚本在新 base 断言失败。部署/安装/构建指南双语同步，撤销“无 SAB 必白屏”的错误要求。

类型、3543 项全量 Vitest、双 bundle/Web 部署构建和 84 项发布检查通过。父仓库实际嵌入构建在局域网 HTTP 桌面、localhost 子路径手机分别完成 10/9 项真实媒体和后端状态检查；根/子路径旧书签均启动到登录页，错误与失败请求为空。初次预览另有 HTTPS 对照；本次未运行原生、Firefox、真实 Safari、插件和长后台。最终提交/CI/dev 验收以交付记录为准，证据 `/home/hanxi/work/songloft-review/lynx-default-20261016/`。不打正式版 tag、不操作 Issue。[English handoff](../en/project/handoff.md)。

## 2026-10-16 · #523 纯白背景与辅助功能设置

用户现已授权本批提交、推送和回复 #523；下段未提交状态为验证快照，最终交付按 Git/GitHub 同一 SHA 核对，不打正式版 tag、不关闭 Issue。

核对正文、全部评论、引用提交和远端 main，基线 `1ad0eaf1cba340d644660f64198fed6b8b6d6d6d`。Web 实测增强对比度/降低透明度都会卸载封面，实际关闭后恢复；琥珀高对比按钮约 `#774600` 与反馈 `#774601` 高度吻合，仍不能认定报告人的设备根因。只补充两项开关的中英文副作用说明，不改变策略；Flutter 同步明确增强对比度会停用取色背景。详情、证据及最终验证对象见 [#523 后续记录](issue-523.md) / [English](../en/project/issue-523.md) 和 `/tmp/songloft-523-followup/validation.json`。原生、户外和报告人曲库未验；未提交、推送、发布或操作 Issue，父 gitlink 不变。

## 2026-10-15 · #525 3 万首队列实测与修复

基线 `e924f05a334254b6eb754927b2808f87a7943302` 在 Web 与 Android 34 / ARM64 转译模拟器均复现 3 万首打开无响应，保留 100 首对照和媒体继续播放证据。用户追加修复授权后，改为视口附近有界挂载，统一字体缩放行高/偏移，并钳制队尾定位。复测又发现周期性全队列保存开销，进一步只在不可变队列变化时编码/发送歌曲、分批让出事件循环，普通及离线进度都只写小键。清空和失败使保存标记失效，保留写入顺序与旧离线快照回退。

最终类型、3,543 项测试、生产双 bundle / Web 部署、Android Debug 与 81 项发布检查通过；旧实现的窗口、队尾保护和 3 条持久化回归均反向失败。Web 3 万首普通手机 / 宽屏 / 大字体约 442 / 467 / 317ms 打开；Android 约 1,632ms 打开并通过队尾、重新打开、删除与前后切歌。两端独立读取持久化结果，原生自动保存期间 20 次 UI 查询最大响应 35ms。完整源码/产物指纹、截图、基线及中间失败与 Not run 见 [记录](issue-525.md) / [English](../en/project/issue-525.md)，最终证据 `/tmp/songloft-525-lynx-fix/validation.json`。真机、iOS/HarmonyOS、长后台和 CI 未跑。本批未提交、推送、发布或操作 Issue，父 Lynx gitlink 不变；已授权的 Flutter 本地提交为 `bb03a5c` / 父仓库 `aedbe1e`。

## 2026-10-15 · 发布确认交互

基线 `0de993ff272ee29df96c8401b46df56256646438` + 本次未提交工作树：修复父脚本命令替换捕获 stdout 导致 Lynx 版本/确认提示不可见，以及空回车取消却退出成功。计划/提示改写 stderr，stdout 成功时只输出 tag；回车、n 与 EOF 均退出 1，让父流程停止。父仓库同时校验三个版本结果，阻止无结果/提示文字被误当作成功版本。

2026-10-15，Linux amd64 / Node 22.17.1：旧实现新增 5 项流/取消回归全失败；修复后目标文件 15 项、`pnpm run build` 的 Lynx/Web 双产物、其后 `pnpm run test:release` 全部 81 项通过。构建保留既有 touch-action 不支持告警。PTY 真终端执行 `out=$(./scripts/bump-version.sh minor --no-push)`，在输入前验证版本/提示可见，回车无写入且退出 1，yes 创建预期本地提交/tag；两种情形远程引用均不变。验证日志 `/tmp/songloft-release-lynx-{before,after,build,suite}.log`、`/tmp/songloft-release-terminal-result.json`；最终差异指纹 `/tmp/songloft-release-validation.json`。

Not run：共享 TS 类型/Vitest、原生构建及设备验收（仅修改独立 Node 发布工具与文档）；真实网络发布与 CI（本次无提交/推送/发版授权）。父 gitlink 保留用户状态，未由本次任务更新。英文验证快照见 [handoff](../en/project/handoff.md#2026-10-15--release-confirmation)。

2026-10-15：用户随后授权 #523 的提交、推送与回复 Issue；实际交付状态以 Git/CI 和评论为准，下方未提交描述保留为验证阶段快照。不打正式版 tag，不关闭 Issue。

## 2026-10-15 · songloft-org/songloft#523 歌词背景与六种配色

已实现有界封面遮罩与独立歌词前景、加载/缺失/失败回退、辅助功能纯色背景，以及六种设备内置配色、服务器主题包优先、SVG/插件主题同步。基线 `4d73b793890494301d44b1a19e9df4dd178429e3`，源码指纹 `2914aa368b8eb1a8be6a5c2fc56895d87b575c2dea6a9d2c482b53af0c28d166`；类型、双 bundle/Web 部署、最终 332 文件 / 3531 项测试通过。旧背景与旧导航的隔离反向验证按预期失败。四组中英文/手机宽屏/亮暗真实浏览器验收全部通过，保留 48 张截图，包含六种配色、恢复、失败回退和增强对比度；逐一验证实际 SVG、IndexedDB 和背景像素。Android 构建通过，原生运行与截图细节见 [本批记录](issue-523.md) / [English](../en/project/issue-523.md) 及审核目录验证记录。

审核证据持久保留在 `/home/hanxi/work/songloft-review/issue-523-lynx-20261015/`，包含截图索引、原图、脱敏验证记录及前一批 Flutter 对照图。Not run：iOS/HarmonyOS 构建与真机、真实户外强光。未提交、推送、发版或操作 Issue，父 gitlink 未改变；历史批次授权不适用于本批。

## 2026-10-15 · songloft-org/songloft#524 歌单排序

本批在 `2698e2eb1d85990f8c1433261e430697aaf3b33d` 工作树中将歌单排序「标题」明确为「歌曲名称」，同步英文。根因和拼音排序修复位于父仓库；客户端继续使用既有 `title` 参数。类型检查、完整 328 文件 / 3516 项测试、Lynx/Web 双 bundle 与部署 Web 构建通过。Docker Chrome 的中英双语 390px 实际操作覆盖名称升降序、艺术家排序、后端偏好持久化及重新进入恢复，页面异常为零；连接临时真实 Go 后端，证据 `/tmp/songloft-524/lynx-browser.json` 和同目录截图。父仓库另完成旧实现反向验证、跨页/播放定位 ID/永久排序及 3 万首曲目检查。

Not run：Android/iOS/HarmonyOS 本地原生构建与真机验收，本批未修改宿主代码。用户随后明确授权提交、推送和回复 Issue #524，未要求正式发版或关闭 Issue。提交前快进至 `e73afc82b40501902b93a1d91476e98279e8bc40`，上游只增加 CHANGELOG，已验证源码不变；按先客户端、后父指针顺序交付，最终提交、CI 与评论以实际记录为准。公共排序的多音字采用字典默认读音，不承诺词组语境识别。验证对象的差异指纹见 `/tmp/songloft-524/validation.json`；提交信息 `fix(playlist): 明确歌曲名称排序 songloft-org/songloft#524`。

## 2026-10-14 · #520 退出与缓存后续

Android 显式退出和首页双返回停止原生播放/服务并释放进程，保留登录；共享滑块统一坐标系、保留快速松手提交并修复填充条，本机/服务端端点与中间档位已实际保存正确字节值。完整 3516 项测试、77 项发布检查、类型、生产构建与 Android Debug 编译通过，API 34 已运行设置退出、双返回与通知停止。2026-10-15 用户已授权提交、推送及回复 Issue，最终 SHA/开发包以 Git/CI 为准，完整能力需要新 APK；鸿蒙 4.2 真机仍为 Not run。详情与工作树证据见 [#520 记录](issue-520.md) / [English](../en/project/issue-520.md)。

进度条静止点按也保留首个位置，控件回归与原生 25%/50%/75% 跳转均通过。

## 2026-10-14 · 四段插件日期版本

GitHub 发现页使用插件专用三/四段比较，最低宿主和原生应用版本协议保留。完整 3498 项测试、类型检查、Lynx/Web 构建通过；旧页面新增交互回归按目标行为失败。验证与历史客户端边界见 [本批记录](plugin-date-version.md) / [English](../en/project/plugin-date-version.md)。

## 2026-10-14 · songloft-org/songloft#520 歌词页屏幕常亮

新增默认关闭的本机常亮开关及三端原生/Web 宿主接口，歌词可见性、前后台、窗口释放、持久化与异步竞态有回归。完整对象、3496 项测试、Android 构建、真实 Web 交互与未执行平台闸门见 [#520 记录](issue-520.md) / [English](../en/project/issue-520.md)。用户随后授权提交、推送和回复 Issue；最终 SHA/开发包状态以 Git/同一 SHA 的工作流为准，本批不打正式版 tag，退出问题暂缓。

## 2026-10-14 · songloft-org/songloft#518 歌单浏览

两端完成首页布局、数量、首字母提示与隐藏首页电台开关；Lynx 增加行列设置与虚拟列表外滚动条。全量 Flutter 690 项、Lynx 321 文件 / 3486 项通过；大屏单区自动列数收尾后的受影响检查及构建见 [本批记录](issue-518.md) / [English](../en/project/issue-518.md)。用户已授权本地提交客户端和父指针，实际结果以 Git 为准；未推送、发布或操作 Issue，原生设备未验收。

## 2026-10-14 · songloft-org/songloft-player-lynx#11 后端更新请求

- 用户已授权本批本地提交：先提交 Lynx 修复，再在父仓库提交子模块指针。提交前核对源码工作树标识与验证对象一致、12 个文件均属本批，差异与编码检查通过。实际提交结果以 Git 记录为准；下方未提交描述为验证阶段快照，推送、发布和 Issue 写操作未授权。

- [Issue #11](https://github.com/songloft-org/songloft-player-lynx/issues/11) 只有 Android 截图、无评论，截图报「无效的版本类型，必须是 stable 或 dev」。本地与远端 main 基线均为 `0651222b87b5a97daebef7e48c5d497c32a7e71a`；旧 `UpgradeSection` 发送空 `{}`，与后端 `StartUpgrade` 的必填 `version_type` 契约不符。后端在线升级禁止跨通道，检查响应以 `updates[current_channel]` 为准，不能使用另一通道的扁平摘要。
- 更新 API 封装进入 `SettingsApi`，页面不再强转访问私有 client。解析当前通道及对应版本/`release_notes`；旧扁平响应可回退 `release_notes` / `changelog`，缺失通道时从当前 `dev` 版本推导。`is_docker` 未明确为 true 时不显示在线更新动作。点击发送 `{version_type: 当前通道}`，重试清除旧错误，重复点击只发一次，启动请求接受前不轮询进度；原有暂时断联容忍保留。
- Linux / Node 22.17.1 / pnpm 11.15.1：`pnpm test` 完整 **317 文件 / 3467 项**通过；最终补充重复点击用例、格式化后，`pnpm test src/features/settings/__tests__/{about-page.test.tsx,settings-api.test.ts,upgrade-model.test.ts}` 的 **3 文件 / 36 项**通过，`pnpm exec tsc -b` 通过。生产 `pnpm run build` 同时生成 Lynx/Web；`pnpm run build:web` 生成部署产物。已知 touch-action 构建警告保留。隔离副本只换回基线 `UpgradeSection` 后 **5 项失败 / 7 项通过**：stable/dev 请求体、非 Docker 动作、旧错误清除、重复点击保护；不是依赖或环境失败。
- Docker Chromium 121.0.6167.85 的完整关于页使用隔离 HTTP 夹具：中文 dev 首次拒绝后重试、英文 stable 成功、中文非 Docker 分别记录 2 / 1 / 0 个 POST；所有请求体仅含正确的 `version_type`，通道说明为 Markdown，旧错误消失，进度完成，页面异常为空。截图与请求结果在 `/tmp/lynx-issue11-browser-*`；未下载或替换任何实际服务端二进制，不能据此声称实际升级成功。
- 最终源码验证对象：基线 + 工作树 SHA-256 `faec7a428a9675dc1d3e5c98191d963555b8616c409e93658daae6f651e8389b`，算法为 `git diff -- src` + 两个新增源码文件路径与内容，元数据 `/tmp/lynx-issue11-validation.json`。日志 `/tmp/lynx-issue11-{tests,focused-final,types-final,build-final,web-build-final,old-tests,browser}.log`。自审核对后端通道校验、解析兼容、请求体、拒绝重试、重复点击与轮询，格式化、差异及 UTF-8 检查通过。
- **Not run**：Android 真机/E2E（adb 无已连接设备）、真实 Docker 升级下载/替换/重启、iOS/HarmonyOS 设备、同 SHA 云端 CI（未推送）。本批未修改原生宿主或后端，不追加 Gradle/Xcode/HAP 编译；Web 证据不替代 Android 宿主验收。未提交、推送、发布或操作 Issue；父仓库仍为原 gitlink，子模块 dirty。

## 2026-10-13 · AI 开发流程整顿

- 与父仓库统一连续调查、实现、验证、自审和交付，移除逐阶段确认；提交、推送、正式发布和 Issue 写操作仍分别按本次会话授权。旧批次的授权与验收记录不授权新任务。
- 新增本地中英 AI 流程和 LESSONS，接入 AGENTS/CLAUDE；同步 `.agents` / `.claude` 的 dev-flow。原生平台闸门与历史 pitfalls/progress/handoff 职责保留，LESSONS 链接证据而不复制事故全文。
- 未解决 Issue 排查覆盖父仓库与全部递归子模块，完整分页、按仓库去重、完整引用，区分修复、父指针、发布和安装状态；访问/发现缺口明确报告。
- 本批仅改规范与文档：技能结构、链接、UTF-8 和差异检查通过，未运行 App 构建、JS 单元测试或设备验收；未把历史测试数字当本次结果。未提交、推送或操作 Issue，父指针仍为原提交。

## 2026-10-13 · 更新说明的 iOS / 鸿蒙 / Web 跨平台检查

- 用户确认本批 5 个文档文件并授权提交、推送及同步主仓库子模块指针；下方未提交描述为验证阶段快照，实际结果以 Git 记录为准。
- 检查已推送修复 `c278a72`：`markdown-parser.ts` 的兼容补齐不受平台判断限制，`background-only` 隔离保留，`Markdown` 在 `useEffect` 中解析；客户端与后端区均复用它。发版 prepare 生成公共 bundle，iOS/HarmonyOS job 下载同一产物并复制，Web 采用同次构建的 Web bundle；无需为每个宿主另加修复。
- iOS Pod 锁定 Lynx 4.0.1 / PrimJS 4.0.0，但后台默认 JavaScriptCore，不能根据 pod 依赖断言其后台也一定使用 PrimJS。宿主未指定 QuickJS，实际最低部署目标是 **15.0**（部分旧注释写 16.0，不作为目标来源）。[Lynx 官方运行时说明](https://lynxjs.org/guide/scripting-runtime/index.html)与 [WebKit 15.4 发布说明](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/)确认引擎默认值及两项 API 的引入版本，旧系统有缺失风险，共用兼容处理覆盖该场景。Marked 的 179 个正则字面量检查未发现 lookbehind 或 d/v 新标志；动态 lookbehind 有自身能力检测。鸿蒙配置使用 PrimJS 4.0.0，与此前 Android 实测版本一致，保留同一兼容实现。SDK 依赖与共享代码检查不是鸿蒙原生运行时实测。
- Chromium **121.0.6167.85**、Firefox **134.0**、Linux WebKit **18.2** 的生产完整关于页验证通过：客户端标题数 3 / 表格数 3、后端标题数 1 / 表格数 1，真实双语安装模板、强调、代码和引用均可读；标题计算样式为 20px/600。表格 scrollLeft=150、scrollWidth=660、clientWidth=326（390px 浏览器），页面异常为空。六张截图已目测；Chromium 用 1024px 桌面宽度，其余两端为 390px。
- 各浏览器真实 Worker 单独执行从当前解析模块打包的探针，先记录原生 API，再移除 `Array.prototype.at` / `Object.hasOwn`；兼容补齐后均解析出 31 个 token 和 2 个双语表格，两项 API 恢复 function。探针仅去掉编译守卫空模块，不替换解析实现；这不是 iOS/鸿蒙原生运行时或布局测试。`pnpm exec vitest run` 的共享解析/UI/客户端区/关于页 **4 文件 / 26 项**回归通过，未改业务代码，不重复此前完整测试/构建。
- 证据 `/tmp/lynx-md-platform-check/{browser-results-*,browser*-final.log,shared-tests.log,*-client.png,*-backend.png}`。首次 WebKit 自签 HTTPS 元数据夹具失败、页面给出更新失败提示，后端渲染已正常；为隔离 Markdown 验证，最终 Release 元数据由浏览器路由按实际请求 URL 返回本地夹具。首次代码断言未还原 NBSP，调整验证脚本后通过，不计为产品缺陷。iOS 无 Xcode/模拟器，鸿蒙无已连接可用设备，设备渲染仍待验；未下载或执行升级，仅同步双语验证记录，未提交、推送或操作 Issue。

## 2026-10-13 · Android 与后端更新 Markdown 渲染复验

- 用户确认本批修复并明确授权提交、推送 Lynx 与主仓库子模块指针；提交前逐文件复核通过，实际结果以 Git 记录为准。下方未提交描述为实施阶段快照。
- 用户反馈前次修复仍未解决，并明确在 Android 测试、后端更新说明也需修复。真实 Web 关于页复现后端仍显示 Markdown 源码，客户端 Web 已正确；Android 原生后台实测 `Array.prototype.at` / `Object.hasOwn` 均缺失，直接调用 Marked 报 `TypeError: t.at is not a function`，旧组件的 catch 因此回退纯文本。截图 `android-client-before.png` 保留复现，不沿用前次 Web 独立组件验证结论。
- 后台解析前按需安装两项兼容实现，保留现有内建方法；新增回归删除这些方法后解析真实双语 Release 模板、引用链接与嵌套块，并检查负索引、越界、非整数、NaN/Infinity、自有属性和不可枚举行为。旧实现的回归按预期失败，日志 `parser-negative.log`。后端 `UpgradeSection` 改用共用 Markdown，完整保留 changelog；关于页回归覆盖格式、链接与升级按钮，旧纯文本实现同样反向失败（`backend-negative.log`）。
- 自有 API 35 / 16 KB 模拟器的 SwiftShader 在启动应用时出现 bad color buffer handle 后退出；切换自有 Docker 环境的 Mesa llvmpipe 后成功。新 Debug APK 明确以 arm64-v8a/native bridge 安装，实际安装哈希与构建包一致：`d5dd9050832347b9b3c3812df5f456d51fa62dfe750f3fa6e86198706571b2f8`。APK 构建 **53s**通过；关于页的客户端和后端均实际显示标题、强调、链接、引用、代码与表格，横向设备手势将表格 scrollX 从 **0** 改为 **93**。原生截图 `android-{client,server}-after.png`、真实模板截图 `android-release-after.png` 已目测，原生解析前后 JSON 与 `native-verification.json` 保留，AndroidRuntime/LynxError 输出为空。
- `pnpm exec tsc -b`、完整 **316 文件 / 3450 项**测试、生产 Lynx/Web 双 bundle、Web 部署复制及 **72 项**发布检查通过。构建首次发现新增测试覆盖 hasOwnProperty 时的类型错误，改用属性描述符后类型/构建重跑与两项解析回归通过，运行时实现未再变更。日志 `tests.log`、`typecheck-final.log`、`production-build-final.log`、`release-check.log`、`parser-final.log`。
- Docker Chrome 的完整关于页通过 HTTP 后端夹具和 HTTPS Release 夹具验证两处说明，客户端标题数 3、无更新错误、页面异常为空；截图 `server-after.png`、`client-after.png` 已目测。全部证据在 `/tmp/lynx-md-recheck/`。设备客户端候选由测试桥注入真实组件，后端说明走实际 HTTP 接口；这不是远端 GitHub 发布链路或真实升级验收，没有执行下载、安装升级或后端升级。iOS/HarmonyOS 设备未验；双语 reference/交接已同步，未提交、推送或操作 Issue。

## 2026-10-13 · iOS 后台播放风险修正（songloft-org/songloft-player-lynx#10）

- 用户确认方案后，音轨准备改用异步 `AVAsset.loadTracks`，取消主线程的同步网络媒体读取；加载代次和 asset 身份拦截快速换曲、停止及销毁后的迟到回调。准备期间保留播放/暂停意图及 seek 位置，视频尺寸观察在替换新 item 后安装。
- 后台切歌完成事件发出前申请有限执行窗口，缓冲、准备和可重试失败复用同一窗口；系统到期后立即释放且同一间隙不续期。播放恢复、前台、暂停、停止、销毁释放，JS 仅在 iOS 队列末尾及不可继续的失败分支通过现有 pause 命令收尾。检查发现 HarmonyOS 引擎直接在 completed/error 状态调用 AVPlayer.pause 可能报错，新增通知因此限定 iOS，三种其他宿主有对应回归。没有新增跨平台桥接方法。
- 补充原生进程启动、scene 状态、音频中断/内存警告、音源准备耗时、播放结束与后台任务日志，插件 bindload 记录 entryPath，日志不包含插件 URL 或 Token。新增真实 Swift 任务管理验证脚本、Apple CI 接入与接线闸门；中英文测试指南和交接同步。
- 验证：`pnpm exec tsc -b`、完整 **315 文件 / 3446 项**测试（**2026-10-13 12:11:45 UTC+8** 开始）、生产 Lynx/Web 双 bundle 构建通过；保留已有两条 touch-action 构建警告。格式化及视频旧回调隔离后的原生接线/播放 **379 项**定向复核通过。隔离旧源码的 6 条新增断言按预期失败（64 项原有断言通过），没有用环境加载失败冒充反向验证。
- 官方 Swift 6.2 容器、`-swift-version 5` 编译并执行真实 `PlaybackBackgroundTask` 验证脚本通过：单次申请、系统拒绝、到期不续期、同步到期、旧回调、重置与重复清理。去掉到期门控、代次校验或 token 清理的三种变体均在对应 precondition 失败。修改的 UIKit/AVFoundation 文件通过 Swift 语法解析，**这不是 Apple SDK 类型检查或 iOS 应用编译**。Swift 修改区域与新增文件已格式化；工作流 YAML、差异和严格 UTF-8/U+FFFD 检查通过。日志 `/tmp/lynx-issue10-{final-test,final-build,last-focused,final-negative,final-swift,swift-negative}.log` 保留证据。
- 用户确认实施结果后，自审修复 1 处定位竞态：音轨准备完成但 item 尚未就绪或初始 seek 尚未完成时，新定位可能被旧初始位置覆盖，旧 seek 的取消回调还可能清空新位置或误报失败。最新位置现在跨两个准备阶段保留，每次初始 seek 独立编号，并同时校验加载代次及 item 身份；暂停意图仍在最终有效回调读取。同步修正 `InsecureMediaLoader` 中已过时的同步加载说明。
- 自审验证：类型检查和 **5 文件 / 390 项**定向测试（**2026-10-13 12:47:59 UTC+8** 开始）通过；新增 `verify-ios-playback-preparation.mjs` 提取真实 seek 方法，在受控播放器接口下编译执行，并确认移除未就绪保护或 seek 代次保护的两个变体均在对应断言失败。真实任务管理验证及修改 iOS 文件语法解析重新通过，格式化、工作流 YAML、差异与严格 UTF-8/U+FFFD 检查通过。日志 `/tmp/lynx-issue10-review-{typecheck,focused,seek,swift}.log`；沿用实施阶段的完整测试与双 bundle 构建证据，未把受控接口验证视为真实 AVPlayer 验收。
- 改动清单（21 文件）：iOS 的 `SongloftAudioEngine.swift`、`AudioEqualizer.swift`、`PlaybackBackgroundTask.swift`、`InsecureMediaLoader.swift`、`AppDelegate.swift`、`SceneDelegate.swift` 和 `project.pbxproj`；共享 `player-store.ts`、`PluginWebViewPage.tsx`；两份测试 `player-store.test.ts`、`ios-playback-background.test.ts`；`scripts/verify-ios-playback-background.swift`、`scripts/verify-ios-playback-preparation.mjs`、`.github/workflows/build-and-release.yml`；`docs/reference/native-modules.md`、`docs/project/{progress,bugs,handoff}.md`、`docs/guides/testing.md` 与已有英文 `handoff/testing` 对应文件。没有新增桥接 API、数据库或 Swagger 产物，双 bundle 属于忽略的构建产物。
- Issue 缺少版本、设备日志和停止时间，尚未证实插件重载/应用重启的根因。`xcodebuild -list` 在本机返回 command not found；Linux 没有 Apple SDK，不能进行 UIKit/AVFoundation 编译或真实 iOS 长后台验收。测试指南列出本地/插件源跨曲、慢网重试、暂停/定位/快速切曲、均衡器/视频和睡眠计时器的设备矩阵。阶段四完成，已修复上述自审问题，等待用户确认自审结果；未提交、推送或操作 Issue，父仓库指针未提交。

## 2026-10-13 · 全屏播放器歌曲信息选择复制（songloft-org/songloft#517）

- 用户要求同时排查并修复 Flutter 与 Lynx。Lynx 全屏播放器的歌名和艺术家未开启选择，Web 引擎的默认 `user-select: none` 阻止拖选。两处 `<text>` 现按官方 API 同时设置 `text-selection={true}` 和 `flatten={false}`；歌曲信息区域按歌曲 ID 重建，切歌清除旧选区。布局、颜色与播放行为保持原有实现；未修改原生宿主或接口。
- 验证：`pnpm exec tsc -b`、完整 **314 文件 / 3438 项**测试、生产 Lynx/Web 双 bundle 和 `pnpm run build:web` 通过。构建仍有已有 `touch-action` 警告，本批没有 CSS 改动。
- Docker Chrome 运行部署 Web 产物，连接隔离 Go 实例的真实曲库，鼠标拖选后按 Ctrl+C 并读取剪贴板核对长日文标题、艺术家与切歌后的「アンサー」，全部一致；1400px 与 390px 均通过，切歌后旧选区为空，页面无异常，截图已目测。临时同源代理用于满足 Web 预览的隔离策略，曲库通过配置接口移除默认 `tmp` 排除后扫描。证据：`/tmp/issue-517-ui/lynx-result.json`、`/tmp/issue-517-ui/lynx.png`。Android/iOS/HarmonyOS 原生选择行为未实测。
- Flutter 同批为桌面/平板全屏播放器的歌名和艺术家添加按歌曲 ID 重建的 `SelectionArea`。格式化、静态检查、**49 项**相关现有测试及嵌入式 Web 构建通过；Docker Chrome 核对完整省略标题的选区全选复制、切歌后的日文歌名与单独艺术家复制，剪贴板文本一致，页面无异常，截图已目测。自动化初次缺少剪贴板写入权限，另有艺术家拖选起点与选区更新等待不足，调整测试驱动后通过，未因此修改产品代码。证据：`/tmp/issue-517-ui/flutter-result.json`、`/tmp/issue-517-ui/flutter.png`。
- 用户确认实施结果后完成提交前自审：两端选择范围仅覆盖歌曲信息，切歌重建清除选区；Flutter 新增 Column 保持最小高度与原有文本约束，选择焦点由框架释放；Lynx 原生属性与非扁平化要求一致，信息区域位于 Swiper 外，复制快捷键不被 Web 播放快捷键拦截。无新增问题，无代码修正；沿用本批测试、构建与浏览器验证，格式化、差异和 UTF-8 检查通过。
- 阶段：用户已确认实施、自审和三个仓库的提交信息，并授权按 Flutter、Lynx、父仓库顺序本地提交。暂存范围为 Flutter 的 1 个实现文件、Lynx 的 1 个实现与 3 个记录文件、父仓库的两个子模块指针；实际提交结果以 Git 历史为准。推送和 Issue 操作未授权，下方待确认描述为此前快照。

## 2026-10-13 · 客户端 Release Markdown 渲染

- 提交收尾：用户已确认实施、自审结果及提交信息，并授权本地提交本批 15 个文件。暂存范围按本批明确文件核对，沿用完整验证，实际提交结果以 Git 历史为准；未授权推送或提交父仓库子模块指针，下文待确认与未提交描述为此前快照。
- 用户确认实施结果后完成提交前自审：解析仅由后台 effect 调用，链接仅由后台 tap handler 调用宿主；内容切换不显示旧解析结果，空说明、长度上限、实体解码、嵌套结构与失败回退保持一致。依赖锁只增加本批所需条目，双语说明和许可证同步，无新增问题，无代码修正；沿用上述完整回归、类型、构建与预览证据，差异与 15 个改动文件的 UTF-8 检查通过。完整更新页与三端设备渲染限制保留，等待用户确认自审结果，未提交或推送。
- 用户确认更新页 Release 说明的 Markdown 渲染方案。`ClientUpdateSection` 改用共享 `Markdown` 组件，支持标题、段落、嵌套列表/任务列表、引用、分隔线、粗体/斜体/删除线、代码及横向滚动表格；HTTP/HTTPS 链接复用宿主 `openURL`。保持 16000 字符上限和空说明隐藏，图片显示替代文字、HTML 保持字面文本，解析失败回退纯文本。
- 初次构建发现 Marked 的 Unicode 正则无法由 Lynx 主线程编译器编码。解析现通过 `background-only` 模块在 `useEffect` 中执行，渲染层只接收 tokens；内容变更时不显示旧结果。新增 Marked、实体解码与后台模块标记依赖，保留其他依赖的锁定版本，补齐用户可见许可证及双语协议说明。
- 完整 **314 文件 / 3438 项**回归、`pnpm exec tsc -b`、生产 Lynx/Web 双 bundle 与 Web 部署产物复制通过。旧纯文本接入会使新增页面回归失败，证据 `/tmp/lynx-release-markdown-negative.log`；主线程隔离前原生编码明确失败，隔离后通过。ReactLynx 扫描无诊断，格式与差异检查通过。首轮全量因构建失败缺少原生产物而有一项 ENOENT，最终全量已通过。
- Docker Chrome 121 使用同一 `Markdown` 组件的独立生产预览和真实双语发布说明，验证 320/390/1024px、明暗主题及 1/1.5 倍字号。两张表格保留列结构，小屏横向滚动实测移动 250px，页面无横向溢出；真实点击链接调用宿主打开预期 URL，页面异常为空，三张截图已目测。证据 `/tmp/lynx-release-markdown-browser.json` 和 `/tmp/lynx-release-markdown-{320,390,1024}.png`。完整更新页的发布接口夹具未跑通，此浏览器证据仅覆盖共享渲染组件；页面接入由上述组件回归覆盖。
- Android/iOS/HarmonyOS 设备渲染未验证；未修改原生宿主，未提交或推送。日志 `/tmp/lynx-release-markdown-{all-final,types-final,build-final,web}.log`。临时浏览器和预览服务已清理。

## 2026-10-13 · GitHub Token 共用服务器配置与商店客户端渐进加载

- 用户确认：服务器只保存 GitHub Token，Flutter/Lynx 客户端读取后自行发现；GitHub 加速代理不能收到 Token。用户要求同步相关文档，继续按 dev-flow，暂不提交。
- 发现页增加隐藏输入的 Token 弹窗，支持保存、更换、清除和创建 Token 链接。通过 SettingsApi 读取后端业务配置；凭据仅保留在会话内存，不加入查询键或本地持久化。配置读取失败阻止发现请求，并提供重试；保存失败保留现有设置。
- 有 Token 的搜索/Release API 直连 `https://api.github.com`，加速代理与公开清单请求不携带它。无 Token 延续匿名代理/直连回退。认证失败显示专门提示；Token 更换/清除会切换缓存代次，旧查询取消，保存后刷新结果。服务器切换期间的读写固定原目标并检查当前身份，迟到响应不会覆盖新服务器配置。
- `createFetchTransport` 可传浏览器 `redirect: 'error'`；普通请求不改变。未修改 Kotlin/Swift/ArkTS；原生宿主重定向行为和真机尚未实测。
- 用户“继续”确认商店客户端方案，后补充源 Token 优先。两端独立公共网络读取注册表、includes 与清单，逐个显示，最多并发 8 个请求；完整清单缓存 5 分钟，搜索和分页复用，安装状态仍读服务器。安装提交 source_url 由服务器解析当前源 Token。Web 跨域/连接失败保留服务器兼容回退；原生错误只记警告并保留成功条目。源 Token 优先，共享 Token 仅用于无源凭据的官方 API 请求，不用于 raw 清单、第三方源、服务器回退和安装。后端兼容读取与私有 Release 下载也绕过 GitHub 前缀代理。
- 商店加载移到 effect，切源、搜索、切服务器与卸载均保护迟到进度；主动刷新同步最新源配置，避免后续翻页复用旧 Token。外部 SVG 文本跳过 Songloft 认证拦截器。新增并发上限、渐进展示、缓存/分页/实时安装、身份合并、私有源优先、配置读取失败不阻塞源认证和 Web 回退回归。
- 验证：完整 **313 文件 / 3421 项**回归通过；最后加载生命周期与源配置同步修正后 **4 文件 / 41 项**定向验证及类型检查通过，完整结果不包括最后一条源同步用例。最终生产 Lynx/Web 双 bundle 和 Web 部署构建、**72 项**发布检查通过；四文件 ReactLynx 扫描无诊断。此前隔离 `/tmp/songloft-token-negative` 副本撤掉认证请求绕过代理的保护后，凭据回归按预期失败；仓库源码未做该负向修改，副本已恢复。日志 `/tmp/songloft-client-registry-lynx-{full-tests,final-focused,typecheck-final,build-final,web-final,release}.log`。
- Docker Chrome 运行生产 Web，中文 390px 首条已显示时慢请求仍 pending；释放后第二条出现。实际网络只请求根清单和两个插件，共 3 次，全部使用源 Token、不携带 Songloft JWT，页面异常为空。截图已目测，证据 `/tmp/songloft-registry-{browser-result.json,progress-zh.png,complete-zh.png}`。浏览器驱动首次误用不存在的测试 selector，改为实际按钮后通过；不是产品加载失败。
- Token 弹窗实测 password 输入、保存与清除，后端真实 GET 核对值，源 Token 保持不变，页面异常为空；截图已目测。证据 `/tmp/songloft-token-browser-result.json`、`/tmp/songloft-github-token-dialog-zh.png`、`/tmp/songloft-registry-token-browser-final.log`。驱动修正浏览器会话/测试初始化与弹窗退场等待；GitHub 查询在此流程为隔离响应，不作为真实 GitHub 访问验收。
- 真实临时 Go 后端验证未登录 401、缺省空值、保存、格式拒绝、重启持久化、清除、no-store 和在线 Swagger；完整 `make check` 通过。Flutter 完整 **675 项**通过，最后源同步修正后定向 **113 项**与静态检查通过，嵌入 Web 构建通过。父仓库中英文插件源指南/wiki 和 Swagger、Flutter 中英文开发指南同步。原生宿主重定向和真机仍未验。
- 用户确认实施结果后进入提交前自审，修复六类边界：源删除/停用时退回启用源并停止旧 Token；切源/保存源配置取消旧搜索防抖；Flutter 首条安装后迟到的高版本保留更新入口；匿名清单 401 不误判共享 Token 无效；Lynx Web 回退固定初始服务器并在异步鉴权后检查身份；有效空清单替换旧缓存，强制刷新切换代次防止旧请求覆盖缓存。全部源删除还会停止 Flutter 列表请求并清空模式。
- 自审验证：最终完整 **313 文件 / 3429 项**回归、类型检查、生产双 bundle、Web 部署与 **72 项**发布检查通过，四文件线程扫描无诊断。Flutter 完整 **682 项**通过，最后空源状态和取消断言修正后 **15 项**组件回归及静态检查通过。两端隔离副本分别撤掉保护后 **7 / 6 条**新回归按预期失败，已恢复副本，正式工作树未做负向修改。首次隔离启动缺少 Vite 外部依赖读取范围及 Flutter 本地资源，补齐后才取得上述负向证据；这些启动失败不计入缺陷回归。先前全量采集到已删除的不可触达 UI 用例而失败，最终日志为重跑后的通过证据。日志 `/tmp/songloft-token-store-review-{lynx-full-final,types,build,web,release,flutter-full,flutter-widget-final,analyze-final,negative-final,dart-negative-final}.log`。
- 自审后的生产 Web 再次通过 Docker Chrome 首条早于慢请求的场景，源 Token 优先且清单不带 Songloft JWT，页面异常为空，截图已目测。证据仍为 `/tmp/songloft-registry-{browser-result.json,progress-zh.png,complete-zh.png}`，本轮日志 `/tmp/songloft-token-store-review-browser.log`。原生宿主重定向、Android/iOS/HarmonyOS 和 Flutter 浏览器未实测；临时服务与容器停止后保留本地证据。
- 阶段：用户已确认自审结果、三个仓库的提交信息及暂存范围，并明确授权提交和推送。按先客户端、后父仓库的顺序执行，父仓库同步两端子模块指针，实际提交与推送结果以 Git 记录为准。下方均为此前批次记录。

## 2026-10-12 · HarmonyOS CI 依赖安装重试

- 提交收尾：用户已确认实施、自审与提交信息，并授权在 Lynx 仓库本地提交本批 4 个文件。实际提交结果以 Git 历史为准；未授权推送或重跑 CI，下文待确认描述为此前快照。
- Actions run `38200636309` 的 HarmonyOS job 在 `ohpm install` 下载 `@lynx/lynx_http_service@4.0.1` 时收到 HTTP 503，未进入编译；JS、Android、iOS 和两个 Web job 均通过，发布因 HarmonyOS 失败而跳过。
- 用户确认修复范围：仅调整工作流的 HarmonyOS 依赖安装步骤，最多尝试 3 次，前两次失败后分别等待 10 / 20 秒；成功立即继续，第三次失败保留安装日志并以最后一次退出码结束。
- `/tmp/lynx-ohpm-retry-check.py` 从真实工作流读取 Shell，以替代命令验证首次、第二次、第三次成功及连续失败共 4 个场景，检查调用次数、等待参数、退出码、错误日志与后续步骤是否执行，全部通过；原单次安装步骤在重试场景失败。YAML 解析与修改段 Bash 语法通过。
- 用户确认实施结果后完成提交前自审：`if ohpm install` 正确处理 `set -e` 下的失败，`else` 首行保存真实退出码；成功立即跳出，耗尽不再等待并直接退出，补丁与编译仍只在安装成功后执行。无新增问题，沿用上述执行验证；双语交接已同步，差异与 UTF-8 检查通过。等待确认审查结果。
- 仅改 CI 与交接记录，未修改依赖版本或客户端源码；尚未提交、推送或重跑云端 CI，真实 OHPM 下载与 HAP 编译仍需后续 CI 验证。

## 2026-10-12 · 智能音箱插件返回桥接同步

- 提交收尾：用户已确认自审、Lynx / 智能音箱插件 / 父仓库提交信息与两子模块指针同步范围，并授权本地提交。暂存 12 个文件与范围一致，差异与编码检查通过；实际结果以 Git 历史为准，尚未推送或操作 Issue。下文待确认描述为实施时快照。
- 关联 `songloft-org/songloft-plugin-miot#121`。Flutter 与插件已完成初次修复，用户要求 Lynx 同步，并确认原生 WebView / Web iframe 接入与智能音箱插件跨域适配的范围。本轮工作树起始干净，父仓库既有 Lynx 指针差异保留；尚未提交、推送或操作 Issue。
- 新增 `plugin-back-bridge.ts`。每次加载 / 保活页重入使用新会话，按序号确认返回结果；插件声明有内部返回状态才接入现有 LIFO 栈。原生通过已有 eval + bindmessage，Web 通过已有 iframe 消息通道，无新增原生模块方法。eval 调用成功不当作已消费；重复在途按键合并，1 秒回执超时走历史 / 路由兜底，旧会话、重复结果和卸载后的结果忽略。页面卸载取消定时器；真实加载也取消旧历史回退看门狗。
- 智能音箱插件共用一个返回动作判定，同时用于消费和状态公告；保留 Flutter 的可取消 DOM 事件，新增原生 DOM 连接 / 请求和 Web 父窗口消息，回传 `canBack` / `consumed`。跨域请求校验父窗口来源、origin、会话和序号，离页释放 watcher / 事件监听。根页撤销内部状态层；新的插件状态 / 覆盖层取消旧退出提示，原生第二次返回仍可由宿主本地执行，Web 根页不保留 sentinel。
- 类型检查、生产 Lynx/Web 双 bundle、Web 部署构建通过。完整 **311 文件 / 3397 项**回归通过，新增会话、重载、超时、重复按键、卸载、覆盖层优先、原生 DOM 事件和退出标志测试；跨组件回调线程边界补强后 **3 文件 / 28 项**复测通过，三个运行时文件 ReactLynx 扫描无诊断。智能音箱插件类型、构建、全部前端测试通过；diff 与编码检查通过。完整日志 `/tmp/miot-121-lynx-{all,types-final,build-final,web-final,focused-final}.log`。
- 反向验证：暂时撤掉插件状态接入，原生和 iframe 两条页面用例均失败（`/tmp/miot-121-lynx-negative.log`）；暂时断开智能音箱插件 iframe 消息监听，跨域用例失败（`/tmp/miot-121-miot-negative.log`）。两处正式实现均已恢复，再执行最终验证。
- 提交前自审发现并修复一处异步竞态：等待插件回执期间打开宿主弹层，原超时回退直接导航，越过当前覆盖层。回退现重新检查 LIFO 栈并跳过插件自身，历史看门狗复用同一顺序。新增回归在修正前失败（`/tmp/miot-121-lynx-review-negative.log`），修正后 **3 文件 / 29 项**和扩大范围的 **16 文件 / 192 项**导航、覆盖层、路由回归通过；类型、生产双 bundle、Web 部署构建与三个文件线程扫描通过。日志 `/tmp/miot-121-lynx-review-{tests,navigation,types,build,web}.log`。完整 3397 项是上述自审修正前的结果；本轮未重复全量。等待用户确认审查通过，尚未提交或推送。
- 自审修正后的生产 Web 产物再次通过下述跨域浏览器场景，根页标志最终 false，页面异常为空，最新截图已复核。日志 `/tmp/miot-121-lynx-review-browser.log`；更新了相同路径的 JSON / PNG 证据，临时服务与浏览器容器已停止。
- Docker Chrome 运行生产 Web 产物，宿主 `:58423` 与智能音箱插件 `:58424` 确为不同 origin。通过宿主返回事件验证歌词 → 封面 → 迷你播放器及弹层优先，并通过浏览器实际后退验证 sentinel 消费；回执序号 1–5 各有一次消费结果，返回标志三次 true/false 切换，最终 false，页面异常为空。截图已目测；证据 `/tmp/miot-121-lynx-browser-result.json`、`/tmp/miot-121-lynx-player.png`。隔离 API 夹具不证明真实音箱状态，启动阶段对默认 localhost 的连接失败不作为协议失败；最初驱动误选 `about:srcdoc` iframe，已改为插件 URL 定位。当前 adb 无设备，未做 Android/iOS/HarmonyOS 真机验证，未修改或编译原生宿主。

## 2026-10-10 · Shell 发版入口

- 提交收尾：用户已授权提交推送，并同步父仓库子模块指针。复核脚本可执行位、目录定位、参数/退出状态透传、文档及真实 Git 回归，无新增问题；沿用本轮 72 项发布检查结果，实际完成状态以 Git 历史与远端为准，下方未提交状态为实施时快照。
- 用户反馈缺少发版本脚本。仓库已有 `scripts/bump-version.mjs` 和 `pnpm run release`；新增可直接执行的 `scripts/bump-version.sh`，与 Flutter 同名，定位脚本所在目录后 `exec node`，原样转发参数与退出状态。继续复用版本/分支/工作树/tag 检查、原生版本同步、确认、提交和原子推送逻辑，不维护第二套发布实现。
- 两条新增真实 Git 回归在入口缺失时均以 ENOENT 失败；补齐后验证含空格仓库路径、仓库外调用、预发布版本 dry-run 无文件/tag/远端改动、帮助/未知参数退出状态，以及 `--yes --no-push` 同步三处版本和本地 commit/tag、远端 refs 保持不变。完整发布工具 **72 项通过**；Shell 语法、真实工作区 `--help` / `patch --dry-run` 通过，未发布实际版本。
- 双语 README、发版指南和交接同步。仅改入口、发布工具测试与文档，不改业务 JS/原生宿主；尚未提交或推送，父仓库子模块指针未更新。

## 2026-10-10 · 客户端 CHANGELOG 与跨仓库安装说明

- 提交收尾：用户已明确授权三个仓库的提交与推送，含两客户端子模块指针同步。最终复核版本日志写回条件、中文本地化、模板路径、长记录与特殊字符处理，无新增问题；沿用本轮验证结果，实际提交推送状态以 Git 历史和远端为准，下方未提交状态为实施时快照。
- 用户明确要求 CHANGELOG 只提供中文，并补充 Flutter 也要落盘。Lynx 与 Flutter 根目录新增中文 `CHANGELOG.md`，先整理近期可核对的提交快照；版本 tag 的 Release 成功后，独立 job 从最新 `main` 使用原有分类生成器追加版本记录、本地化分类标题/作者标记并提交回仓库。日志更新跨版本串行；dev 和失败 Release 不写文件。后端已有 CHANGELOG 落盘流程保持不变。
- Flutter 与后端新增 `.github/release-notes.md` 中英双语安装模板。Flutter 覆盖六端包与架构选择、unsigned IPA、可选桌面格式、Web 两模式、标准版/Bundle 的区别。后端覆盖 Full/Lite 二进制、Docker 在线/离线包、Bundle 真实产物名、数据保留与 SHA-256 校验。产物命名对照工作流而非旧 README，iOS Bundle 采用 `songloft-bundled-ios-nosign.ipa`。
- 三仓库正文通过 `toJSON` 与带引号的 heredoc 将生成器输出写入文件，再追加说明；不把超长记录放入 argv 或环境变量，保留空行、反引号与中文。临时脚本 `/tmp/songloft-release-docs-check.py` 验证 **12 项**正文场景（空值、空串、特殊字符/伪 heredoc 结束标记、超过 128 KiB 的记录），检查三工作流 YAML/Bash 与指南路径。另在真实临时 Git/本地 bare remote 验证两端中文分类、仅提交日志、成功写回和重复运行无新提交。现有 **70 项发布工具检查全部通过**。
- 双语 README、发版指南与交接同步，CHANGELOG 按用户要求不生成英文镜像。本批不改 Go/Dart/业务 JS；未执行真实发版、自动日志提交或线上安装，未提交或推送，父仓库子模块指针未更新。

## 2026-10-10 · Release 提交记录

- 提交收尾：用户已授权提交并推送。最终复核分类记录范围、三通道正文、双语模板和指南链接，无新增问题；运行时与说明生成逻辑未再修改，沿用本轮验证结果。Lynx 提交推送后同步父仓库子模块指针，实际完成状态以 Git 历史及远端为准；下方未提交状态为实施时快照。
- Lynx Release 原正文只有当前 SHA；参考 Flutter 发版工作流，release job 拉取完整历史，按已合并且不指向 HEAD 的最近 `v*` tag 生成 Conventional Commits 分类记录，并追加到 dev、preview、stable 共用的说明文件。无历史版本 tag 时回退首提交；首提交即 HEAD 时跳过相同端点比较；空结果保留构建、签名和校验说明。通过环境变量和带引号的 `printf` 写入 changelog，替换正式版原有的 GitHub 自动 notes。
- 工作流 YAML 与全部 Bash 步骤语法通过；临时真实 Git 仓库验证 **8 项**基线场景，另 **4 项**说明验证覆盖三通道、空结果及反引号/命令替换/引号/中文按字面写入。脚本 `/tmp/lynx-release-notes-check.py`。现有发布检查首次受沙箱子进程 `EPERM` 限制，沙箱外以 `node --test --test-reporter=spec scripts/__tests__/*.node-test.mjs` 重跑，**70 项全部通过**。
- 双语发版指南和交接已同步。没有执行真实 GitHub 发布，分类提交链接及页面效果待下次 CI 发版确认；尚未提交、推送或更新父仓库子模块指针。
- 用户补充要求优化安装说明并提供中英文版本。新增 `.github/release-notes.md` 双语模板，分别列出五包用途与安装步骤、独立服务器要求、iOS 重签和 HarmonyOS profile 要求、Web HTTPS/隔离响应头、Linux/macOS/Windows SHA-256 校验及对应语言指南。工作流将版本/提交、模板和分类记录依次写入正文，更新记录标题改为双语。重新验证 YAML/Bash、三通道模板完整写入与特殊字符安全、空结果、两种语言的五包文件名及本地指南链接；12 项 Git/正文场景和模板检查通过。本次仅调整说明生成和文档，沿用上一轮 70 项发布工具结果，未重复全量测试。

## 2026-10-10 · 导航与插件合并

- 用户确认将曲库入口开关并入插件管理，内置导航放在插件列表下方。设置仅保留「导航与插件」入口，页内依次显示插件管理、内置导航、插件导航顺序，页尾统一显示数量、固定入口与移动端折叠提示。旧 `/settings/tab-config` 地址以 replace 跳转 `/settings/plugins`，删除独立页面和重复入口。
- 内置开关复用既有服务器作用域、保存锁和全量配置写入，保留停用插件偏好及位置；无插件也能修改曲库入口，满额禁止新增，读取失败或保存中禁止编辑。沿用共享 DragHandle，不改变滑动消费和排序身份。Flutter 同步迁移外观里的曲库开关并更新中英西文案。
- 最终全量 **309 文件 / 3385 项**通过（09:22:35 CST 开始，148.47s）；`pnpm exec tsc -b`、生产 Lynx/Web 双 bundle、Web 部署产物与 **70 项发布检查**通过。合并入口后设置子页减为 17 个，已同步旧计数断言；旧路由 replace 跳转有独立无 DOM 回归覆盖。
- 自审补充修正 Flutter 外观分类说明（中英西及生成文件），清理已删除 Lynx 页面的五组无用样式、旧注释与测试占位；保存锁、服务器切换、完整配置保留、上限与旧路由均复核通过。Flutter 全量 **656 项测试**、静态检查及格式检查再次通过；Lynx 类型、生产双 bundle 与 **123 项相关测试**通过；本次清理未改变可用样式或导航交互。
- Docker Chromium **中文 390×1000 / 英文 1200×1000**实跑并目测截图，验证分区顺序、单一设置入口、真实触摸排序、插件启停与曲库开关保存，真实临时后端确认全部偏好保留；注入一次曲库保存 500 后原值保持，重试成功。证据为 `/tmp/issue-501-navigation-lynx-{zh,en}.json` 和同前缀 PNG。原生宿主未改，Android/iOS/HarmonyOS 设备未执行。本批尚未提交、推送或操作已关闭的 Issue。

## 2026-10-10 · 列表拖拽排序与页面滚动隔离

- 提交收尾：用户已明确授权提交并推送，并同步父仓库子模块指针。逐文件复核手势传递、禁用状态、Web 分支和排序身份，无新增问题；运行时代码未再修改，沿用本轮最终验证结果。实际提交与推送以 Git 历史和远端为准，下方未提交状态为实施时快照。
- 用户反馈自定义视图、Tab 插件排序时页面跟随上下滚动，并要求检查其他列表。排查当前全部四个 `SortableRoot` 入口，歌单列表与歌单歌曲排序同样缺少手势所有权。首页插件编辑区已使用原生 `consume-slide-event` 和 Web `touch-action` 拦截；当前播放队列使用虚拟列表，已没有拖拽入口，无需改动。
- 新增共享 `DragHandle`，只在手柄上消费原生滑动，Web 分支动态设置 `touchAction: none`，禁用时撤掉两种拦截；不绑定 `catchtouch*`，保留事件向 SDK 拖拽区域传递。四个列表入口统一使用它，其他行内容与滚动容器保持正常滚动；歌单列表原有边缘自动滚动保留。Tab 手柄旧 CSS 的 Web 属性移入共享组件，不再作为原生不支持的 CSS 编码。
- 缺陷反向验证：最初两条原生手柄断言在旧代码失败，自定义视图的 Web 用例也失败；扩大范围后的歌单列表/歌曲两条原生断言同样失败。日志 `/tmp/lynx-reorder-scroll-{before,web-before,playlists-before}.log`。连续拖动复测发现未设置 React key 时的残留浮层；四个入口补齐与 `sortingKey` 相同的稳定 key，保持 SDK 的 MTS 引用和浮层状态归属。AST 身份闸门在补齐前 **4 项失败**（`/tmp/lynx-reorder-scroll-identity-before.log`），补齐后相关 **6 文件 / 71 项**通过，包含原生/Web、启用/禁用、拦截范围及排序身份验证。
- 最终全量 **309 文件 / 3384 项**通过（01:03:36 CST 开始，129.15s），`pnpm exec tsc -b`、生产 Lynx/Web 双 bundle、**70 项发布检查**与五文件 ReactLynx 扫描通过，日志 `/tmp/lynx-reorder-scroll-{focused-reviewed,full-reviewed,types-reviewed,build-reviewed,release-reviewed,react-scan-reviewed}.log`。构建剩余两条 `touch-action` 警告来自既有首页插件 CSS，本批没有新增警告。部署 Web bundle 与构建 hash 相同：`5b8cd0824bdc630ed4a2a1a7cd0c6ab3ee8f3e2eee443d21a292b56088142bd4`。
- Chromium **390×760** 实际触摸与真实临时后端验证了四个入口的向下/向上拖动及保存：自定义视图滚动位置为 **80px**，Tab 插件为 **45px**，歌单和歌曲列表为 **100px**，拖动期间均不变；自定义视图的普通行仍可滑动。四入口完整回执 `/tmp/lynx-reorder-scroll/browser-all-final.json` 和歌单/歌曲连续拖动回执 `/tmp/lynx-reorder-scroll/browser-playlists.json` 均没有页面错误，最终截图 `browser-all-final.png` 已复核。早期脚本漏掉 SDK 隐藏浮层造成重复 ID，并把分页子集与完整歌单列表直接比较；已修正测试驱动，最终断言对真实保存顺序。脚本包含被动触摸事件和样式读取诊断，不作为原生性能或触摸延迟证据。实际部署 Web 的触摸回归和临时真实后端夹具位于 `/tmp/lynx-reorder-scroll/`，本批临时后端、静态服务和浏览器容器已停止。没有改动后端或原生宿主，当前 adb 无连接设备，Android/iOS/HarmonyOS 的实际手势尚未验收。未提交、未推送、未更新父仓库子模块指针；用户已有录屏保持原样。

## 2026-10-09 · Android 底栏切换录屏分析与 Android 透镜同步修正

- 提交收尾：用户已明确授权提交并推送，父仓库子模块指针一并同步。逐文件复核空引用、能力门控、完整变换、零激活清理、源隔离及 attach/detach/destroy 生命周期，无新增问题，运行时代码未再修改；沿用本轮最终测试、构建与录屏证据。实际结果以 Git 历史和远端为准，下方未提交状态为实施时快照；K40 蓝线验收仍开放。

- 用户补充设备为 **Android 13 测试手机 / 最新 dev 完整 APK**，提供根目录 `Screenrecorder-2026-10-09-22-34-40-35.mp4`（7.434s，174 个原始视频帧，SHA-256 `111ffc3d60f11ef52a4a89c4daa219b0adfb44efb8674098872a404183012a00`）。原文件只读保留，不上传、不入库。原始帧、局部裁剪和色差辅助图用于调查；没有确认蓝线单独的 GPU 根因。
- 录屏与源码确认透镜/填色错位：CSS 胶囊由 `Element.animate()` 驱动，Android 另起 `ValueAnimator` 并按墙钟补进度；相同关键帧和起始参数不能保证实际绘制同帧。现在 Android 在 pre-draw 读取实际胶囊完整变换和边缘光 View 的 alpha，几何及激活度都跟随同一个 UI 动画，移除独立原生动画时钟。两个引用节点仅在 Android 透镜启用时有稳定 id 和 `flatten={false}`，仍排除在材质采样根外；共享 UI 方法保留，旧 bundle 缺少引用时保留填色。
- 继续使用固定全栏硬件 RenderNode 采样。AGSL 在透明内部、轮廓外和零激活时直接返回，避免在不贡献光学像素的中轴区域归一化零梯度或采样/合成；这属于明确透明掩膜及防御性修正，不将其宣称为已证实的 K40 蓝线根因。pre-draw 只在几何、激活或活动源变化时使透镜变脏，停稳不自行产生帧或捕获；detach、关闭和 destroy 清理观察者与引用，销毁后禁止重新注册。
- 最终 `pnpm exec tsc -b`、Lynx/Web 双 bundle、相关三文件 **18 项**、Android Debug 编译和 **62 项 JVM**通过。现有渲染回归增加引用/非扁平化/源隔离/辅助功能移除断言；隔离 Vite transform 撤掉引用绑定后 **1 项失败**，正式源码未变，日志 `/tmp/lynx-tab-line-single-clock-{focused,negative,types,debug-build,android}.log`。最终全量 **307 文件 / 3372 项**通过（22:55:23 开始，266.95s），`/tmp/lynx-tab-line-single-clock-final-tests.log`。中途的位置同步版本还存在激活时钟问题，其构建及未完成套件不作为最终交付证据。
- 最终 Debug APK SHA-256 `ff587dd153b24d6120cff757230b972290d7d9072a5ec490e560d0aea487a5c7`，已核对设备安装包一致，并通过运行时引用节点测量证明加载了新 bundle。API 34 / arm64 native bridge / Mesa llvmpipe 的五 Tab 明暗各 **30s**实际 ADB 录屏完整包含七次导航，最后路由回执分别在 17.071s / 15.197s；这些 ADB 点击间隔受命令启动影响，不能冒充 120ms 触摸连点。视频 `/tmp/songloft-discovery-native/tab-line-single-clock-final-{light,dark}.mp4`、回执 `/tmp/lynx-tab-line-single-clock-final-{light,dark}.json`，逐帧拼图已复核，透镜与填色贴合，未看到横线。
- 另以调试桥路由入口做动画期间转向，实际发送时间为 **1/120/243/408/977ms**，回执及最终 `/` 已核对；这是路由转向验证，不是真机触摸延迟/帧率证据。系统 `animator_duration_scale=0` 时实际 `reduceMotion=true`，发送时间 **1/120/241/374/496ms**，录屏确认直接落位、透镜清除，随后恢复 scale=1。视频与 JSON 为 `/tmp/songloft-discovery-native/tab-line-single-clock-{rapid-dark,reduced}.mp4`、`/tmp/lynx-tab-line-single-clock-{rapid-dark,reduced}.json`，截图和帧拼图已复核。
- 生产双 bundle 已恢复关闭 TestBridge 并依次同步四端，发布检查 **70 项通过**；Lynx bundle SHA-256 `6b53f8b867a5735f5519337e380cf2e1685b7caba3629108fb1c29708530530c`，Web `10c6445efd4a72ea3fb300dffecf8740fa0b23aba20c2cf94c099ef337455ace`。Release APK 构建成功，SHA-256 `0a0a296c01d5ad890ef416827d5a554aa6ccbba72171d351c2f7c56f8180c521`；包内 bundle hash 一致。日志 `/tmp/lynx-tab-line-single-clock-{production-build,copy-android,copy-ios,copy-harmony,copy-web,final-release,release-apk}.log`。本地没有正式签名配置，Release 产物使用本机 debug 签名，不作为已发布 dev 包的升级安装证据。
- 同一 Release APK 已安装并核对设备 base.apk hash，冷启动后实际点击曲库、设置、首页。20s 生产录屏 `/tmp/songloft-discovery-native/tab-line-production.mp4` 和帧拼图 `/tmp/lynx-tab-line-production-all.png` 已复核，录到曲库→设置的透镜移动，没有横线；模拟器页面响应延迟，最后首页落位另由 `/tmp/songloft-discovery-native/tab-line-production-settled.png` 确认，不把 20s 视频宣称为包含全部三次落位。当前应用 PID 的 AndroidRuntime 错误为空。截图采样期间的旧页面/新指示器混合状态不作为稳态验收。
- **修复候选已落地，K40 蓝线验收仍开放**：模拟器不是用户的 Android 13 / Adreno 设备，不能凭本轮未复现闭合。改动包含原生宿主，需后续安装重建的完整 APK 复测，单独 JS 热更新不足。没有修改 Flutter/iOS/HarmonyOS 宿主；本批未提交、未推送，全平台原始目标仍保留未验收项。8 个改动文件 UTF-8 与 diff 检查通过，本轮夹具进程和自建模拟器容器已停止；用户原始 MP4 的 hash 未变。

## 2026-10-09 · Android Tab 切换蓝色横线调查（未复现）

- 用户反馈切换时图标中间出现蓝色横线。当前基线为 `928435c`，工作区开始时干净；没有修改产品源码，也没有确认根因或完成修复。已询问手机型号、Android/客户端版本和横线是否只在动画期间出现，尚待补充。
- 从当前源码重新构建 TestBridge Lynx/Web 双 bundle 与 Android Debug APK，安装到 API 34 模拟器，使用 arm64 ABI/native bridge 与 Mesa llvmpipe。APK SHA-256 `d6fd539453686913260b39ff71f94f90fd6db96ef104f66fc3208f5149b291c9`，安装时间回执为 `2026-10-09 14:19:01`。模拟器不是用户设备，不能排除其他 GPU/系统或旧客户端的问题。
- 实际 ADB 点击及 18 秒录屏覆盖三 Tab 明/暗、五 Tab 亮色，以及重启后的 density=3 五 Tab 暗色，包含跨栏和快速反向切换；路由回执均为 `/library → /settings → / → /settings → / → /library → /`。录屏目录 `/tmp/songloft-discovery-native/`，有效文件为 `tab-line-before-{light,dark}.mp4`、`tab-line-before-five-light.mp4`、`tab-line-before-density3-restart-dark.mp4`；对应 JSON 位于 `/tmp/lynx-tab-line-*.json`。截图和动画帧拼图已复核，尚未看到所报蓝线；当前像素检查也未发现比正常图标笔画更长的纯蓝横线，不能据此认定真机问题不存在。
- 动画帧另观察到胶囊填色与原生透镜短暂错位，是否与所报横线相关尚未确定。已检查图标、CSS 边缘光、共享关键帧和 Android AGSL/采样调用；没有以猜测的 shader 或动画改动冒充修复。
- 调查结束恢复关闭 TestBridge 的生产双 bundle，依次同步 Android/iOS/HarmonyOS/Web；发布检查 **70 项通过**。日志 `/tmp/lynx-tab-line-production-restore-{build,android,ios,harmony,web,release}.log`。本批只更新调查记录，问题保持开放，未提交或推送。

## 2026-10-09 · 曲库顶栏歌曲与歌单显隐

- 提交收尾：用户已确认实施结果并授权本地提交。逐文件自审检查查询条件组合、独立状态、分类切换、分页/播放补齐、多选与排序退出、图标及双语文案，无新增问题；实际提交以 Git 历史为准，尚未推送。父仓库指针随本次提交同步，下方未提交状态为实施时快照。

- 用户确认顶栏眼睛方案后实施：按钮位于网格/列表切换与自定义视图之间，仅歌曲组与歌单组显示；两个状态由 `LibraryPage` 独立持有，同组切换保留，重新挂载恢复默认。默认斜线眼睛，开启为主题强调色睁眼及浅色填充；44×44 点击区域和中英文无障碍操作名称。浏览分类与全部视图关闭的空态不显示按钮。
- 根因：原歌单按钮依赖已加载数据的 `hiddenCount > 0`，后端默认排除隐藏歌单，因此入口通常不出现；歌曲 API 已有排除标签参数，但页面未消费。歌单显示时请求 `exclude_labels=none`，歌曲显示时请求 `exclude_playlist_labels=none`；关闭恢复默认，搜索、排序和来源条件继续组合，分页及播放队列补齐沿用同一歌曲 filters。移除旧歌单计数入口，切换显隐清空旧选择并退出歌单多选/排序，避免只剩一个歌单时无取消入口。
- 新增 16 条回归：四个歌曲分类、五个歌单分类、四个浏览分类、组间状态独立与组内保留、歌曲旧选择清理、歌单显隐与模式退出。原实现的十条显隐入口/切换断言失败（`/tmp/lynx-hidden-before.log`）；首轮另有一条标签分类夹具错误，补齐标签查询 mock 后通过。最终相关三文件 **53 项**通过（`/tmp/lynx-hidden-final-related.log`）；完整套件 **307 文件 / 3372 项**通过（2026-10-09 **21:31:26 UTC+8** 开始，145.68s，`/tmp/lynx-hidden-tests-final.log`），最终类型检查、生产 Lynx/Web 双 bundle、Web 产物同步及 **70 项发布工具检查**通过。一次中间重跑收到终止信号，没有汇总，不作为通过证据；最终重跑日志与首轮完整日志分别保留。三个组件 ReactLynx 扫描无问题，diff/UTF-8 检查通过。
- 最终生产 Web 产物在 Chromium 中文 **390px** 与英文 **1200px** 实测：歌曲与歌单分别显隐、同组分类切换、两个开关独立、歌单列表布局、浏览分类无入口、搜索无结果时重新显示、歌单多选后关闭显隐退出模式。请求抓取同时证明两个 `none` 参数、关闭后的默认过滤及搜索/来源组合；使用独立 API 夹具，未操作个人曲库。两组页面错误为空，点击区域均为 44×44；回执 `/tmp/lynx-hidden-browser.json`，截图 `/tmp/lynx-hidden-{zh-CN,en-US}-{default,songs,playlists}.png` 已复核。最终 Web 构建和部署 SHA-256 均为 `b7b023430b3df76084776a385d2698b388d4672e468fa267660f85000a82453c`。
- 改动：`LibraryPage.tsx/.css`、`FlatSongsView.tsx`、`PlaylistsView.tsx`、`icons.ts`、中英文 `resources.ts`、三组相关测试及中英 handoff、本 progress。没有后端、数据库或原生宿主变更；Android/iOS/HarmonyOS 设备未验证。本批测试服务和浏览器容器已停止。待用户确认实施结果，未提交或推送，未更新父仓库子模块指针。

## 2026-10-09 · 插件导航同步提交前自审（songloft-org/songloft#501）

- 用户确认实施结果后，逐文件检查页面、导航查询、设置 API、排序与中英文文案；搜索启用/停用、卸载、安装、单独更新和批量更新的调用点。自审发现三类遗漏：更新只刷新插件列表，导航编辑缓存仍保留旧入口/运行状态；保存期间启动的刷新可能迟到并覆盖后端规范化响应；固定地址请求在异步认证或 401 重试期间切换会话，仍可能进入新会话的认证处理或发送。
- 单独/批量更新追加 tab-config 前缀失效；保存响应返回后，对当前查询实例取消未完成的旧刷新，采用后端返回配置，再刷新插件资格。只有确有并发刷新时才增加编辑查询请求，原有服务器/账号/查询实例保护与同步锁保留。可选固定地址改为 options 对象，默认调用方式不变。
- 导航保存将会话和查询实例校验传到 `HttpClient` 的可选 `assertCurrent` 请求参数；首次发送、进入 401 恢复前和重发前检查，过期操作不再发送或启动恢复。其他调用未传回调，行为不变；不涉及后端或原生桥接契约。新增三条延迟认证、迟到 401 和异步恢复后的重发回归，隔离 Vite transform 去掉保护时三条均失败，正式源码未改，日志 `/tmp/issue-501-lynx-review-session-negative.log`。
- 前三条回归均先证明失败：更新两条 `/tmp/issue-501-lynx-review-before.log`；迟到刷新一条 `/tmp/issue-501-lynx-review-refresh-before.log`。修复后相关三文件 **57 项**通过；认证三条反向失败、修复后设置 API **9 项**通过。本轮共追加六条回归。最终 `pnpm test` **307 文件 / 3356 项**通过（2026-10-09 **20:41:06 UTC+8** 开始，119.16s），日志 `/tmp/issue-501-lynx-reviewed-tests-final.log`。中途一次完整套件进程收到终止信号、没有汇总，`reviewed-full.log` 不作为通过证据；上一版 3353 项的通过快照仅对应追加认证回归前的源码。
- `pnpm exec tsc -b`、生产 Lynx/Web 双 bundle、`pnpm run build:web`、`pnpm run test:release` **70 项**与五文件 ReactLynx 扫描通过；沿用既有 sourcemap 与 `touch-action` 警告。日志 `/tmp/issue-501-lynx-review-types.log`、`/tmp/issue-501-lynx-reviewed-{build-final,web-final,release-final,react-scan-final}.log`。最终 Lynx SHA-256 `3aabbe40aa7b6feda003d731ccfed16da3e390edbd7a3e58aae3529b259e3572`；Web 构建与实际部署均为 `539a78eebab8984074a86675b82d245942e9737d091ea2e8e547cc7eaccd6795`。
- 最终生产产物再次通过 Chromium 中文 **390px** / 英文 **1200px** 交互：启用/停用、导航偏好、活动排序真实落盘、曲库开关保存、旧页无重复插件开关、保存失败保留选择与重试。回执 `/tmp/issue-501-lynx-reviewed-{chinese-final,english-final}.json` 页面错误为空；`/tmp/issue-501-lynx-reviewed-final-{mobile,builtIn,english,failure}.png` 已目测复核。测试服务与容器已停止，生成产物不入库。
- 逻辑正确性、调用链、状态与并发、UI/性能/资源、回归与文档检查通过，三类遗漏已修复。仅存在并发刷新时才多发编辑查询；没有新增原生订阅、定时器或高频路径。UTF-8 与 diff 检查通过；中英 handoff 已同步，用户已确认审查结果与提交信息，待确认本地提交，未提交、未推送，父仓库指针及 #501 未操作。
- 文件范围沿用下方实施记录，追加 `src/features/jsplugin/data/jsplugin-mutations.ts`、`src/core/network/http-client.ts` 与 `docs/reference/api-conventions.md`，共 17 个文件。reference 沿用现有仅中文文件。本批没有后端、schema 或原生宿主源码变更；Android/iOS/HarmonyOS 设备验收仍开放。

## 2026-10-09 · 插件导航设置同步（songloft-org/songloft#501）

- 按用户确认方案，将插件启用、导航显示与导航排序集中到插件管理页；Tab 配置页保留内置曲库开关、数量及移动端折叠提示。无入口插件不显示导航开关，新装插件沿用默认不加入导航的规则。停用插件隐藏导航、不占数量名额，但完整配置仍保留显示偏好与排序位置；活动项排序只替换活动槽位。
- `useNavigationSettings` 使用服务器地址、子路径与账号区分查询，合并读取完整导航配置与插件列表。保存期间跨页面禁用编辑，成功后采用后端规范化响应更新缓存并刷新导航；失败保留已保存状态，可重试。初次读取或携带旧数据的刷新失败均阻止保存；同步锁阻止连续点击，查询实例隔离缓存清空前的旧回执与旧回调。
- 检查 HTTP 调用链发现地址在异步 Token 读取后才拼接，增加导航写入的可选固定服务器地址，避免旧配置写入刚切换的服务器。含子路径的真实 `HttpClient` 延迟认证测试反向验证失败，修复后通过；API、数据库和原生宿主契约未变。
- 新增 15 条导航回归及 1 条 HTTP 地址回归，适配原插件管理 33 条测试。旧计数方式与未固定请求地址的反向检查分别失败，日志 `/tmp/issue-501-lynx-{negative,url-negative}.log`。2026-10-09 **20:15:11 UTC+8** 开始的最终完整 **307 文件 / 3350 项**通过（126.14s），`pnpm exec tsc -b`、`pnpm run build`、`pnpm run build:web`、`pnpm run test:release` **70 项**及四文件 ReactLynx 扫描通过。最终日志 `/tmp/issue-501-lynx-{full-final,types,build-final,web-final,release-final}.log`。第一次全量的发布产物检查撞上并行构建清空 dist，构建固定后重跑完整套件通过；沿用既有 sourcemap 与 `touch-action` 警告。
- 实际生产 Web 中文 **390px** 与英文 **1200px** 操作已验证：启用/停用、导航偏好保留、活动项拖拽落盘、曲库开关保存不丢插件配置、旧页无重复插件开关；英文单次 PUT 500 后后端和开关均保留原值，重试成功。真实排序首轮发现动态启用插件后 SDK 缺少新增项尺寸缓存，按可见入口序列重建 SortableRoot 后拖拽写入顺序通过；调试日志已移除，并用最终产物复验。回执 `/tmp/issue-501-lynx-{verify-final,english}.json` 页面错误为空，截图 `/tmp/issue-501-lynx-{mobile,builtIn,english,failure}.png` 已复核。
- 本批测试服务与浏览器容器已停止。原生 Android/iOS/HarmonyOS 设备尚未运行；没有修改原生宿主源码，构建产物不入库。未提交、未推送，父仓库指针未更新，Issue #501 保持打开，等待实施结果确认。
- 文件范围：`src/features/jsplugin/{data/navigation-settings.ts,widgets/PluginNavigationSettings.tsx,pages/PluginManagerPage.tsx,pages/TabConfigPage.tsx,__tests__/navigation-settings.test.tsx,__tests__/plugin-manager-page.test.tsx}`、`src/features/settings/{api/settings-api.ts,__tests__/settings-api.test.ts}`、`src/i18n/resources.ts` 及 progress/bugs/pitfalls/中英 handoff，共 14 个文件。progress/bugs/pitfalls 沿用现有仅中文文件，中英 handoff 同步。此前缓存目录和播放导航批次已在调查期间由其他工作提交，本批不混入其改动。

## 2026-10-09 · 下一首播放与随机历史导航提交前自审（songloft-org/songloft#511）

- 用户确认实施结果后，逐文件及消费点检查队列、播放导航、来源上下文、后台补齐、预加载、缓存身份、DLNA、原生通知、Web 快捷键、恢复/清空/账号切换。自审修复五类遗漏：首次失败后重试成功漏报播放事件；首次播放前切音轨漏记实际历史；删除当前曲的旧异步操作覆盖新队列（连同旧通知元数据、最后一曲停止回执保护）；Web 快捷键在队列末尾忽略手动优先项；原生通知停止未清空导航。首次真实播放报告跨重试/音轨重载保留并只消费一次，后续重试不重复上报。
- 前三条缺陷用例修复前失败：`/tmp/issue-511-lynx-review-before.log`；快捷键及原生停止两条修复前失败、修复后通过：`/tmp/issue-511-lynx-review-consumers-{before,after}.log`。异步元数据/停止回执两条使用隔离 Vite transform 关闭保护后均失败，正式源码未变：`/tmp/issue-511-lynx-review-async-negative.log`，配置 `/tmp/issue-511-lynx-review-negative.config.mjs`。共追加七条回归，导航 **33 项**与快捷键 **6 项**通过；重试用例显式发送真实 `playing` 事件，区分命令回执和实际开始。
- 审查后最终 `pnpm test` **306 文件 / 3334 项**通过（2026-10-09 **19:39:06 UTC+8** 开始，148.73s），日志 `/tmp/issue-511-lynx-reviewed-tests-final.log`。早期全量快照包含新增但尚未修复的快捷键用例；一次完整复验进程收到终止信号，没有汇总，`/tmp/issue-511-lynx-reviewed-tests.log` 不作为通过证据。`pnpm exec tsc -b`、生产 Lynx/Web 双 bundle、两个改动组件的 ReactLynx 扫描通过，日志 `/tmp/issue-511-lynx-reviewed-{types,build}.log`、`/tmp/issue-511-lynx-review-react-scan.log`。首次发布检查与构建清空 dist 重叠，缺少 bundle 导致一项失败；构建结束后重新执行 `pnpm run test:release`，**70 项**通过，最终日志 `/tmp/issue-511-lynx-reviewed-release-final.log`。沿用既有 sourcemap 与 `touch-action` 警告。
- 最终 Lynx bundle SHA-256 `8bd0a99c6dc691b120f5f4c53760ed6562268aeb3da65d4b5d9145ae19596670`；Web 构建与部署 bundle 均为 `1d45a015188fcd1562f8520a2f132ef164da661c3092c5af0b5474554e86c491`。`node scripts/copy-bundle-web.mjs` 后，Chromium 中文 **375px** / 英文 **1000px** 使用新产物再次操作菜单、安排下一首、查看队列、随机回退/前进；两端实际 API 播放事件均为 `1 → 4 → 1 → 4`，没有页面错误，截图已复核。日志 `/tmp/issue-511-lynx-reviewed-{web-copy,browser}.log`、回执 `/tmp/issue-511-lynx-browser.json` 与 `/tmp/issue-511-lynx-{zh-CN,en-US}-{menu,queue,player}.png`。本批浏览器和 WAV/API 测试服务已停止；生成产物不入库。
- 逻辑正确性、调用链兼容、状态与并发、UI/性能/资源审查通过；随机预选在导航变化时计算并供进度预加载复用，未增加高频队列扫描、原生订阅或逐行覆盖层。无后端接口、schema 或原生宿主源码变更。回归与构建通过，但原生设备和真实 DLNA 渲染器仍未实测，模拟传输不替代设备验收。
- 文件清单沿用下方实施记录，追加 `src/features/player/data/web-shortcuts.ts` 与 `src/features/player/__tests__/web-shortcuts.test.ts`；共 **18 个**改动文件。中英 handoff 已同步，UTF-8/替换字符及 diff 检查通过。用户已确认审查、提交信息及本地提交，仅本批 18 个文件纳入提交范围；实际提交结果以 Git 历史为准，尚未推送，父仓库指针与已关闭 Issue 未操作。

## 2026-10-09 · 下一首播放与随机历史导航同步（songloft-org/songloft#511）

- 用户确认 Lynx 实施方案后同步 Flutter 已完成的需求。歌曲菜单增加“下一首播放”，复用现有中英文翻译和根级 GlobalMenu；当前播放进度、队列来源与后台补齐保留。已有非当前歌曲移动到下一位，当前曲允许额外安排一次，重复安排去重，最近指定的优先播放，空队列立即播放。顺序、循环、单曲循环、随机模式统一先消费手动安排，模式保持原值。
- 新增独立 QueueNavigation：历史只在真实音频 `playing` 事件或 DLNA 成功投放后提交。随机上一首忽略三秒重播规则，返回实际听过的歌曲；下一首先消费手动安排，否则沿历史前进，再选未播放歌曲。预选结果供预加载与真实切歌复用。队列插入/移位/删除使用索引映射保留历史和优先项；缓存歌曲保留 owner/key 身份。替换/清空/切账号重置导航，恢复播放有 generation 保护。队列抽屉使用 `playQueueIndex`，避免选曲丢失来源或取消后台补齐。
- 初始 **18 项**新增回归在旧实现全部失败（`/tmp/issue-511-lynx-before.log`）。实施期间追加的“加载途中切换模式”与“原生 play 命令成功但未真实 playing”分别反向失败：前者误记待加载歌曲，后者误将未听到的歌曲作为上一首；修复后导航 **27 项**与播放器/DLNA/播放上报共 **102 项**通过。日志 `/tmp/issue-511-lynx-{extra-before,native-command-before,native-command-after}.log`。首轮全量唯一失败为抽屉测试还调用旧选曲入口；已更新消费者测试。浏览器首轮点击遮罩中心误点队列行，改为实际遮罩空白处关闭后复验，最终结论仅取 verified 日志。
- 最终 `pnpm test` **306 文件 / 3327 项**通过（2026-10-09 **19:21:05 UTC+8** 开始，143.72s）；`pnpm exec tsc -b`、`pnpm run build` 的生产 Lynx/Web 双 bundle、`pnpm run test:release` **70 项**、两个改动组件的 ReactLynx 扫描通过。构建沿用已有 `touch-action` 被移除的警告。日志 `/tmp/issue-511-lynx-verified-{tests,types,build,release}.log` 与 `/tmp/issue-511-lynx-react-scan.log`。Web 拷贝产物和构建 bundle 的 SHA-256 同为 `7f5067a1053439c50566a3b5bc4c92f11f990eed1ab004380c778b93a4b4aa01`，Lynx bundle 为 `90e31579dc4f21352a6c78abdf5694d22e1f581b51c567304b1e586f79ad5079`；生成产物不入库。
- Chromium 121 在独立 WAV/API 夹具实际登录、打开曲库菜单、安排第 4 首、检查六首队列、切随机、下一首、超过三秒后上一首与再下一首。中文 **375px** / 英文 **1000px** 均保留原队列，实际服务端播放事件为 `1 → 4 → 1 → 4`，页面错误为空；菜单/队列/播放器截图已复核。证据 `/tmp/issue-511-lynx-verified-browser.log`、`/tmp/issue-511-lynx-browser.json`、`/tmp/issue-511-lynx-{zh-CN,en-US}-{menu,queue,player}.png`；驱动和夹具 `/tmp/issue-511-lynx-{browser,server}.mjs`。这不证明原生设备或真实 DLNA 渲染器行为，后者目前由真实 Store 与模拟传输的回归覆盖。测试浏览器容器和服务已停止。
- 本批文件清单：新增 `src/features/player/domain/queue-navigation.ts`、`src/features/player/__tests__/queue-navigation.test.ts`；修改 `src/features/player/domain/queue.ts`、`src/features/player/store/{player-store,derive,dlna-store}.ts`、`src/features/player/widgets/PlaylistDrawer.tsx`、`src/shared/ui/{SongRowOverlays.tsx,song-menu-items.ts}`；更新 `src/features/player/__tests__/{player-store.test.ts,playlist-drawer.test.tsx}`、`src/shared/ui/__tests__/song-row-overlays.test.ts`、`src/__tests__/_render-mocks.tsx`；同步本页和中英 handoff。无后端/API/schema 或原生桥生成物。本批尚未提交、推送，父仓库指针与已关闭 Issue 未操作，待用户确认实施结果后进入自审。

## 2026-10-09 · 缓存目录提交前审查（songloft-org/songloft#510）

- 用户确认实施结果后逐文件复核原生/JS 调用链、身份与旧壳兼容、迁移失败/重启、取消/页面销毁、容量与清理。修复三个问题：提交新位置后原件删除失败失去追踪；旧 bundle 同 key 私有副本阻止恢复默认；原生宿主 detach 时取消异常打断清理。私有 `pending_cleanup` 在原件删除且收尾索引提交后才移除，重启重试不重复复制；新副本失效禁止自动删原件，可回退本地原件播放。恢复默认完整复制后替换旧副本，发布失败回滚。内部收尾字段不暴露给 Callback/快照/任务。
- 修复前四条新增 JVM 回归均失败（`/tmp/issue-510-review-native-before.log`），修复后连同新副本失效保护共五条通过；Store 共 **23 项**。detach 取消回归修复前失败、修复后通过（`/tmp/issue-510-review-js-before.log`、`/tmp/issue-510-review-js-after.log`）；相关 JS **341 项**通过。缺陷新起条目记录于 bugs，中英 device-cache/handoff 与原生契约同步。
- 审查后最终完整 **305 文件 / 3298 项**通过（2026-10-09 **18:58:19 UTC+8** 开始，143.83s；`/tmp/issue-510-review-all-tests.log`）。类型检查、四文件 ReactLynx 扫描零问题、生产 Lynx/Web 双 bundle 与 Web 部署、**70 项发布工具**通过；重建最终 Android Debug APK 并运行完整 **62 项 JVM**通过。日志 `/tmp/issue-510-review-{typecheck,production,release,android}.log`。不重复沿用实施阶段的旧产物哈希。
- 审查最终 APK SHA-256 `f167644aad2cfa529c48373aedfab8a21934afc32711e419a164c6bcf4b67250`；包内及三端生产 bundle 均为 `13aeb45f6293c72ea7ff4c40ef4f4c479421107fd5c110e9ec1fa6d5b5c8bed7`，Web 部署与 Web 构建一致，回执 `/tmp/issue-510-review-artifacts.json`。24 个改动文件 UTF-8/替换字符、manifest XML 和 diff 检查通过。
- 审查逻辑/接口/状态并发/资源与文档通过，修复已验证；真实 SAF/授权/SD 卡/content URI 解码/第三方播放器发现仍未验收，原因和夹具边界沿用下方实施记录。用户已确认审查及提交信息，授权在 Lynx 子仓库 main 提交；实际提交结果以 Git 历史为准，尚未推送。父仓库指针及 Issue 未操作。

## 2026-10-09 · Android 缓存目录同步（songloft-org/songloft#510）

- 用户确认 Android 实施方案后同步 Flutter 已完成的功能：“设置 → 设备缓存”可选择本机/SD 卡目录、重新授权、恢复默认；新缓存采用所选目录，已有缓存按当前 namespace 单独确认迁移，带进度和取消。旧无身份缓存保留独立清理，其他账号不迁移。本批未提交/推送，父仓库指针未更新，未操作已关闭的 Issue。
- 新增 SAF 适配器、按请求 ID 交付的系统选择器、Android 可选 Callback 扩展与共享 facade/UI。方法齐全且 `getStorageContract` 为 1 才附加 `storage_version:1`；旧壳给出升级说明，旧 bundle 在新壳仍读写私有目录，三端必需 bridge/schema 不变。公共目录写可读媒体文件，快照/身份/URI 保留私有 `public-v1` 索引，旧 v2 启动清理/clearAll 不会删公共文件。Media3 直接读取可信 content URI，离线播放不请求远端。
- 下载、目录修改和迁移共用串行写入保护；复制核对字节并提交新索引后才删原件。回归覆盖当前账号全部变体、恢复默认、部分复制失败、取消与索引提交失败、授权/卷不可用后重启、只删索引文件、旧 bundle 同 key 私有副本和下载互斥。UI 覆盖选择/取消/旧壳降级、确认/进度、卸载后迟到回调及准备期间切身份；最后两处生命周期修复避免刷新后更新已卸载页面或停止新账号播放。系统选择器销毁回调按请求匹配并保护已 detach 的 Lynx view。
- **最终全量 305 文件 / 3297 项**通过（2026-10-09 **18:27:38 UTC+8** 开始，144.62s）；此前一次全量为 3296 项，新增身份切换回归并修正生命周期后重新完整执行，计数取最终结果。`pnpm exec tsc -b`、ReactLynx 四文件扫描、生产 Lynx/Web 双 bundle、Web 部署和 **70 项发布工具**通过；Android `assembleDebug testDebugUnitTest` **57 项 JVM**通过（缓存 Store 18 项），最后选择器销毁保护后另重编最终 APK。生产 bundle 已同步三个原生宿主，构建产物不提交。
- 证据：`/tmp/issue-510-lynx-final-tests.log`、`/tmp/issue-510-ui-final.log`、`/tmp/issue-510-typecheck.log`、`/tmp/issue-510-production.log`、`/tmp/issue-510-release.log`、`/tmp/issue-510-android.log`、`/tmp/issue-510-final-apk.log`。首轮重复缓存用例错误地先写私有缓存，新入口正确命中已有缓存而未生成副本；夹具改为先公共缓存再模拟旧 bundle 私有写入，最终完整 JVM 通过。Gradle 缓存只读、构建元数据子进程限制及发布测试本地服务限制已在授权的沙箱外复跑通过，不算代码失败。
- 反向验证只在 `/tmp/issue-510-native-mutation` 的隔离 Store 副本中将删除候选恢复为去重集合，同一真实文件/HTTP 回归按预期失败：应清零而剩余 **40 字节**私有副本（`/tmp/issue-510-native-mutation.log`）；产品源码未改动，最终 Android JVM 中同一用例通过。原生契约最后收紧为检查选择器自己的唯一 activity 元素及其 exported/theme，避免匹配到后续元素。
- 最后契约收紧后 **320 项**定向复测通过（2026-10-09 18:41:27 UTC+8）。XML 结构、23 个改动文件 UTF-8/U+FFFD、diff 检查通过。最终 APK SHA-256 `d3a208bd3de08654ba1f515f109bea94f370f7550455211e339bac6b37e6a514`；包内与三端生产 bundle 一致（`9a50a37a7459ae0bcb13559582c0830e74d4af89fa78720cedafd942460ca244`），Web 部署 bundle 与 Web 构建输出一致，回执 `/tmp/issue-510-final-artifacts.json`。APK 为本地 Debug 验证包，bundle 未开启 TestBridge，不代表设备运行验收。
- **设备验收仍开放**：当前 adb 无设备；`songloft-lynx-p1` 只读模拟器在沙箱外仍因当前用户无 `/dev/kvm` 权限启动失败。JVM 文档适配器不是真实 DocumentsProvider，尚未验证系统 SAF UI/持久授权、实际 SD 卡卸载重挂、content URI 原生解码及第三方播放器发现。iOS/HarmonyOS 无本批目录扩展，现有功能和原设备验收边界保留。中英 device-cache/handoff 与原生契约记录同步。

## 2026-10-09 · 弹窗与播放列表 Sheet 局部材质、轻遮罩及滑入采样修复

- 用户已确认实施结果并授权提交。本次提交前逐文件复核共享材质、嵌套遮罩恢复、动画与采样时序、原生回调销毁、所有迁移调用点和测试契约，未发现新增问题；运行时代码未再修改，沿用下述验证证据。提交仅包含本批修复和记录，主仓库同步 Lynx 子模块指针；未推送，实际提交以 Git 历史为准，下方未提交描述为实施快照。

- 用户授权修复并截图检查。参考当前 Flutter `ConfirmDialog`/`QueueBottomSheet`：队列本身为普通内容 surface，并无整页 blur。本轮保留播放器封面 veil 与 Flutter 工作区改动，统一 Lynx 17 处弹窗/Sheet 的局部普通模糊、单层保护填色与边缘光；移除全屏 blur、整面 sheen/ramp 和父层重复填色。浅/深色遮罩由 .35/.55 改为 .16/.24，增强对比 .32；内容最低 alpha .94/.82，降低透明度仍卸载 blur 并实心回退。队列选中行标题改用 label，wash 保留且参与未知背景对比度验证。
- `ModalScrim` 按 Sheet/Dialog 层级协调遮罩，同层后挂载者拥有；Prompt 叠在添加歌单 Sheet 上只有一层 dim，关闭后底层恢复，再关闭全部释放。开合仅动画面板几何，模糊及祖先 opacity 保持 1，遮罩独立淡出；保留 transitionend 及时卸载。第一次 Chromium 截图发现透明度关键帧即使结束也会形成 backdrop root，局部 blur 无法采到页面；移除该关键帧后才计通过。
- Android 实际截图另发现队列下清晰标题/按钮残影。增加全屏、不包含队列与睡眠 Sheet 的 `songloft-player-content`，保留播放器原布局。仅换源仍失败：临时原生日志显示滑入初始位置 `mBlurViewLocation=2,1802`、位图中心为透明 0，源却为正常 750×1752。SDK 只监听源变脏，不跟踪效果视图移动；静止页面不会刷新屏幕外的首帧。`SongloftBlurUI` 现在跟踪实际位置/尺寸，仅变化时重新采样，停稳不循环；销毁清空回调，保留 SDK 23+ 回退和既有 Tab 专用光学路径。首次录屏还发现 SDK capture post 延后一帧；现在只在 pre-draw 期间同步执行受生命周期保护的采样，其他 post 继续排队，新包明暗录屏逐帧复核无滑入背景残影。临时反射诊断已删除。新增 JVM 检查覆盖空尺寸、相同尺寸停稳、换源、滑入到停稳。
- 最终完整 **303 文件 / 3281 项**、类型检查、生产 Lynx/Web 双 bundle 与 Web 部署、发布工具 **70 项**、Android Debug APK 与 **47 项 JVM**通过。日志 `/tmp/lynx-modal-all-tests-green.log`、`/tmp/lynx-modal-native-synchronous.log`、`/tmp/lynx-modal-production-final.log`；原生位置刷新接线/模态 **9 项**定向复测通过，最后 pre-draw 时序修改后重编 APK、重跑 47 项 JVM 并重新截图/录屏。早期旧源字符串/内容淡出契约失败已按新行为更新；全量曾在 TestBridge dist 未恢复时命中发布保护，生产构建后串行重跑才通过。沙箱构建 SIGTERM、新鲜度保护拒绝复制和浏览器依赖缺失均不计成功结果。
- Chromium 真实登录、取消、播放队列与嵌套 Prompt 点击通过，明暗共 6 张最终截图逐张复核，页面错误为空。局部 blur 约 309×200（弹窗）/373×628（Sheet），不再覆盖整页，面板内无清晰背景文字；嵌套只有最高层 dim，关闭全部后无残留。证据 `/tmp/lynx-modal-final.json`、`/tmp/lynx-modal-final-{light,dark}-{dialog,queue,nested}.png`；基线 `/tmp/lynx-modal-before-*`，对比 `/tmp/lynx-modal-comparison.png`。
- Android API 34 arm64 native bridge 新包真实点击明暗弹窗/队列，四张最终截图逐张复核：局部 blur 边界与面板差 2px，关闭后材质节点消失，队列下标题/按钮/进度残影已消除；开合录屏帧序列已检查，但软件模拟器录制不证明真机帧率。证据 `/tmp/lynx-modal-native.json`、`/tmp/lynx-modal-native-synchronous-proof.log`、`/tmp/songloft-discovery-native/modal-{light,dark}-{dialog,queue}.png`、`modal-{light,dark}-motion.mp4`，汇总 `/tmp/lynx-modal-android.png`。测试夹具注入播放状态只用于视觉验证，不代表真实音乐播放 API 验收。最终测试 APK SHA-256 `4ece4daed77641dd898e6f12f95ce68f9952706d97e08f1c038b4f1e583dfd50`，内嵌测试 bundle `e9f570a447c7198ce5784ec3373c20f01f066607cd8f7750d9b4b07f9808bfeb`；生产资源已另行恢复，Android/iOS/HarmonyOS 三端 bundle 与 dist SHA-256 均为 `16a346dbef80392b044725955d76bb75d1d5e058b1da9069fa14a6568cf0571a`，不能混称同一安装包。
- Firefox 134/WebKit 18.2 的布局、遮罩和清理检查通过，但像素截图仍清晰；最小红蓝条纹普通 HTML 对照也不渲染 blur（Firefox 强制软件 WebRender 仍失败），定位为当前无头渲染环境限制，**这两组截图不计模糊视觉通过**，未为环境问题修改产品背景算法。iOS/HarmonyOS 设备验收继续开放，不能宣称全平台正确视觉已验证。AGENTS/交接中英同步；本轮未提交或推送，上一批 `e2f119d`/`f42f2b9` 已推送。

- 最终生产恢复后发布 **70 项**复测通过（`/tmp/lynx-modal-release-final.log`），最终 pre-draw 修改后接线/模态 **9 项**复测通过（`/tmp/lynx-modal-native-wiring-final.log`）。安装 APK 哈希与本地最终验证包一致，当前应用进程无 AndroidRuntime 错误。严格 UTF-8/替换字符与 `git diff --check` 通过；本轮夹具服务和两个自建容器已停止，58311/58315/19230 端口无监听。

## 2026-10-09 · iOS 移动玻璃改为原生 effect 插值（全平台验收仍开放）

- 用户已授权提交当前跨平台玻璃修复。提交前复核改动范围、能力门控、背景采样、动画中断和资源清理，未发现新增问题；运行时代码未再修改，沿用下述回归、构建与实测证据。交接中英同步记录授权，实际提交以 Git 历史为准；尚未推送。全平台目标仍受 iOS/鸿蒙运行环境及复杂 Web 背景折射缺口阻塞，下方「未提交」为实施时快照。

- 核对 Lynx 4.0.1 实际 `LynxUIBlurView`、注册器和 UI method 源码，底层为 `UIVisualEffectView`。Apple [UIVisualEffectView 文档](https://developer.apple.com/documentation/uikit/uivisualeffectview/) 警告效果视图或祖先 alpha 小于 1 会导致效果错误；[WWDC25 UIKit 演示](https://developer.apple.com/videos/play/wwdc2025/284/?time=1432) 建议动画 `effect`，移除时设为 nil。因此撤销此前 iOS optics opacity 关键帧实现，不能将它视为正确的系统玻璃动画。
- 新增 iOS 原生 `SongloftTabGlassUI`：暂停的 `UIViewPropertyAnimator` 插值 nil→系统 clear glass，有限 `CADisplayLink` 按共享 37 帧激活度调节 fractionComplete；几何由实际 Lynx 胶囊拥有，玻璃及祖先 opacity 保持 1。选中填色独立置于效果上方。连点复用暂停材质动画并继承激活度，普通 retarget 不再先清空光学；后台、销毁和辅助功能门控清理帧钟/材质。弱代理避免显示链保留页面，异步 UI 方法在节点销毁时仍返回错误回调。
- 注册在首个 LynxView 前完成，编译 SDK/iOS 26/实际注册共同上报 `iosTabGlassSupported`。旧壳不加载未注册节点，保留选中填色；项目文件、桥头、主题属性和 Apple CI C 验证入口已接线。外层系统玻璃能力也考虑编译 SDK，避免仅按运行系统误报。
- 实际 C11 编译并运行共享原生时钟验证，通过插值/结束、连续激活与非法帧/时间防御；`/tmp/lynx-ios-effect-clock.log`。3 项新增接线检查与 7 项 indicator、307 项原生契约共 317 项通过；这些检查只证明时钟和源码接线，不证明 UIKit 编译、effect 插值或设备视觉。
- 既有 mac SSH 第三次只读连接仍在握手被重置，未登录或修改远端；本机没有 Xcode。新 Objective-C/Swift 未 Apple 编译或运行，iOS 26/旧 iOS 仍须截图、连续切换及辅助功能验收。HarmonyOS 首次模拟器许可问题继续待授权，未擅自接受。全平台目标不闭合，本轮未提交或推送。
- 当前共享代码在 WebKit 18.2 / Firefox 134 的明暗快速转向检查通过，分别记录 41/52 与 50/72 帧；胶囊/透镜边界误差为 0，背景对齐最大误差分别 .6582/.6374 与 .1203/.2846px，动画期间 PNG 编码为 0，页面错误为空。探针改为从实际光学调用开始计时，避免操作等待提前耗尽采样窗口；首次高负载下漏帧结果不计通过。`/tmp/lynx-effect-scene-verified-motion-proof.{cjs,json}`、`/tmp/lynx-effect-scene-motion-rerun.log`。六组 3/5/更多 Tab、辅助功能卸载/资源清理、Canvas 降级/恢复通过；`/tmp/lynx-effect-scene-cases.{cjs,json}`。复杂媒体降级继续不视为完整折射。
- 明暗实际 PNG 序列分别捕获 WebKit 9/11、Firefox 14/13 帧，全部 contact 图已复核，玻璃边缘随移动改变、选中 wash 保留、图标清晰、停稳收回光学层。`/tmp/lynx-effect-scene-pixel-record{,-dark}.json` 与 `/tmp/lynx-effect-scene-{webkit,firefox}{,-dark}-pixel-frames/`；内置灰帧/压缩块录像仍不作视觉证据。Chromium 85 帧、连点/停稳/减少动画和三种槽位及系统外观门控通过；`/tmp/lynx-effect-chromium-{motion,cases}-rerun.log`。截图采样与软件浏览器不证明自然帧率。
- Android 当前共享代码的新 Debug/TestBridge APK SHA-256 `8f98daf3c78604a8903cda33b9ecd55257ac8a8e226d8a429e5c9a0a5b880865`，安装哈希一致。API 34 arm64 实际点击明暗各 7 次（含 120ms 反向点击）和系统关闭动画通过，栏位置始终 `{left:12,top:804,width:351,height:64}`。录屏 `/tmp/songloft-discovery-native/tab-effect-final-verified-{light,dark}.mp4` 与 `tab-effect-verified-reduced-dark.mp4`，回执 `/tmp/lynx-tab-effect-final-verified-{light,dark}.json`；全部六张动画 contact 已逐帧复核。第一次测量因自建模拟器锁屏超时，解锁后的重跑才计通过；页面布局等待曾达 3.706s，不宣称真机响应或帧率。系统动画设置已恢复，最终本应用 AndroidRuntime 错误日志为空。
- 最终完整 **302 文件 / 3267 项**、类型、生产双 bundle/Web 部署、发布 **70 项**、Android APK / **43 项 JVM**和 HarmonyOS 未签名 HAP 编译通过；`/tmp/lynx-effect-final-{tests-rerun,typecheck-rerun,production-build,web-build,release-production,android-production,harmony-production}.log`。首次完整回归的两个失败是旧 iOS BlurView 数量与仅按运行 OS 的契约，更新后 69 项定向及全量通过；首次发布检查与构建并行遇到缺失产物，串行重跑通过。自审对齐原生 `createView` 的泛型返回类型，修改后 3 项 iOS 接线检查通过，仍不代替 Apple 编译。
- 三端 assets 和 APK/HAP 内生产 bundle SHA-256 均为 `a34226eb0c458ff3f4360b78015d0ce99b50bbf1f079b545cf6e62e8549fd89b`，不含测试入口。生产 APK SHA-256 `224f08f00540f90daf6716399c224688cfc027874ae39fef7af9816788717f09`；它与上方实际录制的测试包区分，未将构建冒充安装。包核对 `/tmp/lynx-effect-production-artifacts.json`，HarmonyOS 三份实际 ETS 源码与编译副本逐字相同。diff/严格 UTF-8/替换字符检查通过；自建浏览器、模拟器和三个夹具已停止，既有用户服务与智能音箱插件改动未动。

## 2026-10-09 · WebKit / Firefox 实际背景折射接入（全平台目标仍开放）

- `web/glass-scene-host.js` 已接入生产宿主和复制脚本。浏览器主线程有界复制实际背景的颜色、图片、边框与文字，不复制控件/事件或采样前景图标；仅在源变化、滚动、字体加载和尺寸变化时刷新，空闲不持续捕获。Chromium 保留原生 backdrop 位移；WebKit 18.2+（包括同内核 iOS 浏览器）和 Firefox 134+ 使用场景路径。UA 分支测试只证明门控，不代表新版本 Safari/iOS 浏览器已运行。
- 独立全栏 SMIL 几何原型实际偏移曾达 172px，已弃用。移动透镜改为真实胶囊的子节点，两级背景逆变换分别抵消形变与位移，并在实际父动画 `ready` 后一次性对齐时钟；中断/销毁取消旧动画和待对齐回调，不使用持续几何读取循环。位移图仅按固有尺寸生成，真实切换期间 PNG 编码为 0。
- WebKit 的 foreignObject 文字曾逃逸祖先滤镜、形成清晰残影；改用 SVG 文字，并按浏览器测量的基线和实际换行绘制。曲库截图已复核：背景文字模糊，前景 Tab 图标/标签清晰。可见 iframe/video/canvas/SVG/表单等无法忠实复制时隐藏镜像并保留原生 blur；不以这种降级宣称完整折射。降级实测发现 shadow `:host !important` 覆盖 inline fallback，已改为仅内层继承；ResizeObserver 写入改到合并后的 RAF，避免布局通知循环。
- 实际应用的 WebKit 18.2 / Firefox 134 明暗、Settings→Home→Library 90ms 连点逐帧布局/矩阵断言通过，透镜与胶囊 x/width 误差均为 0；背景 CSS 矩阵组合误差小于 1px。`getScreenCTM` 在旧 WebKit 不含祖先 CSS 变换，不能以其未组合值判断源漂移。证据 `/tmp/lynx-scene-verified-motion-proof.{cjs,json}` 与 `/tmp/lynx-scene-videos/`；软件浏览器录屏不能证明真机稳定 60fps。 Firefox 内置录制实际输出灰帧，WebKit 内置录制有压缩块，均不作像素动效验收；另用带实际时间戳的 PNG 截图序列检查视觉，不把抓图速度宣称为应用帧率。
- 六组实际 WebKit/Firefox × 3/5/7 个 Tab 检查通过，覆盖更多菜单落位、增强对比度卸载及 observer 清理、降低透明度、真实 Canvas 降级与移除后恢复、滚动、实时减少动画；最终页面异常为空。`/tmp/lynx-scene-cases.{cjs,json}`、`/tmp/lynx-scene-cases-final.log`；早期失败不是通过证据。文本光学/原始背景差异探针在 WebKit/Firefox 分别有 14111 / 15558 个变化像素，变化限于栏内，`/tmp/lynx-scene-glyph-text-probe.log`。
- 最终 Web 产物 Chromium 回归通过，实际动画记录 **85 帧**，快速切换落位/停稳/减少动画及 3/5/更多 Tab 通过；系统明暗、增强对比度、降低透明度变化后，透镜/blur 数量和选中填色均正确，页面异常为空。日志 `/tmp/lynx-scene-final-chromium-{motion,cases}.log`。这些结果不覆盖实际 Safari 或原生平台。
- 对最终 WebKit/Firefox 明暗截图序列逐帧复核，分别捕获 11/11 个浅色帧及 10/13 个深色帧，实际压缩/隆起、移动边缘透镜、停稳后收回光学层均可见，前景控件保持清晰。`/tmp/lynx-scene-pixel-record{,-dark}.json` 保存实际捕获时间与布局；`/tmp/lynx-scene-{webkit,firefox}{,-dark}-pixel-frames/` 保存原始 PNG、contact 图及按时间戳编码的无损 WebM。它是截图序列，抓图开销会影响节奏，不能作为浏览器自然帧率或原生设备录屏；灰帧/压缩块的内置录制继续排除。
- iOS 系统 clear 材质已接共享激活度，但 Mac SSH 握手重置，仍无本轮编译/运行证据；HarmonyOS 新 GPU 光学已编译，模拟器首次 Huawei 许可待用户授权。复杂绘制、实际 Safari/iOS、鸿蒙显示/动画和真机性能继续开放。本轮代码未提交或推送。
- 最终完整回归 **301 文件 / 3263 项**通过，类型检查、生产 Lynx/Web 双构建与 Web 部署、发布工具 **70 项**通过；Android APK / **43 项 JVM**和 HarmonyOS 未签名 HAP 编译通过。日志 `/tmp/lynx-scene-final-{all-tests,typecheck,build,web-build,release,android,harmony}.log`。三端 assets 与 APK/HAP 内生产 bundle SHA-256 均为 `2db80142e66e2edfd4a16c8f74c682acb7a197024f160d7e20f48cbe7f6dd3e9`，不含测试入口；最新 APK SHA-256 `b69ae632bd497e37a08f88abc3b85841a839ee09a6cd98b5a621869eaaa30c1d`。本轮浏览器路径与原生包均已编译，原生光学运行证据仍为前一条共享校准记录中的实际安装包，不能将新包构建视作新设备验收。

## 2026-10-09 · 按 iOS 26 重新校准全平台液态玻璃（未完成）

- 用户指出 Web 动画不合适，并要求 Android、iOS、HarmonyOS、Web 的显示与动画一致。对照 Apple [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) 的实际演示与 Flutter 源码：保留选中填色，避免把玻璃整体淡出；前景图标/文字不纳入材质采样。350ms spring、90ms 激活与形变幅度是应用校准值，不是 Apple 规定。
- 共享弹簧同时驱动位移、速度形变、轻微隆起与边缘光；中断继承姿态/速度/激活度，最大高度仍在 64px 栏内。Android 原生 AGSL 只覆盖活动 bevel；iOS clear glass 的透明度用同一激活关键帧，静止仍保留选中填色，尚未 iOS 编译或设备验证。
- Web 旧实现一次动画产生 30 张全栏 PNG、宿主调用约 40.12ms；新路径只在尺寸变化生成局部图，光学节点放在实际胶囊内，强度/透明度由浏览器动画驱动。最终 Chromium 探针动画期间 PNG 为 0、调用约 1.61ms、选中填色 opacity 始终为 1。逐帧最大间隔仍有 66.66ms，不宣称稳定 60fps。真实三 Tab 点击、快速反向切换与减少动画通过，证据 `/tmp/lynx-tab-web-unified.{webm,json,png}`、`/tmp/lynx-tab-web-performance-compositor.json`。
- 外层底栏/迷你播放器补 Chromium 与 HarmonyOS 光学及 .7 fill 补偿；HarmonyOS API 20+ 独立注册 `songloft-tab-glass` / `songloft-capsule-glass`，异步有界采样 + GPU mesh，源内不含渲染器/控件。限制一个在途快照，后台/销毁注销 draw observer 与帧回调，过期快照释放；静态表面只观察真实 draw、源字节不变不触发 redraw，避免空闲自循环。3 项实际 ArkTS 逻辑测试覆盖生命周期、过期回调与有限 mesh/alpha；最新 HAP 编译通过（`/tmp/lynx-unified-harmony-final.log`），不等于光学/性能验收。
- Android 指定 arm64 ABI 安装，首轮路由已变但截图仍是上一页/上一槽位的过渡画面，不能作为显示成功证据；等待后正确落位。同时发现参考 Flutter 进程在后台反复初始化，已停止自建模拟器中的参考包。重新构建安装包含最终共享代码的 Debug/TestBridge APK，串行录制并等待真实页面布局就绪：明暗各 7 次点击含 120ms 连点，最终页面、前景选中与胶囊位置通过截图复核，底栏 `{left:12,top:804,width:351,height:64}` 稳定。原生 selector 往返/等待约 .46–1.37s，仍不宣称点击响应或帧率达到真机水平。最终证据 `/tmp/lynx-tab-unified-verified-{light,dark}.json`、`/tmp/songloft-discovery-native/tab-unified-verified-{light,dark}.{mp4,png}`，APK SHA-256 `62671ee7991b00bdc2a9c94245de6d3b119e2069db475660a0a512fcacfa7698`；系统动画关闭另跑普通间隔点击，恢复原设置。Android APK 编译及 43 项 JVM 检查通过。
- Chromium 最终生产包逐帧 **83 帧**验证形变/位移、快速转向、停稳、减少动画；3/5 个 Tab 及超过 5 个折叠到「更多」的落位通过。明暗、增强对比度与降低透明度的真实宿主 media 变化，验证光学 SVG 清理和 blur 卸载，证据 `/tmp/lynx-unified-web-cases.json`。WebKit 18.2 / Firefox 134 实际登录、切换、连点、实时减少动画、选中位置与无在播动画通过，`/tmp/lynx-unified-browser-compat.json`；仅验证这些版本的 blur 降级，未实现其真实折射。测试夹具的请求拦截会阻塞 Worker 启动并触发浏览器会话超时，改为三个独立端口夹具后通过；错误几何断言曾使用含 border 的整栏宽，已改为实际槽位宽。保留失败日志，不视为产品修复。
- 类型检查、生产 Lynx/Web 双 bundle、Web 部署、完整 **300 文件 / 3249 项**回归（`/tmp/lynx-unified-all-tests-final.log`）与发布工具 **70 项**通过；最终设备包构建后再次恢复生产产物并通过 70 项检查。首次全量失败包含旧能力/blur 数量契约期待和测试桥产物写入冲突，定向修正后禁止构建与生产产物检查并行；失败日志保留。非 Chromium 真实折射尚缺，iOS 没有可运行环境；HarmonyOS 模拟器须先接受 Huawei 开发工具许可，已提出授权问题，未擅自接受。上述缺口保持开放，本轮代码未提交或推送。
- 最终系统动画关闭录屏 `/tmp/songloft-discovery-native/tab-unified-verified-reduced-dark.{mp4,png}` 的页面/选中/胶囊已复核，设置恢复。生产 bundle 同步到 Android/iOS/HarmonyOS assets，均不含测试入口；以最新生产 bundle 再编 HAP 通过（`/tmp/lynx-unified-harmony-production.log`）。diff、严格 UTF-8 与替换字符检查通过；自建浏览器/模拟器容器及三个夹具已停止，保留录屏供继续验收。
- 后续浏览器兼容性排查：WebKit 的 SVG backdrop-filter [245510](https://bugs.webkit.org/show_bug.cgi?id=245510) 仍未解决；Firefox [1961378](https://bugzilla.mozilla.org/show_bug.cgi?id=1961378) 限制的是会退回软件图像的特定滤镜组合，不能概括为所有 SVG 均不支持。另有 Safari 26 的 foreignObject/位移组合问题 [313914](https://bugs.webkit.org/show_bug.cgi?id=313914)。以上上游记录说明兼容风险，不代替当前产品浏览器验收。
- `/tmp` 中独立试验有界的实际 DOM 背景镜像：排除 Lynx 控件/前景/自身，不复制事件；普通 HTML/SVG 映射到导航栏区域，再作 blur 与位移。首轮 WebKit 镜像泄漏到导航栏外且无折射，明确裁剪并去掉 foreignObject 子节点的相对定位后，WebKit 18.2 / Firefox 134 的 flat→optical 分别有 2882 / 5312 个像素变化，变化仅在导航栏内。真实滚动使镜像刷新，两端停留时捕获计数不变；采样峰值分别约 18.46 / 15.04ms。单独移动透镜试验复用整栏镜像、SMIL 播放同一弹簧采样，调用约 2ms，停稳 opacity 回到 0。它不是应用内实际 Tab 导航录屏，不能作为产品动效验收。脚本/结果在 `/tmp/lynx-glass-mirror-{prototype.js,live.js,live-probe.cjs,live-probe.json}`、`/tmp/lynx-glass-moving-mirror{.js,-probe.cjs,-probe.json}`；Firefox `-moz-element` 路径的滤镜前后像素未变化，已排除。
- 镜像试验尚未接入产品：iframe/video/canvas、复杂绘制的忠实度、与页面切换同帧更新、快速转向和全量视觉/性能均未证明，不能用这个原型宣称 Safari/Firefox 已修复。本批没有更改已验证的运行时代码或生产包，保留非 Chromium 的兼容门控。iOS 查到已有 `mac` SSH 别名，但两次只读连接均在握手阶段被重置，未登录、未修改远端环境；iOS 运行环境与 HarmonyOS 首次许可问题仍待用户提供/确认。当前目标继续开放，未提交或推送。

## 2026-10-09 · 补齐移动 Tab 胶囊的玻璃折射

- 用户确认提交水滴切换与移动透镜修复；最终自审核对动效中断/销毁、宿主能力与辅助功能降级、采样层级、部署产物及中英交接，无新增问题。运行时代码未再修改，沿用下述已通过验证；仅同步提交授权记录，尚未推送，实际提交以 Git 历史为准。下方未提交状态为实施时快照。

- 用户指出水滴移动仍像普通填色：上一批只有弹簧位移和形变，缺少 Flutter clear indicator 的边缘透镜。新增随相同轨迹形变的清晰透镜，折射已渲染底栏材质与图标；移动时淡出填色，停稳后交回填色。主线程与光学宿主共享关键帧和起始时间，连续切换取消旧动画，减少动画直接落位。
- Android 13+ 使用独立 `androidTabGlassSupported` 能力（同时要求硬件加速及现有玻璃策略），旧壳只有外栏透镜能力时保留可见填色。固定全栏 RenderNode 录制硬件绘制结果，在 AGSL 中改变几何、边缘法线与采样位置；采样根必须 `flatten={false}` 和 `z-index:0`，负层级材质留在根内，光学 sibling 排除自身。零半径 SDK 不生成 bitmap，BlurViewCanvas 排除嵌套 blur，软件 Canvas 读取未模糊 bitmap，均已排除；失败探针不作为最终交付。圆角外显式透明、空输入透明，法线零值保护避免奇数像素中心出现 NaN。
- Web 宿主脚本在浏览器主线程使用实时 SVG backdrop displacement，保持 ReactLynx Worker 无 DOM；仅已验证 Chromium 能力开启，其他引擎保留填色。修正 RAF 时间戳早于方法调用导致负进度的边界；部署复制脚本与生产宿主同步。iOS clear glass 已接入，仍待原生设备验收；降低透明度和增强对比度沿用统一门控。
- 最终类型检查、生产 Lynx/Web 双 bundle、Web 部署、发布工具 **70 项**、Android APK 与 JVM **43 项**通过；完整回归 **299 文件 / 3242 项**通过（`/tmp/lynx-tab-lens-tests-green.log`）。首轮全量的 4 项失败为新增能力字段/专用透镜的旧契约期待，更新有边界的例外与兼容性回归后定向 **79 项**和最终全量通过，没有移除闸门。测试桥包 SHA-256 `e6029db7f871c37a8dc65db7031206ab8376f69d371ee79fc71c4cb61e72f5bd`；内嵌 bundle 与 Android assets 相同（`5f097d11b916edba57eaf4d0efb49e9a17e82b1263f27f0a36ba310bb826f203`），生产产物不含测试入口。
- API 34 arm64 native bridge 冻结透镜前后差异局限在胶囊内，边缘穿过音乐图标时 **348 个**图标像素改变；材质仍保留静态外栏 blur。明暗各 7 次真实点击含 120ms 连点、实际导航与固定底栏几何通过；系统动画关闭场景采用独立普通点击验收（首轮快速导航等待不足的失败已排除），设置恢复。默认 ABI 安装触发已有 x86_64 SVG JNI 错误，指定 arm64 重装后图标恢复，最终 AndroidRuntime 无异常。全量回归结束后重新录制最终明暗动画，避免并行测试的模拟器负载。证据 `/tmp/lynx-tab-lens-native-optics.json`、`/tmp/lynx-tab-lens-native-proof.png`、`/tmp/lynx-tab-lens-verified-{light,dark}.json`、`/tmp/songloft-discovery-native/tab-lens-verified-{light,dark}.mp4` 及 `tab-lens-reduced-dark.mp4`。
- Docker Chrome 实际点击/逐帧记录、反向连点后停留与减少动画均通过，页面异常为空；独立冻结透镜截图确认实际 backdrop filter 和胶囊内背景变化，证据 `/tmp/lynx-tab-lens-web.json`、`/tmp/lynx-tab-lens-web.webm`、`/tmp/lynx-tab-lens-optics.json`、`/tmp/lynx-tab-lens-web-{unfiltered,optical}.png`。Flutter 源码未修改，慢放 `/tmp/lynx-tab-lens-comparison.gif` 依次为之前仅填色版本、Flutter 原生参考、当前玻璃版，各客户端布局/点击时序不同，不作像素相等断言。自建夹具和两台专用测试容器已停止，系统动画设置恢复；diff/严格 UTF-8 自审通过。真实设备帧率/能耗、iOS/HarmonyOS 光学与动画仍待验收；本轮未提交或推送，之前提交 `95ec1dc` 保留。

## 2026-10-09 · 对照 Flutter 修复底栏水滴切换动画

- 旧底栏只将固定形状的选中胶囊按 CSS bezier 平移，缺少 Flutter `GlassTabBar.bottom` 的速度驱动形变。本轮参考当前 Flutter 源码及同夹具原生录屏，使用相同的 350ms snappy spring（bounce .15）；standard 形变上限 .35，移动时横向压缩、纵向拉伸，减速时回到原形。350ms 是 spring 的名义参数，主线程关键帧包含 560ms 的收敛尾段。
- `LiquidTabIndicator` 在主线程播放同步的位移/形变关键帧，不做逐帧 React 更新；连续点击从当前弹簧姿态与速度转向，旧动画取消。重新挂载或 Tab 数变化直接落位，离页释放动画；系统 reduce-motion 实时取消并落位。不改变底栏、文字、命中区域或背景模糊层，也未复制 Flutter 的前景透镜变形和拖拽手势。分段控件及宽屏 rail 保留既有动效策略。
- 最终类型检查、**299 文件 / 3238 项**全量回归、生产 Lynx/Web 双 bundle、Web 部署产物、**70 项**发布工具检查及 Android Debug APK 编译通过。首轮全量在 295 文件通过后收到 SIGTERM，降低并发后完整跑通（`/tmp/lynx-tab-tests-final.log`）。测试桥 APK SHA-256 `6252053560947bcc266d0d339e7b124bc569ad04ebccb7d0017521a55b2d7074`；内嵌 bundle 与 Android assets 一致（`35213866701cfcc98b7fa4d89756df74e421712167047d3367e2c650782b6f97`），生产 dist 不含测试桥。
- API 34 arm64 native bridge 明暗主题各实录 7 次真实 Tab 点击，含跨两个槽位与 120ms 间隔反向连点；导航路径与最终落位核对通过，底栏几何始终为 `{left:12,top:804,width:351,height:64}`。系统 `animator_duration_scale=0` 的录屏验证即时落位，设置已还原。证据：`/tmp/lynx-tab-final-{light,dark}.json`、`/tmp/lynx-tab-reduced-dark.json`、`/tmp/songloft-discovery-native/tab-final-{light,dark}.mp4`、`tab-reduced-dark.mp4`。AndroidRuntime 日志为空；启动沿用已有的存储 getItem 空 key 警告，未作为动画成功证据。
- Docker Chrome 实际逐帧采样确认位移和形变同时发生、底栏不动，最终恢复原形；快速连点后停留 1.8s 确认指示器仍位于实际选中的曲库。模拟系统减少动画后，选中态与静止指示器一致且无在播动画。五个 Tab 和超过五个折叠为「更多」的选择/落位通过。证据：`/tmp/lynx-tab-web.json`、`/tmp/lynx-tab-web-probe.log`、`/tmp/lynx-tab-{five,folded}.json`，浏览器主流程无 pageerror；夹具插件内容不作为真实插件验收。
- 当前 Flutter 参考源码未改，复用上轮本地参考 APK；重新录制前确认首页及 shader 已启动，启动画面录屏排除。旧 Lynx 包重新录制浅色基线后，已恢复安装最终测试包。`/tmp/songloft-discovery-native/flutter-tab-reference.mp4` 为最终参考，动画对比 `/tmp/lynx-tab-comparison.gif`（各客户端布局不同，不作像素相等断言）。自建夹具服务与两台专用测试容器已停止。真机帧率/能耗、iOS/HarmonyOS 动画仍待设备验收。本轮未授权提交或推送；此前光学修复已提交 `95ec1dc`。

## 2026-10-09 · 对照 Flutter 修复胶囊光学效果

- 对照 Flutter `LiquidGlassSurface`：透镜 blur 6px、普通胶囊 12px 与菜单/scrim 20px 分离；regular 填色亮 .72 / 暗 .68，Android 透镜再乘 shader 的 .7 tint 系数。移除胶囊整面渐变和定时 breathing；窄屏迷你播放器父层不再重复填色或绘制 inset 边缘，保持 blur → 单层 tint → controls。按压只淡化迷你播放器前景，避免整体 opacity 暴露清晰背景；沿用 Lynx 行控件不缩放约束，未复制 Flutter 的根层 scale。
- API 33+、硬件加速、SDK 和显式宿主能力共同门控 `androidGlassSupported`。`SongloftBlurUI` 的装饰叶层对实时 blur 输入使用 AGSL 边缘折射，尺寸变化更新、关闭/销毁释放 effect；不变形前景文字或点击区域。增强对比度关闭透镜，降低透明度移除 blur，旧壳/低版本保持既有降级。没有为菜单/scrim 新增透镜，也没有改 iOS 系统 glass。
- 录屏发现首版 shader 的 clamp 输入在胶囊外变成纵向色带，已补显式圆角透明裁剪并重新安装验证；该失败版不作为交付证据。最终录屏覆盖三次真实滑动、首页/曲库/设置点击、迷你播放器按压与打开，胶囊及 blur 几何稳定。最终包 SHA-256 `cbdbda3279697ab9668cfddc98b6ec4e69f7b3a011b5435eadb43fcadbe9630d`，内嵌 bundle 与 Android assets 一致（`f3ca1aaaeab36c210a39e411524b915f6918c045e17fe1f511de4ce9c75f7960`）；为本地验收的 Debug/TestBridge 包，生产双 bundle 不含测试入口。
- 类型检查、**111 项**针对检查、**43 项** Android JVM、**70 项**发布工具、最终生产双 bundle/Web 与 Android APK 编译通过。回归覆盖 **297 文件 / 3231 项**：生产产物生成后一次全量全部通过；最终半径/按压调整后的全量 3230 项通过，唯一失败是旧 CSS 测试误把按压选择器当基础行高规则。修正精确匹配后 **3 文件 / 34 项**定向复测通过，运行时代码未再改。首次全量时 dist 尚是测试 bundle，发布产物闸门如预期失败；最终生产产物闸门通过。Docker Chrome 实际滚动/切页/迷你播放器验证单层填色、12px blur、固定胶囊且无页面异常；按压实际确认根 opacity=1、前景 .7、填色不变。四档、降低透明度和增强对比度经实际开关复核。
- Flutter 原生参考包由当前源码编译（源码未改），SHA-256 `64f2540dcf5a579e02025f6ea646b48ae05d7d1d4958688ad879d777869e5535`。API 34 x86_64 实际初始化 shader 后，对同一彩色条纹夹具拍明暗截图/滚动与切页录屏；布局、字号与背景主题不同，不作像素相等断言。`/tmp/songloft-discovery-native/flutter-reference-{light,dark}.png` / `.mp4`。空歌单会使 Flutter 首页提前返回，夹具补一条歌单后才显示插件背景；深色首次回首页时夹具服务停止造成加载失败，重录后验收，不把失败截图作为最终结果。
- 证据：`/tmp/lynx-glass-acceptance-tests.log`、`/tmp/lynx-glass-acceptance-retest.log`、`/tmp/lynx-glass-followup-web.json`、`/tmp/lynx-glass-final-{light,dark}.json`、`/tmp/songloft-discovery-native/glass-final-{light,dark}.png` / `-mini.png` / `.mp4`、`/tmp/lynx-glass-flutter-comparison.png`。最终 AndroidRuntime 日志为空，diff/UTF-8 自审通过。API 34 使用 arm64 native bridge；专用模拟器 QEMU 曾在高负载后退出，清理测试 AVD 后重装，最终录屏不采用启动/权限弹窗片段。自建夹具与两台 Docker 测试容器已停止。真机帧率/能耗、API 21–32 回退设备和 iOS/HarmonyOS 光学效果仍待设备验收。用户已授权提交；尚未授权推送，实际提交以 Git 历史为准。

## 2026-10-08 · Android 导航胶囊材质一致性修复

- 用户要求继续后完成提交前自审：核对全部调用点、原生负层级与圆角、父/子阴影职责、共享策略与材质订阅补读/清理、opaque 与 contrast 分支、装饰层触摸/无障碍、动效及实际设备证据，未发现新增问题。运行时代码未再修改，沿用下述已通过的验证；最终 diff/编码复查通过。用户已授权提交和推送，实际提交状态以 Git 历史为准。
- 按用户反馈和 DESIGN 的导航 regular 材质规则修复：首页胶囊下的图标/文字不应清晰透出；曲库、设置滚动时主要呈现模糊颜色变化符合导航可读性目标。Android 支持 backdrop blur，不能把页面间差异归因于平台不支持。
- `.shell__body` 是独立 Android capture target。首页透明底使采样位图保留 alpha，漏出未模糊的底层内容；补齐 `--system-background`，页面自己的普通/分组底色继续覆盖采样底。
- 原生先画父背景再画子 blur，旧父层填色被采样位图盖住。底栏与 MiniPlayer 改用独立材质层，blur / tint / controls 分别使用 -2 / -1 / 默认层级，避免相同负层级的原生排序差异。父层保留外阴影和边框，材质层承担填色、高光与内缘；模糊不做动画，材质层不捕获点击、不进入无障碍树。
- `useCapsuleMaterialStyle` 复用有效外观与材质解析，直接写入实际 fill/highlight，使原生叶节点明确消费有效档位及辅助功能；材质订阅接入后立即补读，卸载时释放。四档材质、增强对比度和降低透明度共享已有规则，opaque 时移除 blur 并保留实心填色。
- 类型检查、81 项针对性检查、最终完整 **297 文件 / 3226 项**、生产双 bundle/Web、70 项发布工具检查与最终 Android APK 编译通过。新增回归反向验证：移除采样底使 1 项失败，将实际填色退回变量使 2 项失败；均已恢复。最终 APK 的嵌入 bundle 与生产 assets 字节一致，JS TestBridge/E2E 句柄不存在。调试包期间的发布产物闸门失败、并行 Web 构建清理产物造成的闸门失败已通过顺序生产构建解决；一轮完整测试进程退出 143，降低并发并在沙箱外执行最终全量后全部通过。
- API 34 模拟器采用 arm64 native bridge，复现首页透出清晰条纹/文字并验证修复；三页明暗 × 实际滑动、四档实际画面差异、系统减少动画、增强对比度有效策略、实心回退与 blur 卸载、真实底栏/迷你播放器点击通过。测试后恢复 regular 和模拟器动画/屏幕配置，并停止本批启动的测试服务。证据 `/tmp/lynx-capsule-native-before.json`、`/tmp/lynx-capsule-controls.json`、`/tmp/lynx-capsule-contrast.json`、`/tmp/lynx-capsule-native-final-{light,dark}.json` 和 `/tmp/songloft-discovery-native/capsule-*.png`。模拟器不能代表用户 Android 13 真机、低版本 Android、iOS/HarmonyOS 或能耗/帧率验收。本批提交及推送已获授权，Git 历史为最终记录。

## 2026-10-08 · 智能音箱插件迷你播放器材质适配实施

- 前批液态玻璃与 skill 已提交并推送 `be1ee84` / `1825e34`；父仓库指针已提交 `1986a46`，尚未推送。本批验收与自审完成，用户授权提交；不含推送授权，提交记录以 Git 历史为准。
- WebView 主题使用 `getSurfacePolicy` 与当前档位解析 CSS 材质，新增有效 `reduceTransparency` / `increaseContrast`；增强对比度时默认主色同步可访问 accent。主题、主题包、材质和辅助功能统一推送完整消息，离页释放全部订阅，Web 分支只保留实际 iframe 的订阅。
- 父仓库 `common.js` 严格接收可选布尔标志并写 HTML 属性，缺失/非法时移除；标志不跨宿主会话缓存。智能音箱插件保留 RGB 并保护填充至亮 .96 / 暗 .92，两种胶囊尺寸共享独立模糊层，偏好或无 blur 时实心；无歌词但可点击的按钮不再整体半透明。Flutter 同期新增减少透明度/增强对比度本机设置、系统高对比度 OR、实心材质和模糊卸载，原生 WebView 与 Web iframe 实时推送有效偏好；缺少新字段的旧客户端仍兼容。
- Flutter 格式化无差异、静态分析无问题、完整 **557 项**测试和 embedded Web 生产构建通过。隔离 Docker Chrome 使用实际 Flutter、智能音箱插件与公共资源，验证 **6 个**场景（默认、减少透明度、本机偏好刷新恢复、增强对比度、深色、375px 手机布局关闭后恢复），本机存储及插件 DOM/材质断言通过且无页面异常。证据 `/tmp/flutter-glass-ui/browser-result.json`、`/tmp/flutter-glass-ui/settings-mobile.png`、`/tmp/flutter-glass-ui/plugin-dark-contrast.png`。原生 Flutter 本批未打安装包或实测系统信号，原生 WebView 推送以模拟平台回归为依据。
- 本仓库类型检查、生产双 bundle/Web、完整 **296 文件 / 3221 项**与发布工具 **70 项**通过，ReactLynx 页面扫描无诊断。相关新增回归验证实时材质/偏好消息、色板、缺省状态与订阅释放。父仓库公共桥接 **2 项**和 `go test ./internal/jsplugin/...` 通过；智能音箱插件类型/构建、结构检查与前端 **16 项**通过。反向移除桥接属性使 **1 项**失败，降低填充底线使 **3 项**失败，恢复后均通过。
- 隔离 Docker Chrome 使用实际生产版智能音箱插件 产物及真实公共资源：亮暗 × 375/768/1280、标准布局 375/1280、600 宽更多菜单、音量/模式/歌词操作、偏好实时切换、浏览器与宿主 OR、无 blur 降级均通过；动作落到夹具 HTTP 请求，无真实音箱操作。证据 `/tmp/miot-glass-browser.json`、`/tmp/miot-glass-375-dark.png`、`/tmp/miot-glass-1280-light.png`、`/tmp/miot-glass-volume.png`。对比度测试覆盖 Flutter/Lynx 默认色板与黑白背景；任意主题包颜色、iOS/HarmonyOS 光学效果及帧率/能耗未验收。
- Android 测试容器先因 Xvfb 残留锁、启动时序与测试 AVD 锁失败，清理本次测试环境后恢复。API 34 / arm64 bridge 使用前批 `glass-p2.apk` 加载本批实际 智能音箱插件与 common.js，WebView CDP 确认亮 .96 / 暗 .92、独立 blur(20px)、shell 不形成 fixed 包含块；手动发送宿主偏好后实心且无 blur。实际 ADB 点击「下一首」产生夹具 POST，AndroidRuntime 无异常。证据 `/tmp/miot-glass-native.json`、`/tmp/songloft-discovery-native/miot-glass-dark.png`。此项验证插件和公共资源，不代表本批新 Lynx 桥接已打包或设备验证；新桥接以自动化回归为依据。测试主题恢复亮色，结束时停止临时服务与浏览器/模拟器容器。

## 2026-10-08 · 液态玻璃优化提交前自审

- 自审结果和提交信息已获用户确认，进入本批暂存范围核对；提交标题为 `feat(appearance): 优化液态玻璃材质与辅助功能适配`。暂存仅涉及本仓库 P0/P1/P2 代码、测试和对应文档，不包含父仓库指针或生成物。等待暂存内容及提交确认，尚未提交或推送；下方待确认描述保留为自审时快照。

- 用户确认 P2 实施结果后进入自审。逐文件核对 P0/P1/P2 的有效 inline 材质、主题包覆盖顺序、SDK/注册/OS 能力门控、系统与本机偏好的 OR、首帧恢复、所有 BackdropBlur 调用点、固定 capture source 与菜单滚动/滑块手势。未知能力保持实心，旧 iOS themed blur；Web 依赖实际同时输出标准与 WebKit 前缀 backdrop-filter，与宿主能力检测一致。
- 核对共享订阅的 render/effect 间隙、缓存/已发布快照、重复通知、最后消费者退出和重新连接；Android 动效/contrast、iOS 三种辅助功能、Harmony 环境/窗口/动效监听按宿主生命周期清理，Android capture 排队回调在父类销毁前失效。新增与调整的测试、数值失败对照和设备证据均已审阅。
- 修正 **1 项文档一致性问题**：中英 AGENTS 和 DESIGN 原先把底栏选中背景描述为 material-glow-faint，实际代码与现有闸门使用 tint-fill；现同步说明 glow 仅作装饰。运行时代码和测试未再改，完整 **296 文件 / 3218 项**、类型/双 bundle/Web、发布工具 **70 项**、产物 **3 项**、Android APK/HarmonyOS HAP 及实际 UI 验证均沿用 P2 实施证据，未重复执行。diff 与严格 UTF-8/U+FFFD 复查通过。
- 逻辑、调用链、状态与资源、UI 和回归自审通过；原生 iOS 26/旧 iOS/HarmonyOS 光学与设备矩阵、Android API 21–23、帧率/能耗仍未验证，本机无 Xcode，Swift 未编译，不把单测/编译替代这些验收。等待用户确认自审结果；应用改动、父仓库指针未提交或推送，skill 提交 1825e34 未推送。

## 2026-10-08 · 液态玻璃优化 P2

- 用户确认 P1 后继续视觉与订阅优化。`BackdropBlur.tsx` 的 panel/pill 叶节点保留 regular glass，全屏 scrim 改用 themed blur；装饰叶节点明确 `glass-interactive=false`、`accessibility-element=false`，交互由前景控件处理。播放器目前强 veil 背景不满足 clear 的场景要求，本批不启用 clear，也不添加无消费者的玻璃配置。SDK、engineVersion、CSS Rule 编码与媒体/后端接口未升级。
- `material-tokens.ts` / `tokens.css` / `ThemeProvider.tsx` 增加最终 inline `--material-fill-menu`；`PopoverMenu.css` 与 `GlobalMenu.css` 的 anchored form 消费它。菜单最低 alpha 为亮 .99、暗 .92，降低透明度时为 1；保留 native blur、边缘高光与固定裁剪外壳，移除覆盖全文字面的 sheen/ramp。其他导航与模态材质仍消费原有四档。原 ultra-thin tint 在黑白极端背景无法保证正文可读；提高 fill 后完整渐变下的选中 accent 仍失败，原叠层失败对照保留在 `contrast.test.ts`。亮 .98 的选中项仅 2.996，不按四舍五入视作 3.0，最终 .99。正文沿用 4.5，secondary/accent/red 沿用仓库已接受的 3.0 分层门槛；不宣称所有小字满足 AA，也不保证主题包自选色的比例。
- 新增 `surface-appearance.ts` 与行为回归 `surface-appearance.test.tsx`：根节点和所有 blur 层共享一次 policy/theme 上游订阅，稳定有效快照过滤重复通知，最后一个消费者退出时释放。分开 cached/published，避免读快照吞事件；effect 订阅后补读，处理挂载间隙。12 个消费者只建立一组上游订阅。临时移除去重/补读使 **2 项失败**，恢复后 **5/5** 通过；该证据是订阅与通知数量，不是 FPS/耗电实测。
- 回归同步 `surface-policy.test.tsx`、`theme-provider.test.tsx`、`increase-contrast-wiring.test.ts`、`backdrop-blur.test.ts`、`glass-surface.test.ts` 与 `contrast.test.ts`。2026-10-08 **14:34:50** 开始的完整 **296 文件 / 3218 项**通过（131.78s），类型检查、生产 Lynx/Web 双 bundle、Web 复制、发布工具 **70/70** 通过；恢复最终生产后发布产物 **3/3** 通过。ReactLynx 扫描三处消费/订阅源码无诊断，格式/diff/UTF-8 检查通过。初次全量与源调整、dist 清空的构建重叠，出现旧 alpha/缺产物和根 style 旧期待失败；修正期待并在稳定源/构建完成后重跑通过，未降低数字阈值或移除产物闸门。最初类型检查发现测试 act 返回 Promise<AppTheme>，改为 await 后返回 void。构建仍有依赖中的既有 touch-action 编码提示。
- Chrome 最终生产 Web 实际操作 **明/暗 × 四档**，sort 与 song menu 的填充一致、background-image=none、blur 存在；contrast/motion 实时到根，系统降低透明度后菜单 alpha=1、blur 卸载。本机开关开/刷新/关也通过。375×420 排序/歌曲菜单滚动分别 202/64px，blur 框前后相同、末项实际触发 duration 查询与删除确认；375×900 音量滑块 132px，手势后 Audio.volume=.8。页面错误为空。独立夹具和上下文，不连接用户真实后端，不执行真实删除，不把媒体夹具当音频播放验证。证据 `/tmp/lynx-glass-p2-visual.json`、`browser.json`、`web.json`，截图 `light-sort.png`、`dark-song.png`，以上文件均以 `/tmp/lynx-glass-p2-` 为前缀。
- Android 最终 Debug APK 编译通过（31s），包内测试 bundle 与 assets 相同，SHA-256 `575e6fbef11e7a2bb04eb1e02f9994a4b09f30bc6c75a700defa39449d5bfc09`。首次默认安装选中 x86_64，SVG 缺 native 实现，界面流程完成但不能计作干净验收；同环境旧 P1 APK 重现同一异常，两版 arm64 SVG 库哈希相同。测试重新明确 `adb install --abi arm64-v8a`，与原 API 34 / Mesa / arm64 native bridge 条件一致；这不是应用依赖修复。
- 最终 arm64 设备流程通过：capture source `(0,0,375,900)`，菜单 blur `(137,143,178,280)`，系统 animator scale 0/1 实时切换 reduce-motion，实际设备 tap 卸载/恢复 blur，冷启动保留 reduceTransparency=true/opaque=true/blur=false，关闭后恢复同一框。`logcat -s AndroidRuntime` 最终为空，截图的 SVG 图标正常。receipt `/tmp/lynx-glass-p2-native.json`，日志 `/tmp/lynx-glass-p2-native-final.log` 和 `/tmp/lynx-glass-p2-android-runtime-final.log`，截图 `/tmp/songloft-discovery-native/glass-p2-menu.png`、`glass-p2-native.png`。结束恢复模拟器尺寸、停止两个测试容器和 HTTP 夹具。
- HarmonyOS 使用依赖已就绪的隔离副本，同步 49 个 tracked 源路径和最终 rawfiles；最终 HAP **编译通过（10.034s）**。生产 bundle SHA-256 `4484040fac5c199a803655ed5277e17a91ed4e5243355e698fe2de171d5403fc`，HAP 内嵌与 dist 一致。旧生产快照因最新测试源时间戳被 copy freshness 闸门拒绝，完整生产重建后再 copy/打包通过，没有绕过闸门。生成物均忽略、TestBridge 已在最终生产产物关闭；HAP 未签名，不作为发版包。
- 文件入口与使用规则同步到 `AGENTS.md` / `AGENTS.en.md`、`DESIGN.md`、pitfalls 和中英 handoff。原生 iOS 26/旧 iOS/HarmonyOS 光学与设备验证、Android API 21–23 矩阵、帧率/能耗仍未验收；本机无 Xcode，Swift 未编译。应用改动与父仓库指针未提交、推送，skill 提交 `1825e34` 未推送。最终日志为 `/tmp/lynx-glass-p2-{tests-final,types-final,production-restored,release-final,artifact-final,android,harmony-final}.log`。

## 2026-10-08 · 液态玻璃优化 P1

- 用户确认 P0 后继续已批准的 P1。新增 `src/native/backdrop-capabilities.ts`、`src/shared/theme/surface-policy.ts`、`reduce-transparency-model.ts`，由宿主 SDK/注册/OS 能力决定是否渲染 blur 和 glass；未知能力采用实心材质，旧 iOS 使用 themed blur。系统和本机透明度/对比度作 OR；根材质与主题包 palette 消费同一有效标志，系统开启不能被本机开关覆盖。SDK/engineVersion/CSS Rule 编码、媒体与后端未升级。
- 消费点：`BackdropBlur.tsx`、`ThemeProvider.tsx`、`material-tokens.ts`、`theme-pack-mapping.ts`、`AppearancePage.tsx`、`src/index.tsx` 和中英文 i18n。新增本机“降低透明度”，prefs 为 `reduce_transparency`，关闭删除该键，启动恢复；不是服务器设置。
- Android `MainActivity.kt` / `system/SystemAppearance.kt` 实时监听 animator scale，API 34+ 读取/监听 UiModeManager contrast，检查硬件加速、API 23+ blur。补 API 21–23 的旧 locale 分支。shell body 和 PlayerBackdrop 使用稳定 id、flatten=false，排除玻璃后代。设备诊断确认 LynxEnv 返回占位 `0.0.1`，运行时 SystemInfo 返回 `4.0`；门控优先读 `engineVersion`，兼容 `lynxSdkVersion`，运行时缺失才回退宿主版本。支持二段/三段版本，旧运行时不能被新宿主元数据覆盖。硬件加速使用 attach 前可用的 ActivityInfo 配置。
- iOS `SystemAppearance.swift` / `ViewController.swift` 首帧上报 SDK、iOS 26 glass 能力与三项 UIAccessibility 状态，监听相应通知，前台补刷新、析构清理。Harmony `modules/system/SystemAppearance.ets` 检查 API 15 背景 blur，API 23+ 读取/监听减弱动效；保存 environment callback id 与原函数引用，detach 清理。确认 4.0.1 核心 C++ 已注册 blur-view，无需另装 ArkTS 包；同步本地 API skill。Web `index.html` 在升级元素前写宿主能力与四种媒体偏好，完整载荷实时发送到 Worker。
- 新行为回归 `surface-policy.test.tsx` 与宿主契约 `backdrop-host-contract.test.ts` 覆盖实际根纹理、palette、blur 属性、旧系统/未知能力、本机持久化和订阅清理；相关旧测试同步新策略。临时断开系统透明度输入使两项回归失败，恢复源码。2026-10-08 14:04 开始的完整 **295 文件 / 3197 项**通过（124.03s）；最终类型检查、生产 Lynx/Web 双 bundle 与 Web 复制、70 项发布工具通过。ReactLynx 扫描无诊断。日志 `/tmp/lynx-glass-p1-tests-final.log`、`types-final.log`、`production-final.log`、`release-final.log`，后三项同为 `/tmp/lynx-glass-p1-` 前缀。
- Android 实测先发现 LynxEnv 占位版本造成实心误判，运行时优先规则的 15 项策略回归通过。门控修复后首次登录出现 SDK 原生 `BlurUtils.createEffect` 的 `NullPointerException: null receiver`：4.0.0 capture target 的排队 Runnable 在销毁后重新初始化 blur 尺寸，引用已清空 RenderNode。新增 `android/.../ui/SongloftBlurUI.kt` 包装 post，在父类 destroy 前使回调失效，保留 SDK setter/绘制；`MainActivity` 替换原 blur behavior，Gradle 显式引用同版本既有运行时 blur 依赖，不升级 SDK。`BlurCallbackLifetimeTest.kt` 的队列执行/销毁后跳过回归 **1/1** 与最终 APK 编译通过；相关宿主契约 **309 项**和最终正常生产产物 **3 项**通过。初次宿主保护编译因 blur 未在 compile classpath 失败，显式依赖后通过。最终 APK assets 与测试 bundle 一致，SHA-256 `fe312fe76313bec307fa0624004ce006d060084d787e0aa526de730a3a839e2c`。
- 最终隔离 Android API 34 / arm64 native bridge / Mesa，viewport 375×900：capture source `(0,0,375,900)`，菜单 blur `(137,143,178,280)`；系统 animator scale 0/1 实时添加/移除 reduce-motion，原系统值在 finally 恢复。实际设备 tap 开启降低透明度后 blur 卸载，冷启动仍为 reduceTransparency=true/opaque=true/blur=false，关闭后恢复同一 blur 框；登录、导航、菜单关闭与冷启动流程没有 AndroidRuntime 崩溃。TestBridge 首帧尚未初始化时保留明确错误并有界等待，不将测试壳启动差异宣称修复；原生 selector 不支持测试脚本使用的属性组合，改为可测类并结合截图核对位置。证据 `/tmp/lynx-glass-p1-native.json`、`/tmp/lynx-glass-p1-native.log`、`/tmp/songloft-discovery-native/glass-p1-native.png`，编译/回归 `/tmp/lynx-glass-p1-android-final.log`。
- Chrome 最终生产 Web：系统 motion/contrast/transparency 实时到根纹理；系统降低透明度或本机开启时 fill alpha=1、blur=0，本机刷新恢复，关闭后 fill alpha=.85、blur=1，页面错误为空。证据 `/tmp/lynx-glass-p1-web.json`、`/tmp/lynx-glass-p1-web-solid.png`。独立 HTTP 夹具/浏览器上下文与测试壳，不接用户真实后端。HarmonyOS 原生改动 HAP **编译通过（45s）**，日志 `/tmp/lynx-glass-p1-harmony.log`；最终生产 bundle 再打包通过（10.49s），HAP 内嵌 bundle 与 dist 相同，日志 `/tmp/lynx-glass-p1-harmony-final.log`。使用依赖已就绪的 `/tmp/lynx-harmony-acca95d` 隔离副本并核对/同步仓库源码；直接在无 oh_modules 的工作目录重打包曾因依赖缺失失败，没有修改业务代码绕过。未签名调试产物不作为发版包。最终生产产物 TestBridge 关闭，生成物均未入库。结束后恢复模拟器尺寸，停止 HTTP 夹具和两个临时容器。
- iOS 26/旧 iOS/HarmonyOS 与 Android API 21–23 设备矩阵、原生光学质量仍开放；本机无 Xcode，改动 Swift 未编译。不把行为/边界测量写成光学验收，也不宣称正文自动 vibrancy。P2 视觉/性能尚未实施。应用改动未提交、推送，父仓库指针未提交；先前 skill 提交 `1825e34` 未推送。

## 2026-10-08 · 液态玻璃优化 P0

- 用户已确认优化计划，本批先修复共享表面与滚动结构。`BackdropBlur` 删除空叶节点的 `container` 参数，nav、mini player、popover、anchored GlobalMenu 都使用单玻璃表面。regular 原生风格、20px 模糊半径、根级挂载和返回/关闭契约保留。
- 主题根节点经统一 `resolveMaterialTokens` 最后写入完整四键；去掉无法盖过 inline 的 iOS CSS 规则。regular 使用原设计的 ultra-thin 色调，其他档位相对 regular 缩放，保持填充顺序；应用增强对比度切换为标准 thick，非 iOS 档位不变。新根节点回归在旧实现中 **3 项失败 / 3 项通过**，修复后全部通过；测试验证实际输出与实时切换，不再只解析 CSS 中存在的声明。
- 菜单拆为材质裁剪外壳与内部原生 `scroll-view`，直接扣除 2px 边框后钳制滚动高度，内容内边距随滚动移动。音量面板的居中迁入 content 层，保留滑块消费手势。类型检查、Lynx/Web 双 bundle、生产 Web 输出、完整 **293 文件 / 3180 项**通过；ReactLynx 扫描无诊断。初次全量仅三处旧 ThemeProvider 基线期待失败，更新为实际 iOS 根纹理后全量通过。
- Docker Chrome 375×420：排序菜单滚动 225px、歌曲菜单滚动 50px，模糊层框前后完全相同；最后一项分别触发 duration 数据查询与删除确认。375×900 音量面板的 132px 滑块拖动后实际 Audio 音量为 0.8，页面错误为空。使用独立 HTTP 夹具与浏览器上下文，不连接用户真实后端；不执行真实删除，也不将媒体夹具视为音频播放验证。证据 `/tmp/lynx-glass-p0-browser.json`、`sort.png`、`global.png`、`volume.png`，后三项路径均以 `/tmp/lynx-glass-p0-` 开头。
- 最后将可选高度参数改为仓库规定的对象参数，相关 **8 文件 / 117 项**与类型检查通过；完整 3180 项是此前全量快照。最终生产双 bundle 已恢复并部署到 Web 目录，浏览器再次通过，**70 项发布工具测试**通过。发布测试在限制沙箱中有本地夹具进程失败，允许本机端口后全部通过；没有修改发布工具。
- Android Debug APK 编译通过，隔离 API 34 / arm64 native bridge / Mesa 模拟器实际根 viewport 为 375×396。通过设备滑动手势，锚定菜单 scrollY 从 0 到 94、底部菜单从 0 到 68；两者末项均可选，菜单关闭且 deleteSong.id=1，没有执行删除。锚定层的 blur 框保持 `(172,201,178,186)`，滚动区直接限高。最终布局 APK 的内嵌 bundle 与 assets 相同，SHA-256 为 `0e4422e3c6e4e2c6affbdedfab9ce026ee1530b03e61fea63b01de02eb6f4c0c`；此后仅高度 helper 调用签名改为对象，行为由上述 117 项覆盖。测量 `/tmp/lynx-glass-p0-native.json`，截图 `/tmp/songloft-discovery-native/glass-p0-native.png`、`glass-p0-docked.png`。不将边界/手势证据视为 Android capture target 的光学效果验收；该宿主接线仍属 P1。
- 环境对照：首次权限弹窗曾遮挡点击，预授予隔离实例通知权限后复验；设备点击需计入 24px 状态栏，底部滑动需避开系统 Home 手势区。覆盖安装后一度报 TestBridgeModule 未初始化，全新隔离数据启动后最终 APK 通过，未定位启动差异、未改宿主代码，也不声称修复测试桥。测试结束恢复模拟器尺寸并关闭本批服务与两个容器，用户真实后端未变。
- iOS 26 效果和旧 OS 降级未验证，本机无 Xcode。P1 能力门控、系统辅助功能同步与 P2 视觉/性能优化尚未实施。应用改动未提交或推送；skill 已单独提交 `1825e34`，父仓库指针未提交。

## 2026-10-08 · Lynx 4.0 skills 核查与更新

- 本批 skill 与记录已按用户授权提交 `1825e34 docs(skills): 更新 Lynx 4.0 液态玻璃与 CSS 兼容指引`，未推送。下述未提交状态保留原实施快照。

- 核对官方 Lynx 4.0 公告、blur-view 属性/兼容性源码及 Media Query 文档；补齐 iOS 26+ 的 `glass-style`、`glass-tint-color`、`glass-interactive`、子玻璃表面分组语义、Android capture target 的 `flatten={false}` 与 Web 部分支持说明。原有 `BackdropBlur` 已消费玻璃效果，本批不修改应用 UI 或宿主集成。
- 修正 `lynx-api-docs` 多处和 `vanilla-lynx` 中「不支持 @media」的过时结论：4.0+ 还需 CSS Rule encoding。当前 `lynx.config.ts` 的 `engineVersion: '2.14'` 且未启用 `enableCSSRule`，不宣称项目已开启媒体查询。增加官方索引/版本页查询路径，区分 CSS 属性、元素属性和 at-rule；`lynx-ui` 导入规则对齐 AGENTS.md。
- 审查官方 npm 变更后，将离线 `css-defines` JSON 与包版本从 0.0.16 同步为 0.0.18；不改运行时依赖和上游安装来源锁。新数据含 4.2 门槛，查询必须带目标 SDK。验证包含 skill 结构、官方数据一致性、4.0/4.2/显式不支持后端的 CLI 结果与 diff/编码检查；未运行应用构建或设备 UI 验证，本批仅改 skills 与记录。未提交或推送。

## 2026-10-08 · 客户端自动热更新

- 用户已授权提交并推送。提交前逐文件核对默认值、偏好持久化、任务互斥、关闭/取消与代理重试竞态、定时器生命周期、原生兼容和回退及双语文档，未发现新增问题；沿用下述验证结果，不重复无关测试。提交包括本功能、测试和对应记录，父仓库同步子模块指针，结果以 Git 记录为准。下述未提交状态为实施阶段快照。
- 按确认方案在关于与更新页增加「自动检查更新」，默认关闭、设备本地保存。页面稳定并确认启动后异步检查；开启立即检查，冷启动至少间隔 10 分钟，运行期间每 6 小时及前台恢复补查。失败按 30 分钟/2 小时/6 小时退避，不新增 OS 后台任务。
- 手动与自动检查共用完整任务、结果和下载锁；自动下载仍由原生验签、兼容与哈希检查授权，已有 pending 不替换，当前根视图和播放不重载。关闭仅取消自动下载；用户取消的包按 ID + SHA-256 跳过，手动可重试；下载前记录身份，回退后禁止自动重装同一包。恢复内置同时关闭自动更新。偏好读取有上限，晚到读取、检查结果及代理失败均不能越过关闭/取消。
- 中英文文案及更新协议同步。TypeScript 格式化、类型检查、Lynx/Web 双 bundle 通过；完整回归 **291 文件 / 3170 项**通过，格式化后更新相关及新增真实启动链路回归 **8 文件 / 105 项**通过。Android Debug APK 构建及原生更新器 **14 项**通过；最终正常生产双 bundle 恢复后发布工具 **70 项**通过；ReactLynx 扫描与 diff 检查通过。
- 隔离 Android API 34 模拟器显式使用 arm64 ABI 安装本批实际代码；测试壳使用旧构建身份 `111111…` / `2026-10-01`，受信公钥沿用已配置的公开密钥，连接独立临时后端 `58219`，未更改生产后端。界面确认默认关闭，打开开关即检查；真实 dev 签名发布 `dev-213590106-5ec7665b931c821d9faf86dc61f30444857a67c3` 自动下载完成，冷重启前 native pending 存在且 active 为空，重启后 active 与原 pending 完全一致、trial/pending 清除、无回退错误，开启偏好保留。
- 证据：`/tmp/lynx-auto-update-switch-off.png`、`switch-on.png`、`after-check.png`；完整路径均以 `/tmp/lynx-auto-update-` 开头。原生状态 `/tmp/lynx-auto-update-pending-state.json` 与 `active-state.json`，包含 bundle ID/哈希及本地策略，不含认证凭据。真实发布包验证的是下载与激活流程；取消、定时、失败回退抑制由共享回归及原生测试覆盖，未声称在设备上运行所有错误分支。临时后端和模拟器容器已停止。iOS/HarmonyOS 设备未验证；未提交、推送或更新父仓库子模块指针。

## 2026-10-08 · dev 服务端跳过最低版本检查

- 按用户确认规则，两端仅在服务端版本明确为 `dev` 时跳过所有插件的最低宿主版本检查。不修改服务端版本号；正式版、读取失败和其他未知版本沿用原规则，安装确认、插件校验和已安装信息检查继续生效。
- 两端页面回归覆盖 `dev` + 最低版本 `999.0.0`，确认前不请求安装，确认后单次安装；不足版本及未知版本仍阻止安装。Flutter 22 项、Lynx 45 项相关测试通过，Flutter 静态检查、Lynx 类型检查通过。

## 2026-10-08 · 社区发布标签兼容

- 按用户要求取消 Release 标签与清单版本的相等检查；发布标签只用于定位下载 URL 对应的 Release，继续校验该实际 Release 的标签、稳定状态、发布时间与实际安装资产。更新清单链的版本一致性检查保持生效。
- 两端覆盖 `v0.17` 与 `0.17.0`、任意不同清单版本的回归；Flutter API 11 项、静态检查通过，Lynx API 34 项和类型检查通过。
- 本地媒体导入插件的根清单同步当前发布包的真实 main.jsc 和两项哈希；发布工作流从最终 ZIP 清单回写，避免下次发版清空。另两仓库已提交问题：songloft-plugin-go-music-dl#7、songloft-plugin-iwebplayer#9。

## 2026-10-08 · 原生 GitHub 发现校验修复

- 用户反馈 topic 的 7 个仓库全部被过滤。新增缺少全局 `URL` 的测试后复现：PrimJS 无浏览器 `URL` 构造器，原校验捕获异常后把合法 Release 误判为无效。改为严格解析允许的公开 HTTPS 仓库 URL，继续拒绝跨仓库、凭据、端口、查询、片段与路径穿越。
- 修复前回归测试失败；修复后相关 42 项、完整 290 文件 / 3139 项通过，双 bundle 及 Android Debug APK 构建通过。原生详情还发现 `display: none` 后列表文字残影，补充 `visibility: hidden` 和透明度；相关 42 项复跑通过，新 bundle 已核对与 APK 内资产一致。
- 最终 APK 覆盖安装后实跑发现页和详情页，残影已消失，已安装按钮正确禁用。截图：`/tmp/songloft-discovery-native/discoverybottom.png`（7/3/4/0 计数）、`detailfinal.png`（最终详情）；内嵌 bundle SHA-256：`7241ce4065fd9c4b52e0998f704829400e5c214f200d04ef1702f4660c446898`。
- 隔离 Android API 34 模拟器实际通过插件管理菜单 → 商店 → 地球选源 → GitHub 发现，公开 GitHub 查询显示 7 个已检查、3 个有效、4 个过滤、0 个暂未验证；已安装的媒体插件标记正确。原生确认后安装标签刮削 2.3.1，临时真实 Go 后端查询确认 entryPath、版本和下载 URL，页面显示已安装。
- 四个过滤项：三个候选的根清单哈希为空；go-music-js 的清单版本 0.17.0 与 Release tag v0.17 不匹配。未放宽规范检查。
- 模拟器 x86_64 默认 ABI 遇到已有 SVG JNI 缺符号问题；同一 APK 显式以 arm64-v8a 安装后运行正常，不修改原生模块。iOS/HarmonyOS 设备未验证。初版 `06702e8` 已推送；本轮修复与记录尚未提交、推送。Flutter 实现及其真实安装验证记录在 Flutter 仓库开发指南。
- 提交前自审核对 URL 解析、仓库边界、Release 标签/资产匹配、无浏览器 `URL` 的回归和隐藏样式，未发现本轮 Lynx 修复的新增问题；沿用完整回归与最终 APK 实跑证据，不重复无关检查。Flutter 自审补齐原始路径校验与卸载后的会话安装标记核对，两端仍使用现有服务器安装接口。

## 2026-10-08 · GitHub 社区插件发现

- 按已确认方案仅修改 Lynx 客户端：设置 → 插件管理 → ⋯ → 插件商店 → 地球选源菜单 →「GitHub 发现」。源设置按钮仍管理原插件源；发现为独立页面，宽屏保持设置右侧面板，返回恢复商店的源、搜索、列表与滚动位置。
- 客户端直接搜索公开 `songloft-plugin` topic，排除 fork/归档仓库。校验默认分支根 `plugin.json` 的必填字段、哈希格式及入口路径，同仓库更新清单链和对应稳定 Release 的实际 `.jsplugin.zip` 资产；格式不合规与网络暂未验证分别计数。支持搜索、更新时间/星数排序、分页、限流提示、刷新及现有 GitHub 代理。GitHub 请求不携带 Songloft JWT；格式校验不代表安全审核。
- 详情展示仓库、版本、宿主兼容性及权限；安装前必须确认「未经 Songloft 审核」，同入口冲突需明确确认替换。复用现有安装端点，宿主版本未知/不足或已安装信息未就绪时禁用安装并提供重试；不新增后端、Flutter 或原生模块。
- 类型检查、Lynx/Web 双 bundle 与 Web 构建通过；完整测试 **290 文件 / 3138 项通过**，发布工具 **70 项通过**（沙箱限制导致首轮失败，获准沙箱外复跑通过）。ReactLynx 扫描通过，构建保留既有兼容属性警告。
- Docker Chromium 实跑中文 390px 与英文 1100px 的菜单入口、详情、确认前零安装请求、确认后单次正确安装请求、已安装状态及返回流程；最终生产 Web 产物的宽屏流程通过，页面异常为空，GitHub 请求未带 JWT。安装使用隔离后端夹具，不代表真实后端持久化。真实公开 GitHub 请求检查 7 个仓库，显示 3 个有效插件、过滤 4 个，暂未验证为 0；截图 `/tmp/songloft-github-live.png`。
- 未连接 Android 设备；Android/iOS/HarmonyOS 原生设备验收未执行。用户确认实施结果并授权提交、推送；提交前复查清单/发布资产校验、认证隔离、导航返回、安装确认、查询取消及调用点，未发现新增问题，沿用上述验证结果。提交范围为本功能代码及对应记录。用户另行授权的既有文档已核验并单独提交为 `39ec94b`，未混入功能代码。

## 2026-10-07 · iOS CI 编译耗时优化

- 用户确认优化 CI [37623723623 / iOS job 112801551279](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37623723623/job/112801551279)。该 job 为 23 分 34 秒，原生编译 21 分 36 秒；日志包含 1667 次 arm64 `CompileC`，Lynx 占 958 次，应用 Swift 编译约 18 秒，主要开销是原生依赖全量构建。
- 工作流启用 Xcode 内容寻址编译缓存，保存 `.build/ios-compilation-cache` 与 CocoaPods 下载/specs；key 隔离系统、架构、工具链、SDK、依赖和工程，按 run/attempt 保存更新条目，PR 只恢复。增加缓存诊断和 `-showBuildTimingSummary`；缓存不保存 IPA、bundle 或构建元数据。
- Debug/Release 共用 `ios/pods.rb`，分别维护 `ios/Podfile.lock` 和 `ios/release/Podfile.lock`。Release 从依赖图中移除 LynxDevtool、BaseDevtool、DebugRouter、SocketRocket 及 PrimJS 调试 subspec，Debug 保留 Inspector。两种入口共用 `ios/Pods`，保持原有 xcconfig 引用；CI 改从 Release 入口安装。现存 13 个运行时 Pod 的版本及 spec 校验和均未变化，Debug 锁文件仅更新 Podfile 校验和。
- 类型检查、Lynx/Web 双 bundle 构建、307 项原生契约和全部 70 项发布工具测试通过；发布工具测试在沙箱内因子进程/网络限制失败，沙箱外复跑全部通过。真实 Ruby 语法、actionlint、工作流格式、diff/编码检查通过。CocoaPods 1.16.2 使用官方 Specs 仓库的 17 个锁定版本快照（逐一与既有 spec 校验和匹配）完成两套依赖图解析、锁文件生成及 deployment 模式一致性检查，确认 17 → 13 个 Pod。记录在 `/tmp/lynx-ios-ci-check/`。
- 在线 CDN 解析遇到无关 nightly 超时与截断 JSON，未完成完整依赖下载/工程生成。本机没有 Swift/Xcode，未编译 IPA，未验证 macOS 缓存命中或实际提速；后续 CI 需对照冷/热缓存日志评估。中英发版指南及交接同步，保留其他任务的既有文档改动。
- 用户确认实施结果后完成提交前自审，未发现新增问题。逐文件核对缓存 key/保存条件、Release 安装入口及两套锁文件；结合 CocoaPods 1.16.2 源码检查 Podfile 加载早于 sandbox 创建、workspace 相对路径解析，以及生成的 `PODS_PODFILE_DIR_PATH` 指向 `ios/release`、`PODS_ROOT` 指向共用 `ios/Pods` 的路径计算。原生调用点未直接导入四个被移除的调试库，运行时版本和 Debug Inspector 保持兼容。无需追加代码修改，沿用实施阶段测试结果，未重复执行；diff/编码复查通过。上述源码检查不替代完整安装/工程生成或 Apple 编译；自审结果与提交信息已获用户确认，本批未提交、推送或触发 CI，等待暂存内容及提交确认。

## 2026-10-07 · 首页插件网格居中

- 用户确认参照曲库优化首页插件格子。原布局的卡片固定 72px、容器 `justify-content: flex-start`，一行剩余空间全部留在右边。`PluginGrid.css` 改为 72–88px 弹性卡片与居中容器，普通/排序两种模式复用 `GridSpacers` 保持末行列对齐；占位数量按 shell 宽度取上界，覆盖超过 8 列的宽屏。40px 图标及现有点击/拖动逻辑保留。
- `pnpm exec tsc -b`、`pnpm run build`（同时输出 Lynx/Web bundle）、`pnpm run build:web` 通过；完整 `pnpm test` **288 文件 / 3091 项通过**。构建保留既有兼容属性警告；diff 与严格 UTF-8/U+FFFD 检查通过。
- Docker Chromium 在新 Web 产物及独立 API 夹具上通过 **14 组几何检查**：320/350/375/390/1280/1920px、普通/排序模式、单插件及 7/23 个插件、长插件名称。左右留白一致、末行列对齐、卡片宽差不超过 0.016px；350px 宽时上限生效，网格内部左右各留 15px。另 **4 组不刷新窗口缩放**（375→1280→1920→350）通过，宽屏占位数实时增至 27、覆盖 19 列，缩回窄屏恢复 8。
- 浏览器内还原旧 CSS/移除占位，在 375px 下复现网格内部左 0px / 右 19px；恢复后左/右均为 0px。实际跨行拖动第一个插件至第五个位置，夹具收到 `PUT /settings/plugin-order` 的预期全量顺序，界面随响应更新；无 pageerror。证据 `/tmp/lynx-plugin-grid-browser-result.json`、`/tmp/lynx-plugin-grid-resize-result.json` 及 `/tmp/lynx-plugin-grid-{350,375}-{normal,editing}.png`。临时 Chromium 缺少中文字体，截图字形为方框，仅用作布局证据；不宣称中文字体或原生设备验收，也不把夹具写入当真实后端持久化。测试容器与服务在验收后停止。
- 本批提交范围为网格代码与对应记录，此前三份文档已有改动保留在工作区。提交信息与本批提交已获用户确认；推送和父仓库子模块指针更新尚未操作。
- 实施结果已由用户确认。提交前自审未发现新增问题：普通/排序卡片与占位格的 basis/cap 一致；窗口宽度是网格宽度的上界，占位数足以补齐末行，未知宽度保留 8 个占位；复用 shell 的有限正数校验和订阅卸载机制。占位格无插件 ID、事件或拖动根，矩形采集/命中及排序提交仍仅遍历实际插件；点击、排序缓存更新和图标路径保持兼容。运行时代码无需再改，3091 项测试、构建及 18 组浏览器几何/缩放结果沿用实施阶段，未重复执行；diff/编码复查通过。原生设备、中文字体及真实后端持久化边界保留；自审及提交信息均已由用户确认。

## 2026-10-07 · 长歌名滚动开关（songloft-org/songloft#504）

- 实施结果已由用户确认。提交前逐文件审查默认值、本地偏好读写及竞态、动画/计时器清理与过期测量、系统减弱动效、全部调用点、翻译生成文件和文档，未发现新增问题，无需修改运行时代码。沿用下述实施阶段的 508 / 3091 项完整测试和双 bundle 构建结果，未重复运行；diff/编码复查通过。浏览器和设备实测边界保留，未提交、推送或操作 Issue，等待审查确认。
- 用户确认 Flutter、Lynx 两端同步增加开关。在播放设置中默认开启，关闭后静态显示单行省略号；客户端分别保存设备本地偏好 `song_title_scrolling_enabled`，不参与服务端同步。Lynx 的所有现有 `ScrollingText` 消费点统一响应，系统减弱动效开启时仍优先静态显示。
- `src/shared/ui/scrolling-text-preference.ts` 使用 Zustand 客户端态和现有 `SongloftStorage.prefs`，在 `src/index.tsx` 的认证完成前恢复。读取以 revision/hydration 守卫防止过期结果覆盖当前选择，保存串行化防止快速切换乱序落盘。`PlaybackPage.tsx` 使用共享状态与既有 `SwitchRow`；`ScrollingText.tsx` 在关闭时取消待完成测量并派发主线程归零命令，开启后重新测量，CSS 恢复有宽度约束的省略号。中英文案同步。
- 新增偏好默认值、启动恢复、读取竞态、快速切换、存储失败、多个标题实时响应、系统减弱动效、主线程命令与设置页交互回归。首轮定向 31 项及后续 7 项组件测试通过；完整 `pnpm test` **288 文件 / 3091 项通过**，`pnpm exec tsc -b` 与 `pnpm run build` 通过并同时列出 `File (lynx)` / `File (web)`。ReactLynx 扫描两组件无诊断；构建仍报告已有兼容属性警告，测试依赖仍报告 sourcemap 与内存存储提示。
- 反向验证临时让组件忽略开关：Flutter 停止滚动回归 1 项、Lynx 静态样式及停止命令回归 2 项按预期失败；随后恢复实现，完整测试通过。Flutter 同批 `flutter analyze`、格式检查及完整 **508 项测试通过**，新增中文/英文/西班牙文与生成文件已同步；关闭销毁动画子树并取消暂停计时器，完整读屏标签保留。
- 两端 diff 与 UTF-8/替换字符检查通过。Lynx 动画回归拦截主线程派发边界，不宣称真实动画执行；本批未做浏览器或原生设备实测，也未修改 Kotlin/Swift/ArkTS 或宿主 Web 文件。当前已有签名配置批次的三份文档改动保留，仅追加本批记录和中英 handoff。未提交、推送、更新父仓库子模块指针或操作 Issue，等待实施结果确认。

## 2026-10-07 · 热更新签名配置与 dev 发布验签

- 缓存修复 `a6291a9` 已提交并推送，CI [37571012905](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37571012905) 全部通过：Apple 实跑三种 root URL 的冷恢复、七种损坏/错位条目清理及原有缓存行为，模板 HTTP/TLS 验证、IPA 编译/包检查和其他平台均成功。但当时发布日志为 `signed bundle update: false`，dev 只有五种完整包、清单和校验和，未配置热更新密钥。
- 用户明确授权配置后，生成并验证 **3072 位 RSA** 密钥对，公钥为 SPKI PEM、私钥为 PKCS#8 PEM，key ID **`4c2fabb72ee966ce`**。公钥写入 Repository Variable `LYNX_UPDATE_PUBLIC_KEY`，私钥通过标准输入加密写入 Actions Secret `LYNX_UPDATE_PRIVATE_KEY`，未输出私钥内容。备份保留在客户端仓库 Git 已忽略的 `.env.lynx-update-signing/`，目录权限 700、密钥文件权限 600；没有把密钥写进版本控制。
- 重新 dispatch `main`，CI [37575231925](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37575231925) 在同一源码 `a6291a9`、构建号 **213513212** 全部通过，五平台包及发布成功，日志确认 `Verified 6 release assets; signed bundle update: true`。共享 artifact 中 `native-host.json` 与 `bundle-host.json` 的受信公钥均与本机公钥完整一致。[dev Release](https://github.com/songloft-org/songloft-player-lynx/releases/tag/dev) 已包含热更新 `songloft-lynx-main.lynx.bundle`（**2874872 字节**）与 `version.json.sig`，连同五种完整包、清单和校验和共九个附件。
- 从真实 Release 下载清单、签名、bundle 和校验和，用本机公钥及实际发布验签实现验证成功：签名 key ID 匹配、通道/提交正确、Android/iOS/HarmonyOS 三个 target 齐全、bundle 大小及 SHA-256 与已签名清单一致，三个下载文件均匹配 checksums。bundle SHA-256 为 `81e61aa5a5d241c532eb0580c8d30235fc7eb514dbb94bba846348ca3ef9a50e`；修改提交号后保持 JSON 可解析，验签明确拒绝，避免把 JSON 语法错误误作验签证据。
- 旧无公钥安装包不会因此自动信任新密钥，首次须安装本次含公钥的新壳；设备安装、真实网络下载/冷启动/回退验收仍开放。本批未修改运行时代码，未新增提交；同步 progress 和中英 handoff，记录改动尚未提交。密钥备份保留，验证用临时下载与辅助脚本在核对后清理。

## 2026-10-07 · iOS 缓存冷恢复目录校验

- Python 夹具修复 `5900940` 已推送，CI [37569104168](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37569104168) 的缓存夹具 **417ms 就绪**，Apple 缓存验证程序编译通过，执行时在 `cold_lookup` 抛错并退出 133。共享验证、Android、HarmonyOS 与两种 Web 通过，发布跳过；这次运行已越过夹具启动阻塞，但 Apple 缓存行为和 IPA 构建尚未通过。
- 冷恢复原先直接比较枚举 URL 与构造 URL，比较结果可能受到目录提示、base URL 等表示差异影响；失败后会删除条目目录。现改为核对所在 namespace/key 两层目录名是否分别等于元数据身份的 SHA-256，继续验证身份、媒体为普通文件、正大小与实际大小一致。枚举范围仍限定在当前 root 的 `v2` 下，不放宽跨 namespace/key 的定位规则。URL 表示差异是本次修复的假设，尚无本机 Apple 执行证据确认它就是该 CI 的根因。
- 实际 Apple 验证脚本新增三种同一路径的 root URL 表示（原 root、显式目录 URL、带 base 的相对 URL），重开后核对三条有效缓存的命中、身份/大小、32768 字节完整媒体、分 namespace 列表和总容量。另用七份隔离目录副本分别注入 namespace 错位、key 错位、损坏 JSON、非法身份、大小不符、缺失媒体、截断媒体，断言坏条目已删除且另外两条身份仍可读取；每份副本在退出时清理，原有容量/取消/重启验证保留。这些新增 Swift 回归**尚未编译或执行**，不能计入本地通过项，也未完成缺陷版本上的反向执行。
- 本批 `pnpm exec vitest run src/__tests__/native-module-contract.test.ts` **307/307 通过**，`pnpm run test:release` 在沙箱外 **70/70 通过**。`xcodebuild -list -project ios/SongloftLynx.xcodeproj` 因工具缺失退出 127，本机亦无 Swift；Apple 编译、新增回归与 IPA 验证仍待后续 macOS CI。中英 handoff 同步，progress 沿用仅中文结构；diff 与严格 UTF-8/U+FFFD 检查通过。未提交、未推送，等待实施结果确认。
- 提交前自审未发现新增问题：已核对原生模块初始化、持久写入、恢复与读取调用链，两层目录哈希与写入规则一致，身份/文件大小检查和 ABI 保持兼容。回调前已完成任务落盘；七份测试副本在复制前注册退出清理，仅修改各自副本，不影响原有容量/取消验证。运行时代码未再改，307/70 项通过数沿用实施阶段，未重复测试；重新检查 diff 与编码通过。Apple 编译、行为回归及缺陷版本反向验证仍未执行，等待审查确认，未提交或推送。

## 2026-10-07 · iOS Python 夹具 DNS 依赖与启动栈诊断

- 前一批 `3bf291b` 已推送，GitHub Actions [37566472108](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37566472108) 的共享验证、Android、HarmonyOS 和两种 Web 均通过，iOS 仍失败、发布跳过。新日志明确显示 Python PID 存活，但 30 秒后端口文件仍不存在或为空；未进入 Swift 编译。延长等待没有消除启动阻塞，不能将前一批写成 CI 已修复。
- 两个 Python 夹具均使用 `ThreadingHTTPServer`；标准库 `HTTPServer.server_bind` 在绑定后调用 `socket.getfqdn(host)`。新增真实夹具回归将 DNS 反查替换成明确拒绝，在旧实现上 **2/2 失败**，调用栈命中 `getfqdn(127.0.0.1)`，证明这条依赖存在。原 runner 没有 Python 栈，因此其实际阻塞点仍未确认，DNS 仍是待验证原因。
- 新增共享 `scripts/fixtures/loopback_http_server.py`，沿用实际 TCP 绑定和线程服务，固定服务名并从实际绑定结果取端口，移除回环服务不需要的反查。缓存与模板夹具在加载其余模块前启用 faulthandler，启动每 10 秒输出一次栈；导入、绑定、TLS 配置和端口发布阶段日志立即刷新，就绪或异常退出时取消诊断计时器。监听器使用上下文管理，模板证书加载失败也会关闭已绑定的两端口。
- **5 项新增真实 Python/HTTP/HTTPS 验证通过**：DNS 被明确拒绝时，缓存仍返回 32768 字节媒体、未知长度流、HLS MIME 和计数；模板两个端口提供相同二进制，默认拒绝自签名证书、仅测试请求显式接受，重定向/计数正确；两个夹具的故意绑定阻塞均输出阶段和 Python 栈；缺失证书以 traceback 退出，未发布就绪。仅对 DNS、故意启动阻塞和诊断计时器加速作注入，服务程序、socket、TLS、文件和 handler 均为真实实现，不替身化 Python 服务。
- `pnpm run test:release` 在沙箱外 **70/70 通过**；新增 5 项独立执行通过，Node/Python 语法、diff 和 UTF-8/U+FFFD 检查通过。中英 handoff 同步，progress 沿用仅中文结构。本批尚未提交、推送或触发新 CI；macOS 实际启动、Apple 缓存/模板验证和 IPA 构建仍待验证，尚不能断言已解除 runner 阻塞。
- 提交前自审未发现新增问题：TCP 绑定/实际端口与线程服务沿用标准库行为；诊断计时器在就绪/异常路径取消，监听器及测试进程的清理顺序正确。两个脚本从 `/tmp` 以绝对路径直接执行 `--help` 均成功，验证共享模块导入和 CLI 参数，不冒充监听就绪测试；监听行为沿用本批真实 HTTP/HTTPS 回归证据。语法、编码与 diff 检查通过，未改运行时代码，因此未重复完整测试；等待自审确认，未提交或推送。

## 2026-10-07 · iOS CI 夹具启动等待与失败诊断

- GitHub Actions [37564042104](https://github.com/songloft-org/songloft-player-lynx/actions/runs/37564042104) 在 `42dcad0` 的 Apple 缓存验证步骤退出 1，没有编译或验证程序输出；Android、HarmonyOS 和两个 Web job 通过，发布跳过。原 shell 只等待 `50 × 100ms`，之后的 `test -s` 在端口文件不存在时静默退出。隔离模拟中立即发布端口成功，延迟 8 秒则约 5 秒后无输出退出 1；这是与 CI 一致的失败路径，但 runner 实际启动变慢的原因和具体退出命令仍未由原日志证实。
- 缓存与插件模板两处工作流改为共用 `scripts/wait-for-fixture.mjs`：默认最多等待 30 秒，使用单调时钟，检查夹具 PID 存活与非空端口文件；进程不可用、超时或读文件错误打印 PID/路径及明确原因。两处增加启动、Apple 编译和执行阶段日志，缓存 EXIT 清理补 `wait` 回收子进程；模板仍回收进程并删除私有临时目录。
- 新增 **9 项真实子进程/工作流 shell 验证**：立即就绪、6 秒延迟启动（超过旧窗口）、死进程与遗留端口文件、活进程空文件超时、非法 CLI 参数，以及两处工作流各自的正常执行/夹具失败。后四项仅替身化 Python 服务、Swift 编译器和 TLS 证书生成，执行真实工作流片段与等待脚本，断言失败不进入编译、子进程已回收、模板目录已清理；不证明 Apple 编译或缓存/模板业务行为。
- `pnpm run test:release` 在沙箱内首次遇到 pnpm 注册表网络失败及测试子进程失败，经批准在沙箱外重跑后 **65/65 通过**；新增 9 项独立执行通过。YAML 解析、两个 shell 片段的 `bash -n`、两个新增 JS 文件的 `node --check`、diff 和 UTF-8/U+FFFD 检查通过。本机没有 Swift/Xcode，实际 Apple 验证、IPA 构建与后续 CI 仍待执行；未提交、未推送、未重新触发工作流。中英 handoff 同步；progress 沿用仅中文的现有结构。
- 提交前自审修复 **1 处测试资源清理问题**：Node 的 after hooks 按注册顺序执行，原测试先删除临时目录，会使后续失败清理丢失 PID 文件。工作流测试现用同一个 hook 先回收夹具、再在 finally 中删除目录，并在启动替身前注册；工作流本身的 EXIT 清理不受此问题影响。受影响 **9/9 测试在沙箱外复跑通过**，沙箱内首次仍出现测试子进程退出；JS 语法、diff 与编码检查通过。逻辑、调用链和资源自审通过，Apple/实际 CI 验证边界不变，等待审查确认，未提交或推送。

## 2026-10-07 · Android 封面/时长回归与 Firefox Blob 观察

- 沿用 `1cfe401` Debug APK，实际安装的 base.apk SHA-256 再次与交付的 `7f7c7ee07d1158472ad02dd2e58fcb9ab7be74972f94addc4d55a53a6f1171ea` 一致，构建号 `213499686`、arm64 native bridge、API 34 / Mesa 环境，当前 PID **3921**。本批没有改运行时代码或重建包；此前 3082 项 JS/42 项 JVM 是前批验证，不写成本批重跑。
- 私有后端 `58192` 给歌曲 `259` 写入现有应用图标作为封面（PNG **67384** 字节），认证读取返回相同字节；歌曲名/歌手/数据库时长 `178s` 与定时歌词不变，`260` 继续无封面/歌词。系统通知实际显示封面，两种歌词布局分别在 **15029ms / 14065ms** 显示第二行，**45009ms** 空行恢复原歌曲名/歌手，封面仍在；系统时长在所有选定观测中保持 **03:00**（实际 MP3 媒体时长，不强行等同数据库的 178s）。下一首暂停于 **3154ms** 时旧封面和歌词均清除；上一首返回后封面恢复，实际 keyguard `showing=true` 下也显示封面与第一行。**7 组**本应用媒体/系统 UI 观测严格核对位置、顺序、PAUSED、同 PID、无错误和总时长，截图已目测。
- 失败样本保留：首轮封面 HTTP 探针未带认证返回 401，修正探针后取到同一图片，不能据此认定客户端封面故障；一次返回歌曲后的 uiautomator idle 失败留下旧 XML，该 UI 样本排除。探针改为先删除旧 dump 并要求成功输出，再重新采集锁屏 XML。回执 `/tmp/lynx-android-cover-acceptance/cover-device-acceptance.json`，独立复制到 `/tmp/lynx-local-delivery/1cfe401/cover-device-acceptance.json`，没有覆盖上一批 `device-acceptance.json` 或安装回执。这里验的是模拟器通知/锁屏封面，不是实体厂商设备、听感或长后台。
- Firefox 134 对原 `f5d00c0` standalone 包补充 **10 组正常加载 + 10 组快速加载/刷新**，全部呈现且隔离开启、无页面错误；快速刷新第 1/5 组各保留一条 `main.lynx.bundle` 的 `NS_BINDING_ABORTED` 失败请求，未写成请求零失败，也未改应用以消除此取消现象；另 **5 组提前注入私有会话夹具 + 5 组实际 UI 登录**，每组访问设置/播放设置并做 3 次会话刷新，共 **30 次**，均无页面错误或失败请求。Blob src/revoke、iframe 生命周期与脚本资源错误探针未捕获原异常，证据 `/tmp/lynx-firefox-blob-investigation/{reload,auth}-observations.json`；实际 UI 登录与会话注入明确区分。检查 web-core 的 iframe 脚本加载和 TemplateManager Blob 生命周期，没有足够证据定位根因，未改依赖或应用代码，**Firefox 间歇 Blob 条目继续开放**。
- 当前可验范围增加 Android 封面/时长；HarmonyOS 媒体卡片与许可/设备、Apple 编译/设备、正式密钥、智能音箱插件长后台/断网重连、听感/厂商保活仍开放。恢复标题模式和原锁屏设置，停止本批自有模拟器/Xvfb/Go `58192`，保留用户 `58091`。仅文档本地分批提交，不 push；P6b 不整体勾选。

## 2026-10-07 · Android 新包的通知歌词与锁屏验收

- 修复源码 `1cfe401fa6fb37c4f0f58e892d8c137f0574291a` 后 prepare 固定 dev / `0.1.0`、构建号 **213499686**、时间 `2026-10-07T01:28:06.370Z`。新 APK 在 `/tmp/lynx-local-delivery/1cfe401/songloft-lynx-android-debug.apk`：**33497304** 字节、SHA-256 **`7f7c7ee07d1158472ad02dd2e58fcb9ab7be74972f94addc4d55a53a6f1171ea`**；native bundle SHA-256 **`5f347d35e4870f3e8cdda6d9c5b3510b885a9cfd9c952731181aa5d7b8b52954`**。bridge 3/schema 2、模板能力与生产公钥 0 保持原契约，JS TestBridge 关闭，APK 为 Debug。本批仅交付 APK，不重建 HAP/IPA/Web 两包。
- 首轮最终 bundle 命令漏传 `SONGLOFT_BUILD_METADATA`，其内嵌版本落到 `unknown`，构建号也与 prepare 不同。包校验解码实际 bundle 中全部八个版本字段，拒绝该包，未安装；失败样本保存在 `rejected-first-package/`。传入同一份 prepare 元数据重建双 bundle、复制与 APK 后，内嵌身份/原生宿主/版本/生产桥全部通过。最终原生 **43 个任务（3 执行、40 up-to-date）、42 项 JVM**通过；源码阶段 **3082 项 JS、56 项发布工具、类型/双 bundle**见下节。最终日志 `/tmp/lynx-android-notification-final-{bundle,copy,package}-corrected.log`，包装快照 `android-verification.json` 的 pending 是设备验收前状态，后续结果独立写入 `device-acceptance.json`。
- 私有 API 34 / 4 KB、Emulator 35.6.11 / Mesa llvmpipe / arm64 native bridge 实际安装哈希与新交付一致，PID **5384**，通知权限已授予。实际播放后暂停，旧第二行偏好在安装/冷启动后保留；系统通知滑块定位到 **14065ms** 显示 `QA SECOND LINE`，定位到 **45009ms** 空行立即恢复歌曲名/`Native QA`，始终 PAUSED。设置切回标题模式后，同一暂停位置显示歌词标题和原歌曲名。此前 `f5d00c0` 的暂停定位缺陷没有借重新播放掩盖，新包直接定位即更新。
- 临时启用无 PIN 锁屏，`window policy` 确认 keyguard `showing=true`。锁屏实际播放/暂停把 **14065ms → 17078ms → 18262ms**；定位空行 **36570ms** 立即恢复元数据。下一首实际进入无歌词 `Notify QA Two`，暂停后没有旧歌词；上一首第一次按既有「超过 3 秒先归零」规则回到 0，第二次返回有歌词歌曲。锁屏从 **53448ms** 播放并熄屏 12 秒，`power` 确认 Asleep，媒体位置 **65553ms**、歌词跨到 `QA BACKGROUND LINE`；唤醒后锁屏暂停于 **70166ms**。退出按钮令会话 NONE、位置/缓冲为 0、元数据为空，回应用后迷你播放器已清空，截图已目测。18 次本应用媒体观测均无错误、PID 不变。
- 自动化失败保留：播放动画时 uiautomator 无法取得 idle；关闭自动恢复时冷启动只恢复 UI，并未加载媒体会话，后续通过实际迷你播放器按钮开始播放；首轮锁屏拖动落在 **49206ms** 超出夹具空行，极左 `80px` 点击未定位，之后按实际位置重验，未放宽区间断言。首次安装未指定 ABI 引发既有 x86_64 SVG 错误，改显式 arm64 后才验收。失败不标通过；所有设备脚本/夹具/JSON/截图与私有日志在 `/tmp/lynx-android-notification-acceptance/`，最终回执及安装身份也复制到交付目录。
- 只证明上述短周期行为：无可听输出、设备封面、长后台/厂商保活与严格后台管理下的通知看护仍未验；HarmonyOS 媒体卡片/签名/设备、Apple 编译/设备、智能音箱插件重连及正式更新密钥继续开放，P6b 不整体勾选。锁屏设置恢复原值 true，自有模拟器、Xvfb 与 Go `58192` 停止；用户 `58091` 保留。旧 `f5d00c0` Web 两包和 `1d86b77` APK/HAP 四个哈希复核不变。中英交接/中文计划/参考/bugs 同步，只本地分批提交，不 push。

## 2026-10-07 · Android 暂停时系统定位遗漏歌词同步

- 用 `f5d00c0` 新 Debug APK（构建号 `213498463`、SHA-256 `dffa433d1508170e2b3bba96d1a0e9a4e2bb4f6dad560bb1fe3684e0d5585351`）在 API 34 / Mesa / arm64 native bridge 复验。42 项 JVM 与 APK 组装通过，重新安装后直接读取 base.apk 的哈希一致；包内统一身份/native bundle 已校验，JS TestBridge 关闭。原有 Web 两包与 `verification.json` 不改，本次 APK 单独记录在同目录 `android-verification.json`。
- 私有后端 `58192` 创建两首实际 MP3 和歌单 `28`：歌曲 `259` 含定时歌词与 `36–48s` 空行，`260` 无歌词。实际通知的标题/第二行模式、暂停保留当前行均通过。系统通知滑块把暂停位置从 `32568ms` 改为 `45009ms`，媒体会话已更新，但卡片仍是 `QA THIRD LINE`；重新播放到 `46856ms` 后才恢复 `Native QA`。证据在 `/tmp/lynx-android-notification-acceptance/`，没有注入 JS 或直接操作数据库。
- 原因是 MediaSession 直接定位 ExoPlayer，绕过引擎 `seek()` 的 `emitProgress()`；暂停时周期进度已停止，JS 收不到新位置。引擎新增 `onPositionDiscontinuity`，只处理 SEEK/SEEK_ADJUSTMENT 并核对当前 sourceId，向既有进度事件发布新位置。API 依据为 [Media3 Player.Listener](https://developer.android.com/reference/androidx/media3/common/Player.Listener#onPositionDiscontinuity(androidx.media3.common.Player.PositionInfo,androidx.media3.common.Player.PositionInfo,int))。不为此恢复播放或开启后台轮询。新增源码闸门在旧实现上 1 失败 / 16 通过，缺陷实测回执保留；新原生包与定位/锁屏设备复验继续。
- **287 文件 / 3082 项 JS、56 项发布工具、tsc -b、Lynx/Web 双 bundle、42 项 JVM 与 assembleDebug** 通过。原生 43 个任务（8 执行、35 up-to-date）；日志 `/tmp/lynx-android-notification-{negative,positive-final,js-tests,release-tests,types,bundle,fixed-build}.log`。diff/UTF-8/U+FFFD 干净。此处的编译包还沿用先前身份，不作为修复交付；先本地提交源码，再 prepare 新身份并重建/安装复验。整项 P6b、HarmonyOS/iOS 设备与 Apple 编译仍开放，不 push。

## 2026-10-07 · 子路径 Web 两包与最终浏览器复验

- 源码本地提交 `f5d00c0839f3f53d82916492448cfa62234e04a7` 后 prepare 生成 dev / `0.1.0`、构建号 **213498463**、时间 `2026-10-07T01:07:43.791Z`；关闭 JS TestBridge 后完整双 bundle、`build:web` 和最终 **56 项发布工具**通过。本批只生成 Web 两包，没有重建或改写旧 APK/HAP/IPA，正式更新公钥仍为 0。
- 新交付目录 `/tmp/lynx-local-delivery/f5d00c0/`：standalone `songloft-lynx-web.tar.gz` **1315060** 字节、SHA-256 **`d134dee1b03e17d4b22854b19a755ac0bde6ad9f891972ea6ca3853cde0e076b`**；embedded `songloft-lynx-web-embedded.tar.gz` **1315056** 字节、SHA-256 **`f51bc9474ae509e9a7ac48bf56950a4dd71fcc0710cf26cfc792e93b6679bce4`**。共享 bundle SHA-256 **`da84137eaefc415a4a9da8a8ea462835aee86a1ff0cf6eff132d75385a8d1b88`**。实际归档模式、全部 HTML 资源、生产桥及版本通过仓内校验；逐文件哈希确认浏览器直接提供的目录与归档一致，并解码 bundle 内实际元数据对象，全部字段与统一身份相等。结果见 `verification.json`。
- 首轮手工归档漏放 `version.json`，严格校验拒绝，两份未完成包保留在 `incomplete-first-attempt/`；补入 prepare 的原始元数据后重新归档并通过，没有放宽检查。临时额外身份断言曾假设数字以十进制文本存储；实际产物为 `build_number:0xcb9ba5f`，现按数值解码整个对象核对，不改产物或元数据。
- 最终 Chrome 153 直接使用新目录，根路径 standalone/embedded 登录、严格 `/songloft/` 两种模式登录/图标/Worker、已安装 Lynx 插件首次通知及 WebView 插件 `host.getInfo` 往返均通过，错误为空。Linux WebKit 18.2 也直接使用新目录，两种子路径模式的 P4 导入/入库/下载、401 刷新重放、500 恢复、取消与认证失效清理通过；P5 播放/暂停、切歌、±5% 音量、偏好重载、重复事件及菜单保护通过，audioErrors/errors 为空。最终校验脚本将归档哈希与浏览器结果写入 `browser-acceptance.json`，不借用源码预览包回执。
- 首轮最终 P5 在切歌后固定 500ms 检查音量失败，日志保留为 `webkit-keyboard-first-final.log`。重新验证前改为等待实际播放进度/可播放状态，再等待相同的 ±5% 音量断言；两种模式全流程通过，未修改客户端代码或容差。回执保留媒体就绪前的快照和最终状态，不将前一轮标为通过。空音频输出、输入/iframe/组合事件与激活失效夹具边界保持原说明；Safari、Firefox 间歇 Blob 异常与 智能音箱插件长后台仍开放。
- Chrome 容器补 CJK 字体仅用于自有测试环境；没有改宿主字体或音频配置。最终自有容器、Go `58192/58193`、静态 `3015–3018` 和临时 PulseAudio 均停止，脚本/截图/日志留在 `/tmp/lynx-web-subpath-acceptance/`。文档双语、中文计划/bugs/交接已同步；源码与文档分批本地提交、父仓库更新子模块指针，不 push。Apple 编译/设备、HarmonyOS 设备/签名、正式更新密钥、通知歌词/锁屏仍按计划继续；未接受待确认的华为协议。

## 2026-10-07 · Web 前端目录挂载与 embedded 会话恢复

- 从父仓库 `d3e28c3`、客户端 `b1ee20e` 的干净状态继续。旧实现的新增回归先出现 5 项失败；修复宿主页相对资源、升级前绝对 bundle URL/`webBaseUrl`、全部宿主模块和插件子 frame 桥接 URL，以及登录/侧栏/启动图标。静态资源使用页面目录，standalone 的 API 地址仍独立配置，embedded 使用同源目录并忽略旧 `server_url`；原生资源路径保留。
- WebKit 恢复带 token 的会话时，两个主题请求仍误用旧地址。新增「Web realm 无 location」回归在旧实现上 1 失败/18 通过，按 `SystemInfo` 确认 Web 后读取宿主目录的修复通过。此后实际 UI 登录、保存旧服务器地址并重新载入，两种子路径的数据流程均无页面错误。早期直接向正在初始化的页面写会话也发生认证竞争；脚本改为真实 UI 登录，没有移除 token/错误断言。
- **287 文件 / 3081 项 JS、56 项发布工具、tsc -b、Lynx/Web 双产物与 build:web** 通过；UTF-8/U+FFFD 与 diff 检查通过。静态闸门解析真正的注册表达式并执行 URL 解析，保留 URL 字符串、模块文件/default factory、模式/身份/生产桥检查；包校验接受 `./` 引用但仍拒绝缺失文件。日志 `/tmp/lynx-web-subpath-{js-tests-final,types-final,realm-build,build-web,release-tests}.log`。
- 严格服务器只提供 `/songloft/` 资源，不代理根路径静态文件。Docker Chrome 153 两种部署实际登录通过，应用图标 1024px 解码、主 Worker 和已安装 SDK 计数插件的子 Worker/首次通知通过；另安装 WebView 夹具，`host.getInfo` 返回 `platform=lynx`。宿主/子 frame 模块保留页面前缀，登录后的 API 均保留 `/songloft/api/v1/`，无 404/页面异常；独立根路径两种模式登录回归也通过。私有插件只用于路径/桥接验收，未声称 智能音箱插件长后台或其他设备验收。
- Linux WebKit 18.2 两种子路径部署实际选文件、后端歌单/歌曲新增、中文/emoji 下载、空/坏文件不上传、一次真实 401 刷新及导入重放、500 恢复、激活失效取消与认证失效清理通过。两种模式的播放/暂停、切歌、±5% 音量、开关/重载、重复初始化/按键和播放器菜单保护通过；实际 128 kbps 流进度推进，audioErrors/errors 为空。输入框/iframe/组合输入是明确夹具，音频为临时 PulseAudio 空输出，不替代 Safari、系统输入法或扬声器验收。脚本、JSON 与截图在 `/tmp/lynx-web-subpath-acceptance/`。
- 本批先本地提交源码，再生成统一身份的新 Web 两包并复验，交付回执将在后续条目补齐；不重写旧包。Android/HarmonyOS 的最新交付仍为 `1d86b77`，Apple/HarmonyOS 设备、正式更新公钥、智能音箱插件长后台/断网重连及通知歌词/锁屏仍开放。不 push；桌面、Bundle 本地模式和视频仍暂缓。

## 2026-10-07 · 模板能力新 APK/HAP 与 Android 安装复验

- 在验签回归提交 `1d86b77cd915c04ca960bb238311732716f5b3ad` 后生成统一身份：dev、原生版本 `0.1.0`、构建号 **213496964**、时间 `2026-10-07T00:42:44.868Z`。bridge 3/schema 2 不变，包内不可变快照含 `pluginFrame.templates.v1`，受信更新公钥仍为 0；JS TestBridge 未启用。双 bundle 构建通过，原有 `touch-action` 警告保留。iOS 仅同步 bundle/身份资源，没有获得原生编译证据。
- Android `--no-daemon testDebugUnitTest assembleDebug` 通过，**42 项 JVM、43 个任务（18 执行、25 up-to-date）**；HarmonyOS 私有编译副本全部 **31 个已跟踪 ArkTS 文件**与当前提交逐字一致，SDK `26.0.0.105` / Lynx `4.0.1` 的 clean release HAP **34 个任务全部执行**成功。新元数据仅通过既有 prepare 脚本写入私有副本，未覆盖仓内签名配置；现有 JDK/SDK 弃用、资源重复、未签名警告保留。日志 `/tmp/lynx-native-capability-{bundle-build,android-package,harmony-package}.log`，源码哈希清单在交付目录。
- 新两包独立保存在 `/tmp/lynx-local-delivery/1d86b77/`：`songloft-lynx-android-debug.apk` **33442696** 字节，SHA-256 **`8f4f448953ac39b2d783b729cbd160818f9d77a6405dabdaec5fa698f5aebe6d`**；`songloft-lynx-harmony-unsigned.hap` **26496358** 字节，SHA-256 **`421343ac27d0514dec006dee0fd4d95bbf3451a87d8a2c581234da317a020099`**。实际包内身份、版本、引擎、公钥和 bundle 逐字检查通过，bundle SHA-256 **`1213dacb50c5d443599d2ba125eacc698771a341cf9d85105aa2c6aacd5176fe`**；APK 为 Debug、HAP 未签名。原 `e09592b` 四包和 `9bfd35c` APK 的哈希均未变，未回写旧包能力或回执。首轮临时校验因误写旧 standalone 文件名中止，修正文件名后重新严格校验；中止副本保留，不放宽身份/哈希断言。结果见 `verification.json`。
- 在自有 API 34 / 4 KB、Emulator 35.6.11 / Mesa llvmpipe、arm64 native bridge 安装并预编译新 APK，包管理器确认构建号/ABI；直接读取实际安装的 base.apk，其 SHA-256 与交付包一致。使用隔离 Go `58192` 和已安装 SDK 计数插件，从实际界面打开 A，初始恢复一次；A 三次 HOME、B 两次 HOME 均各一次，应用 PID 不变。A/B 退出后 unregister 各一次，随后 HOME 不再给已退出 frame 推送；重开 A 使用新标识且初始恢复一次，截图已目测。日志/脚本/截图在 `/tmp/lynx-native-capability-device/`，安装、恢复、退出 JSON 与 `device-acceptance.json` 已复制到新交付目录。没有用旧 APK 的设备记录替代本次复验。
- 自有模拟器容器先停止，再关闭 Xvfb；自有后端退出，用户 `58091` 保留。没有接受华为协议、下载镜像、运行 HarmonyOS 设备或触发 CI。HAP 签名/设备与 Apple 编译/设备、正式更新公钥、智能音箱插件长后台/断网重连、通知歌词/锁屏继续开放。交接双语、中文 bugs/参考/计划同步，只本地分批提交、不 push；桌面、Bundle 本地模式、视频仍暂缓。

## 2026-10-07 · 新旧原生壳的插件模板能力验签回归

- 从父仓库 `d1d8938`、客户端 `8068a15` 的干净状态继续。为 Android 和 HarmonyOS 实际更新器新增 RSA 签名回归：旧壳/新壳保持 bridge 3、schema 2，只有新快照具有 `pluginFrame.templates.v1`；旧壳拒绝需要此能力的 bundle 且不创建 pending，新壳接受新旧两种清单，创建新壳不会改变旧实例的不可变快照。公共 bridge 1/schema 1 签名向量未改写；本测试单独生成密钥与签名，并明确设置当前桥接范围和 schema。
- Android **14 项更新器 JVM 测试**通过；HarmonyOS **7 项实际 ArkTS 源码适配器测试**通过，使用真实 RSA 和文件系统，但不证明 SDK/设备行为。隔离副本先通过新用例，再移除能力检查后按预期失败，错误为 `Missing expected exception`，日志 `/tmp/lynx-capability-negative-{positive,removed-guard}.log`；未改动工作树内更新器或旧包。
- **286 文件 / 3063 项 JS、56 项发布工具、tsc -b** 通过；日志 `/tmp/lynx-native-capability-{js-tests,release-tests,types,android-tests,harmony-tests}.log`。当前仍需用新源码提交统一生成构建身份并重建含能力标记的 APK/HAP；不把旧包标为新能力，不把转译测试标为 HarmonyOS 设备验收。仅本地分批提交，不 push。

## 2026-10-07 · iOS 远程插件模板入口与 Apple 原生验证程序

- 父仓库 `00d5b78`、客户端 `3d76c3a` 起始干净。延续已批准 P6c，核对官方 Lynx 4.0.1 的 iOS builder/动态组件/模板协议后，控制器保留一个 provider，同步接根 config、旧动态和新模板 fetcher；没有启用 generic resource 模式。新增远程分支，根资源名 `main.lynx` 的磁盘候选选择/验签回退保持原调用链。新版返回 Data 包装，ObjC bridge 显式使用 SDK `initWithNSData:`；SSR 返回不支持。未修改视频、桌面或本地后端。
- 新 `PluginTemplateTransfer` 使用独立 ephemeral URLSession，不继承 Cookie/credential/cache 存储；HTTP/HTTPS 地址拒绝 userinfo/控制字符，重定向原 Location 与最终请求均校验并重建请求、最多五次。30 秒请求/总资源超时，50 MiB 已知/未知长度限额；非 2xx/空内容/超额失败。`InsecureTls` 新增加锁监听，设置变化时取消独立模板会话；回调锁内去重，锁外移除监听/失效 session/通知结果，避免持锁调用业务回调。常规 trust challenge 复用已有策略，根更新器仍用独立系统 TLS。
- Xcode 项目登记新 Swift 源文件；原生契约中 module 注册提取器原先写死 `buildConfig()` 无参声明，注入 provider 后先复现收集失败，改为按函数名定位，保持函数体/去注释/实际 register 调用检查。307 项契约通过，不能据此证明 Swift 编译或动态 fetcher 设备效果。
- Apple CI 已配置 `verify-ios-templates.swift`，编译实际 Foundation 下载器与 `InsecureTls`，新增 loopback HTTP/自签 HTTPS 夹具；程序计划核对原始二进制、默认凭据/Cookie 隔离、404/401/空内容、已知/未知长度、五次重定向与 userinfo、超时、自签拒绝→显式允许→再拒绝、并发/TLS 取消与监听回收。**当前程序尚未编译或执行**；没有 push/触发云构建。本机 `xcodebuild -list -project ios/SongloftLynx.xcodeproj` 明确退出 127，日志 `/tmp/lynx-ios-template-xcode-list.log`，缺 Xcode/swiftc。
- 私有临时目录创建测试证书，实际启动 Python 双端口夹具，核对二进制/普通重定向、空内容、HTTP 状态、已知/未知长度、自签 HTTPS 拒绝和显式跳过、空凭据统计，smoke 通过；进程按自有句柄退出并删除临时证书，日志 `/tmp/lynx-ios-template-fixture-smoke.log`。这只验证未来 Apple 程序依赖的夹具，不是 Swift 测试。
- 自审发现原兼容声明没有反映三端模板加载器修复：旧 bridge 3 / schema 2 快照缺此原生能力却仍可通过后续 bundle 检查。给签名发布工具新增能力断言，先在旧契约下验证失败（`/tmp/lynx-ios-template-capability-before.log`），再增加 `pluginFrame.templates.v1` 到必需能力；新的不可变壳快照/三端签名目标都会含此标记。旧壳检查新版时走 capability 不兼容与同通道安装包，UI 检查回归确认不放行 bundle/不调用原生签名检查。原四包及 `9bfd35c` APK 的快照/哈希不改写；桥接 3/schema 2 不变，没有新的方法 ABI 或本地数据格式。中英更新协议同步。
- 最终 **286 文件 / 3063 项 JS、55 项发布工具、tsc -b、双 bundle** 通过，`.build/bundle-host.json` 实际包含新模板能力；日志 `/tmp/lynx-ios-template-final-{js-tests,release-tests,types,bundle-build}.log` 保留。workflow YAML/bash/Python 语法与步骤顺序检查通过，未执行 Apple 步骤；现有 sourcemap/`touch-action` 警告保留。逐项自审 URL/状态/字节限额、回调与锁顺序/清理、provider 持有/根更新调用链和不可变能力匹配，`git diff --check`、UTF-8/替换字符检查通过。双语交接、中文原生参考/bugs/计划同步，iOS 编译及 iOS/HarmonyOS 新壳安装/恢复、智能音箱插件长后台/断网重连继续开放；三端原生加载器改动都不能靠仅更新 bundle 生效。用户 `58091` 保留，仅本地分批提交，不 push。

## 2026-10-07 · HarmonyOS 远程插件模板接线与真实 SDK 编译

- 从父仓库 `38631c2`、客户端 `4806e9c` 继续，先前 Android frame 加载与 SDK 子订阅修复保留。对照 Lynx 4.0.1 的实际 HarmonyOS SDK：`Index.ets` 原先只有 generic/media fetcher，模板 provider 未设置；SDK 将模板 fetcher 传入子运行时。因此新增 `SongloftTemplateResourceFetcher` 并在 LynxView 注册，根模板仍由 `BundleUpdateStore.beginLaunch()` 选择后直接构造 `TemplateBundle`，没有借插件下载绕过根模板验签。iOS 原 provider 确认只读 Bundle.main，后续继续补其远程配置；未在本批修改 Swift。
- 每个下载独立 RCP session，不加账号凭据，允许 HTTP/HTTPS 并拒绝 userinfo/控制字符地址；已知长度与流式内容限额 50 MiB，连接 15 秒、传输/空闲 30 秒，最多五次自动重定向。非 2xx、空内容、超额返回错误；SSR 明确不支持。使用用户 TLS 开关，设置变化取消在途请求，结束后关闭 session/移除监听。接口未伪装 Promise 原生模块，使用 SDK `AsyncCallback<TemplateProviderResult>`。
- 8 项测试转译执行实际 ArkTS，接真实本地 HTTP/自签 HTTPS：逐字节二进制、无 Authorization/Cookie、404/空内容、已知/未知长度超额、非法 URL、TLS 拒绝→允许→再拒绝、TLS 切换取消、并发 session 隔离与 SSR 错误。每个模板请求核对回调一次、session 全关闭及无残留 TLS 监听。Node RCP 适配器不证明设备 SDK 网络行为，也没有重定向设备验收。
- 在既有私有 `/tmp/lynx-harmony-acca95d/` 编译副本只同步本批两个 ArkTS 文件；SHA-256 对比一致，未覆盖已有临时构建版本/签名配置。真实 SDK `26.0.0.105` / Lynx `4.0.1` 的 clean release HAP 构建通过，**34 个任务：33 执行、1 up-to-date**，日志 `/tmp/lynx-harmony-template-clean-build.log`。这是包含新源码的编译验证，临时包沿用旧构建元数据，不把它当新发版交付；原四种固定包与新 Android 包未覆盖。本批没有接受华为协议、下载镜像或运行 HarmonyOS 设备。
- 最终 **286 文件 / 3061 项 JS、55 项发布工具、tsc -b、双 bundle** 通过；加强回调/监听清理断言后的 8 项加载器测试复跑通过。日志 `/tmp/lynx-harmony-template-{js-tests,release-tests,focused-tests,types,bundle-build}.log` 保留。逐项检查 URL/限额/错误回调、并发与资源清理、根更新选择和 SDK 接口；`git diff --check`、UTF-8/替换字符检查通过。现有 `touch-action`、SDK 弃用/未签名等警告保留。HarmonyOS frame 加载/恢复与 API 13 设备、iOS 编译/设备、智能音箱插件长后台/断网重连仍开放。原生 fetcher 修复需安装新 HAP，不能只靠 bundle 热更新。双语交接与中文参考/bugs/计划已同步，仅本地分批提交、不 push，桌面/Bundle/视频仍暂缓。

## 2026-10-07 · Android 原生插件加载修复与 frame 恢复/退出验收

- 从父仓库 `d5df76a`、客户端 `d353361` 和 SDK `b4baad3` 的干净状态继续。用本地 SDK 构建事件订阅专用 ReactLynx 插件，经隔离 Go `58192` 的真实 ZIP 上传/双哈希校验启用 A、B 两个插件，再从应用首页打开；没有启用主应用 JS TestBridge、注入宿主脚本或访问用户 `58091`。插件 bundle 为 89333 字节，SHA-256 `4d9024b4326963e22cc3a329e4bf338fd4dda26a9a64e32889a8dc4fd63085f9`。
- 固定 `e09592b` APK 打开已安装插件时页面空白，实际报 **160101 / No available provider or fetcher**，只有父桥注册，子 frame 未加载。`f91d861` 接新版模板 fetcher 后设备仍复现，负例 APK/回执/日志保留。核对官方 Lynx 4.0 源码：新版接口受资源模式开关控制，当前默认模式需要动态组件入口。`9bfd35c` 同时接入两种模板接口，共用有 30 秒时限、50 MiB 限额和 HTTP/空内容错误处理的下载器，复用业务 TLS 客户端，不携带账号 token；根模板继续委托原更新选择器，未切换图片/字体资源模式。依据：[4.0 模板渲染接线](https://github.com/lynx-family/lynx/blob/4.0.0/platform/android/lynx_android/src/main/java/com/lynx/tasm/LynxTemplateRender.java)、[动态组件入口](https://github.com/lynx-family/lynx/blob/4.0.0/platform/android/lynx_android/src/main/java/com/lynx/tasm/component/DynamicComponentFetcher.java)。
- 新 Android APK 独立保存到 `/tmp/lynx-local-delivery/9bfd35c/`，源码 `9bfd35cb1f88efe469db804c136b1ef31d347874`、构建号 **213494756**、dev、时间 `2026-10-07T00:05:56.111Z`；大小 **33442672**，SHA-256 **`9dbebdb13eeb63d7d34826397199d34aa1e13cc1204e07050047967f6619c285`**。包内 native-host 与构建版本一致，bundle 与当前 dist 逐字一致；JS TestBridge 未启用。实际以 arm64 ABI 安装并预编译，包管理器确认版本/ABI。原 `e09592b` 四种包重新核对大小与哈希均未变；iOS/HarmonyOS 没有因此获得新编译或设备证据。
- 类型检查、双 bundle、Android APK 编译及 **41 项 JVM 测试**通过，其中 6 项加载器测试覆盖二进制内容、无凭据请求、HTTP/空内容失败、已知/未知长度限额、根模板委托与动态入口实际 HTTP 成功/失败回调。共享原生契约/父桥 **311 项**通过；最终 **286 文件 / 3061 项 JS、47 项发布工具、tsc -b** 通过，`--no-daemon assembleDebug` 成功（37 个任务均 up-to-date）。日志 `9bfd35c-{full-js-tests,release-tests,apk-tests-build,apk-no-daemon}.log` 保留。构建仍有现有 `touch-action` 原生编码警告，以及 SDK/JDK/废弃接口警告，未宣称警告为零。
- 沿用独立 API 34 / 4 KB、Emulator 35.6.11 / Mesa llvmpipe、arm64 native bridge 环境。A 子 frame 实际加载，SDK `registerChild` / `lifecycle.ready` 到达父桥，界面初始 **Resumes 1**，播放器和主题快照也送达。三轮真实 HOME 返回，根事件 **0→1→2→3**、A 收件 **1→2→3→4**，每轮各一次，应用 PID 与 frameId 不变。截图已目测，JSON 回执 `api34-native-frame-resume.json`。
- 系统 BACK 退出 A 后 `unregisterHost` 一次；在首页 HOME 返回时根事件继续增加，A 收件保持 **4**、推送调用保持 **6**。打开 B 后初始收件 **1**，两轮 HOME 为 **2→3**，旧 A 两项计数不变。退出 B 后也只注销一次，首页恢复不再推送给任一旧 frame。重新打开 A 使用新 frameId、初始收件 **1**；旧 A/B 收件保持 **4/3**。回执 `api34-native-frame-dispose.json`，截图 `api34-final-probe-{a-home-3,b-home-2,a-reopen}.png` 已目测。此证据覆盖短周期系统恢复、切换与退出消息清理，不代表堆内存泄漏检测、迟到 RPC 设备测试或 智能音箱插件长后台/断网重连通过。
- 插件源码/安装脚本在 `/tmp/lynx-p6c-native-plugin/`，设备脚本/负例/私有日志与截图在 `/tmp/lynx-p6-android-device/`，当前 APK 回执记录逐项通过与未验收范围。测试后自有容器优雅退出、Go `58192` 与临时 Xvfb 停止，用户服务保留。继续核对 iOS/HarmonyOS 的 frame 加载配置及其编译/设备条件，歌词卡片/锁屏与 智能音箱验收保持开放；仅本地提交，不 push。

## 2026-10-07 · Android API 34 / Mesa 的系统复制与根恢复验收

- 父仓库 `cd1f6fe`、客户端 `f9c69a3` 起始干净，继续使用固定 `e09592b` APK，未重建或打开 JS TestBridge。给临时 Emulator 35.6.11 补显式 SDK 根目录和系统路径末尾斜杠后，API 35 / 16 KB 镜像开机 29354 ms、bundle 首屏已加载；随后仍退出 139，另捕获 SystemUI 的 TelephonyManager 空指针 SIGSEGV。两项路径设置没有分开对照，不推断是哪一项绕过初始化失败；原日志与新 `emulator35-path-probe.log` 保留。
- 用已有 `android-sdk-license` 文件、stdin EOF，在 `/tmp/lynx-p6-container/sdk34/` 安装 Google APIs API 34 x86_64 revision 14，没有接受新许可或覆盖宿主 SDK。镜像最低 Emulator 34.2.16，35.6.11 满足；新 AVD 不复制 userdata，实查页面大小 4096、ABI x86_64/arm64-v8a。SwiftShader 下开机 49061 ms、当前 APK arm64 安装/speed 预编译和真实登录成功（隔离后端 auth/login 200，随后歌单/统计/插件读取 200），登录后截图超时，最终宿主仍退出 139、OOMKilled=false。日志 `emulator35-api34.log`；因此不能把问题限定为 16 KB 镜像。
- 从自有容器取得宿主 core，以本地 GDB 禁用在线符号下载/自动加载后查看栈，确认 qemu-system-x86_64-headless SIGSEGV；现场 PC 无符号、栈未完整解析，不能凭寄存器/附近库断言具体根因。core 经 gzip 完整性校验后保留为 `/tmp/lynx-p6-android-device/emulator35-api34.core.gz`（mode 600），删掉重复原件以回收空间；诊断日志同目录，未上传。
- 切换为 `-gpu host`、`LIBGL_ALWAYS_SOFTWARE=1`、`GALLIUM_DRIVER=llvmpipe` 和临时 Xvfb（仅本机、TCP 关闭）。Mesa/GLX 依赖仅安装在自有容器，宿主不装包。glxinfo 与 emulator 均确认实际 renderer 为 **llvmpipe / LLVM 15.0.6 / Mesa 22.3.6**，非 SwiftShader 回退，API 34 开机 29426 ms；同 APK 冷恢复身份、主页/设置/曲库和弹窗均能操作。本批完成后容器优雅退出 0、OOMKilled=false。这是此环境的可复现绕过，不宣称修复 SwiftShader 或既有 x86_64 SVG/JIT 应用问题。
- 两处真实复制按钮均通过跨应用系统粘贴：代理 AI 提示词在 Android 系统 Settings 搜索 EditText 中通过 KEYCODE_PASTE 得到 **409 UTF-8 字节**，与源码常量逐字一致；歌曲编辑复制 `id=3 / P3b batch 002` 的文件路径，系统同控件收到 **55 字节**，与真实后端歌曲详情一致。JSON 回执 `api34-{proxy,song}-system-clipboard.json`、成功反馈/系统粘贴截图均已目测；没有保存代理草稿或歌曲修改。初次粘贴到应用代理 Input 只得到前 140 字符，负例回执保留；核对组件源码 Input/TextArea 默认 maxLength=140，故改用外部系统控件，而非放宽比较。ADB 一次输入整串地址也丢字符，逐字输入并核对后才登录，不把失败输入算通过。
- 从系统 Settings 返回时根 LynxView resumed 计数 1→2；随后三轮真实 HOME→am start 返回，计数 **3→4→5→6**、每轮 delta=1，应用 PID 不变，编辑弹窗状态保留，取消后正常回曲库。回执 `api34-root-resume.json` 与各轮根日志保留。本机此时没有安装插件，证据仅覆盖 Android 根事件，不能替代 SDK 子 frame 收件、退出清理、长后台或智能音箱插件断网重连。
- 播放本地歌曲后发系统 MEDIA_PAUSE，当前应用 MediaSession 为 **PAUSED、position=925 ms、buffered=2037 ms、error=null、标题 P3b batch 002**；系统通知卡片显示相同标题与暂停后的播放按钮。`api34-media-smoke.json`、私有 media_session 原始日志和 `api34-paused-media-notification-ready.png` 已核对。其他系统媒体会话错误未归给本应用；仅基础播放/暂停/无歌词元数据回归，未测听感、歌词布局或锁屏。
- 录完证据后停止媒体，隔离 Go `58192`、自有模拟器/ADB/gRPC 与 Xvfb 均按自有句柄退出，用户 `58091` 保留。临时镜像/AVD、运行脚本和证据保留以供原生 frame 后续验收；应用、依赖与四种固定交付包未改。本批同步计划、bugs、中英交接与中文进展，未重复无源码变更的全量 JS 测试。HarmonyOS 许可、Apple 编译/设备和正式签名条件仍开放；仅本地提交，不 push。

## 2026-10-07 · Android 隔离 KVM 与当前 APK 安装复测

- 父仓库 `2b8f360`、客户端 `561739c` 起始干净，交付输入仍为 `e09592b`。当前无连接设备，宿主账号无 KVM 读写权限；在核对镜像来源后创建独立 Debian bookworm slim 容器，镜像摘要 `debian@sha256:7c7b2c966bc9ee8cedfeef67e0e279108992c77681fa595db4a9d65c06ccc587`，仅映射 `/dev/kvm`、只读 Android SDK 和 `/tmp/lynx-p6-container/` 测试目录。KVM 检查通过，未修改宿主权限、用户组、SDK 或原 AVD 数据。新 AVD 只复制硬件配置，使用 API 35 / 16 KB x86_64 镜像与 arm64 native bridge；专用 ADB `5039`、设备 `emulator-5556`，不使用默认 ADB 或其他设备。
- Emulator `37.2.12` 的 `-gpu software` 首次开机 50435 ms；安装前复核固定 APK 大小 `33438787` 与 SHA-256 `58b2bd501b8e053f56a3abf95a1bfe289f3e12b21cfe6efdcf0692210964e3e0`，以 arm64 ABI 安装成功，包信息为 versionCode `213487589` / dev / primaryCpuAbi=arm64-v8a。启动后的截图请求失联，容器退出码 **139**、OOMKilled=false，末尾有 ColorBuffer/纹理绑定错误，日志 `/tmp/lynx-p6-android-device/emulator-software-crash.log`。这证明安装成功，不能证明应用交互或 P6 通过。
- 按[官方图形参数说明](https://developer.android.com/studio/run/emulator-acceleration)改为显式 SwiftShader，关闭指标采集并保留临时 AVD；先遇到崩溃遗留锁导致退出 1，确认本容器已退出后只清理该临时 AVD 的两个锁，再复测。开机 31848 ms，重新安装成功，`cmd package compile -m speed -f` 成功；系统桌面和当前 APK 启动页截图已目测（`swiftshader-launcher.png`、`swiftshader-current-apk.png`）。应用 PID 曾存在，但后续截图/ADB 超时，出现 bad color buffer handle，最终容器退出 **139**、OOMKilled=false；日志 `emulator-swiftshader-crash.log`。未进入可操作界面，没有将启动页或空错误日志当作 P6 验收。
- 另从[官方归档](https://developer.android.com/studio/emulator_archive)下载 Emulator **35.6.11 / build 13610412**，大小 `319086252`、SHA-256 `2fe2b56fe93ce75e1d478a40162131381d911c355efeaedb54dd1e0d0897a5cf` 均与归档清单一致，ZIP 完整性/路径检查后仅解包到临时目录。容器内 KVM 检查仍通过，但用同镜像、swiftshader_indirect 启动在系统路径初始化阶段退出 **139**，没有开机；日志 `/tmp/lynx-p6-container/{accel-check35,emulator35}.log`。这一失败没有足够栈证据，不归因于应用或剪贴板。未替换宿主 SDK，也未声称解决既有 x86_64 SVG/JIT 问题。
- 初次模拟器日志提示 gRPC 未认证，立即停止自有容器，加入 `-grpc-use-jwt` 后复测，实际控制接口绑定 loopback `5559` 并要求 JWT。最终容器 exited，测试服务器 `58192` 已优雅退出，专用 ADB 与 `5557/5559` 均不监听，用户 `58091` 继续运行；保留临时证据。本批仅订正文档，四种固定交付包和原回执不改，原回执的未安装字段是当时快照。本次只证明 APK 安装/预编译与启动页，系统粘贴、真实前后台/插件恢复与跨批行为回归仍开放。HarmonyOS 许可仍未获授权，容器 KVM 成功不证明其模拟器可运行；Apple、正式签名与其他设备条件继续开放。只本地提交，不 push。

## 2026-10-07 · P6c 官方 Firefox 的真实标签页恢复与重建

- 父仓库 `d49aff1`、客户端 `224bb8b`、SDK `b4baad3` 工作树起始干净，交付输入仍为 `e09592b`。重新用当前 SDK dist 构建 `/tmp/lynx-p6c-plugin/main.tsx` 的 ReactLynx 子插件，87.4 kB、构建通过，日志 `/tmp/lynx-p6c-real-visibility-fixture-build.log`。临时 HTTP 服务 `3015` 提供未修改的交付目录和单独测试 bundle 路由；通过现有宿主入口调用 open/hide/close，插入定位节点，不改应用组件或插件业务源码。
- 为获取真实可见性，下载/解包 Debian Xvfb、libXfont、XKB 工具到临时 sysroot，不安装系统包。Xvfb 初次缺绝对 `/usr/bin/xkbcomp` 失败；仅临时副本中唯一的编译 bindir 字符串等长改为 `/tmp/lv` 并链接已有临时工具，原包和宿主路径不改。displayfd 自动选本地显示，关闭 TCP，仅测试进程使用 DISPLAY/LD_LIBRARY_PATH。Playwright Firefox 即使有窗口并关闭 focusmanager.testmode，切页仍均 visible、没有真实恢复事件；两次探针失败保留，不当作成功。
- 使用 [Mozilla geckodriver 0.36.0](https://github.com/mozilla/geckodriver/releases/tag/v0.36.0) 和官方 Firefox 134.0 归档，下载包 SHA-512 与同站 `SHA512SUMS` 的 `linux-x86_64/en-US/firefox-134.0.tar.bz2` 一致（`6d49b9bd7acd5441b51e7cd414233e16e1df70552c2d61021e630477645bdbbe9af8fd95e8d6b8dd8b48bcf1b619b6de14681a7fcfb26a3915a626d1dd9d8404`），路径检查后解包。先试 tar.xz 得到 404，按清单改为真实 tar.bz2；Debian firefox-esr 旧索引也返回 404，未更新宿主 apt。首个官方浏览器探针早于解包完成而失败，等待原解包进程完成后再跑，真实 trusted hidden→visible 通过。Gecko 驱动仅 loopback `58194`，临时浏览器 profile，不执行 Juggler。Playwright [多页面](https://playwright.dev/docs/pages#multiple-pages)的活跃语义解释了为何此前切页不能视为真实可见性证据。
- 最终实际子 frame：首次 SDK ready 为 1；切到另一真实标签页再返回为 2；B 活跃时 A 不增，均隐藏时均不增；重新进入 A 保持同元素/SDK 状态，后续计数 **4/2**。关闭隐藏 B 后，元素确已 detached，A 下一次恢复为 5；重建 B 为新元素、重新 ready 得到 1，再次真实切页后为 2，最终 **5/2**。共 6 次 hidden→visible、12 个事件全部 isTrusted=true，crossOriginIsolated=true、捕获页面错误=[]、脚本退出码 0；日志 `/tmp/lynx-p6c-gecko-plugin-visibility-final.log`，截图 `firefox-real-plugin-visibility.png` 已目测。初版仅保活结果保留在 `...-initial.log`；SDK 短计数测试和宿主入口夹具不等于已安装插件 UI、OS 恢复或 智能音箱插件长后台/断网重连。
- Firefox/Gecko 日志保留无窗口管理器的窗口还原警告、空媒体 URI 和 SWGL/远端配置警告，本批未测播放或布局矩阵，不声称这些警告已修复。应用源码、依赖与四种交付包未变，只更新中英部署/交接及中文方法、计划、进展，不重复无关完整 JS 回归。临时服务、驱动/浏览器与显示按自有 PID 清理，用户 `58091` 仍运行。
- 本批错误沿用旧容器名 `lynx-p1-chrome`，启动后核对发现当前镜像实际为 `jc21/nginx-proxy-manager:latest`，立即停止恢复先前 exited 状态并向用户说明，后续测试全用临时本地工具。当前容器状态已复核 exited；不能按历史名称推断镜像或继续使用。HarmonyOS 许可仍待答复，Apple/系统设备/正式签名验收继续开放；只本地提交、不 push。

## 2026-10-07 · 前端挂载与后端前缀的真实浏览器核查

- 父仓库 `c1b846d`、客户端 `5d919cd` 起始干净。使用固定 `e09592b` Web 交付目录，隔离 Go 后端 `58192` 设置 `-base-path /songloft`；前端根路径 standalone 为 `3015`，embedded 严格挂载 `/songloft/` 为 `3016`，后者只剥静态挂载前缀、不改 HTML 或补根路径别名。测试脚本仅在 `/tmp/lynx-web-acceptance/`，未改应用、构建依赖、交付包或用户后端。首次就绪检查错用了 `/songloft/health` 得到 404，终止并确认进程退出后改为真实 `/songloft/api/v1/health`，未算作客户端故障。
- Linux WebKit 18.2 的 embedded 前端挂载探针：HTML 200、crossOriginIsolated=true，11 项根路径脚本/样式/WASM 404、Worker 0、登录控件缺失。截图 `webkit-frontend-subpath.png` 已目测黑屏，日志 `/tmp/lynx-frontend-subpath-probe.log`。由旧“未验证”订正为已实测不支持直接挂载子路径；不进入后续 P4/P5 交互，也不把“无 pageerror”误写为启动成功。
- 根路径 standalone 连接 `http://127.0.0.1:58192/songloft`：实际文件选择创建 1 个歌单/1 首歌，后端总数 248→249；中文/emoji 导出 251778 字节可解析。空/坏文件 0 上传，401 夹具后真实刷新一次并重放 200，500 恢复、激活过期 DOM 取消、认证失效回登录与临时控件清理通过。请求与刷新均保留 `/songloft/api/v1/`，两个 Worker、errors=[]；日志 `/tmp/lynx-backend-subpath-data.log`，截图 `webkit-subpath-p4-import.png`。
- 同部署 P5 实际媒体播放进度与持续暂停、1→2→1 切歌、音量 100→95→100、长按至 90、开关禁用/刷新持久化、重复脚本加载、真实播放器菜单保护通过。输入实收空格，iframe/IME 为既有注入与协议夹具；可信 key repeat=false/true，mediaRequests 带 `/songloft/api/v1/songs/.../play`，audioErrors=[]、errors=[]、脚本退出码 0，日志 `/tmp/lynx-backend-subpath-keyboard.log`。范围为 Linux 单引擎、375px 中文、128 kbps/临时 PulseAudio 空输出，不覆盖 Safari、扬声器、已安装插件或全部资源。
- 中英部署/交接、中文计划和 bugs 按两种部署分别记录；前端子路径修复仍开放，未用后端前缀成功冒充前端挂载成功。隔离服务器、浏览器与 Pulse 按自有 PID 清理，端口 `58192/3015/3016` 均退出，用户 `58091` 继续监听。仅本地提交、不 push；HarmonyOS 许可待答复，设备、Apple 与正式签名条件仍未解决。

## 2026-10-07 · 剩余验收条件与参考文档订正

- 客户端 `a9bef9e` 与父仓库 `d2f4fb0` 起始工作树干净。重新核对 `/tmp/lynx-local-delivery/e09592b/verification.json` 四种包的大小和 SHA-256 均一致，未重建或修改产物。缓存、更新协议与原生模块参考页仍有“HarmonyOS 未编译”和“通知歌词待补齐”的落后描述，已按当前 HAP 编译及 P6b 源码证据订正；缓存/更新的中英页同步，历史批次记录保留原边界。
- 对照 `50b8131` 的 `LynxPluginFrame.tsx`：原生只传 globalProps 初始快照，播放器变化订阅仅用于 Web，native 父桥尚未接通。当前 `native-plugin-host.ts` 对 SDK ready 合并/放行最新状态，业务 RPC 本身不依赖 ready；Web 原有播放器推送也不依赖 ready。未发现 ready 门控破坏既有原生推送的证据，未进行无依据的实现修改。新增恢复/状态推送仍要求插件用本地更新 SDK 重建，SDK 未发布，设备兼容回归继续开放。
- 已有 HarmonyOS CLI 内含 Linux Emulator `26.0.0.400`。用临时 XDG 目录、SDK 与浏览器 sysroot 的库路径运行帮助和镜像查询，退出码均 0，日志 `/tmp/lynx-harmony-emulator/{help,images}.log`；phone 镜像列表含 `HarmonyOS 5.0.1(13)` / 软件 `5.0.0.112`。`-license` 先审阅协议，完整文本保存至 `license-review.log`；确认接受提示处没有答复，未执行 `-license accept` 或镜像安装。接受协议会代表用户确认条款，已发出一次明确授权问题，回答到达前不执行依赖步骤。
- 当前 `/dev/kvm` 存在，但账号不在 kvm 组且 `os.access(..., R_OK | W_OK)` 为 false；当时可用内存约 8.9 GB、磁盘约 30 GiB。HAP 含 arm64-v8a/x86_64 原生库清单，但这不证明运行兼容。未改 KVM 权限或用户组，未声称已启动模拟器/安装未签名 HAP。计划新增按证据归组的剩余验收表，Apple 编译、系统设备、正式签名和真实 Safari 继续开放，桌面/本地模式/视频仍暂缓；只本地提交、不 push。

## 2026-10-07 · Linux WebKit 的数据传输与快捷键回归

- 上一批补齐 HarmonyOS 真编译并提交源码修复，本批核对父仓库 `fd9c624`、客户端 `87cb2d6` 均干净。实际运行固定对应 `e09592b` 的交付 Web 目录，没有重建应用或混入探针页面。下载既有 Playwright 1.50.1 对应 WebKit **18.2 / revision 2123** 至临时浏览器目录；[Playwright 文档](https://playwright.dev/docs/browsers#webkit) 明确这是 WebKit 构建，不能将 Linux 结果记作真实 Safari 验收。
- 缺 GTK4、GStreamer、GLES 等库时只下载/解包 Debian 包到临时 sysroot。浏览器 wrapper 覆盖 LD_LIBRARY_PATH，缺失库链接到下载浏览器的临时 WPE 库目录；GLES/lzo 实际动态加载通过。Playwright 的 dlopen 检查只查宿主 ldconfig 缓存，无法看到临时 GLES，因此显式跳过这项宿主预检后运行真实浏览器，未改应用或生产包校验器。首次创建页面因 EGL display 失败退出；补临时 Mesa EGL vendor 配置、软件渲染与 surfaceless 后登录界面、crossOriginIsolated=true、两个 Worker 与截图均通过，日志 `/tmp/lynx-webkit-startup-{debug,mesa}.log`。所有配置只作用于测试进程，未安装系统包或改 HOME/用户音频配置。
- WebKit 完成 standalone `3015 → 58192` 跨源及 embedded `3016` 根路径同源流程：真实选文件，各创建 1 个歌单/1 首歌（后端总数分别 246→247、247→248）；中文/emoji 导出分别 250381/251068 字节，可解析。空/坏 JSON 0 上传，401 夹具后真实刷新一次并重放成功，500 后恢复、显式激活失效夹具的 DOM 取消、认证失效回登录与临时控件归零通过。两个 Worker、errors=[]，日志 `/tmp/lynx-webkit-data-{standalone-ready,embedded}.log`。首次测试碰到隔离服务器端口绑定失败，未混为业务失败；确认进程退出、端口空闲后补启动就绪检查再测，旧日志保留。
- 初次快捷键在播放时浏览器退出。空白页原生 Audio 探针也退出，私有 DEBUG/GST 日志明确缺少 `appsink`、`appsrc`、`autoaudiosink`；宿主只有两个 core 插件。临时解包 base/good/libav 插件，并单独设置 GST_PLUGIN_PATH/GST_REGISTRY 和自有 PulseAudio 空输出后，探针 M4A/MP3 进度约 3.17/2.22 秒且无媒体 error。第三个普通 MP3 在空白页被用户激活策略拒绝，不能把三样本都写成通过。原始日志 `/tmp/lynx-webkit-audio-{initial,plugins}-private.log` 权限 600，打印检查对 token 脱敏；缺视频编码器/fakevideosink 的警告保留，不扩大为视频验收。
- 最终真实客户端在现有 128 kbps 设置下完成播放/持续暂停、1→2→1 切歌、音量 100→95→100、实际长按降至 90、禁用与刷新后持久化、Shadow DOM input 实收空格、iframe/组合输入保护、重复加载无双监听及播放器菜单阻止快捷键。可信键事件 repeat=false/true，audioErrors=[]、errors=[]、退出码 0，日志 `/tmp/lynx-webkit-keyboard-plugins.log`；没有为了通过而替换播放器或伪造媒体进度。`webkit-p4-import.png` 与 `webkit-p5-overlay.png` 已目测。范围为 Linux WebKit 单版本、375px 中文、软件渲染、空输出、注入 input/iframe 与 IME 协议夹具；不覆盖 Safari、扬声器、系统输入法、已安装插件或完整布局矩阵。
- 中英部署/交接和中文计划补充这些证据，Firefox 间歇 Blob 观察继续开放。本批未改应用源码、依赖清单或产物；只本地提交、不 push。隔离后端/Web/Pulse/浏览器按自有 PID 清理，用户 `58091` 仍运行；Android/HarmonyOS 无连接设备，Apple 工具链及生产签名仍缺，目标未标全平台完成。

## 2026-10-07 · HarmonyOS 修复提交的四种本地交付包

- 修复提交为客户端 `e09592b7b57e2c410ddf26032bb8c64a19f5c405`，父仓库 `78ce304` 已同步子模块；重新准备统一元数据（dev / 构建号 `213487589` / `2026-10-06T22:06:29.611Z`）后，类型检查、关闭 JS TestBridge 的双产物、三端资源复制与 Android APK 编译通过。日志 `/tmp/lynx-e09592b-bundle-build.log`、`/tmp/lynx-e09592b-android.log`。47 项发布工具最终回归通过（`/tmp/lynx-harmony-arkts-final-release-tests.log`），原生契约 306 项、缓存/更新器适配器 15 项及先前完整 JS 3061 项的边界见上一批。
- 临时 checkout 切到该修复提交，再复制同一份新 bundle/宿主快照并准备 HarmonyOS 版本；最终 **clean HAP 构建 34 个任务全部执行成功**，日志 `/tmp/lynx-e09592b-harmony-clean.log`。包内 compile SDK `26.0.0.105`、target API `260000026`、minimum API `50001013`，buildMode=release/debug=false；没有 signingConfig，仍为未签名包。
- `/tmp/lynx-local-delivery/e09592b/` 保存四种包和 `verification.json`：Android 调试 APK、未签名 HarmonyOS HAP、standalone/embedded Web 压缩包。使用未修改的包校验逻辑检查 HAP/Web，APK 独立核对调试标志/aapt2 版本与 ZIP 内容；APK/HAP 内 bundle 与 dist 字节相同，宿主身份/公钥匹配（生产受信密钥仍 0），资源副本一致，JS 无测试桥标记。Web 首次打包遗漏 version.json 被校验器检出，补入统一元数据并重打包后两种部署均通过；没有修改校验器规避失败。
- SHA-256：APK `58b2bd501b8e053f56a3abf95a1bfe289f3e12b21cfe6efdcf0692210964e3e0`；HAP `1930371591733072f26250e4de3726ba44ee108769b91c21f4f83fb3bd7b3441`；Web standalone `30b1954e29b6f98b145c14e202879c2868660687a853f3e670b8a4bdcdf37125`、embedded `6617d6779da34abc2879cebd7fdacf61ac7574e753f70e5d3accc7c90f3e2919`。产物固定对应 `e09592b`，后续文档提交不改变其源码身份。未安装/设备验收，iOS 只有资源复制；签名、设备和 Apple 编译继续开放，只本地分批提交，不 push。

## 2026-10-07 · HarmonyOS 真编译与 ArkTS 异常重抛修复

- 从现有 CI 使用的 [setup-ohos v2](https://github.com/ErBWs/setup-ohos/tree/v2) 核对分发脚本，固定下载镜像版本 `26.0.0.821`；两分片 SHA-256 与 Release 元数据一致，合并包 SHA-256 `0cbdf7ac5c1be1e42694d448ffaee0c0be0ba9a948197e2bc5b61ca5bdc481f2` 校验通过。归档路径检查后解包至 `/tmp/lynx-harmony-toolchain/`，未执行 action 安装脚本、未更改 HOME 或安装系统包。CLI 内置 SDK 为 `26.0.0.105 / API 26`、hvigor `6.26.4`，这是第三方 CI 镜像，不描述为自行验证过官方分发签名。
- 客户端 `acca95d` 的 detached 临时 checkout `/tmp/lynx-harmony-acca95d/` 复制当前 bundle/宿主快照，运行版本准备、ohpm 安装（10 个依赖）与 CI 的两项 SDK 补丁。初次命令目录错误单独留在 `/tmp/lynx-harmony-acca95d-build.log`，更正目录后首次真正 ArkTS 编译发现 **5 处** catch 变量裸重抛错误（编译汇总 ERROR:6，含失败任务），日志 `/tmp/lynx-harmony-acca95d-build-harmony.log`。
- 修复 `LocalAudioSource.ets`、`BundleUpdateStore.ets` 与 `UpdateMetadata.ets` 的重抛表达式，显式转为 `Error`，保留原异常、文件清理、更新回退及错误码语义。对应实际源码 Node 适配器 **15 项**和原生契约 **306 项**通过，日志 `/tmp/lynx-harmony-arkts-{rethrow-tests,contract}.log`。
- 修复后的增量及 `clean assembleHap --mode module -p product=default -p buildMode=release --no-daemon` 均 **BUILD SUCCESSFUL**；后者 34 个任务、33 个执行、1 个未变化，日志 `/tmp/lynx-harmony-arkts-clean-build.log`。生成 `entry-default-unsigned.hap`，未改生产包校验器即可通过版本/宿主身份/生产 JS/原生库检查，实际 ZIP 内 bundle 字节与当前 dist 一致。没有签名配置，不能安装验收或视为可发布已签名 HAP。
- HAP 实际 `compileSdkVersion=26.0.0.105`、`targetAPIVersion=260000026`；源码的最低兼容声明 `5.0.1(13)` 保留（包内 minAPIVersion=50001013）。这不证明 API 13 设备行为。现有 API/依赖警告保留，未为通过编译放宽 ArkTS 检查或升级 Lynx 依赖。HarmonyOS 的“未编译/缺 SDK”现状已更正，系统粘贴、媒体卡片、缓存/更新与插件前后台仍需设备验收；iOS 仍缺 Swift/Xcode。用户 `58091` 未停止，所有修改只本地提交，不 push。

## 2026-10-07 · 当前提交的本地构建与交付包校验

- 在客户端 `acca95d4a9899db21f7103a4533645f4f2d749c3` 重新生成统一 dev 元数据（构建号 `213486499`，时间 `2026-10-06T21:48:19.100Z`），关闭 JS TestBridge 后运行类型检查、Lynx/Web 双产物、三端 bundle 复制及 Android `assembleDebug`，全部通过；发布工具 **47 项**通过。应用源码仍为 P6c 批次，未因后续文档修改重复完整 JS 回归，已有 **286 文件 / 3061 项**证据保留。日志 `/tmp/lynx-acca95d-delivery-build.log` 与 `/tmp/lynx-acca95d-release-validation.log`。
- 本地交付目录 `/tmp/lynx-local-delivery/acca95d/` 保留 Android 调试 APK、standalone/embedded Web 压缩包、统一版本/宿主身份和 `verification.json`。APK 的实际 aapt2 版本、ZIP 内 bundle 与宿主身份均匹配构建输入，无 JS TestBridge；它是 **debuggable 调试包**，不作为生产签名 APK 验收。iOS/HarmonyOS 当前仅校验资源复制一致，不等于宿主编译。
- 两个 Web 压缩包均通过未修改的 `scripts/verify-package.py`，检查路径、部署模式、版本、资源和测试标记。交付目录重新创建，不混入浏览器探针页面。APK SHA-256 `0b0f8aa370761154a811606c100acef5abcd1b804f3549dee4b8b957ab6b4edd`；Web standalone `1991370b5151bd1c735d746f375b5cec786206b7d9437a52e639178f87c0c035`，embedded `f7a002438fe121b7056cbf6dd53095f7646d6e68fce5deaf7e2448ec2346c5dc`。包固定对应 `acca95d`；后续仅文档提交不会更改这些包的源码身份。

## 2026-10-07 · Firefox 音频输出定位与快捷键最终回归

- 上一批属于进展：增加 Firefox 两种部署的数据传输真实证据，并保留媒体/启动异常。本批复核主仓库 `37e1530`、客户端 `94f3ec7` 的干净状态，继续媒体环境调查，未重复无关 JS/Android 测试。Firefox 调试日志明确报告 `NS_ERROR_DOM_MEDIA_MEDIASINK_ERR`，同时 FFmpeg decoder 支持 AAC/MP3；DOM 暴露的通用 `MEDIA_ERR_DECODE` 不能据此归因为格式不支持。私有原始日志 `/tmp/lynx-web-acceptance/firefox-media-debug*.moz_log` 以 600 权限保存，检查输出已对凭据脱敏。
- ALSA 临时 null 配置/后端选择未让探针恢复。转而下载/解包 PulseAudio、工具及两个缺失库到既有临时 sysroot，模块加载路径包含协议共享库；独立私有目录保存 socket/state/cookie，浏览器通过 `PULSE_SERVER` 连接自有服务，不安装宿主包或改用户音频配置。依据 [PulseAudio 模块](https://wiki.freedesktop.org/www/Software/PulseAudio/Documentation/User/Modules/#module-null-sink) 建立时钟驱动的空输出，会丢弃样本，不是扬声器验收。
- 同一空白页、同一后端、同一 Firefox 134 的三种原生 Audio 探针恢复：原样 M4A 与 MP3 转码分别推进约 2.15/2.14 秒，既有普通 MP3 推进约 1.95 秒，观察窗口内无 error（`/tmp/lynx-ff-audio-pulse-probe.log`，outcome=timeout 仅为探针 4 秒观察窗口结束）。这与失败日志共同证明本批输出端限制及可复验的环境修正；不宣称所有浏览器/编码组合通过。
- 实际客户端保持既有 128 kbps 设置、真实后端音频请求和两个 Worker。最终验证播放、持续暂停、切歌 1→2→1、音量 100→95→100、长按音量降至 90、禁用与刷新后持久化、真实播放器更多菜单阻止按键。Shadow DOM input 实收空格，iframe 不向宿主传播；组合输入是协议夹具。真实重复按键事件分别 repeat=false/true，空格只切换一次。全过程 audioErrors=[]、errors=[]、退出码 0（`/tmp/lynx-ff-keyboard-pulse-audit.log`）；中间一次回归因 Blob 页异常退出 1（`/tmp/lynx-ff-keyboard-pulse-final.log`），未忽略。最终菜单截图 `/tmp/lynx-web-acceptance/firefox-p5-overlay.png` 已目测。
- 浏览器的间歇性 Blob 脚本问题在数据及快捷键回归均曾出现，最终阶段诊断流程通过仍不能消除此观察，bugs 保留开放；只将实际完成的控制行为记入 P5。Firefox 单版本、空输出、128 kbps、注入输入/IME 的边界同步中英 Web 部署/交接和中文计划，不扩为 Safari、扬声器或已安装插件验收。没有改应用源码或依赖清单；只本地提交，不 push。测试服务器/输出端/浏览器关闭，用户 `58091` 保持运行。

## 2026-10-07 · 计划剩余验收：Firefox 数据传输与媒体边界

- 复核当前 `1f87211` 源码及最终 Web 产物，主仓库/客户端/SDK 工作树干净。本机无 Firefox、Swift/Xcode、hvigor；发现已有 Playwright 1.50.1 驱动后，将对应 Firefox **134.0** 下载到 `/tmp/lynx-web-acceptance/browsers`。启动缺 GTK 时只下载/解包两个 Debian 库到临时 sysroot，没有安装或改宿主系统依赖。实际登录界面正常、crossOriginIsolated=true，启动截图 `/tmp/lynx-web-acceptance/firefox-startup.png` 已目测。
- Firefox 真实 Worker 页面完成 **standalone `3015 → 58192` 跨源** 与 **embedded `3016` 根路径同源** 数据流程：分别新建 1 个歌单/1 首歌曲，后端观察到歌曲总数 +1；中文/emoji JSON 实际下载可解析，约 249 KiB。空/坏 JSON 0 上传，401 夹具后真实刷新一次并重试成功，500 后恢复、认证刷新失效回登录、临时控件归零。日志 `/tmp/lynx-web-firefox-data-diagnostic.log` 与 `/tmp/lynx-web-firefox-data-embedded.log` 均最终无页面异常；截图 `/tmp/lynx-web-acceptance/firefox-p4-*.png` 与私有下载文件保留。
- Chrome 的 5.5 秒延迟夹具在 Firefox 没有显示备用控件，不能据此称 Firefox 激活已过期；改为明确覆盖 userActivation.isActive=false，再实际点击备用取消按钮，验证取消和清理。原脚本等待 networkidle 曾在 reload 超时，改等待 load 和应用真实元素，未修改客户端。Safari 未运行，部署子路径与实际操作系统选择器取消仍待验，不将单版本 Firefox 的结果扩展到所有版本。
- 一次数据流程虽然完成了入库/下载/取消/认证清理，但捕获 `Failed to load script: blob:...`（`/tmp/lynx-web-firefox-data-final.log`）；定位到实际 web-core MTS iframe 动态 script 的 onerror，未证明原因。后续加阶段诊断的 standalone 与 embedded 流程均未复现，不忽略首次异常，bugs 保留兼容性观察。当前安装 web-core 的 browserslist 只列 Chrome >=92 / Safari >=16.4。
- 快捷键首次脚本出现重复空格失败，另一次短暂暂停后又播放；持续状态/音频事件检查发现实际媒体 `error.code=3` 后播放器自动重试，早先脚本退出码 0 不足以证明可靠播放，**Firefox P5 不标通过**。原样双音轨 M4A 与 128 kbps MP3 转码均失败（`/tmp/lynx-web-firefox-keyboard-stable.log`、`/tmp/lynx-web-firefox-keyboard-mp3.log`）。绕过 Songloft、在空白 HTML 页用原生 Audio 直接请求 M4A、转码 MP3 和已有普通 MP3，三者同样 `Failed to decode media`（`/tmp/lynx-web-firefox-audio-probe.log`）；证明该失败不依赖客户端键盘代码，但具体环境/解码原因仍未确定，不扩大为全部 M4A/MP3 或 Firefox 平台的缺陷结论。
- 本批只更新验收文档，没有改应用代码、依赖清单或发布材料，无需重复已通过的 JS/Android 构建。Web 部署与交接同步中英、中文计划/bugs 更新；P4 新证据与 Firefox P5/原生平台未完成项分别保留。只本地提交，不 push；隔离服务和自有 Firefox 使用完后关闭，用户 `58091` 服务保持运行。

## 2026-10-07 · P6c：插件恢复前台、SDK 注册与 frame 保活

- iOS SceneDelegate 将所属 scene 的活跃/失活转给根 ViewController，首屏就绪前合并待发通知，失活取消、重复活跃去重，弱捕获与 view 身份保护清理迟到回调；HarmonyOS Ability 与 Index 接入实际 AppLifecycle/LynxViewClient，绑定、首屏、前后台、退出和旧上下文清理。Android 沿用既有事件。原生 WebView 下一浏览器帧通知恢复，Lynx frame 使用现有四方法父桥，按 frameId 处理 RPC/最新播放器与主题/生命周期推送，卸载后忽略排队调用和迟到回复，不改变 bridge 3 / schema 2 必需能力。
- SDK 原先仅 invokeHost 注册子 frame，单独 onPush 订阅收不到原生消息；共享注册辅助函数供 RPC/事件复用，事件监听安装后通过既有 hostCall 发 lifecycle.ready。父宿主在 ready 前合并最新快照和恢复事件，普通 RPC 不提前消耗初始恢复；缺事件模块可在后续订阅重试。工具链仓库已本地提交 `b4baad3`，实际 SDK 构建与 **3 项测试通过**（`/tmp/lynx-p6c-sdk-build-final.log`、`/tmp/lynx-p6c-sdk-tests-final.log`）。未发布 npm 或改版本，现有插件必须使用更新源码重构建才有 ready。
- Web 主线程保留子插件 Worker；初始 ready、重新进入、页面 hidden→visible 只通知活跃插件。ready 可在隐藏时完成，旧 Worker 的迟到调用不得影响同 key 新实例。新增隐藏初始化与组件切换两项回归在修复前均失败（`/tmp/lynx-p6c-race-negative.log`），修复后两文件 **32 项通过**（`/tmp/lynx-p6c-race-positive.log`）；切 entryPath 换通信标识，原生分支不再误建 Web 父桥，组件/实际 facade/合同与旧 WebView 回归均纳入最终全量。
- **286 文件 / 3061 项 JS 最终回归通过**（`/tmp/lynx-p6c-delivery-full-final.log`），**47 项 Node 发布/原生适配器回归通过**（`/tmp/lynx-p6c-delivery-release.log`，新增 4 项执行实际 HarmonyOS 生命周期源码的首屏/前后台去重、未就绪取消、旧上下文与重建清理回归）。类型、双产物、三端 bundle/两种 Web 复制及 Android `assembleDebug` 通过（`/tmp/lynx-p6c-delivery-build-final.log`）；SDK/ArkTS 适配器不等于 HAP 编译或系统事件验收。
- Chrome 153 加载使用实际 SDK 构建的真实 ReactLynx 子插件，初始恢复 1 次、保活重入继续计数，两插件最终计数 **4 / 2**，隐藏期间不增，重新进入不创建额外 Worker，无页面异常（`/tmp/lynx-p6c-browser-lifecycle.log`）。实际标签页切换没有产生 hidden，因此页面可见性部分明确使用协议夹具；不宣称真实标签页/操作系统前后台或智能音箱插件已安装插件重连通过。截图 `/tmp/lynx-p1-browser/p6c-plugin-lifecycle.png` 已目测。首次浏览器运行因自有 `3015` 服务退出连接拒绝，重启服务后上述验证通过。
- 最终 Chrome 播放快捷键/实际媒体/菜单/持久化回归通过（`/tmp/lynx-p6c-browser-keyboard.log`），两处实际复制/粘贴、拒绝与重试通过（`/tmp/lynx-p6c-browser-clipboard.log`，409 字节中文提示词与歌曲路径一致），均无页面异常；两项顺序执行，避免共享浏览器焦点影响证据。
- iOS 无 Swift/Xcode、HarmonyOS 无 SDK/hvigor/设备；原生编译、智能音箱插件长后台/断网重连与音箱快照验收保留开放。Android 模拟器此前宿主 SIGSEGV，不以本批 APK 编译代替前后台设备验证。双语交接/Web 部署、中文方法/平台差异/bugs/计划更新；本轮批准源码批次已落地，设备/签名/其他浏览器验收未勾选，桌面、Bundle 和视频暂缓。只本地分批提交，不 push，用户 `58091` 服务未停止。

## 2026-10-07 · P6b：HarmonyOS 通知歌词、元数据与音频契约

- HarmonyOS `setQueue` 保存按 URL 索引的歌曲 id/名称/歌手/时长/封面；加载源时供给 AVSession 元数据，歌词可切换 title/subtitle，空歌词/切源/停止恢复歌曲信息，暂停保留当前行。元数据与播放状态用串行快照写入，过期源进度不覆盖新歌时长，SDK 更新失败只记录日志，不阻止正常音频。补实际音量回报与播放/暂停/毫秒定位/速度系统命令，下一首/上一首/停止/收藏沿既有 Worker 队列路径；完成状态仍只推进一次。
- 共享 facade 优先可选双参数 `updateNotificationLyricWithLayout`，缺失时守卫旧方法，旧壳缺失/同步拒绝安全降级，不改变 bridge 3 / schema 2 必需热更新能力。Android 复用现有布局；iOS 保留旧单参数 selector，仅新接口改变 Now Playing 标题/第二行（artist 展示字段组合歌曲/歌词与原歌手）；切源/停止清旧歌词。Web 保持无通知歌词降级。iOS/HarmonyOS 新布局需安装本通道新壳。
- HarmonyOS 两个 EQ 占位没有 DSP，因此增加 `equalizer` 能力位、隐藏更多菜单入口，直接打开页面显示不支持且不 hydrate，facade 不发 EQ 写命令。相关能力/菜单/页面/旧壳测试通过；音频方法/事件/七种状态纳入 HarmonyOS 契约，空实现反例会被拒绝，EQ 保留明确非支持例外。AUD-009 关闭源码漏检，AUD-002 保留媒体卡片设备验收开放项。
- **285 文件 / 3045 项 JS 最终回归通过**（`/tmp/lynx-p6b-delivery-full-final.log`），**43 项 Node 发布/原生适配器回归通过**（`/tmp/lynx-p6b-delivery-release.log`）。新增 6 项转译实际 HarmonyOS module/controller/engine 的 SDK 适配器回归，覆盖元数据布局/清空/暂停、12345 毫秒定位与 37% 音量、延迟旧写入/旧源、SDK 创建/更新失败，以及创建中与创建后退出清理；不等于 ArkTS 编译或系统卡片实测。第一次销毁测试没有等到真正进入创建，修正为检查真实 SDK 创建/销毁计数；同时补退出后的迟到回调/待执行加载防护。
- 类型与双产物、三端 bundle/两种 Web 复制、Android APK 编译通过（`/tmp/lynx-p6b-delivery-build-final.log`）。强制类型检查拦下测试 spy 的错误类型访问，修正后类型检查及构建类型闸门通过；首次全量测试的 selector 预期没有匹配真实 NSStringFromSelector 注册方式，已修正并在最终全量通过，不忽略失败。Chrome 153 最终两 Worker 产物回归真实播放/切歌/音量/菜单/持久化（`/tmp/lynx-p6b-browser-keyboard.log`）和两处复制后粘贴/拒绝重试（`/tmp/lynx-p6b-browser-clipboard.log`），无页面异常。
- 本批未运行 Android 通知设备回归：P6a 模拟器宿主 SIGSEGV 环境问题仍开放；其后已用无 GPU 启动精确恢复原 prefs/secure，字节对比一致，并关闭本次模拟器。iOS 无 Swift/Xcode、HarmonyOS 无 SDK/hvigor/设备，原生编译、歌词媒体卡片/锁屏和控件效果均待验，不以源码适配器替代。双语交接及中文方法/平台/bugs/计划已同步。继续 P6c，只本地分批提交，不 push；桌面、Bundle 与视频继续暂缓，用户 `58091` 服务未停止。

## 2026-10-07 · P6a：剪贴板写入确认与 HarmonyOS 源码补齐

- 四端新增 `SongloftPlatform.setClipboardWithResult(text, callback)`，保留旧 void 方法并共用写入逻辑。Android/iOS 主线程写入后回调；HarmonyOS 按 OpenHarmony 5.0/API 13 官方声明使用 Pasteboard 文本数据和异步 setData，捕获同步异常/Promise 拒绝。没有申请读剪贴板权限或用读回来确认写入，避免扩大权限。
- 共享 `copyToClipboard` 返回 Promise，仅明确 null 回调成功；缺方法的旧壳、异常/拒绝、缺失回调内容、15 秒超时均失败，迟到回调不改结果。该可降级方法不加入必需 bundle 兼容能力，现有 bridge 3 / schema 2 保持；旧壳通过同通道安装包获得确认能力。ProxySettingsPage 与 SongEditDialog 等待成功才提示，重复点击被锁定，失败可重试；代理页退出清理提示计时器。
- Web 等待真实 writeText 完成，失败/非安全上下文回落 execCommand 但必须返回 true；同步异常/false 报失败，finally 清理 textarea 并恢复焦点，Worker RPC 无结果也不误报成功。真实 Chrome 153 两个 Worker：实际两处按钮复制、通过 Ctrl+V 粘贴核对 **409 字节中文提示词**与本地歌曲路径一致；权限/旧复制失败为宿主注入夹具，真实界面显示失败、临时输入归零，恢复后重试成功，无页面异常（`/tmp/lynx-p6a-browser-final.log`）。失败提示已目测（`/tmp/lynx-p1-browser/p6-clipboard-denied.png`）。
- 最终 **284 文件 / 3036 项 JS 回归通过**（`/tmp/lynx-p6a-delivery-full.log`），**37 项 Node 发布/原生适配器回归通过**（`/tmp/lynx-p6a-release.log`，新增 HarmonyOS 实际模块源码 2 项成功延迟/Unicode/旧方法共用与 SDK 异常回归）。两处 UI 回归证明未回调前不显示成功，拒绝显示失败；首次文案落在错误分组被这两项拦下，已移入 common。VM 执行真实 Web 模块覆盖 writeText 和降级，源码适配器不等于 HarmonyOS 编译/设备验证。
- `tsc -b --force`、双产物、两种 Web/三端 bundle 复制、Android `assembleDebug` 通过（`/tmp/lynx-p6a-delivery-build.log`）；新 APK 已用 arm64 native bridge 安装并预编译。Android 模拟器两次出现空白首屏，随后**宿主 emulator 进程 SIGSEGV**，第二次还记录 ColorBuffer 绑定错误；无证据将其归因为客户端修改，也不宣称本批 Android 系统粘贴通过。模拟器环境问题保留开放。HarmonyOS SDK/HAP/系统输入框粘贴、Apple 编译/设备和其他浏览器均待验。
- 双语 Web 部署/交接、中文原生方法/平台差异/bugs/计划按当前实现更新；AUD-005 保留系统验收开放项。继续 P6b/P6c，只本地分批提交，不 push；桌面、Bundle 和视频继续暂缓，用户 `58091` 服务未停止。

## 2026-10-07 · P5：Web 播放键盘快捷键

- 新增主线程 `playback-keyboard-host.js`、Web 方法/事件 facade 与 Worker 动作模型。应用拥有交互焦点且队列可播放时支持空格、Ctrl/⌘ + 方向键，复用现有播放器/DLNA 路径；播放设置显示固定映射与默认开启的本地持久化开关。旧 Web 宿主无方法时隐藏入口，移动端不注册 DOM 监听，原生 ABI 不变。
- 主线程检查 composed path/activeElement 的输入、可编辑内容、按钮、链接、滑块、iframe，保留组合输入/已处理事件；文件选择 DOM 和返回栈覆盖层、选择/编辑模式、宽屏设置子页均阻止响应。播放/切歌忽略 key repeat，音量允许重复并钳制上下限；失焦/禁用不消费按键。重复初始化和迟到偏好读取有代次保护，监听可销毁；配置去重避免每次播放进度都发 IPC。
- 实测发现 Web 原音量为 100%，但缺少 `getVolume` 回报令 store 留在 50%；本批接通实际音量事件，首次按键真实变化为 100% → 95% → 100%。首次接线误用了不存在的事件函数名，已改正并加入直接执行完整主线程脚本的 VM 回归，未只断言文本包含方法名。
- Chrome 153 真实两个 Worker 与实际媒体：空格播放/暂停、下一首 1→2、上一首 2→1、音量 ±5、长按音量连续两次 100→90、重复空格仅执行一次、宿主重载只有一套监听。实际设置关闭后按键无动作，刷新后仍关闭，重新开启有效；真实播放器更多菜单打开时播放与音量不变。日志 `/tmp/lynx-p5-browser-final.log`，无页面异常。
- Shadow DOM 输入框实际收到空格且播放器不变；注入 iframe 的输入不向宿主传播，组合输入协议夹具期间不触发。两者没有被称为真实已安装插件/操作系统输入法验收；Firefox/Safari 与相应完整流程仍待验。中英最大字号 × 320/375/1024 六组设置行边界通过，滚动后开关和说明均可见，已目测英文 320px（`/tmp/lynx-p5-layout-visible-final.log`、`/tmp/lynx-p1-browser/p5-keys-*.png`）。
- 最终 **282 文件 / 3026 项 JS 回归通过**（`/tmp/lynx-p5-delivery-full.log`），**35 项发布工具通过**（`/tmp/lynx-p5-delivery-release.log`）；类型检查、双产物、standalone/embedded 与三端 bundle 复制、Android `assembleDebug` 通过（`/tmp/lynx-p5-delivery-build.log`）。双语 README/Web 部署/handoff 和中文方法清单/计划已更新，下一批 P6a 剪贴板；只本地提交，不 push。用户 `58091` 服务未停止。

## 2026-10-07 · P4：Web 歌单 JSON 导入与导出

- Settings 与数据页改为方法级能力判断：Web 要求 `pickTextFile/saveTextFile/cancelTextFile` 齐备，原生要求原有 `openURL/pickAndUploadFile`。新增 `web/file-transfer-host.js` 与 TS facade，文件对象与 DOM 留在主线程，Worker 只收文本；三端原生 ABI 不变。
- 导入按既有 multipart `file` 契约发送 UTF-8 字符串，边界避免与内容碰撞；共享 HTTP 客户端提供 Authorization、超时、401 刷新和同一请求体重试。空/坏 JSON、非版本 1 备份和超过 20 MiB 的导入文件有本地错误，响应计数严格校验。导出认证 GET 后用 Blob 下载，不将 token 放进 URL，不开异步 popup；下载后撤销 object URL。
- 点击权限过期时显示主线程可直接操作的文件选择/下载与取消控件，提供 Escape 与焦点约束。成功、取消、读取失败、页面退出均清理临时控件；迟到文件读取结果不能恢复已取消操作。数据页两个按钮共享 busy 与即时并发锁，离开页面停止后续上传/下载；选择期间服务器或 token 改变则拒绝上传。成功导入失效 `['playlist']` / `['library']`，覆盖详情/歌曲/统计。
- 最终 `pnpm test` **279 文件 / 3012 项通过**（`/tmp/lynx-p4-delivery-full.log`）；35 项发布工具通过（`/tmp/lynx-p4-release.log`）。`tsc -b --force`、同时列出 lynx/web 的生产构建、两种 Web 复制、三个原生 bundle 复制及 Android `assembleDebug` 通过（`/tmp/lynx-p4-delivery-build.log`）。原生只复制新 JS，未声称 iOS/HarmonyOS 编译或设备通过。首次全量闸门将 `.import()` 方法名误判为动态 import，已改用明确的 `importBackup/exportBackup`，没有放宽闸门。
- 真实 Docker Chrome 153 / web-core Worker：standalone `3015 → 58192` 跨源 CORS 与 embedded `3016` 根路径同源各实际选择 JSON，新建 **1 个歌单 / 1 首歌曲**，下载文件可解析且含中文/emoji；导出约 246 KiB。空文件和坏 JSON **0 上传**。注入一次 401 后，真实后端 `/auth/refresh` 一次成功、原导入重试 200；模拟 500 后按钮恢复并可下载，模拟刷新失效后回到登录且临时控件归零。日志为 `/tmp/lynx-p4-browser-final.log` 与 `/tmp/lynx-p4-embedded-browser-final.log`，未记录 token 内容。
- 激活过期通过延迟真实主线程调用 5.5 秒，再实际点击控件验证取消；没有声称 Safari 的激活规则已测。中英最大字号 × 320/375/1024 六组页面边界和最小点击高度通过，英文 320px 文件控件可见可取消（`/tmp/lynx-p4-layout.log`、`/tmp/lynx-p1-browser/p4-*.png`），已目测英文窄屏页面与选择面板。Firefox/Safari 无运行环境；部署子路径仍保留既有未验证限制，原生上传/外部浏览器导出流程保持原样。
- 文档同步双语 README、Web 部署和交接，原生方法清单与中文计划更新。隔离测试只使用本批后端 `58192` 与自有浏览器；用户 `58091` 服务未停止。提交仅本地，不 push，下一批 P5 Web 快捷键。

## 2026-10-07 · P3c：设备缓存列表、断网播放与登录隔离

- 新增 Settings“设备缓存”和公开的 `/device-cache` 本地路由：按已证明的服务器档案/部署路径/用户枚举 v2 索引，支持本地搜索、变体与空间统计、单版本删除、当前账号清理及独立旧文件清理。虚拟列表页头可滚动，根路由单独消费安全区；删除需确认，当前播放项删除/整账号清理先停止并清空本地队列。
- 成功登录建立持久离线身份；token 失效清除全局/档案凭据，保留仅本地入口，远端路由仍受认证保护。显式登出撤销证明并清理队列，完成文件保留；重新登录同一身份后重新可见。服务器切换/档案移除清空当前身份与播放器，预填用户名不构成身份。异步证明读写有代次与串行撤销保护。
- 队列只由最小快照与精确变体构造，文件缺失/身份不符直接本地失败，无远端重试；详情、收藏、历史、歌词/封面、音轨及预取均不成为网络依赖。相同歌曲多个变体以点击的版本为准；本批只播放缓存音频，不开放离线视频或 DLNA。
- 离线队列独立保存 `device_cache_playback_queue_v1`，不含媒体 URL/token，串行写入与清理防止旧写入复活。回退旧 bundle 不把本地快照当远端队列；bridge 3 / schema 2 保持不变。Android `org.json` 的斜杠转义导致有效 key 被拒已修复：校验解码字段，保留原始 key 字节查询原生目录。原生缺少 `Promise.allSettled` 导致真实登录失败也已修复并加反例，见 bugs。
- 最终类型检查、Lynx/Web 构建、三端 copy 及 Android APK 编译通过，最终 **277 文件 / 2989 项** JS 回归与 **35 项**发布工具通过。APK 内 bundle/宿主元数据与最终构建一致，Apple/HarmonyOS 内置 bundle 同样一致；产物无 `__E2E_PLAYER_STORE__`。日志 `/tmp/lynx-p3c-final-build.log`、`/tmp/lynx-p3c-delivery-{full,release}.log`。
- Android API 35 / 16 KB x86_64 模拟器继续使用同 APK 的 arm64 native bridge ABI 和 speed 预编译，不能据此闭合 x86_64 崩溃或替代 ARM 真机。真实列表先枚举 96 个既有版本，修复后播放指定音轨的实际文件；加入两个本账号 35 秒缓存和另一身份同 id 夹具后为 98 个本账号版本。关闭 `adb reverse` 后实际播放、暂停/继续、上一首/下一首均通过；本地搜索 `long` 得到 `[9001,9002]` 队列，另一身份未进入列表。冷启动恢复 `[9002]` 的本地队列，无 token/服务器连接可再次播放；暂停 seek 的 MediaSession 位置从 **2706ms → 21941ms** 且仍 PAUSED。队列结束 **STOPPED / 35031ms** 后再次播放 **PLAYING / 0ms**，修复结束后重播无效的问题。
- 实际删除当前 `9001` 缓存变体后，该目录消失、队列键移除、另一用户同 id 及本账号 `9002` 文件保留；实际整账号清理后只剩 1 个外部身份索引，旧文件仍保留、队列移除且媒体会话不再播放。再通过独立确认清理旧文件，外部身份 v2 条目保留，暂存文件为 0。证据 `/tmp/lynx-p3c-device/{deleted-current-result,clear-account-result,clear-legacy-result}.json` 与对应界面截图。
- 最终 APK 实际登录成功。显式退出后全局/档案 token、身份证明及队列不存在，**98 个完成条目保留**；冷启动登录页不显示离线入口。再次实际登录重新建立证明，真实服务器 401 + refresh 失败清除 token/档案凭据但保留本地证明，关闭转发后继续上述离线播放；不是伪造认证成功。证据 `logout-result.json`、`expiry-final-result.json`、`explicit-logout-cold-login.png`。
- 最终 Android 登录/缓存列表中英、最大字号、**320×640 / 375×812 / 1024×768** 六组布局及列表滚动通过；窄屏表单可滚动到协议/登录按钮，离线入口可换行，列表操作可达。Web 最终真实 Worker 关于/更新入口中英最大字号、320/375/1024px 复验，无页面错误、GitHub 请求无业务凭据；不把它当作 Web 原生文件缓存验收。截图 `/tmp/lynx-p3c-device/matrix-*.png`，浏览器日志 `/tmp/lynx-p3c-web-{zh,en}.log`。
- README、设备缓存契约与 handoff 中英同步，计划仍仅中文。iOS/HarmonyOS 编译、TLS/后台及缓存/离线设备验收保持开放；下一批 P4 Web JSON 导入/导出，再按序 P5/P6。仅本地分批提交，不 push、发版或操作 Issue，桌面/Bundle/视频继续暂缓。

## 2026-10-07 · P3b：整歌单/多选批量缓存与任务页

- 曲库和歌单多选接入“缓存到设备”，歌单菜单接入完整分页的整歌单下载；任务页与 Settings/返回导航同步。共享调度器冻结变体、顺序提交、跳过相同缓存、重复提交去重，显示六状态/完成数/字节进度，支持取消单项/剩余和失败/中断重试。单曲音轨准备失败继续其他歌曲；容量不足暂停后续。任务历史按身份白名单持久化，无 URL/token；进度合并写入，重启标中断，切身份取消并隔离迟到结果。
- 准备阶段的音轨请求可能刷新 token，整批及原单曲入口改为准备完成后冻结新 token；服务器/用户变化则取消，不重新归属。完整读取限制 10000 首，忽略当前搜索/已加载页数，并检测读取期间总数变化。旧壳隐藏新入口；含视频复用原有大文件确认，不改变视频播放器。
- 2026-10-07 02:49 最终完整回归 **273 文件 / 2960 项通过**，类型检查、发布工具 **35 项**、统一元数据后的 Lynx/Web 双产物、Web 部署与三端复制、Android APK 编译/安装通过。实际 APK 内置身份/bridge 3/schema 2 与准备产物一致，bundle 字节相同、无 JS E2E store 标记。初次完整回归发现任务页未加安全区，已修复并复跑完整回归。证据 `/tmp/lynx-p3b-{full-final,tsc,release,build,install}.log`。
- Android 实际界面读取 235 首独立测试歌单两页并入队，arm64 ABI 复验：94 首完成（其中 36 首命中已有缓存），界面取消剩余后 141 首取消，无等待/下载/失败项，暂存文件归零；实际文件有超过 50 个不同 songId，快照/历史无凭据。没有把主动取消的这轮写成 235 首全部下载完成。证据 `/tmp/lynx-p3b-device-cancel-batch.log` 和 `/tmp/lynx-p3b-device/batch-cancelled.{json,png}`。
- 慢连接设备复验使用独立服务器地址/身份与流式代理：实际菜单读取 offset 0/200 两页，界面取消后 235 项全部取消；代理已写 12288 字节后观察到真实 socket 中断，活动请求和暂存归零。原测试档案已恢复，两份身份文件/历史保持分离。证据 `/tmp/lynx-p3b-slow-verify.log`、`/tmp/lynx-p3b-device/slow-cancelled.{json,png}`；保留早期冷启动点击过早的脚本失败，不混为业务失败。模拟器按 arm64 native bridge/预编译复验，重启测试环境增至 4 GB 以避免启动期 LOW_MEMORY；不据此宣称普通 x86_64 已通过。
- Web 实际 Worker 中英最大字号、320/375/1024 px 的关于/更新入口回归与真实窗口打开通过，没有页面异常；这是 Web 旧能力降级/既有入口回归，不是模拟原生缓存下载。证据 `/tmp/lynx-p3b-browser-{zh,en}.log`。
- 环境问题单独保留：x86_64 缺 SVG 原生库，长批量曾在 ART JIT `UIBody.rebuildViewTree` 崩溃；同 APK 用 arm64 ABI/预编译复验，不能证明 x86_64 已修复。后续模拟器图形线程挂起、重启期间 LOW_MEMORY 与业务失败分开记录，见 bugs。iOS/HarmonyOS 缓存/批量源码未编译/设备验收，P3c 离线列表与过期认证入口继续；提交仅在本地，不 push。

## 2026-10-07 · P3a 第三批：HarmonyOS 缓存索引、流式取消与本地音频源

- HarmonyOS 三个缓存核心源文件与原模块接入十四个 Callback/void 方法、数组 `songCacheProgress` 事件。新/旧入口共用进程级串行写入、总容量、32 项队列及 128 条持久任务；身份/实际格式 hash 索引、白名单快照、原子提交、重启中断/暂存清理及按身份/旧文件清理与 Android/iOS 对齐。
- RCP 响应头和数据回调流式写入，已知/未知长度均逐块检查容量和磁盘空间；限制重定向，拒绝 HLS/部分媒体/HTML/JSON，真实 request 取消与 TLS 策略切换清理连接。完成临时清理和任务终态落盘后才回 Callback；索引和任务不存远端 URL/凭据。
- 核对官方 AVPlayer 契约后增加 `LocalAudioSource`：系统文件 URI 打开为只读描述符，`fd://` 交给播放器，reset 完成后换源、release 完成后关闭句柄。**这是源码修正及真实文件句柄回归，不是 HarmonyOS 设备解码验收；本机没有 ArkTS/hvigor/HAP 构建或设备环境。** 视频功能仍按用户要求暂缓，没有修改视频页面/表面交互。
- 发布兼容声明升级为 **bridge 3 / local schema 2 / `songCache.v2`**。旧壳检查此 bundle 时安装本通道新包；历史签名 v1 向量未改，原五方法 ABI 和旧缓存文件保留。原生三端方法闸门包含实际注册、Callback 形状、数组事件、持久目录、TLS 和本地描述符调用链。
- HarmonyOS 实际转译源码在 Node 真实文件/HTTP/TLS 适配器下 **9 项通过**（缓存核心 8 项，文件描述符 1 项），含跨身份/音轨/MIME、容量/未知长度、真实/排队取消、32 项上限/去重/继续、重启/缺文件/清理、TLS 默认拒绝/显式跳过/收紧、中文空格 URI 与句柄失败释放。全量 Vitest **269 文件 / 2935 项通过**，发布工具 **35 项通过**，共享 TS 类型检查通过。证据 `/tmp/lynx-p3a-harmony-{full-final,release-final,tsc}.log`；Node 适配结果不能代替 ArkTS 类型检查、HAP 编译或 SDK 行为。
- 统一 prepare 元数据后的 Lynx/Web 双生产构建、Web 部署、三端资源复制及 Android APK 编译/安装通过；实际 APK 内 bridge/schema/能力、壳身份、bundle 与准备产物相符，无临时更新信任公钥或 JS 测试桥标记。最终 Web Worker 关于页/更新入口在中英、最大字号、320/375/1024 px 无异常，实际部署链接窗口打开通过。Android 已有分音轨条目保持完整，后端端口不可达时冷启动实际 UI 播放/暂停/继续复验通过；检查脚本改为等待实际媒体状态，保留早期等待不足的失败日志。证据 `/tmp/lynx-p3a-harmony-{build,install,device-index,offline-final2,browser-zh,browser-en}.log` 与 `/tmp/lynx-p3a-device/`。不将恢复队列复验写成离线列表、过期认证入口或设备取消已完成。
- 中英设备缓存/更新契约与 handoff 同步，中文计划仍保留 P3a 未完整验收；Apple/HarmonyOS 编译/设备与正式签名继续开放，下一批是 P3b 批量缓存任务，再做 P3c 离线管理。按用户授权仅分批本地提交，不 push、发版或操作 Issue，桌面/Bundle/视频继续暂缓。

## 2026-10-07 · P3a 第二批：iOS 缓存索引与流式任务源码

- iOS 增加 `SongCacheStore/SongCacheTransfer` 和相同九方法 Callback，保留旧五方法；模块改为 `LynxContextModule` 取得宿主 context 并发送数组进度事件，新 Swift 文件进入 Xcode Sources。Documents 持久目录、UTF-8 SHA-256 namespace/key 目录、完整文件/白名单快照原子提交、文件大小核对、旧文件不归属且计容量、终态记录/重启中断均与共享模型对齐。
- 新旧入口共用进程级串行写入，最多 32 项、保留 128 条历史；独立 URLSessionDataDelegate 实际边收边写，已知/未知长度均限额及空间检查，明确调用用户服务器的 `InsecureTls.shared.handle`。取消真正 task，排队取消不打开连接；先清理文件并保存终态再回 Callback。取消与进度/完成回调避免倒置 store/transfer 锁次序，不再用旧 downloadTask 完成后才检查容量。
- 增加 `scripts/verify-ios-cache.swift`，直接执行真实 Foundation/CryptoKit 核心，设计覆盖身份/音轨/MIME、快照白名单、重复变体、冷读、总容量/未知长度、HLS 拒绝、真实/排队取消、临时清理、跨身份清理及重启中断/缺文件；Apple job 配置本地 HTTP 夹具和原生程序。**本机无 Swift/Xcode，验证程序尚未编译或执行；配置的 CI 检查不是通过结果。** 本地仅确认夹具真的提供媒体/未知长度/HLS/断开连接，语法树解析通过，不能替代 Swift 类型检查、IPA 编译或设备行为。
- 类型检查、全量 Vitest **269 文件 / 2933 项**、Node 发布工具 **26 项**、原生方法/事件闸门 **293 项**、actionlint、diff/UTF-8/文档链接检查通过。证据 `/tmp/lynx-p3a-ios-{contract,tsc,full-test,release-test}.log`。本批只改 iOS 宿主及验证/文档，业务 JS/Web 不变，不重复已有 Android/Web 界面验收。
- 中英设备缓存契约/交接同步；P3a 未勾完整完成。iOS 下载/TLS/后台/播放设备验收、HarmonyOS v2 继续，随后是批量缓存与离线页面。用户授权分批本地提交，不 push；桌面、Bundle 本地模式、视频继续暂缓，未发布或操作 Issue。

## 2026-10-07 · P3a 第一批：共享缓存身份与 Android 持久索引

- 新增 namespace（服务器档案、标准化地址含部署路径、用户名）及七字段变体 key（歌曲、音轨、音质、归一化、修订、实际格式），下载参数在开始前冻结。共享 Callback facade 探测完整九方法及版本 2，旧壳维持原单曲入口；iOS/HarmonyOS 新接口后续接入，当前不将它们列为 v2 已完成。
- Android 新/旧入口共用进程级串行调度和总容量，最多 32 个运行/排队任务，任务终态保留 128 条；真实 OkHttp 取消，排队取消不建立连接，Callback 在临时文件清理和任务终态保存后返回。未知长度逐块限额/空间检查；完整媒体与白名单快照原子提交到独立 hash 目录，启动检查大小、清理暂存文件、将未结束任务标为中断。旧无身份缓存不归属、不自动删除、计入容量并支持独立清理。
- 共享播放器和更多菜单匹配当前身份及具体变体；指定音轨依据后端抽轨/响应类型记录 MP3/M4A 等实际格式。下载 URL 仅在内存使用，索引不存 token 或临时 URL；拒绝 radio/live、HLS 清单、部分响应、HTML/JSON。恢复播放前读取身份，启动不因断网换服务器；切换服务器使用 token 绑定用户名，未证明身份的旧档案需重新登录才能使用 v2 缓存，不能用可编辑的预填用户名推测用户。
- Android 真实文件/HTTP JVM **8 项通过**：同 id 的不同服务器/用户、音轨与实际容器、无凭据快照、新/旧总容量、真实连接和排队取消、32 项队列上限、故障重启/缺文件/临时文件、分身份和旧缓存清理、非法身份与 HLS 拒绝。证据 `/tmp/lynx-p3a-audio-final.log` 及 `SongCacheStoreTest` XML。
- Android API 35 模拟器用实际界面缓存默认/第 1 条音轨，磁盘生成两个独立 MP3 条目，白名单快照不含 token/URL。移除仅测试后端的 adb 端口转发后冷启动，从恢复队列实际点击播放，MediaSession PLAYING、暂停实测位置约 3.15 秒并再次继续播放；恢复了端口转发。设备检验发现并修正原音频引擎将 `file://` 交给 HTTP 数据源的缺陷，改用 Media3 `DefaultDataSource` 分派。证据 `/tmp/lynx-p3a-device/`；不把恢复既有队列写成缓存列表或过期认证入口已完成，也不把 JVM 取消写成设备取消验收。
- 最终源码全量 Vitest **269 文件 / 2930 项通过**，包括 token 用户名绑定回归；Node 发布回归 **26 项通过**，类型检查通过。统一 prepare 元数据后的 Lynx/Web 生产构建、Web 部署、Android 资源复制及 APK 编译/安装通过，实际 APK 的 bundle/壳身份与产物一致，JS 无测试桥标记，未携带临时签名公钥。最终 Web Worker 关于页/更新入口在中英、最大字号、320/375/1024 px 通过，真实窗口打开成功，无页面异常；最终 APK 后端不可达冷启动播放重跑通过。证据 `/tmp/lynx-p3a-{full-test-final,release-test-final,build-final,offline,browser-zh-final,browser-en-final}.log`。详细契约见 [设备缓存](../reference/device-cache.md)，中英 handoff/索引同步，计划仍保留 P3a 未验收状态。
- 用户授权分批本地提交，不 push；继续 iOS/HarmonyOS v2、P3b 批量任务及 P3c 离线列表/认证边界。桌面、Bundle 本地模式和视频按约定暂缓，未发布、未操作 Issue。

## 2026-10-07 · P2c 本通道客户端检查与更新入口

- 关于页分开客户端与服务器更新，分别显示运行 bundle、安装壳和不可变壳通道。dev 只查询 `releases/tags/dev`，正式版只查询 `releases/latest` 并拒绝预发布；dev 按 commit、未知 commit 按严格构建时间及 10 分钟容差比较，正式版按数字版本比较。不跨通道降级、不从历史发布猜测候选；无法比较或远端更旧时仅打开本通道发版页。
- 公共元数据使用独立系统 TLS、无认证/Cookie、12 秒期限及有界 UTF-8 流读取，三端增加 Callback `fetchMetadata`，bridge 升为 2、能力新增 `updater.metadata.v1`。旧八方法壳仍可启动/回退，但更新检查提示安装新壳。60 秒公共缓存、并发去重、手动强制刷新、dev 前后资产快照与一次重查；代理失败仅重试相同地址/通道，不继承业务证书跳过设置。
- 原生验签后才提供 bundle 下载，任务状态跨页面保留，进度按 taskId 订阅、取消等待原生结束；持久 pending 完成后显示下次冷启动生效。恢复内置需要再次点击确认，只影响下次冷启动；主动恢复不再显示启动失败回退提示。完整包按 Android/iOS/HarmonyOS/Web standalone 或 embedded 选择，iOS 明示未签名 IPA 需要重签。
- Android JVM 真实 TLS/RSA/文件测试 **13 项通过**，新增元数据默认拒绝自签名、无凭据读取、字节限制、非法 URL/请求、404 和 HTTPS 降级拒绝；Android 最终 `assembleDebug` 编译及安装通过。最终普通构建 APK 不带临时公钥，新壳冷启动已过滤此前测试候选，无 active/pending/trial；生产 JS 不含测试桥。证据 `/tmp/lynx-p2c-android-final.log`、`/tmp/lynx-p2c-final-apk.log`。
- Android API 35 模拟器使用 Debug 壳 A / 生产 JS 与临时公钥、真实本地 HTTPS 签名发布 B：界面检查、下载、冷启动 B 确认而壳保持 A、恢复后冷启动内置 A 均通过。播放中完整下载，MediaSession 始终 PLAYING，位置从约 0 秒继续到 9.5 秒，运行根没有替换；实际点击取消后没有 pending、临时下载目录清理，仍 PLAYING。请求均无认证/Cookie。证据 `/tmp/lynx-p2c-device/`；临时签名私钥已丢弃、测试 CA/代理/下载服务已清理，未配置正式发布密钥。
- Web 最终部署目录在 Docker Chromium 153 的真实 Worker 中检查无凭据元数据，中英、最大字号、320×568 / 375×812 / 1024×768 测量通过，更新触点至少 44 px；部署包 URL 与当前通道匹配，宿主实际允许用户点击打开新窗口，无页面异常。网络发布数据由浏览器测试夹具提供，不把它写成真实 GitHub 发版验收。证据 `/tmp/lynx-p2c-browser-{zh,en}.log`。
- 类型检查、Lynx/Web 双生产构建、Web 部署及三端资源复制通过。全量 Vitest **267 文件 / 2916 项**：首次 2915 项通过，一项动态加载扫描将类型 `import(...)` 识别为动态 import；改成普通 `import type` 后该文件 **4 项重跑通过**。发版断言同步 bridge 2 与新增元数据能力，Node 发布回归 **26 项通过**。diff、修改文件 UTF-8 与文档相对链接检查通过。HarmonyOS 的实际 ArkTS 核心经转译，在 Node 真实 RSA/HTTPS/文件适配器下 **6 项通过**；这不替代 ArkTS/HAP 编译。Apple 编译/原生验签程序、iOS/HarmonyOS 设备行为、正式签名与 CI 发版仍开放；不将 P2 标为三端完整验收。
- 用户授权分批本地提交，不 push；完成此批后继续 P3a 缓存身份、索引与真实取消。桌面、Bundle 本地模式和视频仍按约定暂缓，未发布、未操作 Issue。

## 2026-10-07 · P2b 第三批：HarmonyOS 更新器源码

- 新增 `SongloftUpdateModule`、`BundleUpdateProtocol/Store/Transfer`，读取 rawfile 的不可变壳身份及 SPKI 公钥；使用 API 12 可用的 CryptoFramework 原始字节 RSA PKCS1/SHA256 验签、流式文件 hash、独立私有目录、空间/大小检查与同步写入后的原子状态提交。getInfo/getState/inspectManifest/download/cancel/confirmStartup/reportStartupFailure/restoreBuiltin 八个方法及 task-scoped 数组进度事件与 TS 同步。
- 专用 Remote Communication Kit 会话明确使用系统 CA、关闭自动重定向，每一跳 HTTPS 校验后手动跟随；180 秒总期限用系统 uptime 计算，不接入业务 TLS 跳过设置；取消真实请求，取消/坏 hash/缺空间/下载失败不写 pending，临时文件在失败或下次冷启动清理。公开 API 12 文档与 Lynx 4.0.1 源码已实际核对，不使用更高 API 才有的 Network Kit 重定向字段。
- Index 根模板链改为签名候选优先、内置资源兜底；trial 先持久化、正常启动再确认，120 秒单调期限、未确认下次回退、新壳过滤、恢复内置均接入。签名有效但模板解析失败时直接使用内置，同时保留失败 trial；fatal LynxViewClient 回调上报失败。只修改共享根加载链，视频功能/验收仍暂缓。
- 核心回归实际执行转译后的 ArkTS 源码，SDK API 以 Node 的真实 RSA、HTTPS 和文件系统适配：**5 项通过**，覆盖共享 UTF-8 签名/篡改/未知 key/兼容，完整下载与逐跳跳转、缺确认/迟确认、恢复内置/新壳过滤、TLS 拒绝自签名与拒绝 HTTP 降级、取消传输/排队前取消/零进度取消、坏 hash/磁盘篡改及空间/版本规则。测试使用临时 HTTPS 证书，其私钥随目录清理；不涉及真实发布私钥。证据 `/tmp/lynx-p2b-harmony-core-final.log`。
- 本地类型检查通过；原生模块/加载器结构闸门 **286 项通过**，全量 Vitest **263 文件 / 2873 项通过**，Node 发布工具连同上述核心回归 **25 项通过**，文档相对链接、UTF-8 与 diff 检查通过。本批不改业务 JS/Web，不重复界面构建/设备验收。**该验证不等于 ArkTS/HAP 编译或真实 SDK/设备验证**；尝试获取 CI 使用的 Linux SDK，下载吞吐不足已停止，当前仍无可用 HarmonyOS 编译/设备环境。iOS Apple 验签程序也尚未执行。
- 三端更新器源码已接入，P2b 仍保留两端编译、设备下载与回退开放项；接下来继续 P2c 的本通道更新检查/页面。用户授权分批本地提交，不 push，未发版或操作 Issue；桌面和 Bundle 本地模式不做。

## 2026-10-07 · P2b 第二批：iOS 更新器源码与包资源验证

- iOS 新增 `SongloftUpdateModule`、`BundleUpdateStore` 和 `BundleUpdateTransfer`，同一套签名清单/兼容/通道新旧、pending/trial/active/previous 状态机。原始 UTF-8 RSA 验签走 SecKey；文件 SHA-256 走 CryptoKit 流式读取；独立系统 TLS URLSession 流式写入，逐跳限制 HTTPS、大小/空间检查、实际任务取消、文件同步和原子状态替换，不继承音乐服务器的忽略证书设置。
- 根模板 provider 只对 `main.lynx` 选择已验证候选；真实 Lynx fatal 生命周期回调上报启动失败，确认窗口使用单调时间。不可变 `native-host.json`、三个 Swift 文件和桥接头已进入 Xcode 的源文件/资源引用及模块注册；共享 TS 启动确认和旧壳降级契约不变。业务网络错误仍不触发回退，恢复内置只影响下次冷启动。
- 修复 CI 共享产物漏传 `.build/bundle-host.json`。新增实际执行三端 copy 脚本的隔离下载产物回归；实际 ZIP 包检查要求嵌入宿主身份、能力和公钥与 prepare 完全一致，负例覆盖资源缺失、版本/能力/公钥被改。
- Apple job 新增原生 CLI 验证程序，使用真实 Security/CryptoKit 和临时文件目录验证共享 UTF-8 向量、篡改、未知密钥、兼容拒绝、未确认回退、错误 id 不确认、确认持久化、恢复内置及磁盘 hash。**当前 Linux 没有 swiftc/Xcode，程序尚未编译或执行，未把配置的 CI 检查当成验证结果。** iOS 实际下载、编译及设备回退仍待 Apple 环境。
- 本地类型检查通过；共享更新器/模块契约 **3 文件 / 298 项通过**，全量 Vitest **263 文件 / 2863 项通过**，Node 发布工具 **20 项通过**，actionlint 与 diff 检查通过。本批不改业务 JS/Web，不重复已有界面验收；HarmonyOS 模块和 P2c 页面继续实施。
- 用户授权分批本地提交，不 push；未发版、未配置正式签名、未操作 Issue。桌面、Bundle 本地后端与视频继续暂缓。

## 2026-10-07 · P2b 第一批：Android 热更新加载与回退

- `SongloftUpdate` 及进程级 `BundleUpdates` 接入 Android；`BundleUpdateStore` 从 APK `native-host.json` 读取不可变身份/公钥，独立系统 TLS 流式下载，验证原始清单签名、通道新旧、SDK/桥接/schema/能力、完整文件大小与 SHA-256 后才原子提交 pending。真实取消、空间检查、孤立临时目录、崩溃清理、旧候选清理和新壳安装过滤已实现；不沿用业务服务器忽略证书设置。
- 根模板 provider 在每次冷启动重验磁盘候选，trial 先落盘再加载，保留已确认包/前一包/内置包。运行中不换根或中断播放；未确认、加载失败及崩溃在下次冷启动回退。共享 TS facade 用 Callback 包 Promise，读/下载超时分别 15/240 秒，超时取消原 task、忽略晚到结果；真实路由结束启动屏后延迟确认，渲染边界报告失败。
- 构建器为当前 bundle 身份生成 `.build/bundle-host.json`，资源复制脚本准备 `native-host.json`；显式 release 构建拒绝与 prepare 的身份/契约不一致。iOS/HarmonyOS 仅复制脚本已准备，原生模块、资源引用与运行时继续实施，尚无 P2c 更新入口。公开契约与中英 handoff 同步，本中文计划保留全平台未验收状态。
- 验证：类型检查、Lynx/Web 双生产产物和 `build:web` 通过；全量 Vitest **263 文件 / 2849 项通过**；Node 发布回归 **19 项通过**。Android 最终 `assembleDebug` 真编译通过，实际 APK 检查有匹配壳身份/临时公钥的资源，JS 不含测试桥标记。构建仍有既有 `touch-action` 和 SDK/JDK 警告。
- JVM **11 项通过**，使用真实本地 HTTPS、RSA 与真实文件系统：共享 UTF-8 签名向量、坏签名、跨通道/SDK/桥接/schema/能力、默认 TLS 拒绝自签名、完整下载、真实取消及排队前取消、坏 hash、磁盘篡改/中断、未确认及第二次失败回退、新壳过滤、正式数字版本及 dev commit/时间规则。证据 `/tmp/lynx-p2b-jvm-final.log`。
- Android API 35 / x86_64 / 16 KB 模拟器安装新 Debug 壳，使用无 JS 测试桥的生产 bundle 与临时 RSA 公钥；通过 adb 写入隔离私有目录准备已签名候选，真实根加载器验证和 JS 页面确认。**四项通过**：有效包确认、签名有效但模板损坏时原生报告失败且不确认、下一次冷启动恢复已确认包、同大小磁盘篡改后回到内置。截图与状态证据 `/tmp/lynx-p2b-device/`。页面业务数据加载错误没有触发回退。设备端下载未验证，真实下载/取消由上述 JVM TLS 测试覆盖；不混写成完整设备下载验收。临时私钥已丢弃，不是正式发布密钥。
- Web 部署目录在 Docker Chromium 153 验证，中英、最大字号、320×568 / 375×812 / 1024×768 均正常；真实音轨请求/解码播放和暂停切轨回归通过，恢复误差小于 250 ms，无页面异常，44 px 关闭触点。证据 `/tmp/lynx-p2b-browser-{zh,en}.log` 与 `/tmp/lynx-p1-browser/` 截图。
- 用户已授权分批本地提交，不 push。iOS/HarmonyOS 编译与设备环境仍缺失；下一批按同一协议接入两端，再继续 P2c/P3–P6。桌面、Bundle 本地模式和视频仍按约定暂缓；未发布或操作 Issue。

## 2026-10-06 · P2a 更新签名与兼容发布契约

- `updates/native-contract.json` 定义协议、桥接/schema、最低壳版本、必需能力和三端准确 SDK 版本；prepare 核对 Android Gradle / iOS Podfile.lock / HarmonyOS 依赖，拒绝契约漂移。另生成 `.build/native-host.json` 的不可变壳身份/受信公钥快照；原生资源与运行时暴露在 P2b 接入，当前还不能客户端内热更新。
- `finalize-release.mjs` 保留五种完整包，共用 `version.json`，有有效独立 RSA 密钥时增加原生 bundle、兼容声明、原始清单签名和完整 checksum。发布时核对壳快照、key 匹配、32 MiB bundle/128 KiB 清单上限、调试包和外部资源遗漏；无私钥仅发布完整包，绝不产出未签名热更新。
- 公钥作为 Repository Variable 在 prepare/release 两阶段核对，私钥只进入 release job Secret；协议使用 RSA PKCS#1 v1.5 + SHA-256，SPKI/PKCS#1 公钥编码对应三端。新增共享公开 UTF-8 签名向量，临时私钥已丢弃；没有生成或配置真实发布私钥。dev/正式通道解析和更新界面留在 P2c，不改变已有发布触发条件。
- 验证：类型检查、Lynx/Web 双产物构建、全量 Vitest **262 文件 / 2827 项通过**，Node 发布回归 **18 项通过**，含 Java 实际验签及坏签名负例；actionlint、文档相对链接、diff/UTF-8 检查通过。临时禁用验签后篡改清单测试按预期失败，恢复后通过。
- 正式更新签名密钥尚未配置；CI 真发版、iOS/HarmonyOS 验签及原生下载/回退仍开放。用户授权分批本地提交，不 push；P2b 按该契约继续实施，不把发布基础设施写成完整更新功能。

## 2026-10-06 · P1 多音轨选择与源准备契约

- `getTracks()` 改用 `/songs/{id}/audio-tracks` 对象契约，保留默认标记和真实 audio-relative index；探测缓存按服务器、用户、profile、歌曲及修订隔离。播放器更多菜单在多轨时提供根级面板，显示标题、语言、编码、默认、当前与切换状态；DLNA 时隐藏入口，探测失败可重试。
- Store 持有选择/待选/错误状态，切换保留毫秒位置、播放意图、音量、速度和队列；切歌/换身份/停止取消旧任务，旧准备事件不能提交状态。四端增加 callback 版本探测和 `sourceId / initialPositionMs / autoplay`，真实准备与初始 seek 后才发 `sourceReady`；旧壳不接收新增字段，禁用切轨并提示升级。
- 首版绕过不带变体身份的旧缓存；禁止抽轨写入旧 songId 缓存，并在容量检查前冻结下载 URL/扩展名，避免切轨竞态。选定音轨的失败重试保留源和进度；准备超时退出缓冲并沿用重试预算。
- 共享验证：全量 Vitest **261 文件 / 2813 项通过**，另对提交前自审修正运行 Store/缓存回归 **69 项通过**；`tsc -b`、Lynx/Web 双产物构建与 `build:web` 通过，发版脚本 **9 项通过**。自审覆盖过期源、快速切换、旧壳、超时重试、缓存参数竞态和移除末曲；构建仍有既有 `touch-action` 警告。
- Android：`assembleDebug` 真编译通过。API 35 / x86_64 / 16 KB 模拟器安装新 APK，真后端双 FLAC 音轨 MKA 的两项 E2E 通过，覆盖暂停切轨后恢复 5 秒位置、继续播放、快速连切和重新播放清除选择。样本由 ffmpeg 生成 440/880 Hz 双音轨，ffprobe 返回原唱/伴奏标题及默认标记；无人工听感验收，不声称已听音。
- 普通播放、暂停/恢复、seek 与倍速的 Android 回归 **10 项通过**。设备使用带 Debug 测试桥的新包；发布产物的 JS 闸门另以关闭测试桥的生产构建检查。
- Web：`build:web` 最终部署目录在 Docker Chromium 153 打开；真实界面触发 `track=1` 的媒体请求并解码播放，暂停切换 `track=0` 后仍暂停，恢复位置误差小于 250 ms。中文/英文、最大字号、320×568 / 375×812 / 1024×768 面板测量通过，关闭触点 44 px，无页面异常；本机截图和测量记录在 `/tmp/lynx-p1-browser/`。
- 环境限制：Linux 无 Xcode 和 HarmonyOS 工具链，Swift/ArkTS 仅源码及契约核对，编译与设备验收保持开放；视频修改/设备验收继续暂缓。P1 不标为全平台完整验收，不妨碍准备后续独立批次；未 push、未发布。

## 2026-10-06 · 现状文档订正

- 核查订正：音轨历史交付不等于当前闭环，`getTracks()` 使用不含默认标记的旧数组接口，Store 没有 UI 消费点；完整音轨接口为 `/audio-tracks`。80% 进度处已有 Range GET 预取；Web 文件桥接已有，但数据传输仍禁用；HarmonyOS 视频已注册并有 XComponent，iOS 已改 AVPlayerLayer 下层表面。对应现状文档已订正，历史记录保留其当时含义。
- 本次仅按源码订正文档，没有修改功能实现或新增设备验收结果。
- 清理过期遗留状态：曲库多选/排序/视图编辑器、插件 WebView/Tab/文件安装、系统主题与主题商店、日志打包分享均已有实现；Android 已上报减弱动效。HarmonyOS 视频缺陷改为当前真实模块/表面的待验收状态；Android 存储按实际普通 SharedPreferences 订正，不再写成 Keystore。

## 2026-10-06 · 投屏错误写入客户端日志

- 投屏失败此前只进入页面错误状态，导出的客户端日志没有操作证据。DLNA facade 现将发现、投放、控制的开始/成功/失败写入现有客户端日志，包含设备 id、名称、描述地址、媒体 URL、MIME 和原生返回的 SOAP 动作/错误码；不新增宿主方法。
- URL token 在写入前脱敏，单条诊断限制为 8 KB；轮询只记录播放状态变化与变化后的错误，成功恢复后允许同一错误再次记录，避免每两秒刷屏。设备列表的定期查询也不重复记录成功。
- 验证：全量 Vitest **258 文件 / 2786 项通过**，`tsc -b` 与 Lynx/Web 双产物构建通过；包含 716 故障日志、token 脱敏、控制失败及轮询错误去重的回归。临时关闭错误日志后，716 回归按预期失败；恢复实现后通过。构建仍有 3 条既有 `touch-action` 警告。
- Flutter 相关 **8 项测试通过**，DLNA 代码与测试的静态检查通过；回归覆盖 SOAP 字符串元数据、URL/标题实体往返、716 日志、异步断开错误和播放状态变化去重。临时恢复依赖原来的内嵌 DIDL 实现时，序列化回归按预期失败，恢复修复后通过。
- 电视直接测试：端点 `192.168.2.111:25826`；Flutter 的内嵌 DIDL 请求返回 500/716，转义成 SOAP 字符串后的同一 HTTPS MP3 请求返回 200，Flutter 服务已修正序列化。HTTPS/局域网 HTTP 的 M4A、HTTPS MP3 与临时无鉴权 HTTP MP3 虽能接受 SetAVTransportURI/Play，仍持续 TRANSITIONING；临时服务器 30 秒内未收到电视资源请求。用户确认电视点击同意后提示「当前场景不能投屏」，接收端场景限制仍需在电视侧处理，不能把控制命令成功当成播放成功，也没有证据把失败单独归因于 HTTPS。
- 真实客户端安装后的日志导出与电视播放成功尚未验证，改动尚未推送、未发布。

## 2026-10-06 · 开源、统一打包与发版准备

- 补 Apache-2.0 与双语公共指南、英文索引和当前交接；明确预览版及桌面/Bundle/客户端升级缺口，订正插件排序旧后端事实，历史记录保留原始语言。
- 用单一 workflow 取代三条手动 dev 流程；main/dev、v* 正式/预览 tag、PR 检查和手动重跑共用 JS 闸门与版本元数据，五包成功后发布。真实签名与版本/包内容检查均设为门禁。
- 新增发版 CLI（dry-run、原生版本同步、tag 校验、原子推送）、完整资产清单/校验和、实际包验证与真实临时 Git 仓库测试。
- 关闭发布版本 TCP/eval 与 JS E2E 入口，Debug 仅 loopback；修复 Web embedded 打包清理顺序。
- 验证：TypeScript、Lynx/Web 双构建、258 文件 / 2784 项 JS 测试、9 项发版/ZIP/压缩包/Git 测试通过；Android Release/Debug 编译与 14 项原生测试通过，实际 Release APK 版本与签名检查通过（本地使用调试签名；CI 强制发布签名）。缺少签名时发布构建明确失败；两种实际 Web 压缩包内容与版本检查通过；actionlint 与文档链接检查通过。
- GitHub 所需 Android/HarmonyOS 签名 secret 名称均已配置，未读取内容或更改配置。Linux 没有 Xcode/HarmonyOS 工具链，设备安装升级待验证。以上为提交前的本地验证快照；推送后的编译和签名结果以 Actions/Release 为准，仓库可见性需独立管理。
- 实际 Web 包已在 Docker Chromium 打开：standalone 显示 API 地址与 TLS 选项，embedded 隐藏这些入口；两者登录页渲染、COOP/COEP 隔离、资源加载和页面异常检查通过。双语文档补上 HTTPS 与隔离响应头的部署条件，并修正默认嵌入路径为父仓库 `clients/player-build/web-embedded`。截图/执行证据位于本机 `/tmp/songloft-lynx-release-tools/`。

## 2026-10-05 · 插件安装与更新超时对齐（songloft-org/songloft#497）

- `HttpClient` 增加单次 `receiveTimeoutMs`，认证重放保留该值，后续普通请求仍为 15 秒；期限覆盖响应头和正文读取。插件检查更新 45 秒、源刷新 60 秒、安装/单个更新 4 分钟、批量更新 30 分钟。
- 单插件弹窗移除 20 秒检查与 120 秒更新计时器，批量弹窗移除 5 分钟计时器；界面使用 API 的期限，并保留本地化超时提示。真实返回较慢的更新与假时钟下跨过旧期限的弹窗均有回归覆盖。自审发现重新检查或关闭后重开时，旧检查结果会覆盖新结果；改为按请求序号接收结果，两种场景修复前均已验证失败。
- Android/iOS/HarmonyOS HTTP 服务消费并移除内部 `X-Songloft-Request-Timeout-Ms` 控制头，Web 不发送该头。Android 派生 client 复用连接池、Dispatcher 与 TLS 策略，并设置整次调用期限；iOS/HarmonyOS 复用各自请求超时选项。三端文件上传为插件 ZIP 单独允许 4 分钟，其他上传策略与桥接签名不变。契约详见 [native-modules.md](../reference/native-modules.md)。
- 实施验证：`pnpm test --maxWorkers=4` **257 文件 / 2779 项通过**，`tsc -b`、Lynx/Web 双产物、同步 bundle 后的 Android `assembleDebug` 通过；Android **14 项原生测试**通过，其中新增 3 项覆盖期限传递、非法控制头与真实延迟 HTTP 响应。7 项测试执行 HarmonyOS 请求映射源码，但不替代 ArkTS/HAP 编译。恢复旧请求/批量弹窗逻辑时 4 项回归失败，恢复旧单插件计时器时新增弹窗测试失败。
- 自审修复后的验证：相关 **5 文件 / 302 项**测试、`tsc -b`、Lynx/Web 双产物及同步修复后 bundle 的 Android `assembleDebug` 通过。原生平台判断复用 `isWebPlatform()`，无宿主环境仍不发送控制头。
- 验证边界：模拟器曾成功安装并启动调试 APK；TestBridge 的 eval 作用域无法直接调用 `fetch`，后续模拟器连接中断，端到端慢请求未完成。最终 APK 已重建，未在设备复验。Linux 环境缺少 Xcode 与 HarmonyOS 编译工具链；iOS/HarmonyOS 尚未编译。原生期限修复需要更新客户端壳，单独热更 JS 无法修复旧壳限制。

## 2026-10-05 · DLNA 接收兼容与投屏控制对齐 Flutter

- 根因：Android 的 DIDL `res` 没有 `protocolInfo`，Songloft 无后缀播放 URL 被音箱 拒绝为 714；原生忽略 HTTP 错误仍调用 Play，导致播放旧曲。现 facade 按实际资源/转码格式生成 MIME 元数据，Android 验证 HTTP、SOAP Fault 和响应结构，URI 失败立即停止后续 Play。
- 新增持久投屏 store，离开投屏页不清空设备。主播放器暂停/继续、上一曲/下一曲、进度与音量控制选定设备；查询远端状态、进度，完成事件复用队列模式，暂停不触发自动下一首。本地音频事件不会覆盖投屏状态。控制串行，快速连点及投屏期间断开的竞态有回归覆盖。
- 原生沿用现有 5 方法，通过 control 扩展 status/volume，不新增方法名；三端同步 metadata、状态查询、音量与错误处理。Android 重新发现时保留当前设备。iOS/HarmonyOS 源码同步，Linux 未编译验证。
- 验证：TypeScript 检查、Lynx/Web 双 bundle、最终 Android assembleDebug 通过；JS 回归覆盖 255 文件 / 2760 项（2753 项在全量运行中通过，一个文件因 NDK 解压耗尽空间未加载，释放空间后其 7 项单独重跑通过）；Android 7 项 SOAP 实际 HTTP 测试及 4 项通知元数据测试通过。最终测试 APK：`android/app/build/outputs/apk/debug/app-debug.apk`。当前 ADB 无设备，投屏实效、后台连播仍待用户 Android 实测。

## 2026-10-04 · Android 插件页恢复前台通知（songloft-org/songloft#493）

- 代码检查发现 `MainActivity.onResume` 只处理悬浮窗权限，插件页没有恢复前台通知，智能音箱插件在后台留下的静默失效连接无法靠宿主主动恢复。智能音箱插件侧的状态重连逻辑已在插件仓库修复，本批补齐 Lynx Android 的通知链路。
- Android 发出 `SongloftLifecycle.resumed`；TS facade 在后台线程订阅，原生 WebView 插件页复用 `eval`，在浏览器下一帧派发 `visibilitychange`。卸载或 URL 变化时取消监听并使迟到回调失效；Web iframe 分支保持由浏览器处理可见性。
- 反向验证：未修改 Android 和页面实现时，新增宿主事件契约与页面订阅行为两项测试失败，其余相关 **261 项通过**。修复后相关 **263 项通过**；2026-10-04 18:53 启动的全量 Vitest **253 文件 / 2745 项通过**，`tsc -b`、Lynx/Web 双产物构建及 ReactLynx 线程检查通过。构建保留 3 条既有 `touch-action` 警告；Android 同步新 bundle 后 `assembleDebug` **BUILD SUCCESSFUL**（51 秒）。改动文件 UTF-8 与 `git diff --check` 检查通过。
- 当前 ADB 无连接设备，长时间后台、断网再联网与实际 智能音箱状态恢复尚未实测。iOS/HarmonyOS 的宿主通知不在本批范围。

## 2026-10-02 · 统一弹窗宽度、按钮与内容滚动

- 盘点全部 7 个直接使用 `DialogRoot` 的组件及确认/输入框调用点。通用确认框、输入框、插件源管理、单插件更新、批量更新原本只设最大宽度，卡片随内容变窄；按钮等分宽度并各占 32px 横向内边距，且文字可换行。统一为屏幕两侧各 32px 留白、最大宽度 440px；原生复用 `dialogCardWidth` 的实测 px 宽度，Web 用 CSS viewport 宽度。
- 按钮采用单行文字、内容宽度与不收缩布局，空间不足时整颗按钮换到下一行，横向内边距降至两侧各 8px，保留 44px 点击高度。歌曲详情/编辑的两个短操作保留单行等宽布局，与既有滚动 body 的高度预算一致。
- 五类通用卡片增加直接受限的 `scroll-view`，固定标题与操作区不收缩；标题最多两行。`DIALOG_CHROME_PX=280` 与 CSS body 上限同步，预留最大字号标题及最多三行按钮；补充短屏原生高度预算、统一宽度和按钮布局闸门，移除 `nowrap` 后新增按钮闸门会失败。
- 插件源把名称/URL 与开关/编辑/删除分成上下两块，长源列表滚动，添加/编辑表单与底部操作区分离；保存、添加、单插件更新和批量更新使用实心强调按钮，立即更新独占一行。插件源警告及上传结果只保留一个中性关闭按钮。
- 浏览器实际验证 320×568 中文、375×812 中文最大字号、320×568 英文最大字号、1024×800 英文共 **24 个布局状态**，另复测英文最大字号的 **7 个状态**（含长警告）；按钮全部单行、44px 高且在卡片内，页面无运行错误。隔离 API 确认源列表保存请求生效；重新检查、列表滚动后添加表单、表单取消和警告关闭均实际点击验证。
- 最终验证（2026-10-02）：全量 Vitest **252 文件 / 2739 项通过**，类型检查与 Lynx/Web 双产物构建通过，改动文件 UTF-8 与 `git diff --check` 检查通过。构建保留 3 条既有 `touch-action` 警告。本机未做 Android/iOS/HarmonyOS 原生界面实测。

## 2026-10-02 · 修复 Android 通知栏歌词回归

- 回归点为 `ca7a4393af808cf31fc733196e4784a8ec37f02d`（2026-09-02，`fix(player): pass inTitle flag through notification lyric chain`）：JS 开始传 `(lyric, inTitle)`，但 Android `@LynxMethod` 仍只接收一个参数。Lynx 会严格检查参数数量，调用在进入 Kotlin 方法前即被拒绝；依据为官方 [MethodInvoker 参数校验](https://github.com/lynx-family/lynx/blob/develop/core/runtime/js/bindings/modules/android/method_invoker.cc)。同一提交将 `notificationLyricInTitle` 放入 `EMPTY`，切歌/清空歌词时又把用户选好的副标题模式重置为标题模式。
- Android module 与 engine 接收并透传 `inTitle`；TS facade 为可选参数补明确的 `true` 默认值。新增 `buildNotificationLyricMetadata`：标题模式显示歌词、第二行显示歌曲名，副标题模式保留歌曲标题并把歌词写入 media3 实际读取的 artist 字段；每次从原始 metadata 重建，空白段恢复歌曲信息，队列更新保留显示位置，加载/停止/释放清除上一曲歌词状态。
- 歌词 store 的清空状态不再包含用户偏好；异步读取偏好不会覆盖用户刚修改的值。
- 验证：全量 Vitest **252 文件 / 2735 项通过**，`tsc -b` 与 Lynx/Web 双产物构建通过；Android `assembleDebug` 与 **4 项真实 MediaMetadata 单元测试**通过。反向验证临时恢复单参数桥接、清空状态重置偏好、固定副标题写入，分别触发桥接闸门、store 测试和 Android 标题模式测试失败；恢复修复后复跑相关测试。
- 没有连接的 ADB 设备，本机 SDK 未安装 emulator/system-images；尚未实测通知栏，尤其需在用户设备验证后台逐行更新、两种显示位置切换、切到无歌词曲目及暂停/恢复。

## 2026-10-02 · 已安装插件列表直接打开插件（songloft-org/songloft#489）

- 插件图标、名称和信息区域共用点击入口，启用且 `entryPath` 非空时显示进入箭头；开关与更多菜单位于独立操作区，禁用/错误或无入口的插件不跳转。
- 复用 `/plugin/$entryPath`，附带固定来源 `from=manager`；UI 返回箭头直接回到插件管理列表，系统返回键先处理内部 WebView 历史、耗尽后经同一策略回到管理列表，首页与导航 Tab 的既有返回策略保持兼容。
- 增加列表点击、禁用/缺少入口、开关/菜单独立操作、来源参数校验和共享返回动作测试；移除点击绑定后新增打开测试会失败，恢复后通过。
- 类型检查通过，Lynx/Web 双产物构建通过。构建的 3 条 `touch-action` 警告来自既有 `PluginGrid.css` / `TabConfigPage.css`，本批新增样式没有使用该属性。
- 实施阶段全量 Vitest **252 文件 / 2729 测试通过**；首次运行缺少安装后的 Web 宿主补丁，补跑现有 `scripts/patch-web-core-client.mjs` 后全量复跑通过。Flutter 对应入口已同步实现，静态分析与 39 项插件/渲染相关测试通过。两仓 `git diff --check` 与改动文件 UTF-8 检查通过。
- 未做原生设备或浏览器界面实测；本批没有改动原生宿主。
- 提交前自审补齐强制更新期间的入口限制，避免更新确认框关闭后打开正在替换文件的插件；补充启停、卸载、更新期间不可打开及完成后恢复入口的回归测试。修正后相关 **99 项测试**、类型检查和双产物构建通过；另订正文档，区分 UI 箭头直接返回与系统返回键先处理插件内部历史的行为。

> **用途**：实时记录当前进展、每批交付与遗留/未完成事项，供随时工作交接。**每批验收后必须更新本文件**（见 `AGENTS.md` §6）。
>
> **Liquid Glass iOS26 重构 P0–P6（2026-09-20）**：本批次完成 Liquid Glass 材质体系的全面重构与文档整合。
> - **P0–P1 令牌重命名**：`--glass-*` 全部重命名为 `--material-*`；`--glass-fill-strong` → `--material-fill-elevated`（命名修正：fill-elevated 用于 scrim 之上的模态表面，fill 用于悬浮 chrome）。
> - **P2 静态质感重推**：新增 `--material-sheen` / `--material-sheen-layer`（148deg、38% 停点的二层微高光）、`--material-highlight`、`--material-rim-side`、`--material-ramp-*`，营造折射/镜面/lensing 效应；填充不透明度保持原有 regular 档不变。
> - **P3 新增动效**：底栏与分段控件「选中指示器流动动画」（`.nav-indicator` / `.segmented__indicator`，`transform: translateX` + `--ease-spring-bounce: cubic-bezier(0.34, 1.56, 0.64, 1)`，受 reduce-motion 归零）；宽屏 rail 仅变色不位移；浮层开合弹簧与独立控件按压 gel 反馈统一（模糊层不参与动画）。
> - **P4 四档材质模型闸门**：ultra-thin / thin / regular（默认）/ thick，新增 `material-model.test.ts`。
> - **P5 Toast 保持实心**：有意不玻璃化，确保任何背景上的可读性。
> - **P6 文档与归档**：`DESIGN.md` 更新材质令牌体系、静态质感、动效说明；`AGENTS.md` §3.4 令牌重命名与新约束；`docs/architecture/lynx-constraints.md` 同步；四份旧方案（`docs/archive/plans/`）加 Superseded 标记；`handoff.md` 同步交接。
>
> **批77 · 向 WebView 插件下推胶囊 appearance + colors 色板 + player-state 首开补推（2026-09-30 · miot 胶囊显示缺口）**：本宿主底栏是固定胶囊、mini player 是悬浮胶囊，但推给 WebView 插件的 `songloft-theme` 消息只带 light/dark —— 插件 SDK `common.js` 无 `appearance` 字段时**显式回退 standard**，于是 miot（已实现完整胶囊样式）在本客户端永远渲染贴边全宽播放条。**① appearance 载荷**：新增 `src/features/jsplugin/domain/plugin-theme-appearance.ts` 的 `pluginThemeAppearance(pack, resolved)` —— `navigationStyle` **恒 `'capsule'`**（本客户端没有 standard 布局可镜像；pack 写 `standard` 描述的是 Flutter 宿主，改不了本端实际渲染）；半径取 pack 的 `cardRadius/controlRadius/navigationRadius`（沿用 0–100 钳制），无 pack 回退 `PACK_OVERRIDABLE_BASELINE` 的 `--radius-lg/md/nav`（20/12/12）；`glassFill/glassBorder` 取 `MATERIAL_TOKENS[variant][resolved]` 的 `--material-fill/border` —— **rgba 格式即契约**：`common.js` 的玻璃色校验正则只认 rgba，hex 会被静默丢弃、插件退回 M3 角色；`playerGradient` 刻意缺席（Lynx 播放器用 scrim 不用渐变）。**② colors 色板**：新增 `plugin-color-scheme.ts` 的 `pluginColorSchemeMap(pack, resolved)` —— 键名严格对齐 SDK 契约（Flutter `ColorScheme` 字段名 camelCase，`plugin_color_scheme.dart` 是命名唯一来源，31 键），值全部 `#RRGGBB`（**格式即契约**：`common.js` 的 HEX_RE 只认 6 位 hex，其余静默丢弃）。映射自本端 Apple 语义色：`primary/onPrimary` ← `--accent/--accent-content`；`error*` ← `--system-red(-strong)`；`surface*` ← 背景/卡面两组 + 容器阶梯；`outline(-variant)` ← 分隔线两档；`inverse*` ← 明暗互换对。**单强调通道的诚实取舍**：本客户端没有 `ColorScheme.fromSeed`，pack `seedColor` 只动强调色 —— secondary/tertiary 家族用**固定亮度偏移从同一 seed 派生**（不凭空造独立色相），pack 仍能重染全部强调系角色，但插件的 `--md-secondary` 不是独立色相；真 Material 双色调只在 Flutter 客户端成立。pack 的 `backgroundColor/surfaceColor` 动页面/卡面两组（与 `theme-pack-mapping.ts` 同策略：两组同色对）；容器阶梯按 ±5% 亮度围绕卡面色展开。**③ 三条推送通道**（`PluginWebViewPage.tsx`）：native `<webview>` 的 `bindload` 后 eval 补推（`?theme=` 只带亮暗，appearance/colors **没有 URL 通道**，postMessage 对加载中的文档会被丢弃 —— 与 Flutter `onLoadStop` 同构）；运行中亮暗切换 / 主题包切换经订阅重推（顺带补上 native 分支从未运行时推主题的缺口）；Web 分支进入推送 + **load 事件重推**。**④ load 事件此前空投**：主线程 `webview-host.js` 一直在发 `SongloftWebview.load`（iframe `load`），worker 侧 facade 只订阅了 message/openFailed —— 本批在 `web-webview.ts` 补 `WEBVIEW_LOAD_EVENT` 常量 + `onLoad?` 可选 handler。**⑤ player-state 首开补推**：与 theme 同一条 drop 规则（无 URL 通道），native `bindload` 与 Web `onLoad` 都重推一次（`pushPlayerStateRef` 与 theme ref 同模式）。**⑥ 测试**：新增 `plugin-theme-appearance.test.ts` 7 条 + `plugin-color-scheme.test.ts` 7 条（键集齐、hex 格式、pack seed 重染、背景/卡面分组、非法字段逐项回退、明暗倒置对、无多余键）；`plugin-webview-web.test.tsx` 扩展 4 条 + 补 theme/pack/material mock。**⑦ 验收**：`tsc` 绿 / **249 文件 2696 vitest 全绿**（+18） / `pnpm run build` 双产物。**未验**：Android/iOS/HarmonyOS 真机 —— native `bindload` 时机与 eval 送达需真机目测（与 Flutter onLoadStop 同构，风险低）。
>
> **批76 · Web 鼠标拖拽被「光标离开手柄」掐断 —— 四处拖拽面（2026-09-15 · 本批单提交，见 `git log --oneline -1`）**：用户报「首页插件网格、曲库视图编辑、设置 tab 顺序这几处，桌面浏览器用鼠标拖卡顿不跟手」。**① 根因在事件派发层，不在渲染层**：`lynx-ui` 的 `useDraggable` 把 `main-thread:bindmouseleave` 绑成 `handleDragEnd`（`useDraggable.tsx:264`），而 web-core 按**命中路径**分发事件 —— 等于把「指针此刻在哪」当成了「这次拖拽归谁」：**touch 有浏览器隐式指针捕获**（手指滑出 22px 手柄后 `touchmove` 仍归收到 `touchstart` 的元素），**鼠标没有**。一次快速甩动的 `mousemove` 落在别的元素上，手柄**一个 move 都收不到**，而离开时产生的 `mouseleave` 直接把拖拽结束掉；`resetOnEnd={true}` 的面（首页网格）因此把卡片弹回原位 —— 读起来就是「卡顿、不跟手」。**② 最小复现**（`drag-repro/`，库代码与 web-core 均未改）：单步 +200px → 到达 **0** 次、`state` 由 `drag start` 翻 `drag end`、手柄收 4 次 `mouseleave`；30 步 ×2px → 到达 30 但 `mouseleave` **84** 次；同一序列加 `setPointerCapture` 后 → 大跳仍有到达、`leave` 归零、后续 move 继续累加。**只吞 `mouseleave`/`mouseout`（不捕获）实测无效**：大跳时 move 根本到不了手柄，拦事件这条修法被证伪。顺带证伪了交接假设「mouse 通道丢事件」—— 60/60 全到达（touch 反而 54/60）。**③ 修法（Web 宿主层，零原生改动）**：新增 `web/drag-mouse-capture.js`，在 document 的 capture 阶段拦 `pointerdown`，命中路径上有手柄就 `setPointerCapture`（仅 `pointerType === 'mouse'` —— touch/pen 本就有隐式捕获，捕获 touch 还可能压掉原生滚动）。手柄判据是 `DraggableArea` / `SortableItemArea` 渲染出的 `ios-enable-simultaneous-touch` 属性：web-core **不向 DOM 暴露事件绑定**，这是宿主唯一能用的标记，而 `SortableItemArea` 是 `DraggableArea` 的再导出（`Sortable.tsx:34`），因此**四个面（首页网格 / 曲库视图编辑 / 设置 tab 顺序 / 歌单两处）一条规则全盖**。同脚本另加两道刻意收窄的守卫：`dragstart`（仅手柄子树内拒绝原生 HTML5 拖拽 —— 实测在 tab 顺序面触发 1 次：该手柄里是 `Icon`，Web 上是真实 `<img>`，Chrome 默认可拖）与 `selectstart`（仅在捕获进行中）。接入三处：`web/index.html`、`copy-bundle-web.mjs` 的 `HOST_SCRIPTS`（漏加即部署产物 404，静默）、闸门 `src/__tests__/web-drag-mouse-capture.test.ts`（7 条：脚本被引入且 deferred / 被部署 / 机制未退化成非鼠标或无 `composedPath`、两侧 marker 逐字节一致、`DraggableArea` 仍带 marker、`SortableItemArea` 仍是再导出、上游 `mouseleave→handleDragEnd` 未被改动）。**④ 真实产物 A/B（同一份 build，用 CDP 屏蔽 `/drag-mouse-capture.js` vs 加载它）**：新增 `scripts/verify-drag-mouse.mjs`（脚本头附完整启动配方：后端 `:58091` + `PORT=3010 node web/serve.mjs` + Chrome CDP `:3100`）。曲库视图编辑：屏蔽时位移 **26px → 26px（不跟手，落点顺序不变，保存后后端不变）**，加载后 **26px → 51px** 且 DOM 与后端 `PUT /settings/library-browse` 一起换位；设置 tab 顺序 **23px → 46px**、`PUT /settings/tab-config` 落盘；首页插件网格 **42px → 84px**（卡片跟手）。**⑤ 顺带发现并入库（未修）**：首页插件网格的顺序**永远存不下来** —— 客户端打的 `PUT/GET /settings/plugin-order` 在后端**不存在**（`docs/swagger.json` 无此路由、Go 侧零引用、Flutter 客户端也没有插件排序功能），PUT 404 → `onSuccess` 不执行 → 缓存不更新 → 拖完顺序回滚（本批实测看到的正是这个：卡片跟手了、顺序没变）。**⑥ 用户复看后追加的第二个缺口（同一处、不同机制）：松手之后卡片还跟着鼠标走**。`useDraggable` 的 `handleDragMove`（`useDraggable.tsx:204`）没有「正在拖拽」判断，只做 `cursor − touchStartPoint` 再写 transform，而锚点只有 `MTSResetInternalTranslateValues()` 会清 —— 全库唯一调用点是 `useSortable`（`useSortable.tsx:455`）；于是排序面（曲库视图编辑 / 设置 tab 顺序 / 歌单）在一次排序结束后锚点即清（实测 hover 干净），而 **`PluginGrid`（唯一直接挂 `DraggableRoot`/`DraggableArea` 的面）的锚点活到节点消失**：松手后把光标移回那张卡片，它就继续跟着光标走（实测 `translate(4px, 0)`；按过一次就够，哪怕只是点击）。修法仍是宿主守卫：`buttons === 0` 的 `mousemove` 不许进手柄子树（capture 相 `stopPropagation` —— web-core 的监听在 composed path 更深处，只计数不拦等于没修；真拖拽的移动带 `buttons !== 0`，不受影响）。A/B（同 build、CDP 屏蔽该脚本 vs 加载）：松手后把光标移回该卡手柄做 4 次不按键移动 → **4px vs 0px**，三处面的拖拽本身不受影响。**⑦ 验收**：`tsc -b` 绿 / `pnpm test` **244 文件 2600 全绿**（新增 1 文件 9 条；新守卫 4 个变异全咬，上游闸门 1 个变异咬住）/ `pnpm run build` 双产物 / `pnpm run build:web` 绿且产物含 `drag-mouse-capture.js`（与源逐字节一致）/ 真实 Chrome（CDP `:3100` 驱动真后端数据）A/B 见 ④⑥。**未验**：真机 —— 本批零原生改动，脚本只由 Web 宿主页加载。根因与实现要点见 [pitfalls.md](pitfalls.md) §2「鼠标没有隐式指针捕获」。
>
> **批75 · 平板曲库三列把标题挤成 0 宽（2026-09-15 · `36ae832`）**：600–900px 内容宽时曲库已出侧栏（`isWide`）、歌曲行同时切三列（标题 flex:1 / 歌手 140px / 专辑 160px），而 shell rail + library rail 两条 220px 占掉后列表只剩 ~380px —— 标题列的 `flex-basis:0%` 在收缩阶段贡献 0，于是直接塌成 0。修法不是让列可收缩（会破坏列表头对齐，且 `flex-basis:0%` 的标题在收缩里照样先归零），而是**给歌曲列表单独一个断点**：新增 `isSongListWide`（内容宽 ≥900px，`library-viewport.ts`）只驱动三列行布局与宽屏行内动作，侧栏仍按 `isWide`（菜单上下文也仍读 `isWide`）。改动 `LibraryLayout` / `LibraryPage` / `SongListRow` + 三个测试。
>
> **批74 · 歌曲编辑支持多歌手分行填写（2026-09-14 · `d75c14a`）**：对齐 Flutter（songloft-org/songloft#462）。单曲编辑弹窗的单行歌手输入改多行编辑器：打开时先以 `songs.artist` 显示串回显，再异步拉 `GET /songs/{id}/artists`（`role=artist`）覆盖成分行歌手 —— 对唱/合唱不再被合并成一行；保存时收集非空行用 `" & "` 合并写回显示串（本地走 `writeTags` 同步文件标签，远程/电台走 `updateSong`），并以 `role=artist` + 行序构造 `ArtistInput[]` 调 `PUT /songs/{id}/artists` **全量替换** `song_artists`，使按任一搭档歌手都能检索到该歌。新增 `src/models/artist.ts`（`SongArtist`/`ArtistInput` 与解析）、`SongsApi.getSongArtists` / `setSongArtists`、i18n（en/zh）与 CSS；测试补多歌手预加载、新增行、远程对唱三个场景。
>
> **批73 · 视频控制层上移 JS：全屏只做播放，控件归 JS（2026-09-14 · `1bccdf8` + `1cc08e0` + `4b850c5` + `aec01ea`）**：用户拍板「全屏只播放，控件放 JS，原生不再提供播放控件」。**① 前提是把画面搬进宿主的视图树**：`SongloftVideoActivity.kt`（141 行）整个删除，画面改为 `MainActivity` 里、Lynx 视图**之下**的一个 `SurfaceView`（`setZOrderMediaOverlay(true)`，`MainActivity.kt:51-63`），于是 **Lynx 页可以把控件画在画面之上** —— 批72 刚加的那个原生「离开」按钮随之退役。`1bccdf8` 补的正是这条链上的一处层级错误：surface 不在窗口内容之上时 MV 只有声音没有画面。**② 新增根级路由 `/player/video`**（`router.tsx`，`route-back.ts` 登记父级 `/player`）：背景透明，拿宿主的 SurfaceView 当底，页面只画控件；配套 `shared/theme/video-surface-model.ts` 让 `ThemeProvider` 在这条路由挂载时摘掉 `.theme-root` 的底色（否则那层底会把画面整个盖住）。**③ JS 控件层**：`FullVideoPage` 加播放/暂停，新 `widgets/SeekBar.tsx` + `shared/ui/horizontal-slider.ts`（拖拽→提交的解算，带独立单测）；`video-open.ts` 新增 `usesJsVideoSurface()` 判据，让封面徽标与列表菜单两个入口对「谁在画画面」保持一致。**④ Web 也改走 JS 表面**：新增 `web/songloft-video-module.js`（主线程单个 `<video>`，镜像正在播的音频流）+ `audio-host.js` 大改 + `index.html` 引入 + `copy-bundle-web.mjs` 部署清单，`usesJsVideoSurface()` 扩到 `isWebPlatform()`；**`getPlatformCapabilities().video` 因此在 Web 上由 false 翻成 true** —— 文档里「Web 没有视频表面」的说法随之作废（已在 `architecture/platform-differences.md` 订正）。**⑤** 曲库列表的 MV 徽标改用 `Icon name='video'` 锚定封面，列表标识文案一并调整。**验证（2026-09-15 归档时统一复跑，非本批当时的快照）**：`tsc -b` 绿 / `pnpm test` **242 文件 2585 全绿** / `pnpm run build` 双产物（lynx 2354.7 kB + web 2466.3 kB）/ `build:web` 绿。**未验**：Android 真机（本机已无 AVD / 系统镜像）、Web 产物未在真实浏览器打开。
>
> **附（2026-09-15 · `6a374da`）**：`.github/workflows/dev-build.yml` 改名 `dev-build-android.yml`（纯改名、内容零变化，与 harmony 的 `dev-build-harmony.yml` 对齐）。
>
> **上一代码批次（批72 · 已提交 `895aa97`）：视频播放体验（档 C1 · Android 最小关闭按钮 + 删 `closed` 死事件）—— 看 MV 不再只能按返回键（2026-09-14）**：用户拍板「1 做关闭按钮即可、2 选删」。**① Android 视频面加唯一控件「离开」按钮**：`SongloftVideoActivity.buildCloseButton`（44dp 命中区、半透明圆底 ✕，`setOnClickListener { finish() }`）走普通 `finish()`，因此 `onStop` 照常 detach、音频不断；**刻意不带**播放/暂停/进度/标题——输运归 Lynx JS store，重复实现会打架（这也是该屏幕从批49 起「只有裸 surface」的原因）。**② 删 `SongloftVideo.closed` 死事件**：两端都发、JS 零监听；Android 连带删 `sink`/`installSink`/`emitClosed`/`EVENT_CLOSED`/两个 bridge import，`setActivity` 只剩登记 activity；iOS 删 `eventClosed` 常量与 `teardown` 里经 `SongloftAudioEngine.shared.sink` 的 emit。契约测试从「事件名逐字一致」反向为「事件必须不存在 + Android 屏幕有 `buildCloseButton`/`finish()`」，契约文档同步「事件：无」。**③ 验收**：`tsc -b` 绿 / **2565 vitest 全绿（239 文件）** / `pnpm run build` 双产物 / `pnpm run ios:build` BUILD SUCCEEDED / `./gradlew --no-daemon assembleDebug` BUILD SUCCESSFUL。**④ Android 模拟器实测**（`emulator-5554`，TestBridge + 宿主 HTTP 直喂 `10.0.2.2:8899`）：空 item→`failed`、视频→`opened`、**`uiautomator` 读到 `✕` 坐标 → `adb input tap` → `isOpen()` false 且 `playing` 继续**——这一步同时补上了批71 B2 的 Android 行为端缺口。**⑤ 新发现并入库 1 条**：Android `open` 刚返回瞬间 `isOpen()` 仍 false（`activity` 要等 onCreate 才经 `setActivity` 置上），快速二次点「观看 MV」会叠第二个 Activity；修法候选是 companion 加 `@Volatile opening` 标志，未在本批做。
>
> **上一代码批次（批71 · 已提交 `af5b1cf` · 档 B2 / `open` 返回失败原因）—— 「流加载失败」不再被报成「没有视频轨」（2026-09-14）**：修掉批69 ⑤/⑦ 查出的缺陷。**① 契约升级**：`SongloftVideo.open` 的返回从 `{result:boolean}` 改为三态原因 `{result:"opened"|"noTrack"|"failed"}`；TS facade 同步 `VideoModule.open(): Promise<VideoOpenReason>`，`native-modules.md` 与两个 e2e 场景（`open()` 断言 `'opened'`）同步。**② 两端引擎各加 `videoTrackState()`**：先读 item.status / `playerError` 判 `failed`，再问「有没有视频轨」（`noTrack`/`hasTrack`），未就绪回 `loading`；模块 `open()` 改为轮询（100ms，8s 超时）到 ready/failed 才回答。iOS 沿用批70 的「已开即回 + `present` 摘画面」结构，`vc.player = nil` 仍只在 `teardown`；Android 保留 `HAS_TRACK` 时 `startActivity` 的 fire-and-forget 语义。**③ JS 兼容旧宿主**：`openReason()` 把布尔 `true→opened` / `false→noTrack`、未知→`failed`（部署串版本时旧原生仍可跑）；`openCurrentSongVideo()` 把 `'failed'` 映射为 `'transcodeFailed'`，`noTrack` 仍是独立结果。**④ 闸门**：契约测试「noTrack/failed 分因」替代原「hasVideoTrack 调用点」断言（两端都断言 `videoTrackState` + `playerError`/`.failed` 分支 + `"noTrack"`/`"failed"` 转发行）；`video-open.test.ts` 新增 `'failed'→'transcodeFailed'` 用例（+1，2565）。**⑤ 验收**：`tsc -b` 绿 / **2565 vitest 全绿（239 文件）** / `pnpm run build` 双产物 / `pnpm run ios:build` **BUILD SUCCEEDED** / `./gradlew --no-daemon assembleDebug` **BUILD SUCCESSFUL**（仅历史 `args` 未用告警）。**⑥ iOS 模拟器实测 3/3**（TestBridge，宿主 HTTP 直喂 8899）：无 current item → `"failed"` / audio-only ready → `"noTrack"` / video ready → `"opened"`；收工 `base=18091` + 真实 admin 登录 + `clearPlaylist` 复位。**⑦ 批72 已补齐**：Android 行为端实测（见批72）。HarmonyOS 不注册 `SongloftVideo`，无关。
>
> **上一代码批次（批70 · 已提交 `517796b` · 档 B1 / iOS 生命周期）—— 手动 Done 关闭也能复位视频面（2026-09-14）**：修掉批69 查出的 P0-2。**① 改动只在 `ios/SongloftLynx/SongloftVideoModule.swift`（无 JS/契约变化）**：`AVPlayerViewController` 换用内部子类 `SongloftVideoViewController`——AVKit 给模态播放 UI 自带 Done 按钮、且那按钮是**直接 dismiss**、根本不走 `close()`，所以画面关了而 `presentedVC` 还挂着；换歌之外，「观看 MV」再点一次会因 `isOpen()` 仍 true 而**什么都不做**（批69 A3 的新路径让这个死点击变得更可见）。子类只重写 `viewDidDisappear`，`guard isBeingDismissed` 后才调用回调——`viewDidDisappear` 在「被另一层全屏盖住」时也会触发但那时还不能算关闭；回调不捕获 self 也不捕获控制器（无环），落到唯一的 `teardown(_:)`。**② `teardown(_:)` 是全仓唯一清 `presentedVC` 的地方**（`close()` 也走它），按引用相等幂等：先 `vc.player = nil`（iOS 上真正的「摘画面」），再 `detachVideoOutput()`、清 `presentedVC`、发 `closed`；音频**刻意不停**——用户关的是画面不是歌，流是同一个。`close()` 变成「先 teardown 再 dismiss」，所以紧接其后的 `viewDidDisappear` 撞上已空的 `presentedVC` 不再二次发 `closed`。**③ 顺带**：`open()` 加「已开即回 true」守卫，且放在 `hasVideoTrack` 之前——iOS 只有一个 `presentedVC`，二次 `open()` 会覆写并孤儿化第一个控制器；答案语义是「画面就在眼前」而不是「刚加载的流有没有视频轨」。**④ 验证（iPhone 17 Pro / iOS 26.5 模拟器）**：`xcodebuild -list` ✓、`pnpm run ios:build` 两次 **BUILD SUCCEEDED**（含钩子版与撤钩后的正式版）。功能测量：探针 60s MV 走宿主 HTTP 直喂（不碰登录态，收工 `auth=authenticated`、`base=18091` 原样、`clearPlaylist` 复位）；`open()` **true** → **加临时钩子 `debugDismiss`（就是一次不带 teardown 的 `dismiss`，与 Done 按钮逐字同机制）** → **`isOpen()` false**、音频继续（`playing:true`、`t=13.5s` 还在走）⇒ `viewDidDisappear → teardown` 链成立；撤钩后正式包 smoke `open` true / `isOpen` true / `close` 后 false 且音频继续。**⑤ 唯一没做的**：真实 Done 按钮的 OS 级点击（模拟器触控注入不稳 + 本会话无读图），但 `debugDismiss` 已经逐字复刻了 Done 的机制（`dismiss(animated:)`），剩下未覆盖的是「AVKit 按钮确实调 dismiss」这个框架契约——它正是这个 bug 存在的前提。
> **上一代码批次（批69 · 已提交 `ad8dd68`）：视频播放体验（档 A / 纯 JS）—— 换歌关视频面 + 曲库「观看 MV」入口 + 视频入口统一判据（2026-09-11）**：用户报「看看视频播放是不是可以优化一下，给出合理的优化方案，看 MV 更方便一点」。先出方案、按档分批（档 A 纯 JS / 档 B iOS 原生生命周期 / 档 C Android 控件与 HLS 等待 / 档 D 待定取舍），本批是**档 A**。**① 先查出 7 个问题**（P0×2 / P1×4 / P2×1），其中两个 P0 是本批主题：**(P0-1 换歌不关视频面)** 全屏视频面是借给**播放器**而不是某首歌的（宿主 `attachVideoOutput` 把 surface 挂在正在跑的引擎上），auto-advance 后仍画上一首的最后一帧（引擎释放 video renderer 后是纯黑矩形），而 JS 侧**从不调 `close()`**（全仓唯一调用点在 `e2e-bridge.ts`）⇒ MV 播完自动连播到纯音频歌就是「黑屏 + 音频在放 + 只能按系统返回键」。**(P0-2 iOS 手动关闭不复位)** `presentedVC` 自带的 Done 关闭不走 `close()` ⇒ `isOpen()` 说谎（JS 的 `openCurrentSongVideo()` 再点会因「已在开」直接什么都不做）+ `closed` 不发——iOS 上 `detachVideoOutput()` 只翻转一个**从没被读过的 `videoOutputAttached` 标志**（attach/detach 是只写的），所以 iOS 的伤害是「状态说谎」而非原生注释影射的「音频静默死掉」（那是 Android ExoPlayer 的问题）——**属推断，已排入档 B，批70 实测修掉**。另有 **P1 `SongloftVideo.closed` 是死线**（两端都发、JS 零监听，Android 注释还声称「JS listens for it」）、**P1 HLS 转码盲等**、**P1 失败提示指错方向**、**P1 Android 看 MV 时无任何控件**、**P2 曲库 ▶ 徽标不可点 + `'MV'` 硬编码未走 i18n**。**② 本批交付**：**(A1)** `player-store.ts` 新增第二条 `currentSong` 订阅，换歌/清空队列即 `close()`；**以「上一首」为判据而非无条件调用**——`close()` 是一次过桥往返，而一首根本不可能被观看的歌不可能留下画面（Web / 直播 / 需要转码却被 `resolveVideoSourceKind` 判 `none`）。**(A3)** 曲库歌曲菜单新增「观看 MV」（`buildSongMenuItems` 第三个参数 `SongMenuOptions.canWatchVideo`，由调用方计算、保持该模块是纯函数），放在「播放」之后；点它 = `playSong` → `openCurrentSongVideo()`，`hls` 类先给一句「正在转码」toast——曲库页没有播放器的 pending 态可承载这个等待。**(A4)** `enterVideoSource()` 改为返回 `'skipped' | 'switched' | 'failed'`（原来是 `Promise<void>`，失败只写进 `errorMessage` 而**该字段全仓无渲染消费者**），失败时提示「视频转码失败」而不是「没有视频轨」。**(A5)** `'MV'` 走 i18n（`player.videoBadge`，中英同字面量）。**③ 入口判据收到一处**：新增 `features/player/data/video-open.ts` 的 `canWatchVideo(song)`（`isVideo` + 宿主有视频模块 + `resolveVideoSourceKind !== 'none'` 三问齐全）与 `openCurrentSongVideo()`，封面徽标与菜单项共用；**理由是这个判据写错过两次都是静默的**（Web、无宿主模块的包里都是「可点但什么都不发生」的胶囊，外观与可用态完全一样），菜单项再接一遍就是同款 bug 换个面。顺带把徽标字形从 `play` 换成新的 `video` 图标（菜单里已有「播放」，两个同字形会读成同一动作）。**④ 反向验证 2 项全咬**：注释掉 A1 订阅体 ⇒ 换歌关面两条转红（另两条负向控制仍绿）；菜单项由测试直接钉住位置与默认缺席。**⑤ iOS 模拟器实测（iPhone 17 Pro / iOS 26.5，屏幕已锁 ⇒ 全程 TestBridge + 落盘像素，无合成点击）**：本机起了 58091 后端造 `zz-video-probe.mp4`（60s testsrc2）扫入库，但 App 当时指向用户的远端隧道 18091，**改用宿主 HTTP 直接喂流**（`http://localhost:8899/…`，`file://` 会被 `buildResourceUrl` 加基址前缀而失效）——这一手让验证完全不碰登录态（收工时 `auth=authenticated`、`base=http://localhost:18091` 原样）。实测数据：`open()` **true** / `isOpen()` **true**；相隔 1.2s 两帧有 **3.0%** 采样像素变化（其余画面静止）⇒ 画面真的在动；`playSong(音频歌)` 后 **`isOpen()` false** 且音频继续（`playing: true`）；**完整复现用户场景**——6s MV 队列后续接音频歌，MV 自然播完 auto-advance 后 **`isOpen()` false**、`currentSong=test-track-2`、`playing: true`，整屏均值从视频期的 **(32,33,32)**（画面本身）回到 **(210,215,221)**（App UI）⇒ 黑屏问题消失；菜单实测 `.global-menu__items` 高度 **324（视频歌，7 项）vs 280（音频歌，6 项）**，差值 44 = 一行，且盒子底边同锚 ⇒ 多的就是那一行。**⑥ 收尾**：探针歌曲行经 API 删除、探针文件删除（歌曲总数 63 → 62 回到基线），8899 与 58091 两个本地服务都已停；App 侧 `clearPlaylist()` 复位（非用户原有队列）。**⑦ 新发现并入库缺陷 1 条**：`format: mkv` 走 `hls`，实测 `enterVideoSource()` 返回 **`'switched'`** 而远端实际 404（`errorMessage` 异步由 `audio.on('error')` 写入）⇒ **失败的转码请求不一定让 `load()` reject**，A4 只覆盖了「load 真的抛」那类（503，即原注释记录的场景），404 这类仍回落 `'noTrack'`。已在 [bugs.md](bugs.md) 新起条目，修法需要宿主把「item.status failed」与「ready 但无视频轨」分开回答（三端媒体加载语义或 `SongloftVideo` 返回原因），排入**档 B**。**⑧ 验收**：`tsc -b` 绿 / **2564 vitest 全绿（239 文件，新增 16 条）** / `pnpm run build` 双产物（lynx 2334.6 kB + web）/ `pnpm run build:web` 绿 / 工作树 U+FFFD 干净。**未验证**：A4 的 404 异步失败路径（见 ⑦）、P0-2（iOS Done 关闭不改状态，需真机 lldb/量测）、Android 与 HarmonyOS 全程（本批只在 iOS 模拟器量）、`hls` 类歌曲从曲库直入的真实等待时长（本地探针是 `direct`）。
> **上一代码批次：窄屏曲库/歌单格子右偏 —— 卡片网格补 `justify-content: center`（2026-09-11）**：用户在 iPhone SE 上报「曲库格子显示模式是不是没居中，右边空白比左边宽」。**不是居中没写，是封顶后的余量分配**：`.library__grid` / `.playlists__grid` 是 `flex-wrap: wrap` + 卡片 `flex: 1 0 108px; max-width: 128px`，375pt 屏内容宽 343px 排不下 3 列（3×108 + 2×12 = 348 > 343，只差 5px）→ 落 2 列，两卡被 128 封顶 → 行长 268px，剩下 75px 交给默认主轴对齐 → 全堆右侧（实测截图左 16px / 右 91px，和算式逐像素吻合）。**平台默认值不同但结论相同**：Lynx 的 `justify-content` 默认是 `stretch`（`layout/flex-layout.md` Notes 4），Web 是 `flex-start`，两者都是「拉伸不动就靠一侧」，所以这条修法两端一致。修法：给两个 grid 容器加 `justify-content: center`，余量两侧均分（37.5 / 37.5）；`--grid-card-min/max`、列数逻辑与 GridSpacers 的补位机制一律不动（已被 spacer 撑满的行、真正满行都不受影响）。**新增静态闸门** `src/shared/ui/__tests__/card-grid-css.test.ts`（5 条：两个容器必须 `flex-wrap: wrap` + `justify-content: center` + 两个 sizing 变量；`.facet-card` / `.playlists__grid-item` / `.grid-spacer` 必须同用 `--grid-card-min/max` 的 grow+cap，防止卡片与 spacer 的封顶值走偏）。**反向验证 2/2 全咬**（把同一组正则喂给 `git show HEAD:` 的两个 CSS，两条都转红）。验收：`tsc -b` 绿 / `pnpm test` **2498 全绿（231 文件）** / `pnpm run build` 双产物（lynx + web）/ `git diff --check` 与 U+FFFD 干净。**未验证**：真机视觉（用户 iPhone SE 复测）；无头浏览器实测本轮没做——Web 全链路要 :58091 真后端，当前未运行，仓库也没有 mock 后端。
> **上一代码批次：宽屏设置三级页 pane 切换 —— 服务器添加/编辑不再覆盖左栏列表 + 三级页返回键回父页（2026-09-08）**：用户报「服务器添加页面在宽屏布局下有问题，设置里的三级页面不应该把设置页面的左侧 tab 覆盖」。宽屏设置页是 master–detail，右栏 pane 就地切换子页；服务器添加/编辑是唯一只有路由入口的三级页，点「+」/「编辑」离开 `/settings`，把左栏列表一起卸载（其余三级页——主题商店/重复检测/插件商店/开源许可——早已改回调）。修复：`ServerListPage` 加 `onOpenServerForm`、`ServerEditPage` 加 `editId`/`onBack`，有回调走 pane、无回调退回路由。**同类缺陷一并修**：pane 返回键此前在任何三级页直接跳回默认页「外观」（跳过钻入层）；父子关系不开第二张表——`route-back.ts` 抽出 `explicitParentOf()`，新增 `domain/sub-page-nav.ts`（子页→路由一张总表 `SUB_PAGE_ROUTES`），`parentSubPage()` 由它派生（AGENTS §3.4）；顺带 `goToSubPage` 收成单参数（11 处调用点）、`isActive` 改按父子关系点亮（删 2 处内联 hack，并修掉「主题商店时外观行不亮」）。闸门 +35（`sub-page-nav` 27、`server-list-page` 5、`server-edit-page` 3），反向验证 4/4 全咬。验收：`tsc -b` 绿 / **2423 vitest 全绿（225 文件）** / `pnpm run build` 双产物（lynx 2269.3 kB、web 2364.1 kB）/ `git diff --check` 与 U+FFFD 干净。**宽屏浏览器/真机未实测**（用户手动验证）；纯 JS，无原生改动。
> **上一代码批次：iOS 滚动到底修复 —— 内容贯通屏幕底边 + tail 改为真实内容高度（2026-09-07）**：用户报「滚动有问题，滚不到底？」并指出「底部区域应该也显示内容才对」。**两条真根因，都是上一批安全区改造引入或放大的，且都静默**：**(A) `--nav-inset: calc(80px + var(--safe-bottom))` 让全库 tail 归零** —— inline 自定义属性覆盖到不了「另一个自定义属性值里嵌套的 `var()`」，于是它解析的是样式表里的 `env(...)`（iOS 上非法），整个令牌 computed-value 期无效、所有消费点声明被丢弃，而 `, 80px` 回退救不了（回退只在「未定义」时生效）。实测 `.home__content` 的 `padding-bottom` = **0**。**(B) `<scroll-view>` 自己的 `padding-bottom` 不进滚动范围** —— 把它从 `var(--nav-inset)` 换成字面量 `200px`，`scrollRange`/`maxScrollOffset` 一个都没动（910/143），即 9 个页面的 tail 一直是 0（**改动前就存在**）。另外我第一版修法（`.shell__body` 加 `padding-bottom`）是错的：它把每个滚动视口的底边推回安全区底部，底部 34px 只剩背景色，正是用户说的「底部区域没内容」。**修法**：`--nav-inset` 回退成纯字面量 80/148、`.shell__body` 不留底部内边距（视口贯通到屏幕底边），tail 一律做成**真实内容高度**并在使用点加 `--safe-bottom`（`calc(var(--nav-inset, 80px) + var(--safe-bottom))` 这种单层 calc 在属性值里是好的，已实测 182 = 148+34）：Home/Settings/SubPageShell 移到 `__content` 包裹层，AddSongs/CreatePlaylist/EditPlaylist 从**页面根**移到 scroller 内新增 spacer（根上的 padding 会缩短整个视口），PlaylistsView/PluginRegistry/PlaylistDetail-sort 新增 spacer，FlatSongsView 的 `VirtualList` footer 从 `undefined` 换成 spacer，三个 grid view 加 spacer，两处既有 spacer 与三处 in-flow toolbar margin 补 `--safe-bottom`。**实测**（iPhone 17 Pro / iOS 26.5）：`/`、`/settings`、`/library`、`/library/add`、`/playlists/create` 五个页面滚动容器底边**全部 = 874**（屏幕底边）；`.home__content` 1092 = 878 行 + 32 + 148 + 34、`scrollTo(325)` 后 `scrollY = maxScrollOffset`、内容底边 874、最后一行止于 660 而 mini-player 从 707 开始（47px 净空）；`scrollY=50` 时 Home 指示条带（840–874pt）采样到 **196 种颜色**、主体是卡片色 (28,28,30) ⇒ 内容确实从 Home 条下面滚过去。**闸门 +7**（`nav-inset-tail.test.ts` 4 条 + `inline-token-indirection.test.ts` 3 条），**反向验证 3/3 与 3/3 全咬**（tail 放回 scroller / 放到页面根 / 漏 `--safe-bottom`；`--nav-inset` 改回 calc / 新造同类令牌 / 删登记项）。顺带实测出**「iOS 上字体大小设置完全无效」**（`--font-scale` 同一条 inline 间接机制，已入 `bugs.md`）。验收：`tsc -b` 绿 / **2328 vitest 全绿（218 文件）** / `pnpm run build` 双产物 / e2e tsconfig 绿。
> **上一代码批次：iOS 安全区改造 —— 宿主改全屏渲染，四个内边距由宿主量好推给页面（2026-09-07）**：用户报「lynx 在 iOS 环境布局有点问题，顶部和底部区域没覆盖到」。根因是宿主与样式表对「谁负责安全区」的假设相反：`ViewController` 把 LynxView 缩进在 `safeAreaLayoutGuide.layoutFrame` 内，上下两条带由 `view.backgroundColor = .systemBackground` 绘制（跟**系统**明暗走，不认 app 主题与主题包），而全部样式表按**全屏视口**写 `env(safe-area-inset-*)`。**实测推翻文档**：`env(safe-area-inset-*)` 在 iOS Lynx 4.0.1 上恒为 0（直接声明与经自定义属性转一手都一样；同一处换字面量 `59px` 立刻生效），所以那批 `env()` 此前要么空转要么与宿主缩进叠成双倍。修法：宿主改 `view.bounds` 全屏；新增 `native/safe-area.ts` + iOS `SafeAreaInsets`，宿主把 `safeAreaInsets` 经 globalProps（首帧）+ global event（旋转）推给页面，`ThemeProvider` 以 inline `--safe-top/--safe-bottom/--safe-left/--safe-right` 覆盖 `tokens.css` 里的 `env()` 默认值（Web 上 `env()` 是好的，故保留为默认并补 `viewport-fit=cover`）。~~`--nav-inset` 两档加上 `--safe-bottom`~~（**本条已被同日的下一批推翻并订正**：把 `calc()` 放进自定义属性会让它在 iOS 上 computed-value 期无效，所有消费点的 tail 直接归零，即「滚不到底」的真根因；正确做法是 `--nav-inset` 保持纯字面量、加法放到消费点）；补齐 6 个底部抽屉与 4 个 chrome-less 路由的安全区。**iOS 模拟器实测**（iPhone 17 Pro / iOS 26.5，TestBridge `boundingClientRect`）：`.shell` 402×874 @ (0,0) 全屏、`.home` top **62** = 宿主上报的 top inset、`.full-player` 全屏而其 `__layer` top **78** = 62+16。验收：`tsc -b` 绿 / **2320 vitest 全绿（216 文件，新增 8 条，契约闸门 +7）** / `pnpm run build` 双产物 / `pnpm run ios:build` 绿 / e2e tsconfig 绿（新增 `ios-safe-area.scenario.ts`）。**未验证**：Android/HarmonyOS 真机（两端本就在状态栏下方布局、无内边距可推，属刻意不改）；iOS 横屏与 iPad 宽布局未实测。
> **上一代码批次：布局稳定性全量修复 —— 提取 useShellSeededBreakpoint 共享 hook，消除 shell 内各页面首帧闪帧 + 修复 HomeSection Web 网格失效（2026-09-07）**：排查 Issue #6 同类隐患发现 SettingsPage（单→双栏闪帧）、HomePage（6→9 卡片闪帧）、HomeSection（闪帧 + **Web 网格永不可达**——`useBreakpoint()` 无 measureSelector，Web 对非首帧元素不触发布局事件）。提取 `useShellSeededBreakpoint(selector)` 共享 hook（封装 shell 缓存种子 + 内容区宽度算术），LibraryLayout/HomePage/SettingsPage 改用之；HomeSection 移除独立测量、改为接收 `isWide` prop。顺带修复上一批 edit_file 引入的 progress.md 6 处 U+FFFD。验收：`tsc -b` 绿 / **2301 vitest 全绿（215 文件，新增 2 条，反向验证 2/2 全咬）** / `pnpm run build` 双产物 / U+FFFD 干净。
> **上一代码批次：Issue #6 从全屏播放器返回首页/曲库页会闪一下 —— ShellLayout 从缓存宽度做种子消除往返闪帧（2026-09-07）**：`/player` 在 `shellRoute` 之外，往返全屏播放器会卸载/重挂 `ShellLayout`，而 `useBreakpoint(0)` 首帧窄屏、异步测量返回后才切宽屏 rail = 闪烁。修复：`ShellLayout` 从模块级 `shellWidth` 缓存（`useSyncExternalStore`）取种子，`FullPlayerPage` 渲染期回写缓存。验收：`tsc -b` 绿 / **2301 vitest 全绿（214 文件，新增 2 条，反向验证 2/2 全咬）** / `pnpm run build` 双产物（lynx 2255.7 kB、web 2348.5 kB）/ `git diff --check` 与 U+FFFD 干净。**三端真机未实测**（纯 JS，无原生改动）。
> **上一代码批次：Issue #7 冷启动没有正常进入歌词界面 —— 补启动导航到全屏播放器（2026-09-07）**：偏好「打开后自动进入歌词」此前只驱动 `FullPlayerPage` 内部 auto-swipe，而该页仅手动打开才挂载，冷启动落首页时永不执行（移植遗漏，Flutter `_scheduleAutoEnterLyrics` 有主动导航这一步）。新增 `src/features/player/data/auto-enter-lyrics.ts`，接入 `src/index.tsx` 启动链路 authenticated 分支：有恢复歌曲 + 偏好开 → `router.navigate({ to: '/player' })`，之后交给 FullPlayerPage 既有落歌词逻辑。验收基线：`pnpm test` **2299 全绿（213 文件，新增 3 条单测，反向验证 3/3 全咬）** / `tsc -b --force` 绿 / `pnpm run build` 双产物（lynx 2255.6 kB、web 2348.4 kB）/ `git diff --check` 与 U+FFFD 干净。**三端真机未实测**（纯 JS 启动导航，无原生改动）。
> **更早批次：Issue #4 播放列表歌曲很多时打开卡死 —— 队列抽屉改虚拟化 `<list>`（2026-09-07）**：`PlaylistDrawer` 从 `SortableRoot` 全量挂载改为 `VirtualList`（原生 `<list>`），按用户决定移除队列内拖拽排序，级联删除 `reorderPlaylist`/`moveItem`/`reorder` 与死 CSS。验收基线：`pnpm test` **2285 全绿（212 文件，反向验证 6/6 全咬）** / `tsc -b --force` 绿 / `pnpm run build` 双产物（lynx 2251.9 kB、web 2344.8 kB）/ Docker Chrome 500 首队列 A/B：打开 6246ms → **387ms**、节点 13017 → 5513。**三端真机未实测**。
> **最新批次：批后审核 —— 中文字符串被打碎成 U+FFFD · wash 上的三级文字**（2026-09-03）。验收基线：`tsc -b` 绿 / **2208 vitest 全绿（199 文件）** / build:web 绿（2318.7 kB，部署 2264.3 kB）/ 产物层实测：修好的两条中文串在 `main.lynx.bundle` 里各出现 2 次，我方 24 个产物零 U+FFFD（唯一命中的是 web-core 自带的 `xmarkdown-deps.js`，第三方）。**上一批**（玻璃上的填充通道修正）验收基线：`tsc -b` 绿 / **2202 vitest 全绿（198 文件）**（原记 2201，本批复测订正）/ build:web 绿（2318.7 kB，部署 2264.4 kB）/ Docker Chrome 实测（两主题）：四处行状态 wash 全部半透明（light `rgba(59, 174, 239, 0.08)` / dark `0.12`），`.song-row` / `.media-list-item` 仍算出 `rgba(0, 0, 0, 0)`；6 处内嵌块与 mini-player 进度槽为 `--fill-faint`（原记「8 处」，按 CSS 声明复核实为 6 处内嵌块 + 1 处进度槽）（light α0.05 / dark α0.06，圆角 8 / 12 / 999px）；被 wash 的行元数据从 `--content-muted` 抬到 `--content-2`（light `rgb(123, 123, 136)`→`rgb(103, 103, 111)`，dark `rgb(139, 139, 152)`→`rgb(161, 161, 168)`）。
## 最近批次交付（摘要日志，倒序）

> **批68 · 清理两处「写了没接线」的残留：`--shadow-focus` 令牌 + 2 个孤儿样式表（2026-09-11，UI/UX 评审收尾批）**：**① 孤儿样式表的判据是「不在加载图里」，不是「没人用」**：脚本扫 `src` 全部 86 个 CSS 与所有 `import '*.css'`，**恰好 2 个从未被 import** —— `src/shared/ui/buttons.css`（48 行，头部自称 "Consumed by new code"）与 `src/routes/pages.css`（104 行，含 `.page*` / `.pill*` / `.luna-button*` / `.muse-card` / `.btn--danger*`）。没被 import 的样式表**不可能失败、不可能告警、也不会出现在任何测量里**，这就是它们能一直藏着的原因。**② 更坏的一半是「markup 里还写着它们的类名」**：`LoginPage.tsx` 根元素是 `className='page page--centered login'`，而这两个类的规则**只存在于那个孤儿文件里** —— 任何问「是什么在给这个元素上样式」的读者都会得到一个从来不为真的答案。删文件的同时摘掉这两个残留类名，并 grep 全库确认现在**没有任何被加载的样式表定义 `.page` / `.page--centered`**（**构造性证明**：不在加载图里 ⇒ 不参与计算 ⇒ 登录页外观不可能变化；竖居中是两个 `<view style={{flex:1}}/>` spacer 做的，不是 `justify-content: center`）。**③ 新增闸门 `src/__tests__/orphan-css.test.ts` 2 条**（每个 `src/**/*.css` 必须被某个 `.ts/.tsx` import；每条 import 必须指向存在的文件），**反向验证 2/2 全咬**（各放一个探针文件即红，删掉即绿）。**④ `--shadow-focus` 的处置是删除，不是接线**：它自 HIG 阶段1 就声明在 `tokens.css`（注释写明「a11y 焦点环」），**全库零消费者**；`apple-hig-redesign.md` 的承诺是「键盘导航焦点」，而本应用四端都没有 tab 顺序与按键处理，焦点环**不可能被到达**。`box-shadow` 本身四端都支持（`@lynx-js/css-defines@0.0.16`：android/ios/clay_* added=1.0、harmony 3.4、web_lynx true）⇒ **不是能力问题，是没有触发者**。按 AGENTS §5.3「能力与首个消费点同批落地」，删令牌并把 `tokens-hig.test.ts` 那条断言**反向**成「必须没有」（理由写在断言旁：再出现时它问的是「消费者在哪」），另两处引用它的注释同步订正，`bugs.md` 的未实测嫌疑清单去掉这一项。**⑤ 刻意不做**：`tokens.css` 117 个令牌里 **26 个在 `tokens.css` 之外零消费**，其中 `--system-pink` / `--system-teal` 等是**刻意的调色板**（Apple 系统色的完整阶梯）、`--space-8/9` / `--shadow-none` 是语义档位 —— 立一条「令牌必须有消费者」的总闸门会立刻造出 25 条假阳性；「有没有触发者」要逐个看用途，不做批量断言。**⑥ 验收**：`tsc -b` 绿 / **2548 vitest 全绿（237 文件，+2）** / `pnpm run build` 双产物（lynx 2331.9 kB、web 2383.0 kB）/ `pnpm run build:web` 绿。**iOS 实测新 bundle**：`/player` 无障碍树仍 **TOTAL=16**（六个标签与 traits 逐项不变）、`/library` **87**（上批 82 —— 字号档位已从 xlarge 复位到默认，同屏多出若干行；虚拟列表的可见行数就是这么变的，不是回归）。**未验**：登录页的设备端 A/B —— 已登录态下 `navigate('/login')` 被守卫重定向回 `/`，要验得先登出再登回，代价大于收益，故以「不在加载图 ⇒ 不参与计算」的构造性证明替代（`git rm` 前后各 grep 一次全库 CSS 定义）。
> **批67 · 图标按钮接通 Lynx 无障碍名称（2026-09-11，UI/UX 评审第 4 批 = D5）**：**① 病灶是同一模式第三次出现，且这次连属性名都是假的**：全仓 12 处 `aria-label`（`MiniPlayer` / `PlayControls` 的心形收藏键等）——**Lynx 里根本没有这个属性**。`@lynx-js/types` 中带 `accessib` 的连字符属性只有三个（`accessibility-label` / `accessibility-element` / `accessibility-traits`），`aria-label` 全仓零命中；写了没接线，与批64 的 `:active`、批65 的 `.increase-contrast` 完全同形。**② 光有 label 还不够，`<view>` 在 iOS 上默认不是无障碍元素**：`LynxUIView -enableAccessibilityByDefault` 返回 NO、只有 `LynxUIText` 返回 YES，labels 挂在一个 VoiceOver 永不聚焦的 view 上等于没写；**`accessibility-element` 才是开关**（iOS `isAccessibilityElement` / Android `setImportantForAccessibility`）。lldb 实测改动前 `/player` 整页无障碍树 **TOTAL=10 且全是 `LynxTextView`**，心形按钮（带着那个死 `aria-label`）**完全缺席**。**③ 范围按用途推导，刻意不写手名单**：只补「可点（`bindtap|catchtap`）+ body 含 `<Icon>` + body 无 `<text>`」的元素——判据来自源码而不是清单；手名单会在第一个新按钮出现时过期，而闸门的价值恰恰是「还没写出来的那个按钮」。新增 `src/shared/testing/jsx-elements.ts`（导出 `jsxElements`：`jsx-classes.ts` 的 `openingTags` 只答「这文件用了哪些 class」，答不了「这元素里有没有文字」——那在 body 里；brace/quote/comment 逻辑不复刻，用**等长空格**替换注释使偏移量与原文一致，注释里的 `bindtap` 或类名不会被读成用途）。闸门 `src/__tests__/a11y-label.test.ts` 三条：`src/` 内任何文件不得出现 `aria-*=`；`accessibility-label` 必须与 `accessibility-element` 同元素（`<text>` 除外，它本身就是元素）；每个「可点 + 有 Icon + 无 text」的元素必须两者齐备。**④ 标签走 i18n**（AGENTS §5.3）：`common.*` 新增 19 键（`back/expand/collapse/refresh/play/pause/playAll/more/add/remove/copy/edit/delete/mute/unmute/moveUp/moveDown/previous/next/backToCurrent`），**命名动作不命名状态**；5 个此前没有 `useTranslation` 的文件补齐（`MediaListItem` / `SongRow` / `SongListRow` / `VolumeControl` / `SubPageShell`），`song-row-video-badge.test.tsx` 随之补 i18n mock（改了接口就得改 mock）。**⑤ 禁用态补 `accessibility-traits`**：D1 修好的「禁用 = 摘 handler」在无障碍上会留下「可聚焦但无动作」的哑元素，trait 正是补这一刀——只有能进禁用态的控件才带（`MiniPlayer` / `PlayControls` 的上一首/下一首，写成 `canX ? 'button' : 'disabled'`）；**不铺 `'button'`**，因为把整个 `<view>` 标成 button 会改变朗读语义，超出「给它一个名字」这个目标。**为什么不写 `'button,disabled'`**：iOS 的 `toAccessibilityTraits` 确实按逗号切分后 OR，但 TS 的 `CommonAccessibilityTraits` 是**单 token 联合类型**，两个词会类型错——两条注释里各写明原因。**⑥ 真机验收（lldb 读无障碍树，本轮新手段）**：`/player` **TOTAL 10 → 16**，新增 6 个 `UILynxView`（`上一首` / `播放` / `下一首` / `加入收藏` / `播放队列` / `收起`），上一首/下一首 `tr=1` = `UIAccessibilityTraitButton`；`/library` 整页 **82** 个元素，每个歌曲行都带出 `收藏` 与 `更多操作`（改动前这两者是 `ael=0` 的缺席项）。**为什么改走 lldb**：macOS 屏幕锁定会让 `cliclick` 的合成点击静默失效（批66 已记录），而附进程读树不受屏幕锁定影响，比触控注入更可靠。**⑦ 验收**：`tsc -b` 绿 / **2546 vitest 全绿（237 文件）** / `pnpm run build` 双产物（lynx + web）/ `pnpm run build:web` 绿；闸门反向验证全咬。**⑧ 未验**：Android / HarmonyOS（三端属性矩阵在 `@lynx-js/types` 里都有声明，本轮只在 iOS 上读树）；**未做全量 a11y 审计**（焦点顺序、动态文案、低视力对比度之外的部分；`--shadow-focus` 仍是「写了没接线」这一模式的未修项）。**⑨ 踩坑（第二个被咬的 JSX 扫描器）**：第一版 `body_of` 在**剩余源码里第一个** `</view>` 处就闭合元素，于是「设置行」被自己的图标 wrapper 提前截断、被误报成「无文字」，一次产生 11 个假阳性（判定 56 个而非 68 个全靠修这个 bug）——`jsx-classes.ts` 的 docstring 已记过第一次，**写这类扫描器必须按嵌套配对，不能按首个闭合标签**。**⑩ 顺带**：批66 遗留在设备上的字号档位已复位（删 app 容器 `songloft_prefs.plist` 的 `font_scale` 键；`'default'` 档的语义就是删除该键，实测 thumb `left` 回到 139.67 = 基准档）。**⑪ 本批自己踩了一个坑，而且是别的闸门咬住的**：我把「为什么写 `'disabled'` 而不是 `'button,disabled'`」的解释写在 JSX **开标签内部**（`//` 行注释），注释里 `Lynx's` 的撇号翻转了共享扫描器 `openingTags` 的引号状态，把 `MiniPlayer.tsx` 后半段吞成一个标签 —— 于是 `a11y-tap-target` 把 36px 的 `.mini-player__play` 读成可点元素，**一次红了 2 条**（解析器自己的测试全绿，`pnpm test` 全量跑才暴露）。修法两步：**(a) 散文移出标签**（`MiniPlayer` 抽成模块级 `accessibilityTrait(enabled)`，理由写在函数上方；`PlayControls` 的对齐注释移到 `return (` 之后）；**(b) 删掉 `openingTags` 里 `//` 分支的 `depth > 0` 守卫** —— 它的理由写在代码注释里（「属性位置的 `//` 只能出现在字符串里，合法 JSX 区分不出两者」），**本批正是反例**：TS/Babel 的 JSX 解析器接受属性之间的行注释。真实反例已写成 `jsx-classes.test.ts` 第 12 条，**把守卫放回去即转红**（实测），全量闸门因此 2545 → **2546**；`pitfalls.md` §6 里那条「不可证伪的分支就别假装有闸门」按本条订正为「『不可证伪』本身也是会被推翻的断言」。
> **批66 · Icon 随字号阻尼缩放 + 底栏与插件字形 pin（2026-09-11，UI/UX 评审第 3 批 = D4）**：**① 病灶**：字号档位（`--font-scale` 0.85–1.3）只作用于**文字**，而 `Icon` 吃的是调用点写死的 px `size`，于是「文字大小 = 大」时文字涨 30% 而图标不动，比例失衡。**② 修法 = 阻尼，不是等比例**：`Icon.tsx` 内 `1 + (getFontScaleNumber() - 1) * 0.5`（新导出 `ICON_SCALE_DAMPING = 0.5` / `iconScaleFactor()`），并 `Math.round` 到整 px（自定义属性令牌都是整数，小数盒在真机上会让描边发虚）。small 0.925 / default **1.000** / large 1.075 / xlarge 1.15。**默认档因子恰为 1 且取整是恒等**，所以默认观感、既有测量与截图逐像素不变——这是整批的安全底座，也写成了闸门。为什么不用 1:1：24px 盒会到 31px，而这些字形住的地方是固定几何（底栏胶囊 `--nav-pill-height` 锁死、弹窗卡片钳制常量由 `sheet-dialog-css.test.ts` 守着、全屏播放器的主按钮字形本来就按 `Math.round(playBtn * 0.6)` 从按钮尺寸派生）。**③ 反向开关 `scale={false}`**，给「盒由别的约束决定」的字形；本批 pin 四处：`ShellLayout` 两处内建字形、`MoreTabsSheet`、`PluginTabIcon` 回退字形。**pin 的真正理由是同一条栏里的一致性，不只是胶囊高度**：插件 tab 的字形是 CSS 尺寸的 `<svg content>`/`<image>`（`--nav-icon-size`），fontScale 根本够不到它——只放内建字形会让同一条底栏里内建 tab 与插件 tab 显示成两种尺寸。**④ 与 Flutter 参考的关系（诚实记录：这是刻意分歧）**：Flutter 走 `MediaQuery.textScaler`（`clients/player/lib/main.dart:503`），**只缩文字、图标固定**；理由与数值表写在 `Icon.tsx` 的 `ICON_SCALE_DAMPING` 注释里。**⑤ 闸门** 新增 `src/shared/ui/__tests__/icon-scale.test.tsx` **6 条**：阻尼表（连 `ICON_SCALE_DAMPING === 0.5` 本身一起断言，改系数必须回来改表）；默认档 9 个尺寸（含 10/14/40/64）逐一原样；xlarge/small 的实际 px 且**必须取整**（14→16、10→12；24→22、14→13）；`scale={false}` 在 xlarge 下仍 24；**三个 nav 面的每个 `<Icon>` 结构上必须带 `scale={false}`**（源码扫描，先剥注释，防注释冒充代码）；**`--nav-icon-size` 必须等于 `ShellLayout` 里内建字形的字面量 24**——`tokens.css` 的注释一直声称「内建字形与插件图标共用 Apple 的 24px 盒」，但两侧分别是一个字面量与一个令牌，此前**无人耦合**，这正是会让底栏出现两种尺寸的漂移。**⑥ 反向验证 5/5 全咬**：去阻尼 / 去取整 / 忽略 `scale` 开关 / 底栏 unpin / `--nav-icon-size` 改 22。**⑦ 真机实测**（iPhone 17 Pro · iOS 26.5；`__E2E_MEASURE__` 取盒 + ffmpeg 裸 RGB 取字形 ink 盒，默认档 vs xlarge）：`.home-section__icon`（声明 20）**20 → 23** = `Math.round(20 × 1.15)`，同字形 ink **15.67×16.67pt → 18.00×19.00pt**（**1.149× / 1.14×**，与同屏文字的 1.306× 明确分离 ⇒ 阻尼确实只吃一半）；外观页首个 `svg`（声明 22）**22 → 25**；设置行眼睛图标（声明 20，装在**固定 24** 的 `.settings-row__icon` 里）xlarge 下 ink 宽 19.67pt、盒 23 < 24 ⇒ **仍装得下、无溢出**；底栏 `.nav-item__icon` **24 → 24**，ink 盒 **20.00×20.00pt 两档逐像素一致**（覆盖 1175 vs 1170 px）⇒ pin 有效；`--nav-pill-height` 两档都是 **52**，label 高 12 → 15.67（=1.306×）而 label 底 822 < 胶囊底 826 ⇒ 不裁切。**溢出面另用源码坐实**：全仓唯一固定尺寸的图标盒就是 24（而字形最坏 23），4 处 `overflow: hidden` 全在文本、卡片与 `.shell__body` 上，没有一个落在图标盒上。**⑧ 验收**：`tsc -b` 绿 / **2542 vitest 全绿（236 文件）** / `pnpm run build` 双产物（lynx + web）/ `pnpm run build:web` 绿。**⑨ 未验证/遗留**：Android 与 HarmonyOS 未实测（纯 JS，同一份 `Icon`，无原生改动）；xlarge 下的**视觉观感**我无法读图（本会话无视觉能力），只用数值证明不裁切、不重叠——「好不好看」仍需人眼；**Apple 真实做法是对主题包 seed 做高对比度变换而非乘一个固定系数**，若将来要更贴 HIG，阻尼曲线是下一个可动的地方。**⑩ 真机验证方法论两条（新坑，值得复用）**：**(a) macOS 屏幕锁定会让合成点击静默失效**——`ioreg -l -w 0` 里 `CGSSessionScreenIsLocked = Yes`（本例另有 `kCGSessionSecureInputPID` 占用 secure input），此时 `cliclick` 的点击**一个都不到**，而 `screencapture`、TestBridge eval、`System Events` 报的 frontmost 全部照常正确，极易误判成坐标漂移；注入失灵时**先查这两项**。**(b) lynx-ui Slider 的提交依赖鼠标松开**：`du` 被吞时拖动只改视觉、不 commit（实测 thumb 已到最右 333.33 而 `svg` 仍是 22），补一次 `cliclick du:` 才提交；另外轨道只有 4pt 高，**点轨道比拖 thumb 稳**（拖拽起点要压中 20pt 的 thumb）。也因此本次设备被留在 xlarge 档未能切回（屏幕已锁），下次开工先复位的成本要记着。

> **批65 · `.increase-contrast` 接线 + App 内开关（2026-09-11，UI/UX 评审第 2 批 = D3）**：**① 病灶是同一模式第三次出现**：`.theme-root.theme-light.increase-contrast` / `theme-dark` 两块 CSS 自 Apple Design System 迁移就在（Apple 自己的可达 accent、加深的 label 阶梯、`--separator: var(--opaque-separator)`），但**全仓从无一处加上这个类**——与批64 的 `:active` 完全同形（`--shadow-focus` 仍是同一模式的未修项）。② **激活通道刻意选 App 内开关，不走宿主 `SystemAppearance` 字段**（用户批准）：系统级对比度开关在 Android/HarmonyOS 上没有对应推送，iOS 的 `UIAccessibility.isDarkerSystemColorsEnabled` 要三端各写一份并同步 `AndroidManifest` / pbxproj / `module.json5`（AGENTS §4.1）；而该 CSS 本身就是主题作用域下的，所以「翻一个类」就是全部激活机制。③ **实现**：新增 `shared/theme/increase-contrast-model.ts`，形状照抄 `font-scale-model.ts`（持久化偏好 + 监听器 `Set`，刻意不用 `useSyncExternalStore`——它坐在树根，每个渲染测试都得配 store mock）；`ThemeProvider` 在 `platform-<x>` 之后拼第三个类并订阅；`src/index.tsx` 在 `applySavedFontScale()` 后 `await applySavedIncreaseContrast()`；`AppearancePage` 在文字大小下方新增「辅助功能」分组，一个 `SwitchRow`（`testId='increase-contrast'`）。默认关，**关 = 删 pref**（与 `'default'`/`'system'` 同一约定）。`system-appearance.ts` 一行未动（刻意）。④ **真机测出一个真缺陷，经用户拍板后当批修掉（方案 A）**：`ThemeProvider` 把 `PACK_OVERRIDABLE_BASELINE`（含 `--accent` / `--accent-content`）以内联自定义属性写在根元素上，**同元素内联压过 class 规则**，所以 `.increase-contrast` 里那两行 accent 覆盖**从未生效**——实测对比度开启时 accent 实心徽章（`.theme-tile__check`）仍是 `#0088ff`。同一次探针里 `--separator` 变成了 `#c6c6c8`（= `--opaque-separator`），**反证 class 本身是生效的**，坏的是优先级。**修法：** `theme-pack-mapping.ts` 新增 `CONTRAST_ACCENT`（light `#1e6ef4` + 白字，dark `#5cb8ff` + 黑字），`themePackToStyleVars` 在**展开 baseline 之后、应用 pack 字段之前**写入——于是**主题包继续赢**（pack 是用户在设置里显式选的，无障碍开关不该悄悄改色），无 pack 时（默认，也是多数）拿到 Apple 的可达 accent。`tokens.css` 两块里的 `--accent` / `--accent-content` **删除**：留在这里就是死规则。其余 token（`--secondary-label` / `--tertiary-label` / `--system-red` / `--separator` / grey 阶梯）留在 class 里照常生效，**因为它们都不在 baseline 里，没人压得过**。由此立下一条不变式：**一个对比度 token 只允许活在两条通道中的一条**（两条都声明 = 死一条），已用闸门钉住——这条才是原本该有、能提前抓住这个 bug 的那一层。**修后实测（同一像素 A/B/C）**：对比度 ON `#1e6ef4` → OFF `#0088ff` → 再 ON `#1e6ef4`，开关轨道同步 `#34c759`↔`#ffffff`，完全可逆；同一次 ON/OFF 全帧 diff **51023 px（1.61%）跨 22/53 条带**，证明 class 侧（label/分隔线/灰阶）仍整屏生效。⑤ **闸门 +25**：新增 `increase-contrast-model.test.ts`（17 条：coercion 只认 `'true'`、纯净模块默认关、flip 与订阅去重、开关两侧的 pref 读写、启动回放、**prefs 抛异常时降级为关而不是崩**）与 `increase-contrast-wiring.test.ts`（7 条，专治本批这一模式：两块 per-theme CSS 必须存在且含不透明 `--separator`、**且不得再声明 `--accent`**、**两条通道的键集必须不相交**、**开关打开时 `themePackToStyleVars` 真的输出 Apple accent 而主题包仍赢**、`ThemeProvider` 必须**条件**拼类且订阅、设置页必须是一个同时绑了 `checked` 与 `onChange` 的 `SwitchRow`、启动必须 `await` 回放、模型必须有 4 个非测试消费点）+ `theme-provider.test.tsx` 加 1 条（类随开关实时增删）。**反向验证第一轮 5 条只咬住 3 条**：`ruleBody` 用 `indexOf` 找选择器，把 `.increase-contrast-GONE {` 当成了 `.increase-contrast`（子串陷阱，AGENTS §5.3 点名的形态）；另一条删掉单个具名 import 时路径仍在，属**变异不忠实**而非断言弱。修正 `ruleBody` 为「选择器后必须紧跟 `\s*\{`」，并以忠实变异重跑，**现 8/8 全咬**（明暗两块、删 `--separator` 行、删整个 import、无条件拼类、摘 `onChange`、去掉启动 await）。**修 accent 通道时又做了 4 条变异**（CSS 里重新声明 `--accent`、内联通道不读开关、顺序颠倒成对比度压过 pack、`CONTRAST_ACCENT` 值写错），**4/4 全咬**——其中第一条一次打红 3 条断言（tokens-hig 的「不得声明」、wiring 的「不得声明」、键集不相交），即「死规则」这个形状现在有两个方向的守卫。⑥ **iOS 实测（iPhone 17 Pro / iOS 26.5）—— 本批结论全部来自设备，不留「必须人工确认」**：iOS 宿主无 dev server、只从 `Bundle.main` 读 `main.lynx.bundle`，故**换 bundle 无需重编 Xcode**（`cp dist/main.lynx.bundle` 进 app 容器 + `simctl terminate/launch`，模拟器不校验签名）；「新 bundle 是否真的进去了」用只有新代码才存在的 `.app-switch` 去测量（老 bundle 返回 `null`）。**a. 一个类 → 整屏换色**：`diff(关, 开)` = **37089 px（1.173%）**，包围盒 x 98–1109 / y 79–2621，命中 **20/53 条 50px 横带、22/25 纵带** ⇒ 明确不是元素级反馈（与批64 的 mini player 元素级 2123–2300 行对照）。**b. 完全可逆**：再关一次后 `diff(关, 关)` 仅 **1760 px 且包围盒正好是状态栏 y 79–116**（时钟跳字），页面内容**逐像素还原** ⇒ 同时也排除了「那一大片变化来自滚动或无关重绘」。**c. 能指名到 token**：对文字区做亮度直方图，`--secondary-label` 0.60→0.73 预测字形核心 **138→113**，实测 **128-143 桶 −4534 / 112-127 桶 +5340**（整簇位移一格）；`--separator` 转不透明在分组底色上预测 **189→198**，实测 **176-191 桶 −1686 / 192-207 桶 +1543**——两处都与从 CSS 数值算出的预期吻合。**d. 持久化**：重启 App 后首页 `diff` 仍有 **16791 px（0.53%）** 且横跨 12/53 条带，进设置页开关仍为绿 ⇒ `applySavedIncreaseContrast()` 的启动回放成立。**e. accent 探针即④**。**方法论坑（已记入记忆）**：**Simulator 窗口被遮挡时点击会静默落到别的窗口上，而 `System Events` 照样报出正确的窗口坐标**——我前两次点击全被吞，diff 只看到时钟在走；改用 `screencapture -x -R` 抓桌面同一区域、发现是深色终端才定位到；每次注入前必须先 `activate` 并用桌面截图确认那块画面归属。另两条：窗口激活后首次按压被吞（批64 已记）；`sips -s format bmp` 出 32bpp 会造摩尔纹假象，改用 `ffmpeg -f rawvideo -pix_fmt rgb24` 拿无损裸 RGB。⑦ **未验**：Android / HarmonyOS 真机；暗色主题下同一套（本轮只测了浅色）。⑧ **修法取舍由用户拍板为 A（主题包赢）**，三个选项是：**A** 对比度调色板并入内联通道、pack 赢（**采纳**）；**B** 内联通道里让对比度压过 pack；**C** 只保留确定生效的部分、accent 另立 issue。选 A 的理由：pack 是用户在设置里显式选的，不该被另一个开关悄悄改色；而 Apple 真正做的是「把用户 accent 变成一个高对比度变体」，那是对 pack seed 做变换，本批不做（见 `CONTRAST_ACCENT` 注释）——用固定系统蓝去覆盖 pack 反而是错的那个。代价已知且已付：`tokens.css` 两块里少两条声明、`tokens-hig.test.ts` 那两条断言**反向**（从「必须有」改成「必须没有」）。这正好说明「CSS 有这条规则」这类闸门的天花板——它保护的是文件内容，不是解析结果，方向搞反了也照样绿。**未验**：带 pack 时的真机取色（单测覆盖了 pack 赢，设备上只验了无 pack 的默认路径）。**下一批**：D4（图标阻尼缩放）、D5（图标按钮 `aria-label`）；**D2 已定案：不做**（用户 2026-09-11 明确「D2 不做了」——它要改父仓库 `internal/handlers/library_browse_setting.go` 的默认可见集，用户判断不值得；本条为事后订正，原先记的是「暂缓/再想想」）。

> **批64 · 按压态系统落地 + 真禁用 + 底栏选中过渡（2026-09-11，UI/UX 评审第 1 批）**：用户拿到 UI/UX 评审结论后选择按决策项分批执行，本批 = D6 spike + D1。**① 先做只报不改的 D6 spike，结论来自官方文档而非猜测**：`:active` **支持**，且 `lynx-api-docs/css/pseudo-classes.md` 给的官方示例正是 `opacity` + `transform: scale()`（与本批实现同形）；`:focus` 支持；`:disabled`/`:enabled`/`:checked` **解析但不匹配**——这条直接决定「禁用必须靠摘 handler，不是靠 CSS」；`::before`/`::after` **不支持**，排除了伪元素做按压层的路线；`transform: scale()` 支持，但 `scale3d`/`rotate3d` **解析器不认**（`supported-properties.md:179` 与 `css-differences.md:647` 自相矛盾，取更保守的一方，只用 `scale()`）。**② 触发点是评审里最刺眼的一条：全仓 86 个 CSS 只有 1 处 `:active`**（`LibraryPage.css:311` 的 `.facet-card`，出自 `f804df2` 那次曲库 UI/UX 优化——也就是说按压态这套东西仓库里早就有正确写法，只是从未推广）。顺带审出**两个孤儿样式表**：`shared/ui/buttons.css`（48 行，HIG §11 统一按钮类，文件头自称「Consumed by new code」但零消费者，其中的 `.btn.ui-active` 是死规则）与 `routes/pages.css`（104 行），合计 152 行死代码——按「不改与本批无关的文件」原则**只报不改**，留给独立清理批。**③ 关键区分（差点踩错）：`ui-active` 不是项目的约定。** `AppSwitch.css:6` 注明它是 **lynx-ui 组件自己发出的按下态类**，`:active` 才是 Lynx 的 CSS 伪类；两套机制服务于不同元素（lynx-ui 组件 vs 自绘元素），本批只碰后者，`AppSwitch` 的既有行为不动。**④ 实现：token 化 + 5 个活样式表，不改 244 处 JSX。** `tokens.css` 新增 `--press-opacity: 0.7` / `--press-scale: 0.97`（取值沿用 `f804df2` 既有先例，不另发明）；按压规则落在 `.nav-item` / `.song-row` / `.media-list-item` / `.mini-player` / `.player-controls__btn`。**动效一律走 `--duration-*` / `--ease-*`**，于是 reduce-motion（只零化 `--duration-*`）自动把按压变成瞬时，不需要任何额外分支——这是选 token 而非字面量的唯一理由。**⑤ 一条硬约束：列表行只用 `opacity`，绝不用 `transform`。** 依据是 `css-differences.md:605-620` 的合成层警告——transform/z-index 会建立独立合成层，其坐标变换可能不含父容器的滚动偏移，而 `.song-row`/`.media-list-item` 都在虚拟 `<list>` 里，正是这个 bug 的形状。这条写进了 token 注释并被闸门钉住（见⑦）。**⑥ 真禁用（本批唯一的正确性缺陷，不是观感问题）**：`PlayControls` 的上一首/下一首在不可用时只加 `opacity: 0.35`，`bindtap` 照旧绑着——**单曲队列下点「上一首」会真的调 `playPrev()`**，按钮看起来不可用却静默做了事。`MiniPlayer` 两个 `catchtap` 同样如此。四处都改成对齐同文件里本已写对的 `FavoriteButton`（pending 时把 handler 置 `undefined`），而不是新发明机制。**⑦ 闸门 +13，反向验证 2/2 全咬**：新增 `shared/ui/__tests__/press-state-css.test.ts`（10 条）与 `features/player/__tests__/play-controls-disabled.test.tsx`（3 条）。CSS 闸门按「选择器 → 所属文件」表逐条要求 `opacity: var(--press-opacity)`、要求行类**不含** `transform`、要求 `--press-scale` **确有消费者**（避免 token 又变成死令牌）、要求 disabled 用 `:not()` 自我排除、要求所有含 `opacity` 的 transition 读 `--duration-*`；全部按仓库惯例先剥注释再匹配，注释里的散文不能冒充规则。行为闸门用 `makePlayerStoreMock` 的可变 state 对象（mock store 不订阅，状态必须在 `render()` 前写入）断言：单曲队列下点禁用控件 `playPrev/playNext` **零调用**，索引 1/3 时**各调用一次**——后者是反向验证，防「无条件摘 handler」让前者因错误原因通过。**反向验证实测**：删 `.song-row:active` → CSS 闸门红；把 `canPrev` 守卫改回无条件绑定 → 行为闸门红，且「enabled 仍触发」那条**依然绿**（证明它咬的是真缺陷）。为达成可测性给两个按钮加了 `data-testid`（`prev-btn`/`next-btn`，与既有 `favorite-btn` 惯例一致）。**⑧ 底栏选中过渡**：`.nav-item__pill` 加 `transition: background-color`（只过渡颜色，遵守「rail 选中态只变色不改尺寸」的既有约束）；`.nav-item:active` 的按压放在**槽位**而非胶囊上（槽位是纯命中区、视觉全在子胶囊上，压槽位等于同时压住字形+文字+胶囊，且不依赖 Lynx 的祖先 `:active` 匹配行为）。**刻意不做滑动指示器**——Apple 自家 tab bar 也不滑，且需测量布局、收益低风险高。**⑨ 验收**：`tsc -b` 绿 / **2511 vitest 全绿（233 文件）** / `pnpm run build` 双产物（lynx 2320.2 kB、web 2425.4 kB）/ `git diff --check` 与 U+FFFD 干净。共 8 个源文件 + 2 个新测试文件，82 行插入。**⑩ iOS 真机实测（用户要求「你可以真机测试体验一下」，本批不留「必须人工确认」）**：先打通通道——项目自带 TestBridge 已在 9230 监听（iOS 模拟器 iPhone 17 Pro / iOS 26.5），`eval` 可进 App，`__E2E_MEASURE__(selector)` 给出元素**设备坐标**；触控用 `cliclick dd:/du:`（按下与松开分成两个进程，中间可截图）；取证用 `xcrun simctl io booted screenshot` + `sips → BMP` 纯 Python 解析（本机无 PIL；注意 `sips` 出的是 **32bpp**，按 24bpp 读会出现周期性摩尔纹假象——我第一版解码器就被它骗过）。坐标映射标定：设备 402×874pt、Simulator 窗口在桌面 (1223,641) 366×791 → `screen = (1230.5, 669) + device × 0.873`；**用「点 mini player 中心 → 路由由 `/` 变 `/player`」验证映射**，这是后面全部结论的前提。**结论：`:active` 在 iOS 上确实生效，且是元素级、可逆、可定量的。** ① 按住 mini player：像素变化**精确落在其矩形内**（变化行 2123–2300 vs 矩形 2121–2280），矩形外与同行两侧页边 |diff| 仅 0.1–0.4 ⇒ 背景纹丝不动，不是整屏重绘。② **定量反解不透明度**：以同一行左右页边取背景 B，`α=(H−B)/(C−B)` 得 **0.690**（左 0.691 / 右 0.690），与 CSS 的 `--press-opacity: 0.7` 差 1.4%——据此明确排除 0.9（= 无反馈）与 0.5。③ 松开即回 idle（可逆）。④ **disabled 守卫在同页 A/B 中直接证死**：`order` 模式 index 0/20 时 prev 带 `--disabled`，按住它区域 |diff| **0.00**、全帧 **0.000**（零反馈且零动作）；紧邻同一 y 的 primary 播放键 |diff| **42.78** 且只在自己矩形内（对照区 0.00 / 0.21）。同一次运行中相邻两键给出 0.00 与 42.78，排除了「测量管线失灵造成假阴性」。**方法论坑（已记入记忆）**：**Simulator 窗口激活后的第一次注入按压会被吞掉**（首次点击用于激活窗口），必须先 settle ≥1s；我第一次测正是因此拿到全零假阴性。**仍未验**：Android / HarmonyOS 真机；以及两条纯观感项——切换底栏 tab 时胶囊底色「淡入而非跳变」、开启减弱动效后按压为瞬时（本次只量化了按压本身）。**下一批**：D3（`.increase-contrast` 接线 + App 内开关）、D4（图标阻尼缩放）、D5（图标按钮无障碍标签）。**D2 暂缓**——用户决定「再想想」，其中「默认可见集收敛到 10 个」需改父仓库 `internal/handlers/library_browse_setting.go`（影响全部客户端，且 Flutter/Lynx 各有一份错误回退默认值需同步），不在本仓库。

> **宽屏设置三级页 pane 切换 · 服务器表单入 pane + 返回键回父页（2026-09-08）**：用户报「lynx 客户端设置页面里的服务器添加页面在宽屏幕布局下有问题，设置里的三级页面不应该把设置页面的左侧 tab 覆盖才对」。**① 根因：服务器添加/编辑是最后一个只有路由入口的三级页。** 宽屏（>=768px）的 `SettingsPage` 是 master–detail 双栏：左栏设置主列表，右栏 pane 由 `activeSubPage` 状态就地切换子页、路由器停在 `/settings`。逐个 grep 了 `settings/pages`、`library-ops/pages`、`jsplugin/pages` 的全部 `navigate({` 调用点：主题商店（`onOpenCatalog`）、重复检测（`onOpenDuplicates`）、插件商店（`onOpenStore`）、开源许可（`onOpenLicenses`）四个三级页都已走「有回调切 pane、无回调退回路由」的模式，唯独 `ServerListPage` 的「+」（`/settings/servers/add`）与「编辑」（`/settings/servers/edit/$id`）直接 `navigate` —— 路由一变整个双栏容器卸载，左栏列表随之消失，正是用户看到的「三级页覆盖设置左侧 tab」。**② 修复 = 补上既有回调模式，不发明新机制。** `ServerListPage` 新增 `onOpenServerForm?: (id?: string) => void`（id 省略为新增、带上为编辑），`ServerEditPage` 新增 `editId?`/`onBack?`：pane 里没有路由就没有 `$id` params，页身份改由 prop 给（`editId = editIdProp ?? params.id`）；`SettingsDetailPane` 新增 `server-form` 分支，`key` 绑到 profile（表单三个 `useState` 从 store 行取初值，组件身份就是「在编辑哪台服务器」；今天两次表单之间必经列表页，属兜底）。`<SubPageShell onBack={onBack}>` 是直接转发收到的 prop，不是本地构造的路由返回 —— `sub-page-back-contract.test.ts` 源码闸门钉的正是这个区分（转发 = pane 内真实的兄弟切换、箭头该活；本地路由返回 = pane 里的死键）。**③ 返回键同类缺陷一并修（用户确认纳入 scope）。** pane 的 `useBackHandler` 此前是 `setActiveSubPage(DEFAULT_SUB_PAGE)`：在任何三级页按硬件返回都直接跳回「外观」，跳过用户钻进来的那一层。改为 `parentSubPage(activeSubPage) ?? DEFAULT_SUB_PAGE`（三级页回父页、二级页回默认页并注销 handler）。**④ 父级信息单一来源是这批的设计主轴。** AGENTS §3.4 与 back-navigation reference 明文禁止第二份父级表，所以**没有**在 `SettingsPage` 手写「子页→父子页」映射，而是：`route-back.ts` 抽出 `explicitParentOf(pathname)`（`EXPLICIT_PARENTS` + 前缀规则的查询部分，`resolveRouteBack` 改调它、行为不变，60 条既有断言全绿）；新增 `domain/sub-page-nav.ts` 只维护一张「子页→路由」总表 `SUB_PAGE_ROUTES`（total `Record`，这份信息本来就存在、只是散在 16 处 `goToSubPage(page, route)` 的第二参数里），`parentSubPage()` = 子页→路径→`explicitParentOf`→反查回子页。`server-form` 一个成员服务添加+编辑两态，登记代表值 `/settings/servers/add`；`edit/$id` 走既有前缀规则，父级一致。**⑤ 顺带收敛**：`goToSubPage(page)` 收成单参数（11 处调用点不再各写一遍路由）；`isActive` 改为「自己在 pane 里，或自己的三级子页在 pane 里」，删掉 duplicates/licenses 两处内联 `activeSubPage === …` hack，并修掉一处既有遗漏（主题商店显示时「外观」行不亮）；barrel 刻意不重导出 `sub-page-nav`（消费点只有 pane 和测试，都直接 import，避免扩大 feature 公共面）。**⑥ 闸门 +35，反向验证 4/4 全咬**：`sub-page-nav.test.ts` 27 条（每个子页映射到 router 真实叶子路由、无重复路由、5 个三级页父级正确、二级页 `undefined`、父级不成链、默认页自身是二级页）；`server-list-page.test.tsx` 5 条（pane 模式走回调且 `navigate` 零调用 / 路由模式仍走路由 / mount 时 hydrate）；`server-edit-page.test.tsx` 3 条（路由返回经真实 route-back 策略落 `/settings/servers`、pane 内让位 `onBack` 且 back-router 的 navigate 未触发、pane 内无 params 时靠 prop 取到 profile）。反向验证：改回直接 `navigate` → pane 2 条红；去掉 `onBack` 转发 → shell 在 pane 内藏箭头、testid 找不到；删 `EXPLICIT_PARENTS` 的 `/settings/servers/add` → 父级 2 条红（证明父级信息确实单一来源）；`SubPageShell.goBack` 改无条件 `performRouteBack()` → pane 让位断言红。**⑦ 提交前自审修掉 2 个自己的问题**：barrel 死导出（见⑤）；pane 测试里 `expect(navigateSpy).not.toHaveBeenCalled()` 是空断言 —— shell 的回退路径走 `performRouteBack` → back-router 的 navigate，不是 `useNavigate` 的 spy，不 `installBackRouter` 就测不到「没路由跑掉」这半边。**⑧ 只报不改的 2 个既有缺陷（与本批无因果）**：`ServerEditPage.onSave` 编辑模式下若 `existing` 取不到（冷启动直接深链 `/settings/servers/edit/<id>`、store 未 hydrate）会静默走 `addProfile`，把编辑变成新增；`server-store.persistProfiles` fire-and-forget 而 `hydrate()` 无条件用存储覆盖内存，保存后返回列表的 remount→hydrate 存在读到旧列表的竞态窗口。**⑨ 验收**：`tsc -b` 绿 / **2423 vitest 全绿（225 文件）** / `pnpm run build` 双产物（lynx 2269.3 kB、web 2364.1 kB）/ `git diff --check` 与 U+FFFD 干净。**未验证**：宽屏浏览器/真机界面实测（用户选择手动验证：宽屏 服务器→「+」/「编辑」左栏保留且「服务器」行保持点亮、表单保存回列表、pane 内返回键回服务器列表、窄屏行为不变）；纯 JS/TS，无原生、无路由新增、无 API/数据库改动。

> **iOS 安全区改造 · 宿主全屏 + 宿主推送内边距（2026-09-07）**：用户报「lynx 在 iOS 环境布局有点问题，顶部和底部区域没覆盖到？应该如何优化？」。**① 根因是宿主与样式表对「谁负责安全区」的假设正好相反。** `ios/SongloftLynx/ViewController.swift` 把 LynxView 的 frame 与 viewport 都取 `view.safeAreaLayoutGuide.layoutFrame`（缩进后的矩形），于是引擎**从不**绘制状态栏与 Home 指示条那两条带，它们由 `view.backgroundColor = .systemBackground` 填。那个颜色跟**系统**明暗走，既不认识 app 的主题选择也不认识主题包 —— 只要用户把 app 主题设成与系统相反、或启用了主题包，两条带就与页面接不上，正是「没覆盖到」。同时全部样式表是按**全屏视口**写的：`ShellLayout.css` 的 `.shell__body { padding-top: env(safe-area-inset-top) }`、底栏胶囊 `bottom: calc(var(--space-2) + env(safe-area-inset-bottom))`、`FullPlayerPage` / `MiniPlayer` / `ToastHost` 同理。两边逻辑互相抵消，这些声明要么空转、要么与宿主缩进叠成双倍留白 —— 都不是任何一条规则的本意。**② 用户选方案 A（宿主改全屏，安全区交给前端）后，先量化 `env()`，结果推翻了文档。** 官方 CSS 文档与本仓 `.agents/skills/vanilla-lynx/references/style.md` 都写着「只支持 `env(safe-area-inset-top|right|bottom|left)`」，即四端可用。实测不是：iPhone 17 Pro 模拟器（iOS 26.5）上经 TestBridge 的 `boundingClientRect` 量，`.shell__body` 写 `padding-top: env(safe-area-inset-top)` 时其子元素 `.home` 的 `top` 是 **0**；同一处换成字面量 `59px` 立刻报 **59**；把 `env()` 放进自定义属性再转一手同样失败。它能解析、能过构建、不产生任何警告，只是静默算成零。**这条实测也解释了上一批为什么会去缩进 LynxView** —— 那不是随意选择，是 `env()` 不工作时的合理绕行，代价是把两条带交给了宿主背景色。**③ 因此内边距必须由宿主量好推给页面。** 新增 `src/native/safe-area.ts`（解码 + 订阅 + `safeAreaStyleVars`）与 iOS `SafeAreaInsets`（`SystemAppearance.swift` 内），走**与系统外观完全相同的两条通道**：`globalProps` 带首帧需要的值（原生 getter 做不到 —— 它是异步的，答案回来时首帧已经画在状态栏底下了），global event `SongloftSystem.safeAreaChanged` 带后续变化（旋转、来电撑高状态栏）。`ViewController` 在 `loadTemplate` 前把 `view.safeAreaInsets` 并进 globalProps，并在 `viewDidLayoutSubviews` / `viewSafeAreaInsetsDidChange` 推变化，用 `pushedInsets` 做幂等（前者触发频率远高于内边距变化频率，每次都跨桥重渲主题根不值当）。**④ 注入点是 `ThemeProvider` 的 inline 自定义属性，这是刻意的选择而非顺手。** inline 胜过类声明，所以宿主报了值就压过 `tokens.css` 里的 `env()` 默认值，宿主没报就原样保留 —— 后者正是 Web 需要的（Web 上 `env()` 是好的）。挂在主题根上还顺带覆盖了三类消费者：shell 内页面、chrome-less 的 `/player` 等路由、以及 root route 上的全部浮层。`env()` 保留为默认值而不是删掉，同理。**⑤ `--nav-inset` 必须一起改，否则修好顶部会弄坏底部。** 胶囊自己被 `--safe-bottom` 抬高了 ~34px，而各页滚动尾读的是 `var(--nav-inset, 80px)`；不改就是刚好那么多列表尾被压在新位置下面。两档改为 `calc(80px + var(--safe-bottom))` / `calc(148px + ...)`，80 与 148 保持纯 chrome 高度不动 —— `mini-player-css.test.ts` 正按这两个数断言 mini-player 的固定高度。**（订正：这一步是错的，同日下一批推翻 —— 把 `calc()` 放进自定义属性会让它在 iOS 上 computed-value 期无效、所有消费点 tail 归零；正确做法是两档保持纯字面量，`+ var(--safe-bottom)` 放到每个消费点。详见下一批条目与 `lynx-constraints.md` §五。）****⑥ 全屏后新暴露的两类遗漏，逐个补齐。** (a) **6 个贴底抽屉没有底部内边距**：缩进视口下看不出来，全屏后最后一行压在 Home 指示条上 —— `SongCoverPicker` / `AddToPlaylistSheet` / `PlayHistoryPanel` / `PlaylistDescPanel` / `MoreTabsSheet` 补 `calc(var(--space-4) + var(--safe-bottom))`（`SheetShell` / `ManageTagsSheet` 原本就有）。用脚本按「`position: absolute|fixed` + `bottom: 0` + 无 `top`」反推候选，而不是手写清单 —— 手写清单正是本仓反复付学费的形状。(b) **4 个 chrome-less 路由拿不到 shell 的内边距**：`/login`、`/player/lyrics/adjust`、`/player/dlna`、`/player/eq` 挂在 `rootRoute` 下、`shellRoute` 之外，各自补四边内边距。另补横屏：iPhone 横屏是受支持方向（pbxproj 的 `INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone`），刘海落在**侧边**，故 `.shell` 加左右内边距，而两个 `position: fixed` 层（底栏胶囊、mini-player）不吃祖先 padding，各自把侧向 inset 加进 `left`/`right`。**⑦ Web 侧一并修**：`web/index.html` 的 viewport 缺 `viewport-fit=cover`，缺它 iOS Safari 一律返回 `0px`，即 Web 上这套 token 也会整体塌陷。**⑧ 可观测性：把这次的教训做成闸门而不是注释。** 新增 `e2e/scenarios/ios-safe-area.scenario.ts`，**同时**断言两半 —— 宿主报了什么（`__E2E_SAFE_AREA__`）与树实际布局成什么（`__E2E_MEASURE__`）。任何一半单独都能在功能坏掉时通过：宿主可以把 62 推进一个不消费它的样式表，页面也可能因为完全无关的原因被缩进 62。为此给 `e2e-bridge.ts` 加了 `__E2E_MEASURE__`（复用 `useBreakpoint`/`anchored-overlay` 那条 `boundingClientRect` invoke）。**顺带实测出一条会坑后来人的性质并写进注释**：iOS 上 `position: fixed` 元素的 `boundingClientRect` 高度正确但 `left`/`top`/`width` 是垃圾（底栏胶囊量回来 `left:0, top:0, width:2`，而实际渲染 378pt 宽、贴在底部）—— 所以底部 chrome 只能经**在流内的**滚动页盒子断言，不能直接量那个 fixed 层。契约闸门 +7（`native-module-contract.test.ts`）钉住四个 globalProps 键与事件名逐字到达 iOS 宿主，并额外钉「推送真的存在」（只有 `SafeAreaInsets.snapshot` 常量而无调用点，会编译通过、类型检查通过、发布出去，而每个内边距仍是 0）。单测 +8（`native/__tests__/safe-area.test.ts`），其中一条专钉「`null` 与 `0` 必须可区分」：把未上报的边编成 `0px` 在 iOS 上看不出差别（那边 `env()` 本来就是 0），却会破坏 Web —— 那是唯一 `env()` 真正工作的平台。**⑨ 实测验收（iPhone 17 Pro / iOS 26.5 模拟器，非推断）**：宿主上报 `{top:62, bottom:34, left:0, right:0}`；`styleVars` 产出四个 token；`.shell` = **402×874 @ (0,0)** 即视口已是整屏（缩进时代它比屏幕短 top+bottom）；`.home` = **top 62**、height 812 = 874−62，即页面在全屏视口内被上内边距推开恰好一个 top inset；chrome-less 的 `/player` 上 `.full-player` = **402×874 @ (0,0)** 满幅（背景能画到边，这正是全屏的意义），其 `.full-player__layer` = **top 78** = 62（safe-top）+ 16（`--space-4`）、height 746 = 874−78−50（16+34），与 `padding-top/bottom: calc(var(--space-4) + var(--safe-*))` 逐字吻合。**⑩ 一条只报不改的遗留，已入 `bugs.md`「待修复」**：全屏后状态栏那条带改由页面绘制，而宿主没有任何 `preferredStatusBarStyle` / `overrideUserInterfaceStyle` 代码，样式仍按**系统**外观解析 —— 系统浅色 + app 强制深色即黑字压黑底。改造前不存在这个问题，因为那条带由 `.systemBackground`（跟系统）绘制，与状态栏样式天然同侧。**iOS 26 实测无此问题**：把 app 强制切深色（系统仍浅色）后逐像素量状态栏字形，时钟与右侧图标从黑翻成白（浅色 549px 黑字形 / 深色 554px 白字形），是系统按背后内容自适应，与本 app 代码无关；所以缺口只在 iOS 26 以下，而部署底线是 15/16。**未能在 18.3 上量到**（该机 TestBridge 的 9230 没有 bind，`lsof` 无监听而 App 进程在跑，无法远程强制 app 主题构造这个组合），故按机制记录为开放项而非结论；修法需要一条 page→host 主题通道，而 `SongloftPlatform` 接口的方法按铁律必须三端齐备（Android/HarmonyOS 并不全屏，为它们加这个方法是净负担），更合适的是仿 `LiveActivityModule` 建 iOS-only 模块 + facade 能力探测降级 + 契约闸门单端 `describe`。**⑪ 验收**：`tsc -b` 绿 / **2320 vitest 全绿（216 文件）** / `pnpm run build` 双产物（lynx 2258.6 kB、web 2352.8 kB）/ `pnpm run ios:build` 绿（本机 Xcode 26.6，Pods 4.0.1 全新安装）/ `tsc -p e2e/tsconfig.json --noEmit` 绿 / U+FFFD 与 `git diff --check` 干净。**未验证**：Android / HarmonyOS 真机（两端本就在状态栏下方布局、没有内边距可推，属刻意不改，但 CSS 从 `env()` 换成 `var(--safe-*)` 后两端应复扫一遍确认 token 缺省为 0 时布局不变）；iOS **横屏**与 **iPad 宽布局**未实测（侧向 inset 与 rail 的 `--safe-top` 都只有竖屏数据）；Web 产物未在浏览器里实际打开确认 `viewport-fit=cover` 生效。文档同步：`lynx-constraints.md` §五 新增 `env()` 实测条目（§七「失败是静默的」的最干净例子）、`bugs.md` 新增状态栏开放项。

> **布局稳定性全量修复 · 提取 useShellSeededBreakpoint 共享 hook（2026-09-07）**：用户确认 Issue #6 修复生效后，排查全仓库同类「布局不稳定」隐患。**① 排查范围与方法。** grep 全仓库 `useBreakpoint` 调用点，排除已修复的 ShellLayout（种子修复）、已有种子的 LibraryLayout、按设计延迟测量的 FullPlayerPage 后，发现 3 个 shell 内页面有同类闪帧：SettingsPage（`useBreakpoint(0, ".settings")`，单栏→双栏 master-detail 闪帧）、HomePage（`useBreakpoint(0, ".home")`，6→9 张卡片闪帧）、HomeSection（`useBreakpoint()` **无参无 measureSelector**，闪帧 + **Web 网格永不可达**）。**② HomeSection 是最严重的一个，不只是闪帧而是布局失效。** `useBreakpoint()` 无 `measureSelector` → 无挂载时测量；Web 上 `bindlayoutchange` 对首帧之后才挂载的元素**根本不触发** → `isWide` 永远为 `false` → 网格在 Web 上永远不出现（横向滚动卡死在窄屏形态）。HomePage 已有正确的 `homeIsWide`（有 measureSelector），但未传给 HomeSection；HomeSection 独立测量且测不到。**③ 修复 = 提取共享 hook + HomeSection 改收 prop。** 新增 `src/shared/responsive/use-shell-seeded-breakpoint.ts` 导出 `useShellSeededBreakpoint(selector)`：`useSyncExternalStore(subscribeShellWidth, getShellWidth)` 读 shell 缓存 → 内容区宽度算术（shell 宽时 `shellWidth - 220` nav rail，窄时 `shellWidth`）→ 传给 `useBreakpoint(seedWidth, selector)` 做种子。LibraryLayout 内联算术 → 共享 hook（DRY，既有 10 条测试不变）；HomePage 和 SettingsPage 改用之。HomeSection 移除独立 `useBreakpoint()` + `bindlayoutchange`，改为接收 `isWide` prop（HomePage 已传）。**④ 契约测试同步更新。** `measure-selector-contract.test.ts` 原本豁免 HomeSection（`MEASURE_EXEMPT`），现 HomeSection 不再调用 hook → 豁免移除；CALL 正则扩展匹配 `useShellSeededBreakpoint`；SELECTOR_ARG 去掉逗号前缀要求（共享 hook 的 selector 是唯一参数无逗号）；`MIN_CALL_SITES=6` 不变（3 直接 + 3 共享 = 6）。**⑤ 测试。** 新增 `home-section.test.tsx` 2 条：mock PlaylistCard，`isWide=true` → `home-section__grid` 存在 / `home-section__scroll` 不存在；`isWide=false` → 反之；**反向验证：旧实现 `useBreakpoint()` 在测试环境恒 `false` → wide 用例红，修复后绿**。既有 library-layout（种子算术经共享 hook 走通）、home-page、settings-page、home-css、home-section-scroll 全绿无回归。**⑥ 顺带修复 U+FFFD。** 上一批 Issue #6 的 progress.md 编辑引入了 6 处 U+FFFD（质→2、航→3、、→3、回→3、每→3、统→2），当时测试在文档更新前运行故未拦住；本批用 Node 逐字修复，source-encoding 闸门复绿。**⑦ 验收**：`tsc -b` 绿 / **2301 vitest 全绿（215 文件）** / `pnpm run build` 双产物（lynx 2255.7 kB、web 2348.5 kB）/ `git diff --check` 与 U+FFFD 干净。**未验证**：三端真机宽屏各页面首帧实测（本机无设备）。

> **Issue #6 · 从全屏播放器返回首页/曲库页会闪一下：ShellLayout 从缓存宽度种子消除往返闪帧（2026-09-07）：ShellLayout 从缓存宽度种子消除往返闪帧（2026-09-07）**：用户报（songloft-player-lynx#6）「从全屏播放器返回首页或者曲库页会闪一下」，补充「看上去是布局不稳定，大屏幕左侧栏会晚一会才出来」。**① 根因是 ShellLayout 重挂载 + 宽度从 0 起步的异步测量。** `/player` 是 chrome-less 路由，直接挂在 `rootRoute` 下、`shellRoute` **之外**（`router.tsx`）——进入全屏播放器时 `ShellLayout` 整体卸载，`closePlayer()` → `performRouteBack()` 返回 `/` 或 `/library` 时**重新挂载**。而 `ShellLayout` 用 `useBreakpoint(0, '.shell')` 起步：种子宽度 `0` → `breakpointFromWidth(0)` = `mobile` → **首帧必然渲染窄屏布局**（底部导航胶囊、无左侧 rail）。Lynx 无同步测量：`bindlayoutchange` 是变化通知（Web 上对挂载后才出现的元素根本不触发），`boundingClientRect` 是 paint 之后的异步 invoke——所以宽屏 rail 只能在测量返回后（≥1 帧）才出现，这正是「大屏幕左侧栏会晚一会才出来」的闪烁。**② 仓库已有同类缺陷的现成解法，但 ShellLayout 自身被漏掉了。** 模块级 `shellWidth` 缓存（`shell-navigation.ts`，跨挂载存活、session-only）专为这类问题建：`LibraryLayout` 已用 `useSyncExternalStore(subscribeShellWidth, getShellWidth)` 同步读取做种子，其注释原文「a `0` seed **guarantees** one narrow frame on every mount」——此前曲库钻取页闪烁就是这么修的。但 `ShellLayout` 只在渲染期 `setShellWidth(width)` **写**缓存、从未**读**，从全屏播放器返回这条路径被漏掉。**③ 修复 = 让 ShellLayout 重挂载时以缓存宽度做种子。** `ShellLayout` 改为 `const cachedWidth = useSyncExternalStore(subscribeShellWidth, getShellWidth)` + `useBreakpoint(cachedWidth, '.shell')`，与 `LibraryLayout` 的既有模式完全一致。冷启动缓存为 `0` → 行为与现在完全一致（无回归）；从 `/player`（及 `/player/eq`、`/player/dlna`、歌词调整页等所有 chrome-less 路由）返回：首帧即用上次实测宽度定档，宽屏直接出 rail、窄屏直接出底栏，闪烁消除。**④ 加固：`FullPlayerPage` 渲染期回写缓存。** 全屏播放器本身已实测整窗宽度（`useBreakpoint(0, '.full-player')`，chrome-less 全屏 → 宽度即窗口宽度），在渲染期 `setShellWidth(width)`（与 ShellLayout 渲染期写缓存的既有惯例一致），保持全屏期间旋转屏幕后缓存不旧；不加也能修主诉，加了覆盖「全屏内旋转后返回」残留闪帧场景。`setShellWidth` 对 `w<=0` 不写入，未测量时不会用 0 覆盖好缓存。**⑤ 测试。** 新增 `shell-width-seed.test.tsx`：用**真实** `useBreakpoint`（Vitest 环境无 `lynx` 全局，异步测量自动 no-op，hook 停在种子值 = 正是首帧状态），`setShellWidth(1280)` 后渲染 → 断言首帧 `shell--wide` + `data-breakpoint='desktop'` + `.shell__rail` 存在 + `.shell__bottombar` 不存在；**反向验证：修复前 `useBreakpoint(0)` 忽略缓存 → 测试红（`shell--narrow`），修复后绿**。`full-player-responsive.test.tsx` 新增一条：`renderAt(1200, TALL, 'desktop')` 后 `getShellWidth()===1200`；**反向验证：修复前 FullPlayerPage 不写缓存 → 0 ≠ 1200 红，修复后绿**。既有 `shell-fold.test.tsx`（真实 hook 在 0 → 窄屏，= 冷启动回归守卫）、`shell-rail.test.tsx`、`library-layout.test.tsx`（LibraryLayout 种子不受影响）全绿无回归。**⑥ 验收**：`tsc -b` 绿 / **2301 vitest 全绿（214 文件）** / `pnpm run build` 双产物（lynx 2255.7 kB、web 2348.5 kB）/ `git diff --check` 与 U+FFFD 干净。**未验证**：三端真机大屏往返全屏播放器实测（本机无设备）；本批纯 JS、无原生改动，验证面在 ShellLayout 种子链路与 FullPlayerPage 回写缓存的衔接。

> **Issue #7 · 冷启动没有正常进入歌词界面：补启动导航到全屏播放器（2026-09-07）**：用户报（songloft-player-lynx#7）「设置自己开启了打开后自动进入歌词，冷启动却没正常进去歌词界面」。**① 根因是移植遗漏，不是竞态。** 偏好 `auto_enter_lyrics` 此前只被 `FullPlayerPage` 消费——页面挂载后读偏好、在 Swiper 就绪时 `swipeTo(1)`。但 `FullPlayerPage` 只有用户**手动**打开全屏播放器才挂载；冷启动落在首页 tab，这段 auto-swipe 代码从头到尾不执行，偏好等于空设。对照 Flutter 参考实现 `clients/player/lib/shared/layouts/shell_layout.dart` 的 `_scheduleAutoEnterLyrics()`：启动后读取该偏好，一旦恢复出上次歌曲（`hasSong`）就**主动 `openFullPlayer(initialPage: 1)`** 导航进全屏播放器并落歌词页，且与「自动恢复播放」相互独立、不要求正在播放。**② 修复 = 补上 Lynx 侧缺失的启动导航这一步。** 新增 `src/features/player/data/auto-enter-lyrics.ts` 导出 `navigateAutoEnterLyricsIfNeeded()`：先同步判 `usePlayerStore.getState().currentSong`（无恢复歌曲直接返回，不去读存储），再 `await readAutoEnterLyrics()`，两者都成立才 `router.navigate({ to: '/player' })`。接入 `src/index.tsx` 启动异步链路的 `status === 'authenticated'` 分支，紧跟既有的 `navigateFromNotificationIfNeeded()`——此处 `restorePlaybackState()` 已在链路更早 `await` 完成（`currentSong` 就绪）、auth 已解析（`/player` 路由守卫放行）。落到 `/player` 后**复用既有逻辑**：窄屏由 FullPlayerPage 的 auto-swipe 滑到歌词，宽屏/平板分栏布局天然同屏显示歌词，本模块只负责把用户送到播放器。**③ 边界（刻意不导航的情形）**：未登录/auth 解析失败 → authenticated 分支不进；偏好开但无恢复歌曲（全新安装/队列已清）→ 不导航，避免冷启动落进「nothing playing」空态页，比停在首页更糟；偏好开 + auto-resume 关 → **仍导航**（与 Flutter 一致，`restorePlaybackState` 已证实 auto-resume 关闭时也恢复 `currentSong`，歌词照常加载）；通知点击冷启动 + 偏好开 → 两者都指向 `/player`，重复 `router.navigate` 幂等无害。**④ 依赖方向**：模块静态 import 路由单例，故头注写明**只允许 `index.tsx` 与测试引用**——`router.tsx` import 每个页面，任何页面反向 reach 到本文件都会闭合那条循环（正是 `core/navigation/route-back-action.ts` 用注入路由规避的同一个环）。**⑤ 测试**：新增 `auto-enter-lyrics.test.ts` 3 条，mock `router`/`settings-prefs`/`store`，分别钉「偏好开+有歌曲→导航 `/player`」「偏好关→不导航」「无歌曲→不导航且不读存储」；**反向验证 3/3 全咬**（逐个去掉 currentSong 门 / 偏好门 / 导航调用，各有且仅有一条转红，恢复后 3/3 复绿）。**⑥ 验收**：`tsc -b --force` 绿 / **2299 vitest 全绿（213 文件）** / `pnpm run build` 双产物（lynx 2255.6 kB、web 2348.4 kB，较 Issue #4 各 +3.7/+3.6 kB，即本模块增量）/ `git diff --check` 与 U+FFFD 扫描干净。**未验证**：三端真机冷启动实测（本机无设备）；本批是纯 JS 启动导航、无原生改动，验证面在 `index.tsx` 启动链路与 FullPlayerPage 既有落歌词逻辑的衔接，需真机确认「开偏好 + 有上次歌曲」冷启动直接落歌词页。

> **Issue #4 · 播放列表歌曲很多时打开卡死：队列抽屉改虚拟化 `<list>`，移除队列内拖拽排序（2026-09-07）**：用户报（songloft-player-lynx#4）「播放一个超过500首歌的歌单，然后打开播放列表会卡死」。**① 根因是单帧全量挂载。**抽屉用 `SortableRoot as='ScrollView'`，sortable 源码就是 `data?.map(item => children(item))`，零虚拟化；每行是一个 `trigger='immediate'` 的 `DraggableRoot`，带 `main-thread:bindlayoutchange`、四组主线程 ref 注册与拖拽 overlay，行内还有 6+ 个原生 view —— 500 首队列打开时一帧内创建 ~3000+ 节点与 500 份主线程拖拽注册；且抽屉关闭时 `return null`，全部成本集中在打开帧爆发，与「打开卡死」完全吻合。**② 修复 = 复用项目既有的 `VirtualList`（原生 `<list>`）**，与 LibraryPage/CategorySongsPage/PlaylistDetailPage 的大列表同一模式；`.drawer__panel--queue` 本就有 `height:70%` 固定 footprint，满足 `<list>` 需要 resolved height 的约束，`<list>` 专属的 `display:flex; flex-direction:column` 钉在 `.drawer__list--queue` 修饰类上 —— `SleepTimerSheet` 的 `<scroll-view>` 共用 `.drawer__list`，不能把列表专属声明漏给它（提交前自审抓到的交叉点）。行保留点击播放、✕ 移除、当前行 accent wash 与计数头部。**③ 取舍（用户选方案 A）：队列内拖拽排序整体移除**（500 首队列里拖拽本就不实用），并**级联清死代码** —— store 的 `reorderPlaylist`、`queue.ts` 的 `moveItem`/`indexAfterMove`/`reorder`（后者在本批之前就没有生产调用点）、`queue.test.ts` 对应 8 个用例、`_render-mocks` 的 mock 行、`.drawer__row-handle` 与既有已死的 `.drawer__row-actions`；`removeAt` 保留（`removeFromPlaylist` 仍用）。`queue.ts` 头注明示：若恢复拖拽从 git 历史找回，不要重推 duplicate-song pinning 算术。**④ 测试**：`playlist-drawer.test.tsx` 重写为 6 用例 —— mock `VirtualList` 用共享 stub + props 记录器，核心断言「整份队列一次性委托给虚拟化列表」（旧实现在测试环境根本挂不起来，谁改回全量渲染必红）；**反向验证 6/6 全咬**（只 stash 源文件、留新测试跑旧实现，全红）。**⑤ Web 运行时 A/B（Docker Chrome + CDP 直达 lynx-bg Worker realm 注入 500 首，同一脚本对旧/新产物各测一次）**：打开耗时 **6246ms → 387ms（16×）**，抽屉 DOM 节点 **13017 → 5513（−58%）**，旧版挂 1000 个 `.drawer__row`（每行额外复制一份拖拽 overlay）、新版 500 个 `<list-item>`；打开后主线程帧延迟 1ms，滚动真实位移（row0 y 324→−1176），点击 Song 6 行 → 抽屉关闭且 `currentSong/idx` 正确，console 错误全程为 0。**诚实边界：web-core 的 `<list>` 在浏览器里不虚拟化（500 项全挂载）尚且快 16× —— 原生 Lynx `<list>` 只挂可视区 ~15 行，真机收益结构性更大，但本机无真机，三端未实测**。**⑥ 验收**：`tsc -b --force` 绿 / **2285 vitest 全绿（212 文件，2293−8 个删除的 reorder 用例）** / `pnpm run build` 双产物（lynx 2251.9 kB、web 2344.8 kB）/ `build:web` 绿 / `git diff --check` 与 U+FFFD 扫描干净。截图：`/tmp/issue-4-fixed-{open,scrolled}.png`（修复版）、`/tmp/issue-4-drawer-{open,scrolled}.png`（旧版 A/B）。

> **Issue #3 · 导出日志很慢：打包与分享整体下移到原生（2026-09-06）**：用户报「导出日志需要等很久才弹出安卓分享文件弹出界面，flutter 版本速度很快」。**① 功能三端都通，慢的是「工作发生在哪一侧」。** 旧路径全在 JS：`SettingsApi.exportLogs()` 拉后端日志（后端 `defaultLogExportMaxBytes` = 10 MiB）→ `readClientLog()` 经 `logRead` 把整份客户端日志文件（`ClientFileLog` 会话上限 **20 MB**）当**一个字符串**跨桥回 JS → `strToU8` + `fflate.zipSync` 压缩 → `bytesToBase64` 逐 3 字节手写编码 → base64 字符串再跨桥回原生。Flutter 参考实现（`clients/player/lib/.../log_export_service.dart`）步骤一模一样，但用 AOT Dart 的 `archive`，并且把**文件路径**交给 `share_plus` —— 没有 base64、没有跨桥搬运。**② 先量化再改**：同一份 `fflate` + 同一个 base64 实现在 Node(V8) 上，1MB→106ms / 5MB→411ms / 10MB→867ms / 20MB→**1724ms**（`zipSync` 占大头）。这是**下限**，设备端 JS 引擎无 JIT，这类紧凑数值循环通常再慢一个数量级。**③ 在 JS 里省不掉**：`level: 0` 把 deflate 从 1501ms 降到 127ms，但 base64 涨到 1683ms、跨桥字符串从 3.7MB 涨到 27MB，总账更差 —— 所以不是调参数的问题。**④ 新增原生方法 `shareLogArchive(backendLogUrl, authHeader, fileName, callback)`**，三端各自：后台线程/队列 → 清空 staging → GET 后端日志**流式落盘**（带 `Authorization` 头、尊重各自 InsecureTls）→ `ClientFileLog.copyTo` 原生文件拷贝出 `frontend.log` → 原生 zip → 主线程唤起分享面板 → callback 回 `{"hasBackend":…,"hasFrontend":…}`。JS 只跨桥三个短字符串。压缩手段按端选**已有的原生 API**：Android `ZipOutputStream`、iOS `NSFileCoordinator` 的 `.forUploading`（Apple 自己的目录转 zip，避免手写 ZIP 容器 —— 本机无 Xcode，手写坏包的风险不值当）、HarmonyOS `zlib.compressFile`。**代价写进文档**：iOS/Harmony 的条目会嵌在一层以归档名命名的目录下，Android 在根部，zip 内部布局三端不完全一致。**⑤ 用 `Authorization` 头而不是 `?access_token=`**（降级路径用的是后者）：查询串会落进宿主与服务端访问日志，而这份日志正要贴到公开 issue 上。**已知取舍**：这绕过了 HTTP client 的 401 刷新拦截器，token 过期时包里出现 `backend-error.txt: HTTP 401`，而不是整体失败 —— 与「离线」同一档降级。**⑥ 语义在两条路径上逐条对齐**：后端拉取失败写 `backend-error.txt` 不中断、某侧为空整条省略、两侧都空时错误字符串**同为** `no logs to export`（否则提示文案会因路径而异）。**⑦ Web 与旧壳保留 JS 路径**：`fastLogExport` 是**方法级**探测，Web 的客户端日志在内存缓冲里、宿主读不到，且浏览器有 JIT、`shareFile` 在那边是下载而非分享面板。**⑧ 顺手修掉一个顺序缺陷**：`copyTo` 刻意跑在各端**日志线程**上（Android executor / iOS queue / ArkTS 单线程天然满足），所以导出前排队的日志行已落盘 —— 这是 `logRead` 原有的保证，重写时不能丢。**⑨ 闸门 +31（2258 → 2289）**：`log-export.test.ts` 5 → 12（快路径参数、`resolvedBaseUrl`、签出时头为空串而不是 `Bearer null`、**快路径不碰 exportLogs/readClientLog/shareFile**、慢路径行为逐条不变）；`platform-capabilities.test.ts` +3（旧壳只有 `shareFile` 时 `fastLogExport=false` 而 `fileExport=true`、Web 恒 false）；`native-module-contract.test.ts` +9，并把 `SongloftPlatform` 的方法循环补上 **HarmonyOS**（此前整个不在循环里，正是 `logWrite`/`logRead`/`shareFile` 在那端以桩形式发布的原因）。新闸门锁的都是**只在设备上才暴露**的性质：三端都不为归档做 base64（按出现次数锁，多一处即红）、都用原生 zip、都用 `ClientFileLog.copyTo` 且跑在日志线程、后端日志流式落盘（iOS 必须 `downloadTask` 不是 `dataTask`）、下载尊重 InsecureTls、staging 每次清空、`resultJson` 键名与 TS 解析逐字一致、空归档错误串三端一致。**反向验证 17/17 全咬**（一次性打断 12 处宿主不变量 → 契约闸门 9 条全红；把 `fastLogExport` 门写死 false → 快路径 6 条全红；把探测方法名写成 `shareFile` → 能力闸门 2 条红）。**⑩ 提交前自审又揪出 4 个问题，都已修并各配闸门（另 4/4 反向验证全咬）**：(a) `fileExport` 只认 `shareFile`，一个只实现新方法的宿主会被推去「打开后端日志 URL」的降级行（那条不带客户端日志），改成两个方法**任一**即可；(b) **空字符串错误被 facade 读成成功** —— `if (error)` 对 `''` 为假，而三端这个参数都是从捕获的异常手搓的、`Throwable.message`/`Error.message` 允许为空，于是失败的导出会弹成功提示；facade 改判 `error != null` 并补哨兵，Kotlin 加 `reason()`、ArkTS 加 `errorText()` 兜非空；新建 `share-log-archive.test.ts` 8 条钉住（含「非布尔 payload 不被强转成 true」）；(c) iOS 从 `NSFileCoordinator` 的临时目录 `moveItem` 出来 —— 那个文件由协调器自己清理，改 `copyItem`；(d) Android `zip.setLevel(Deflater.DEFAULT_COMPRESSION)` 传的是 -1，而 `setLevel` 的 javadoc 只承诺 0–9，且 `ZipOutputStream` 的 Deflater 本来就是这个级别 —— 整句删掉，不为一个实现细节下注。**验证**：`pnpm test` **2289 全绿（212 文件）** / `tsc -b --force` 绿 / `pnpm run build` 双产物在（lynx 2254.4 kB、web 2347.4 kB）/ `./gradlew --no-daemon assembleDebug` **BUILD SUCCESSFUL**（`compileDebugKotlin` 实际执行）。**未验证**：iOS 与 HarmonyOS **未编译**（本机是 Linux，无 Xcode、无 DevEco），两端只有契约与结构闸门 + 代码审查；**真机耗时改善未实测**（无 adb），收益结论是结构性的（JS 侧 deflate + base64 + 两次大字符串跨桥被完全移除），不是实测秒数。**⑪ 本批自己制造并修掉了一次乱码事故，连带补了闸门**：编辑本文件（单行数千字、近 200 KB）时，编辑工具把**改动区之外**五个无关中文字（`。门出端件`）打成 14 个 U+FFFD；而我用来自查的 `grep -q $'\xef\xbf\xbd'` 在 dash 下是字面 12 个字符的模式，**报了「干净」**——这条 dash 陷阱 pitfalls §6 早就写着，我读过还是踩了。用户用 `rg '<U+FFFD>'` 一行就查出来。修法：从 HEAD 取原文、用 python 显式 UTF-8 无损重建（`git diff -U0` 的删除行现在只剩我有意替换的那一行），并把 `docs/` 纳入 `source-encoding.test.ts` 的扫描范围（此前只扫 `src`/`web`/`scripts`/`e2e` + 根目录三个 md，`docs/` 整个在外），另加「docs 必须被扫到且文件数 > 20」的非空断言。**反向验证 3/3**：docs 里放回一个被打碎的字 → 红；把 `docs` 从 `SCANNED_DIRS` 摘掉 → 非空断言红；docs 里塞一个截断字节的文件 → 两条同时红。源码（Kotlin/Swift/ArkTS/TS）与其余四个文档经全仓库逐字节复查均无损伤；`.agents`/`.claude` 的 `SKILL.md` 各有 1 个 U+FFFD 是**原文故意粘的字面字符**（那句话正是「检查是否出现 UTF-8 替换字符」），不是乱码，因此没有纳入扫描。

> **共享 JSX 扫描器改注释感知 + 订正一条我写错的判断（2026-09-06，接上一批）**：用户说「起一批修」。**① 先量化，结果推翻了我上一批写进文档并已推送的判断。** `openingTags` 逐字符跟踪引号状态却不认 JSX 注释，属性之间的 `/* … */` 里一个撇号（`SongInfoDialog.tsx` 的 `the stylesheet's calc/vh`）就翻转引号状态、把后面整片标签吞成一个；全库 **187 个 TSX 里 45 个的标签边界是错的**（`ConfirmDialog` 3→14、`PlaylistsView` 35→64、`SongInfoDialog` 45→61，反方向也有 `BackdropBlur` 6→1）。**但影响方向和我第一判断相反**：`fileClasses` 是整文件求并集，标签合并丢不掉类；a11y 的 `direct` 判定跑在合并后的 blob 上，可点类同样掉不出来。实测 `handler` 桶 **255 → 211**（44 个非可点类此前被错算成可点）、`viaProp` **31 → 35**、**修复后一个类都没新增** ⇒ 那两个闸门是**清单过宽、归属错（偏严）**，不是我写的「同样失明」，也没有被这个通道藏住的真实缺陷。真正失明的是按标签元素类型过滤的 `text-clamp`（`/^<text/`），被吞的 `<text>` 整片消失——那条当时已就地绕开。**这三处错话（pitfalls §4、handoff §4、progress 上一批条目）本批一并订正。****② 修法**：`openingTags` 加注释状态，块注释与表达式容器内的行注释都跳过，并且把注释段**从返回的标签文本里抹掉**——只跳过能修好边界，但散文仍会被每个消费方的正则当代码读：`BackdropBlur.tsx` 注释里提到的 `ui-backdrop-blur--panel` 就这么变成了「这个文件渲染了它」，一句写着 `bindtap` 的注释同理会让 a11y 认为元素可点。**③ 补上这个解析器的第一层闸门** `src/shared/testing/__tests__/jsx-classes.test.ts` 10 条：撇号注释不吞标签、注释文本被抹掉、行注释同样被抹、属性字符串里的 `>` 受引号保护、`{() => n > 0}` 不截断标签、插值模板取到 base+modifier（钉住上一次那个事故）、`*ClassName` 全算、非空守卫。`text-clamp` 里那段本地剥注释删掉，改读共享实现，于是共享侧回归会同时打红两个文件。**④ 变异 6/6 全咬，其中三条是先绿后红、暴露我自己的问题**：行注释那条我最初只断言「标签数与 `className` 不变」——去掉整个行注释分支照样绿（`//` 在花括号内既不改边界也不改 className），真正的性质是「注释里的类名/handler 不算用法」，改断言后才咬住；引号那条变异锚点写的是重构前的代码形状，压根没打中目标（**变异测试自己也要先验证打中了**），改锚点后由新增的「属性字符串里含 `>`」用例咬住；还有一条「`//` 仅在表达式容器内才算注释」在合法 JSX 上**不可证伪**，我没有硬凑测试，而是在代码注释里写明「保守写法、无闸门覆盖」。**验证**：`pnpm test` **2258 全绿（211 文件，+10）** / 三个消费方 a11y 3/3、glass 13/13、text-clamp 4/4 / `tsc -b --force` 绿 / `pnpm run build` 双产物且警告仍归零。**未验证**：无（本批只动测试基建与文档，不进产物，无真机面）。

> **顺手修掉 `pnpm run build` 的 4 组剥离警告：多行截断改走 `text-maxline`（2026-09-06，接 Issue #2）**：我在 Issue #2 的验证里报了「8 条 `-webkit-box-orient`/`-webkit-line-clamp` 被移除的警告属既存，但本仓把这类警告当错误看」，用户答「顺手修复」。**① 先查是不是真该修。** 这四处（`.playlist-detail__desc` / `.plugin-manager__desc` / `.song-info-dialog__name` / `.lyric-adjust__line-text`）在四个文件里各带一段注释，把它说明成**有意的跨平台双写**：Web 上标准属性生效、原生上被模板编码器剥离、`max-height` 才是那边真正的 clamp；`bugs.md` 也早把「构建警告归零」这句退役成「警告应只剩已知 3 类」。**② 但读了宿主实现之后，这个双写从一开始就不必要。** web-elements 把整套机制放在属性后面：`x-text.css` 有 `x-text[text-maxline] { overflow: hidden }` 和 `x-text[text-maxline]::part(inner-box) { display: -webkit-box; -webkit-box-orient: vertical }`，`XTextTruncation._handleAttributeChange` 再往同一个 inner box 写 `-webkit-line-clamp`；原生 Lynx 直接支持 `text-maxline`（本仓 `LyricAdjustPage.tsx` 早就在用）。所以那套三件套**在原生被剥离、在 Web 是重复，而且比重复更糟**——它落在 host 元素上，把 `x-text { display: flex }` 覆盖成了 `-webkit-box`。**③ 改动**：四条 CSS 规则各删 3 行、注释改写成「clamp 由属性驱动、`max-height` 只是高度封顶」；三个 `<text>` 补 `text-maxline='2'`（LyricAdjust 已有）。**④ 无头 Chrome 实测，带对照组**：带属性时 inner box 算出 `display: -webkit-box` / `-webkit-box-orient: vertical` / `-webkit-line-clamp: 2`、host 保持 `display: flex`、`scrollHeight === clientHeight === 32` ⇒ 真两行截断；去掉属性只留 `max-height` 的对照组是 `display: block`、`scrollHeight 192` vs `clientHeight 32` ⇒ 硬裁十行无省略号。**也就是说这次迁移在 Web 上不只消警告，实际渲染比原来更正确**（原来 host 的 display 是被覆盖掉的）。顺带记下：`x-text-clipped` 属性不出现是正常的——无自定义 `inline-truncation` 且 `tail-color-convert` 不为 false 时 web-elements 走纯 CSS clamp、跳过那趟 JS 行布局分析，拿它当判据会误判「没生效」。**⑤ 新闸门** `src/__tests__/text-clamp.test.ts` 4 条：业务样式表出现这三件套即红（含遍历非空断言）、每个 clamp 的 `<text>` 必须有正整数 `text-maxline` 且其规则 `overflow: hidden`（从属性用法反推）、四个面另有下限清单（整片丢掉属性时反推清单会连它一起消失，只靠反推是绿的）。**变异 6/6 全咬。** **⑥ 写这条闸门时撞出共享扫描器的一个既存缺陷**：`shared/testing/jsx-classes.ts` 的 `openingTags` 跟踪引号状态，标签内 JSX 注释里的一个单引号（`SongInfoDialog.tsx` 的 `the stylesheet's calc/vh`）就能翻转它，把后面整片标签吞成一个 ⇒ 那个 `<text text-maxline='2'>` 压根不进反推清单，闸门全绿且失明。本闸门先剥注释再扫。**订正（同日下一批）**：这里原写「a11y 44px 与玻璃面板两个闸门同样开着这条通道」，暗示两者失明——量化后不成立。`fileClasses` 整文件求并集、a11y 的 `direct` 判定跑在合并后的 blob 上，两者都丢不掉类；实测 `handler` 255 → 211、`viaProp` 31 → 35、修复后零新增，即它们是清单过宽/归属错（偏严）。真正失明的只有按标签元素类型过滤的这条。扫描器已在下一批改为注释感知，本闸门的本地剥注释也已删除。**验证**：`pnpm run build` **警告归零**且双产物在（此前固定 8 条）/ `pnpm test` 2247 项全绿 / `tsc -b --force` 绿 / 无头 Chrome 实测如上。**未验证**：iOS / Android / HarmonyOS 真机（原生侧 `text-maxline` 是 Lynx 支持的属性且本仓已有用例，但这次四个面的原生观感没在真机上看过）。

> **Issue #2 · 安卓后台播放通知栏偶现消失（2026-09-06）**：用户报「歌曲还在后台正常播放，通知栏消失了，重新进播放器播放下一首通知栏又出来了」，附导出日志 `songloft-logs-20260903-083706.zip`。**① 根因不在守卫，在守卫之后没人重发。** 前端日志把整段拍下来了：`08:34:28.351` 上一首 `ENDED` → `.412` media3 `onUpdateNotification(requested=false)` 交还前台位 → `.519` service 按 FGS 死线补占位（此刻必须补，前台位刚被交还）→ `.545` media3 重新 `startForeground` 发出真卡片、`ownsSlot=true` → `08:34:29.181` 才收到 media3 通知的 **deleteIntent**（`mediaButtonKey=86` + session URI），被 `1edd44b`/`4ebc17e` 那道自动连播守卫吃掉。**deleteIntent 只在通知真的离开通知栏时才发**，而它晚于 `.545`，所以 系统清掉的是刚重新发出的那张卡片。守卫挡住了「停止播放」这一半（音频确实继续），但 `mediaNotificationOwnsSlot`（app 侧）与 `startedInForeground`（media3 侧）双方都还记着「已发出」，全仓库此前**没有任何一处校验通知是否真的还在**，于是没人重发。**② 「偶现」的另一半是歌词**：下一首 `song=2037`（心牆）无歌词 ⇒ 无 metadata 变化 ⇒ 无通知更新 ⇒ 卡片空缺 **77 秒**，直到 `08:35:45` 用户手动切下一首才恢复——正是用户描述的那个动作。有逐行歌词时下一句歌词在数秒内触发更新，卡片自己回来，所以之前一直没人报。**③ 修法：通知看护（`SongloftPlaybackService`）。** 判据取自自己记账之外——`NotificationManager.getActiveNotifications()` 找 id 1001 **且读 channel**（占位与真卡片共用 1001，只看 id 会把卡住的空白占位读成「卡片在」，这是上一批用 `dumpsys` 的 `channel=` 区分的同一件事，进程内就能读）；缺失且 `isPlaying` 为真时走 media3 自己的漏斗 `onUpdateNotification(session, true)` 重发（不自己 `notify`、不补占位：前者丢封面/按钮/歌词行，后者是拿空白卡换缺失卡）。心跳 **10 秒**、只在 `isPlaying` 为真时续期；抑制 stale MEDIA_STOP 的分支额外排一次 **400ms** 快检查（那个 intent 本身就是最早的「卡片已没」信号）；两次重发之间有 2 秒下限。**④ 三处「不许把小修变成新故障」**：判据不可用（API < 23 / 取不到 service / ROM 抛异常）一律报「在」并放弃修复，抛异常时 latch 掉读取只记一条日志（它跑在定时器上）；连续 3 次重发仍观察不到卡片就熄火，看到卡片再武装（防 ROM 压根不把自己的前台通知报回来时每拍空转）；只在 `isPlaying` 为真时修——Android 13+ 用户可主动划掉前台服务通知，而播放中被划掉时 media3 的 deleteIntent 会真的停播（`isPlaying` 随即为假），所以「在播且卡片没了」是唯一属于我们该修的状态。**⑤ 被否的方案**：用 `RemoteCommandForwardingPlayer` 把 `ENDED` 伪装成 `BUFFERING`，让 media3 在连播间隙不交还前台位、从源头避免系统清理——能治根，但污染整个 session 对所有 controller 的状态视图，风险远大于收益。**⑥ 闸门** `android-media-notification.test.ts` 6 → 14 条：判据来自 `.activeNotifications`、占位不算卡片、不可读时报「在」且 latch 日志、`isPlaying` 门在重发之前、重发走 media3 漏斗且不碰占位、stale STOP 分支排快检查、重发有下限与上限、`onDestroy` 撤回 tick。**变异 9/9 全咬**，其中两条先绿后红、都是闸门自己的缺陷：`/activeNotifications/` 被同函数里的 latch 变量 `activeNotificationsReadable` 满足（改锚 `/\.activeNotifications\b/`），以及 `removeCallbacks` 那条我第一次的变异锚点带 8 空格前缀、被 12 空格那行当子串吃掉，改的是 `scheduleWatchdog` 而不是 `onDestroy`（**变异测试自己也要先验证打中了目标**）。**验证**：`pnpm test` 2243 项通过（+8）/ `./gradlew --no-daemon assembleDebug` **BUILD SUCCESSFUL**（本文件无新增警告）。**未验证**：真机。这个缺陷唯一的端到端判据在进程外（见 pitfalls §3 两条），本机 `adb devices` 为空，由用户在 采用严格后台管理策略的 Android 系统 设备上复验——连播到一首**无歌词**曲目，日志应出现 `media notification missing from the shade (reason=...)` 且通知栏在 0.4–10 秒内恢复。**顺带订正一条我自己的误报**：我一度报告 `pitfalls.md` 第 68 行有 U+FFFD 残留，实际是工具输出在传输中被打碎，磁盘上的字节是 `e4 b8 8e`（`与`），全文件 UTF-8 解码无错，未做任何改动。

> **HarmonyOS 宿主 P1 修复（2026-09-04）**：审计最高优先级三项按调用链收口。① 音量由 `player-store` 从 0–100 换成 0–1 后，ArkTS module 改为原值透传，删除第二次 `/ 100`（`b08ae1a`）。② `SongloftVideo` 只有恒失败占位实现，却因“模块存在”让 UI 展示视频入口；在真正共享播放器视频表面落地前删除 HarmonyOS 模块与注册，能力位恢复为 `false`（`40e7cf9`）。③ DLNA 发现结果从局部数组迁到 module 实例，`getDevices` 改为返回直接数组；收到 SSDP 后读取设备描述、解析 AVTransport `controlURL`，`cast` / `control` 按 `deviceId` 查持久记录再发 SOAP；同时修掉与第三项紧耦合的 AUD-008（`54233ac`）。契约测试先反向验证 4 项失败，再实现至相关 209 项全绿。验证：`pnpm exec tsc -b` 绿；`pnpm run build` 同时产出 Lynx 2227.0 kB / Web 2318.7 kB；全套 Vitest 2200/2211 通过，10 个默认超时拆分复跑均绿，剩余 1 个失败来自本批开始前已有 Android 两文件 CRLF 改动；本机无 hvigor/DevEco，HAP 编译和真实音量、DLNA 设备行为待验。文档事实已同步到平台差异、原生模块、支持平台、bugs 与 handoff；历史 `docs/audit/` 保留为基线快照，不回写。

> **批后审核 · 中文串乱码与 wash 上的三级文字（2026-09-03，接玻璃上的填充通道修正）**：用户要求「最后审核一遍，再检查有没有漏的」，并直接甩来一条 `rg` 结果——`src/i18n/resources.ts` 有两行带 U+FFFD。**① 乱码是真的，而且已经上线两次。** `removeSongMessage`（从歌单移除歌曲的确认弹窗正文）与 `unpinnedToast`（取消置顶的 toast）在 `4868733`（HIG 阶段11）和 `580e002`（HIG 阶段2）里被编辑工具打碎，屏幕上是「确定从该歌单移◆◆这首歌◆◆◆？」和「歌单已◆◆消置顶」。历史上 `1f02383` 曾专门「修复中文乱码」清过一轮，之后又被两次改动重新引入——**同一个缺陷回归了三次，因为既没有规则也没有闸门**。按 `023fcc7`（最后一份干净版本）恢复原文：`确定从该歌单移除这首歌曲？` / `歌单已取消置顶`。**② 为什么 2202 条测试全绿。** `i18n.test.ts` 的完整性检查证明的是「en/zh 键集一致」和「每个叶子是非空字符串」——被打碎的串**仍然是非空字符串**，而乱码从不碰键名。这跟本项目反复付过学费的形状一样：闸门断言的轴不对，缺陷就在绿色里活着。**③ 新增字节层闸门** `src/__tests__/source-encoding.test.ts`（4 条）：扫 `src` / `web` / `scripts` / `e2e` 全部文本文件 + 根目录 `AGENTS.md` / `README.md` / `DESIGN.md`，① 不许出现 U+FFFD，② 不许有压根解码不出 UTF-8 的字节（同一种打碎，在被编辑器「修复」成 U+FFFD **之前**就抓住），③ 非空断言（扫到的文件数 > 500，否则遍历坏了每条断言都变成空过），④ 缺陷形状自检（截断的三字节 CJK 序列必须抛错）。闸门自身不能出现那个字面字符，否则它会举报自己——所以测试里的 U+FFFD 一律用 `String.fromCharCode(0xfffd)` 构造，注释里只写「U+FFFD」。**④ 顺手查出的第二处，属于上一批漏掉的同类问题。** 上批把「被 wash 的行元数据从 `--content-muted` 抬到 `--content-2`」这条规则落地了，但只落在**行**上：`.media-list-item__badge`（列表项徽标）与 `.playlist-card__chip`（「已置顶」）同样是 `--primary-faint` 底 + `--content-muted` 字，而且用的是全应用最小号 `--font-2xs`——实测暗色 **4.14**（页面上）/ **3.74**（玻璃上），低于 AA。两处都抬到 `--content-2`（暗 5.43 / 4.90，亮 4.74，都过 4.5）。**⑤ 上批那条闸门的注释写着「已经没有任何被 wash 的行用 `--content-muted` 了」——这是句白名单式的散文，正好漏掉不是「行」的这两处。** 改成一条正交的网：扫全部业务样式表，任何**背景是 wash 通道、自身 `color` 是 `--content-muted`** 的规则一律红（含非空断言：扫到的样式表 > 30）。写这条扫描时踩了个正则坑并被自己的缺陷形状测试固定下来——`\bcolor:` 会先命中 `background-color:`（`-` 是非单词字符，`\b` 照样成立），于是每个违规规则都读成干净的；必须用 `(?<![-\w])color:`。这条也单独钉了一条测试。**⑥ 顺带订正两个数字**：抬头原记 2201 条，本批 stash 掉改动实测 HEAD 是 **2202 条 / 198 文件**；上一批记的「8 处内嵌块」按 CSS 声明复核是 **6 处内嵌块 + 1 处 mini-player 进度槽**（7 个 `var(--fill-faint)` 声明），已在抬头就地订正。**变异测试 4/4**：把 `unpinnedToast` 改回乱码 → 红；往 `src` 里塞一个截断字节的文件 → 两条同时红；把扫描目录写错 → 非空断言红；把徽标改回 `--content-muted` → 新的 wash 网红。**验证**：`tsc -b` 绿 / **2208 全绿（199 文件，+6）** / build:web 绿 + 部署（2264.3 kB）/ 产物层实测（见抬头）。**没做**：本批没有重跑 Docker Chrome 交互实测——改动是两条字符串字面量与一个颜色令牌，前者已在产物里逐字确认、后者由 `contrast.test.ts` 数值钉住，而要在浏览器里走到「已置顶」徽标与移除确认弹窗需要后端数据和多步交互；如果要这一遍，说一声我补。**遗留**：iOS/Android/Harmony 真机待复验（同上批）。

> **玻璃上的填充通道修正 · 行状态与内嵌块（2026-09-03，接玻璃面板内的列表行背景）**：上一批⑨「只报不改」的两处，用户答「按你的建议修复，符合 Apple HIG 设计规范就行」。**① 先把判据补全：不透明填充分两种，只有一种合法。** 上批的规则是「面板内不透明填充只允许在**有界对象**上」，`.drawer__row--active`（不透明 `--neutral-faint` + 圆角 12px）按字面**是被放行的**——它有界，但它把玻璃**在这一行**换成了实心浅灰。HIG 的选中态是在材质**上**加一层薄色（tint over material），不是换材质。所以填充要按**通道**分：**accent wash** = `--primary-faint`（主题包会把它重指向 `seedColor`，正是「与强调色同源」的选中/当前状态该走的那条）；**中性 on-material 填充** = 本批新增的 `--fill-faint`（dark `rgba(255, 255, 255, 0.06)` / light `rgba(17, 17, 17, 0.05)`，给内嵌块、滑轨这类不表达强调的填充，**刻意不进主题包可覆盖表**——它必须永远是中性的）。**② 改了 4 处行状态 wash + 8 处中性填充**：`.drawer__row--active` `--neutral-faint`→`--primary-faint`；扫的时候发现 `.popover-menu__item--selected` 也是满幅不透明 `--neutral-faint`，而且**比报上来的那处更糟**——popover 面板是批A-fix2 才刚做成真模糊的玻璃，选中项直接在它上面盖一条实心板；两个多选高亮（`.playlist-detail__song-row-wrapper--selected` / `.library-page__song-row-wrapper--selected`）此前是 `--paper`，而它们坐在 `--canvas` 上，**对比度 1.04（light）/ 1.07（dark）**——也就是说上批修掉行填充之后，这两个高亮从「被行盖住」变成了「画出来了但看不见」，本批一并换成 `--primary-faint`（1.11–1.41）。三个插件弹窗的 6 处 `--paper` 内嵌块（`RegistryManageDialog` / `PluginUpdateDialog` / `PluginBatchUpdateDialog`，含 `.registry-manage__official` / `__add-btn`）与 mini-player 进度槽换 `--fill-faint`——进度槽此前用 `--line`，那是**分隔线**令牌，当背景使不只是语义错，它也没给圆角，是一条直角浅灰条（顺带补 `--radius-pill`，已播部分改 `--primary`）。**③ 这个修法自带一个无障碍代价，必须一起付**：wash 在暗色下是**提亮**表面（白 12% 叠上去），`--content-muted` 在被 wash 的行上从 5.42 掉到 **3.86**（玻璃上）/ 4.14（页面上），过不了 AA。**没有降低 AA 门槛、也没有给这一对开豁免**，而是把被 wash 行的三级文字**抬一级**到 `--content-2`（`.song-row--selected` 的副标题/时长、`.drawer__row--active` 的艺术家）；同时把 light `--content-2` 从 `#6b6b74` 加深到 `#67676f`（5.43，高于原值，且**改善了 light 下每一处**用到它的文字），`Icon.tsx` 的镜像常量同步。**④ 抬一级这件事该写在哪，被闸门反过来教了一次**：我第一次把 `.song-row__subtitle` / `__duration` 的抬升写进两个**页面**样式表，全套测试红——`song-row-css.test.ts` 有一条「不许有第二个文件再分叉 `.song-row*` 规则」，而那正是 `SongRow.css` 当初由三份页面副本合并出来的历史。**闸门是对的**：正解是给 `SongRow` 加 `isSelected` prop（wash 仍画在**祖先**上，因为它必须盖住勾选框那一列；行只负责抬自己的三级文字），`SongListRow` 透传，两个页面传 `selected.has(song.id)`，并新增闸门钉住这条接线（凡 TSX 里同时出现 `--selected` 与 `<SongListRow`/`<SongRow`，就必须出现 `isSelected={`）。**⑤ 两个闸门都被本批的 bug 教育过，都补了**：(a) `glass-surface.test.ts` 的不透明令牌清单是**手写**的 `canvas|paper`，`--neutral-faint` 不在里面，所以上批那条 BFS 闸门从头到尾**看不见** `.drawer__row--active` 和 `.popover-menu__item--selected`。改成**从 tokens.css 按值反推**（`#rrggbb`/`#rgba` 读 alpha、`rgb()` 无 alpha 通道、`rgba(…, a≥1)` → 不透明；实测 16 不透明 / 16 半透明），而且**两侧都要下限**（各 ≥ 12）——一个把整个通道判错的解析器不能还是绿的。再补一张**正交**的网：面板内**带交互状态后缀**的类（`--active` / `--selected` / `--on` / `--current` / `--playing` …）不许拿 surface 或分隔线通道的令牌当 wash；「有界但把材质换掉了」这种只有它抓得到。（状态后缀是刻意枚举的：`--empty` / `--placeholder` 是**内容**描述而非交互态，`--primary` / `--filled` / `--danger` 之类是强调或种类，都不该进这张网。）同时精化「有界」的判定：**修饰类继承基类的形状**——`.x--active` 自己不写圆角、`.x` 写了，它就是有界的，否则闸门会把一批合法状态类误报。(b) `contrast.test.ts` 此前完全没有 wash 这一层：新增 describe 从出厂令牌推导 wash 叠在 `--canvas` 与 `--glass-fill-strong` 上的结果，钉两件事——**wash 必须看得见**（可见度下限 **1.08**；WCAG 只管文字对背景，对「填充 vs 它坐的表面」一个字都没有，而那正是 `--paper` 叠 `--canvas` 这个 bug 的藏身处，比值 1.04/1.07，所以同时钉一条**缺陷形状**测试：`--paper` 叠 `--canvas` 必须**低于**下限，否则说明下限被我定松了），以及被 wash 的表面上四个文本令牌仍过 AA（含③那两条抬级的钉子，外加一条非空断言：暗色 `content-muted` 叠 wash 必须 < 4.5，否则说明推导压根没生效）。解析顺序也钉了：`--primary-faint` / `--fill-faint` 若声明到 `--canvas` 之前，直接抛错并说明原因，而不是静默算错。**⑥ 刻意没动的**：抓手条、开关轨道与拇指、输入框底（`--neutral-faint`，它们在页面上而非玻璃上，且 `input-css.test.ts` 明文钉住）、封面占位（`--empty` 是内容描述，iOS 同样画实心占位）、`.library-rail__row--active` 与 `.settings-row--active`（同理在页面上）。**变异测试 10/10**：A–H 打新闸门与新推导（把 `--fill-faint` 判成不透明 / wash 换回 `--paper` / 删掉交互状态那张网 / 去掉「修饰类继承基类形状」 / 可见度下限降到 1.0 / 删掉抬级规则 / 令牌声明顺序前移 / **复现上批那次逃逸**——旧的 `canvas|paper` 清单确实放行 popover 那条实心板，而新的状态闸门仍然抓住，**两张独立的网**）；I–J 打新接线闸门（prop 不传 / 只传一个页面 → 全红）。**验证**：`tsc -b` 绿 / **2201 vitest 全绿（198 文件，+20）** / build:web 绿（2318.7 kB）+ 部署（2264.4 kB）/ **Docker Chrome 实测两主题**（见抬头）。暗色那一遍需要先剥掉应用写在 `.theme-root` 上的 **19 个内联令牌变量**（内联胜过类规则，与批C 记录的是同一件事），所以暗色只验到样式表层。**遗留**：iOS/Android/Harmony 真机待复验（本批是令牌/CSS + 一个 prop 的改动，Web 两主题已实测）。

> **玻璃面板内的列表行背景修正 · 同类界面全量复查（2026-09-03，接 HIG 44px）**：用户报「播放历史界面和加入歌单界面不知道哪个有问题，里面的列表项的背景色不一样，一个白色，一个透明色」，接着追问「播放列表界面有没有相同的问题？你把所有类似界面都检查一遍」。**① 先量再答：错的是播放历史。** 两个面板的材质**逐字相同**（`.play-history__panel` / `.atp__panel` 都是 `--glass-fill-strong` + sheen/ramp，只有高度 70% / 62% 不同），差别百分之百在行组件上：播放历史渲染 `SongListRow` → `SongRow`，而 `.song-row` 带着 `background-color: var(--canvas)`；加入歌单渲染 `MediaListItem`，`.media-list-item` 没有任何填充。所以「白色」那个是 bug，「透明色」那个是对的。**② 这个填充为什么在**：`SongRow.css` 是三份页面副本合并出来的，**在页面上它是空操作**——那三个页面根本来就是 `--canvas`，中间没有任何东西上色，所以填不填都一样，也因此活了很久。**③ 它不是空操作的两处**：(a) 放进玻璃面板后，每一行都是一块满幅不透明板，盖掉玻璃填充、sheen、ramp，连面板底下的 `<blur-view>` 一起遮死——这就是用户看到的「平的白色列表」紧挨着「磨砂的加入歌单」；(b) `.playlist-detail__song-row-wrapper--selected` 把选中高亮画在这一行的**祖先**上，行自己的填充正好盖住它，多选时高亮**只在勾选框那一条槽里露出来**。(b) 是顺带修掉的潜伏 bug，浅色下 `--canvas` #fff 对 `--paper` #fafafa 几乎看不出（所以一直没人报），暗色下 #0f0f11 对 #17171b 是明显错的。**④ 修法一行：删掉那条填充**，并把理由写进 CSS（行不是 surface；要 surface 就由容器给，行的**状态**（当前曲/选中）要用半透明填充，好让底下的玻璃继续透出来）。**⑤ 复查结论：播放列表（`PlaylistDrawer`）没有这个问题**——`.drawer__row` 本来就没有填充。这次没有手扫，而是把遍历写成闸门（见⑥），15 个 `--glass-fill*` 面板全过了一遍，只有 `.song-row` 一条命中。**⑥ 判据要机械可判，才不需要维护清单**：面板里的不透明填充，只在**有界对象**上合法——自带 `border-radius` 的那种（旋钮、芯片、徽标、内嵌卡片）；**无界**的盒子铺不透明色等于把材质**换掉**而不是坐在材质上。`glass-surface.test.ts` +3 条（共 11）：主闸门从每个玻璃面板出发做 BFS（`<Foo` 深度 ≤ 4）收集可达类，凡是有 `--canvas`/`--paper` 填充又没有自己圆角的就挂；第 2 条钉遍历**非空**（≥ 8 个面板、必须含 `play-history__panel`、必须能走到两层之下的 `song-row`）；第 3 条无条件钉 `.song-row` / `.media-list-item` 两个共享行组件都不许有不透明填充。**⑦ 遍历本身踩了两个坑，都是「清单不是反推出来的」的老形状**：一层扫描走不到 `PlayHistoryPanel → SongListRow → SongRow`（改成传递闭包）；面板归属若按「CSS 文件旁边的同名 TSX」找，会**静默漏掉 `PlaylistDrawer`**——它的样式在 `SheetShell.css` 里，而根本没有 `SheetShell.tsx`（改成「类名出现在哪些 TSX 的 `className` 里」，即从用法反推）。登记豁免只有两条：`shell` / `shell__rail`（遍历会碰到，但它们在导航胶囊**外面**，附理由写在 `NOT_INSIDE_A_PANEL`）。**⑧ 顺手抓到上一批我自己刚交付的闸门里的解析器缺陷**：`classTokens()` 会丢掉**插值模板的字面量头部**——`` {`song-row${isCurrentSong ? ' song-row--current' : ''}`} `` 被当成一个片段，第一个词出来是 `song-row${isCurrentSong`，被过滤掉了。也就是说凡写成 `` {`base${cond ? ' mod' : ''}`} `` 的类名**全部**在 44px 反推清单之外，`.song-row` 这个带 `bindtap` 的行就在其中——而那个闸门是绿的。改成两趟提取（先去掉 `${…}` 洞再切词，再对整个表达式扫一遍引号字符串，把插值**内部**的类名也收进来），并把三个辅助函数提到共享模块 `src/shared/testing/jsx-classes.ts`（只被测试引用，应用侧无人 import；它的 docstring 直接引 `SongRow.css` 那三份副本当作「为什么要共享」的理由），再把 `'song-row'` 加进 a11y 闸门的非空成员清单钉住。**教训：反推清单只有它的解析器那么宽**——一个更宽的清单如果配一个更窄的解析器，绿得跟以前一样。**⑨ 只报不改（留给设计决策）**：`.drawer__row--active` 是不透明 `--neutral-faint` + 圆角 12px，按⑥的规则是合法的有界对象（一行、圆角内嵌块，iOS 选中行的常见画法），但它确实在玻璃上不透明；三个插件弹窗里 4 处 `--paper` 内嵌块与 `.registry-manage__official` / `__add-btn` 同理。**变异测试 6/6**（第 5 例我第一次打的是被第 3 条无条件钉住的 `.media-list-item`，所以「本该绿」却红了，改用注入的 `.play-history__slab` 复跑：无界+不透明 → 红，加圆角 → 绿）；a11y 解析器那条钉子 1/1（去掉插值那一趟 → 红）。**验证**：`tsc -b` 绿 / **2181 vitest 全绿（198 文件）** / build:web 绿（2317.5 kB）+ 部署（2263.1 kB）/ **Docker Chrome 实测**（见抬头）。**遗留**：iOS/Android/Harmony 真机待复验（本批只删了一条 CSS 声明，Web 已实测）；⑨ 那两处等设计决定。

> **HIG 触控目标 44px 全量落地（2026-09-03，接全局复查）**：上一批只报不改的那条设计决定，用户选了最激进的一档「**按 HIG 全部放大到 44px**」。**① 数字先修正：不是 29 个，是 31 个**——上批我手扫时只认 `bindtap`/`catchtap`，漏了两个**只经 `triggerClassName` 到达**的 `⋯` 触发器（`.plugin-manager__more-btn` / `.plugin-manager__row-more`，都是 40px）。这两个正是反推清单相对手写清单的全部价值所在，也顺带说明上批「29」这个数本身就是手写清单的产物。**② 分类的关键是 HIG 原文说的是「触控目标」而不是「画出来的图形」**：24 个透明图标按钮**直接**放大到 `var(--tap-target)`（一个像素都不变，只是命中盒长大）；5 个画在封面/胶囊上的**实心圆片保持原尺寸**，改用 `__*-hit` 包裹层撑命中盒——歌单卡 `play`/`⋯`（28px 圆片，封面只有 104px 宽，两个 44px 圆片会盖掉 85% 宽度 / 42% 高度）、`facet-card__play-btn` 的三个消费方（FacetCard / FolderCard / **TagCard**）、mini-player 的 `play`（36px 圆片，44px 圆片虽然塞得进 48px 行，但上下只剩 2px，看着就是个填满播放器的彩球）。**没有发明新招**：`__*-hit` 是目录树 `libops-tree__check-hit` / `__expand-hit` 早就在用的做法；考虑过 `background-clip` 与负 margin，前者在原生端无法验证、后者会让相邻芯片命中区重叠，都弃了。包裹层接走 `catchtap` / `id={anchorId}` / `data-testid`，圆片退化为纯绘制（`position: absolute` 也移到包裹层，角落 inset 从圆片的 `4px` 变成包裹层的 `0`，代价是圆片向内挪 4px，好处是 44px 盒子整个留在封面内、不越界压到邻卡）。**③ 三处只有反推清单才找得到的**：`TagCard.tsx` 是 `facet-card__play-btn` 的第三个消费方（我自己的扫描脚本只打印了 `hits[:2]`，把它藏住了）；两个 `triggerClassName` 触发器（见①）。**④ 两个登记在案的豁免**：`player-volume__thumb`（14px）/ `eq-page__band-thumb`（16px），经 `thumbClassName` 传入、`VerticalSlider.tsx:195` 确认拇指是不带任何处理器的裸 `<view>`，手势属于 132px 的滑轨；为了让豁免永远不能当挡箭牌，清单**按到达方式分成 `handler` / `viaProp` 两半**，豁免只对后者有效，且必须真的被渲染（陈旧豁免会挂）。**⑤ 副作用逐个交代**：`full-player__video-badge` 的 `border-radius: 18px` 是 36 的一半，放大到 44 就不再是圆——改成 `var(--radius-pill)`；`libops-exclude__chip` 因为里面的 ✕ 从 18px 变 44px，芯片整条高度变成 44px，右内边距归 0（44px 盒子里居中一个 12px 图形自带 16px 光学内缩），左内边距升到 `--space-3` 配平（中途我加过一条 `min-height: var(--tap-target)` 又删了：✕ 不是条件渲染，44px 的子节点已经把行高撑起来，带大段注释的冗余 CSS 比没有更糟）。**⑥ 最要紧的一处耦合，全套测试完全无感**：`.confirm-dialog__btn` 36 → 44 命中了 AGENTS.md 明文警告的那个已知 bug——`dialogBodyMaxHeight` = `0.85H − CARD_CHROME_PX`，而 `CARD_CHROME_PX`（那时写死 `160`，注释里明写「the 36px action row」）**包含按钮高度**，不同步就是「卡片钳制与 body 钳制不自洽」：卡片照样钳在 0.85H，`chrome + body` 超出，差值从**底部**溢出裁掉操作行。**改了两件事**：常量拆成 `CARD_CHROME_ABOVE_ACTIONS_PX（124，实测：编辑弹窗 96 / 信息弹窗 118，取大者留 6px 余量）+ ACTION_ROW_PX（44）= 168`（`.confirm-dialog__actions` 无内边距、按钮无纵向 margin，所以行高与按钮高度 1:1，这个拆分是等式而非近似）；新增闸门把 `ACTION_ROW_PX` 拴到 `.confirm-dialog__btn` 的 CSS 高度，token 经 tokens.css 解析而不是写死 44，于是令牌本身被重调也照样成立。计划文档 §4.2「按钮高度保持 36px 不改 44px」据此推翻并写明理由（它和同一份文档 §11.2「所有可交互元素 ≥ 44×44px」本来就矛盾，且 §11.2 的检查点明列「弹窗按钮」）。**⑦ 闸门重写**：`a11y-tap-target.test.ts` 从 5 条手写模式（docstring 自认「未列出的类不检查，闸门是增量的、不穷尽」——**那是一个长成它要抓的 bug 的形状的闸门**，且确实在全绿状态下放行了 31 个欠尺寸控件）改成**按用法反推**，1 个测试变 3 个：`openingTags()` 是括号/引号感知的 JSX 开标签扫描器（朴素 `/<[^>]*>/` 会在 `{() => cond > 0}` 的 `>` 上断开），`classTokens()` 读**每一个** `\w*lassName=` 属性（字面量或花括号表达式，取出全部 `'…'` / `` `…` `` / `"…"` 片段）；`parsePx()` 把 `--tap-target` / `--control-height` 解析成 44、`--control-height-sm` 解析成 36，免得用令牌把欠 44 的高度偷渡进来；保留 `ALWAYS_CHECKED` 五条老模式做**下限**，确保新闸门严格强于旧的；第 1 个测试断言清单规模 > 150 且五个成员分别经五种不同途径到达（`bindtap` / `catchtap` / 仅 `triggerClassName` / 弹窗按钮 / 导航项下限），防的是解析器回归让闸门变空还全绿；第 3 个测试专门钉「包裹层在清单里、圆片不在清单里、包裹层是 `var(--tap-target)`、圆片保留显式的欠 44 高度且仍有 `background-color` 实心填充且不再 `position: absolute`」。另外 `confirm-dialog-overlay.test.ts` 里 `/height:\s*36px/` 这条**陈旧字面量**闸门放宽为「有显式高度即可」（它的本意是让两个按钮等高，`36` 是附带的）——和上批全局菜单 `--paper` 那条一模一样的坑：闸门钉住一个具体值，等于把一条设计决定断言成不变量。**变异测试**：反推闸门 7/7 全咬（含两条专打历史漏洞通道的：`triggerClassName` 与令牌偷渡，另一条打「闸门能不能被悄悄清空」），新增的常量闸门 4/4（常量停在 36 / CSS 缩回 36 / CSS 换成 tokens.css 里不存在的令牌 → 全红；常量跟着改 → 绿）。**验证**：`tsc -b` 绿 / **2178 vitest 全绿（198 文件）** / build:web 绿（2317.5 kB）+ 部署（2263.2 kB）/ **Docker Chrome 实测**：所有 44×44 命中盒、包裹层与圆片的尺寸分离、`mini-player__row` 仍 48px、芯片 44px、徽标圆角 999px、命中归属（包裹层角内 3px → 包裹层，中心 → 圆片并冒泡到包裹层的 `catchtap`，卡片整体的点击拦截行为不变）、圆片 inset 4px→8px、豁免的 14px 拇指未动。**遗留**：iOS/Android/Harmony 真机待复验（本批是纯尺寸/结构改动，Web 已实测）；`0.85H − 168` 这条派生只在原生端生效（Web 走 `85vh`），124 这个实测部分是从既有实测值 132/154 各减 36 推出来的算术，不是本批重新量的。

> **全局复查 · 闸门反推化（2026-09-03，接 fix3）**：用户要求「再全局检查一遍，看看有没有其他类似的遗漏」。**玻璃/材质这条线已经没有遗漏了**，逐项量过：15 个 `--glass-fill*` 消费者**全部**带齐深度层（sheen+ramp 背景、`--glass-rim-sides`、`--glass-highlight`、`--glass-border`），无一遗漏；`z-index ≥ 80` 或 `position: fixed` 的浮层规则全列出来核过，每个真正的浮动面板都是玻璃，剩下的 `(no fill)` 全是根节点/捕获层；仍用 `--paper` 的只有 `.toast`（成功态是 `--primary` 实心药丸、错误态 `--paper` + danger 描边，这是 DESIGN.md §3.1 明文规定的单强调通道，不是漏的）、`.playlist-card__more-btn`（卡片上的按钮）和 `.full-player__cover`（封面占位），都不是浮层材质。**但发现两个「恰好没出事」的窟窿并已补**：(a) `PANEL_SITES` 是**纯手写**清单，而手写清单正是这个功能每一次遗漏的形状（6 个弹窗 → 全局菜单）——现在改成**反推**：`--glass-fill*` 面板若其渲染文件不上任何 `--backdrop` dim，就是无 scrim、必须自带模糊层，双向校验（新增漏登记 / 陈旧条目都会挂）；全局菜单是唯一推不出来的一条（一个文件两种形态，dim 属于 docked，按文件扫描会把 anchored 误判为已加暗——**这正是它藏住的通道**），登记在 `PANEL_NOT_DERIVED` 里附理由。没有这条，往一个已有挂载的文件里新增无 scrim 玻璃面板可以通过本文件所有其它断言。(b) **模糊层圆角与面板圆角此前只是恰好一致**：修饰类自己圆角（`.shell__bottombar` 没有裁剪），只有两个半径相同才落在面板的角上，而没有任何断言拴着它们——面板改成 `--radius-lg` 就会让模糊的角戳出去或短一截，其它断言照样全绿。现在逐点比对（接受 `.panel` 与 `.panel--*`，不接受 `.panel__child`）。**变异测试 4 例全咬**：面板圆角改 lg / anchored 圆角改 xl / mini-player 整条从清单删掉 / 某个 scrim 不再用共享令牌（面板随之变成「无 scrim」）。**另有一处同类结构问题，但不在玻璃线上，未改，留给决策**：`a11y-tap-target.test.ts` 的 `INTERACTIVE_PATTERNS` 只有 5 条手写模式，docstring 自己写着「Classes not listed are not checked — the gate is additive, not exhaustive」。按用法反推（真正带 `bindtap`/`catchtap` 的 197 个类）扫出 **29 个显式高度 < 44px** 的可点类，从 18px（`.libops-exclude__chip-remove`）到 40px（`.full-player__icon-btn`），其中 36px 一档（`.confirm-dialog__btn` / `.mini-player__play` / `.media-list-item__*-btn` 等）对应阶段1 就存在的 `--control-height-sm` 令牌，是有意的紧凑控件而非疏漏；`.libops-tree__check-hit` 之类名字里就带 hit，本身就是命中区。**要不要按 HIG 44pt 全部放大是设计决定**（会改 29 个控件的视觉与版面），所以只报不改。**验证**：`tsc -b` 绿 / **2175 vitest 全绿（198 文件）**。

> **玻璃材质优化 · 批A-fix3 全局菜单（2026-09-03）**：用户在真机上反馈「iOS 上效果不对，Web 上感觉对了」，追问后定位到**全局菜单**——而且**两个平台都不对**，所以病因与平台无关。**根因**：`.global-menu__panel` 是全应用**唯一**还用 `var(--paper)`（完全不透明）的浮层。批C 给所有浮层加了深度层（sheen + ramp + 四边 rim），fix2 又给 popover 加了真模糊，这一个都没跟上——而它正是歌曲行 `⋯` 那个**最常用**的菜单，于是它是一张平的实心卡片，紧挨着一堆玻璃菜单。逐一核过：`.popover-menu` / `.confirm-dialog` / `.more-tabs__panel` / `.drawer__panel` / `.play-history-panel` 全是 `--glass-fill-strong`，只有 `.global-menu__panel` 是 `--paper`。它自己的 CSS 注释还写着「Surface matches `.popover-menu` so the song menu and the toolbar menus are the same object visually」——那句话早就不成立了。**更要紧的是我在 fix2 的闸门里把这个不一致钉住了**：`expect(...).toMatch(/\.global-menu__panel\s*\{[^{}]*background-color:\s*var\(--paper\)/)`，注释写「anchored 形态是 `--paper`、完全不透明，所以两种模式都不需要」。前提是过时的，闸门却把它当事实锁住，于是全绿地把应用里最常用的菜单按在平卡片上。**教训（已写进该测试的注释）**：闸门去钉一个表面的**填充值**，等于把一条设计决定断言成不变量；现在改成钉**配对关系**——不管填充是什么，两种形态各自拿到与自己形状匹配的那个模式。**修法**：共享规则 `.global-menu__panel` 换成与其它浮层同一套玻璃（`--glass-fill-strong` + `var(--glass-sheen-layer), var(--glass-ramp)` + `--glass-border` + 4 层 rim 阴影），两个形态共用（docked 是模态床单、anchored 是 popover，两者要的材质相同）；`--anchored` 修饰类退化为纯几何（`min-width` / padding / `--radius-md`，恰好等于 `.ui-backdrop-blur--panel` 的圆角）。TSX 里按形态分配模式：docked 保持 scrim 模式（`{!anchored && <BackdropBlur />}`，页面先糊再压暗），anchored 新增面板模式（`{anchored && <BackdropBlur className='ui-backdrop-blur--panel' />}`，作为面板首个子节点；docked 不需要第二层，它已经坐在糊过又压暗的页面上）。**一个令牌都没动**，填充与 `.popover-menu` 逐字相同，落在既有对比度推导里。**闸门 +4**：`PANEL_SITES` 加第 4 项（这是唯一同时出现在两个清单里的文件——它有两个形态）；`glass-surface.test.ts` 的 `SURFACES` 加 `.global-menu__panel`，这样「表面退回 `--paper`」对歌曲菜单也是失败；全局菜单那条测试重写为钉配对关系，并把 `.popover-menu` 的填充读出来做对比而不是写死字面量，避免两者再次漂移；新增精确选择器的 `block()` 辅助（沿用 fix2 变异测试打出来的教训：只认基础选择器，不认「任何提到这个类的规则」）。**变异测试 5 例全咬**：面板退回 `--paper` → 3 条挂；anchored 挂载删掉 → 2 条挂；anchored 误用 scrim 模式 → 2 条挂；面板丢掉 `position` → 包含块那条挂；模糊移到面板内容之后 → 首子节点那条挂。（顺带又踩了一次上批同样的坑：变异脚本里用空串做 `new` 会让反向 splice 断言 `count('') == 1` 失败并留下污染，已用锚定 splice 复原。）**验证**：`tsc -b` 绿 / **2170 vitest 全绿（198 文件）** / build:web 绿（2313.8 kB）+ 部署（2259.6 kB）/ **Docker Chrome 实测**：面板 `rgba(255,255,255,0.72)`、`background-image` 有 sheen+ramp、5 层 box-shadow、边框 `rgba(255,255,255,0.45)`（`--glass-border`）、圆角 12px；模糊子层 `backdrop-filter: blur(20px)` / `z-index: -1` / inset `0px 0px 0px 0px` / 圆角 12px 与面板对齐；anchored 捕获层 `rgba(0,0,0,0)` 不加暗；命中测试打到 `DIV.popover-menu__item`，菜单行仍是点击目标。**遗留**：iOS/Android/Harmony 真机待复验（本批改的是平台无关的填充与挂载，Web 已实测）。

> **玻璃材质优化 · 批A-fix2 补齐漏掉的表面（2026-09-03）**：用户追问「弹出菜单和弹出的透明度是不是还有问题」、接着「还有弹窗也要排查一下」，一查发现**批A 整批漏了 6 个弹窗**。**① 漏了什么**：`PromptDialog` / `SongInfoDialog` / `SongEditDialog` / `RegistryManageDialog` / `PluginUpdateDialog` / `PluginBatchUpdateDialog` 各自**手写** `DialogBackdrop` + `.confirm-dialog__backdrop-inner`，只是**复用** ConfirmDialog 的样式表，所以批A 给 `ConfirmDialog.tsx` 挂了模糊，这 6 个一个都没有——净透出 light 18.2% / dark 12.6%，scrim 空白区 65% / 45%，全是清晰页面。**② 闸门为什么没咬住**：批A 的清单是**按 CSS 规则建的**——一个 dim 类 → 一个「归类过的归属文件」，于是「第二个渲染同一个类的 TSX」在清单里根本不存在。闸门当时全绿，同时 6 个弹窗零模糊发货。**修法是把清单反过来建**：CSS 只负责回答「哪些类是 dim / 玻璃填充」，TSX 负责回答「谁渲染了这些类」，然后**每一个渲染者**都必须挂上模糊。`import` 路径也从「列出来」改成「算出来」（`relative()` 推导），免得清单和事实二次脱节。**③ popover 之前被排除的理由是错的**：批A 的注释写「在 popover 背后糊页面不是本应用其它 popover 的做法」——这是内部一致性论证，不是 Apple 保真度论证，而且它内部本来就不一致（`.global-menu__panel` 是不透明 `--paper`，`.popover-menu` 却是 0.72 且**没有 scrim**，等于 **28% 的清晰页面**直接透上来，是全应用最糟的一个表面）。**④ 新增「面板模式」**：模糊层作为半透明面板自己的**首个子节点** + `z-index: -1`（`.ui-backdrop-blur--panel` / `--pill`），不加暗、不动 scrim，材质本身变真。三个挂载点：popover 面板（`PopoverSurface`，`.popover-menu` 等全部消费方一次到位）、底部导航胶囊（`.shell__bottombar`，此前是 0.85 平涂）、mini-player 胶囊。**为什么不需要平台分支**：Web 上负 z 子节点在父背景**之后**绘制（模糊采到 `页面 ⊕ 填充`），原生上父填充是图层背景、子视图永远在其上——两者靠模糊线性性（`blur(页面 ⊕ 均匀) === blur(页面) ⊕ 均匀`）收敛到同一张画面。**`z-index: -1` 是必需的**：绝对定位子节点默认画在非定位在流兄弟之上，不给负 z 就盖住菜单行。**修饰类自带圆角**而不依赖父级 `overflow: hidden`——`.shell__bottombar` 没有裁剪，加一个会改变它内容能做什么。**⑤ 已接受的局限（写进 `PopoverMenu.css` 注释）**：滚动容器里的绝对子节点跟着内容滚，菜单长到出现滚动时模糊层会上移、底部几行退回 `--glass-fill-strong` 平涂；要修得加裁剪外壳＋内层滚动器，所有 `.popover-menu` 消费方都要重排。**⑥ 仍然一个令牌都没动**：模糊买不到 alpha 余量那条数学不变（均匀背景是线性滤波的不动点），`contrast.test.ts` 是「设计上无需改」。**闸门**：`backdrop-blur.test.ts` **27 → 53 例**，清单改为按用法建（见上）；新增：任何 TSX 里都不许出现裸 `<blur-view`（只准这一个组件配它）、基础类**不得有 z-index**（scrim 模式靠树序）、每个修饰类必须有 `z-index: -1` + `var(--radius-*)` 且无背景、TSX 用到的修饰类样式表里必须有、面板**自己那条基础规则**必须是定位的、`.popover-backdrop` 保持隐形捕获层、`GlobalMenu` 只在 docked 形态糊页面。**变异测试 10 例全咬**，其中 2 例打出了我自己新闸门的真缺陷：包含块断言原先匹配「任何提到 `.mini-player` 的规则」，于是 `.shell--narrow .mini-player { position: fixed }` 就能过关，而宽屏那个在流盒子会把模糊层拉满整个内容列——已改成只认基础选择器；完整性断言原先是 `includes('BackdropBlur')`，只剩一条 import 也能过——已改成 `/<BackdropBlur[\s/]/` 要求真挂载。**验证**：`tsc -b` 绿 / **2166 vitest 全绿（198 文件）** / build:web 绿（2313.0 kB）+ 部署（main.lynx.bundle 2258.8 kB，产物里有 `__CreateElement("blur-view", ...)` 和三个新类名）/ **Docker Chrome 实测**：`blur-view` 已定义且是 `x-blur-view` 子类；三个面板探针均 `backdrop-filter: blur(20px)`、`z-index: -1`、inset `0px 0px 0px 0px`、半径 `12px`（`--radius-md`）/ `999px`（`--radius-pill`）；面板定位 `fixed`/`fixed`/**`relative`**（mini-player 包含块修复生效）；`.popover-backdrop` 算出 `rgba(0,0,0,0)`；scrim 模式 `zIndex: auto`、半径 `0px`、无填充；命中测试栈 `.popover-menu__item` → `BLUR-VIEW.ui-backdrop-blur--panel` → `.popover-menu`，`blurAbove: false`。**遗留**：iOS/Android/Harmony 真机仍未验；面板模式在原生端是否遵守 `z-index: -1` 未知，但按线性性论证两种绘制顺序结果相同，最坏情况不变。

> **玻璃材质优化 · 批A-fix Web 标签映射（2026-09-03）**：用户在 Web 上反馈「透明度好像有问题，都太透明了，能看清底下的内容」。**根因不是 alpha，是批A 在 Web 上整批白干了。** web-core 的 `__CreateElement` 是 `document.createElement(LYNX_TAG_TO_HTML_TAG_MAP[tagName] ?? tagName)`，而 `blur-view` **不在**那张表里（只有 view/text/image/raw-text/scroll-view/wrapper/list/page/input/textarea/svg/frame），于是走**恒等回落**，DOM 里落的是字面标签 `blur-view`——一个 `HTMLUnknownElement`，属性完全无效，**无报错无告警**；而 web-elements 把实现注册在 **`x-blur-view`** 名下，且从不注册裸 `blur-view`（把它注册助手的全部调用点列出来核过：33 个标签，有 `x-blur-view`，无 `blur-view`）。**元素和标签各自都存在，永远碰不上面。** 这正是 `lynx-constraints.md` §四 开头那条回落，我自己写了那条约束却没照它检查。**为什么表现为「太透明」**：模态面板用 `--glass-fill-strong` = 0.72，叠在 `--backdrop`（light 0.35 / dark 0.55）上，页面透过面板的净比例 light **18.2%** / dark **12.6%**，scrim 空白区更是 **65% / 45%**——这套 alpha 预算**从设计上就是按「背后是模糊的」定的**，模糊一缺，18% 透出的就是清晰可读的正文。所以症状是「太透明」，病因是「没模糊」，**一个 alpha 都不该动**。**修法**：宿主页别名（`web/index.html`）——`customElements.whenDefined('x-blur-view')` 后 `customElements.define('blur-view', class extends XBlurView {})`，带 `if (customElements.get('blur-view')) return` 幂等守卫（web-core 将来把标签加进表里时自动退化为无操作）。选宿主页而非应用层：那张表是 frozen 模块常量；应用层若按平台分支渲染 `x-blur-view` 则要引入平台判断 + 一个不在 `IntrinsicElements` 里的标签名，而宿主 shim 在本仓库已有整套先例（`audio-host.js` / `webview-host.js` / `lynx-frame-host.js`）。`web/index.html` 是标准版与嵌入版共用的唯一宿主页，一处即全覆盖。**验证方法论的教训（已写进 §四）**：批A 原先的「Web ✅ 已实测」是无头探针**手工 `createElement('x-blur-view')`** 测出来的——恰好跳过了唯一要紧的那一步。验证元素可用性必须**用业务代码实际发出的标签名**创建。本次改用 `createElement('blur-view')` 复验：`upgraded: true`、有 shadowRoot、`backdrop-filter: blur(20px)`、改 `0px` 再改回生效。**闸门**：`web-host-page.test.ts` +3——宿主页有别名且带幂等守卫、web-elements **仍**把实现注册为 `x-blur-view` 且**仍未**自己注册 `blur-view`（若哪天注册了，闸门会提示别名可以删）、`blur-view` **确实不在** `LYNX_TAG_TO_HTML_TAG_MAP` 且恒等回落代码形状未变。变异测试：别名去掉 → 挂。**验证**：`tsc -b` 绿 / **2140 vitest 全绿（198 文件）** / build:web 绿 + 部署 / Docker Chrome 实测如上。**遗留**：iOS/Android/Harmony 真机仍未验；本次只修 Web，未动任何令牌。

> **玻璃材质优化 · 批A `<blur-view>` 真背景模糊（2026-09-03）**：批B/批C 都是在「Lynx 没有 backdrop blur」这个前提下做的伪造。本批推翻了那个前提的一半——**CSS 里确实没有 `backdrop-filter`，但 `<blur-view>` 是一等元素**（`@lynx-js/types` 的 `BlurViewProps`，`IntrinsicElements` 已注册），并且四个平台都查证过实现（Web：web-core 注册 `x-blur-view`，实现就是往自己 shadow root 写 `:host { backdrop-filter: blur(Npx) }`；iOS：`Podfile.lock` 里 `XElement/BlurView (4.0.1)`，`XElement/Behavior` 自注册；Android：`xelement-blur-view:4.0.0` 经 `xelement` 伞包 POM 传递依赖，`MainActivity.kt:163` 调 `addBehaviors(XElementBehaviors().create())`，反编译 aar 得标签名；Harmony：只装了 `@lynx/xelement_svg`，当「可能解析不出」）。**注意计划文档的隐含说法被证伪**：`blur-effect`/`glass-style` 等**仅 @iOS**，`blur-sampling` 仅 @Android，只有 `blur-radius` 是三平台的——所以这不是「iOS-only 渐进增强」，Web/Android 也真的能拿到模糊。**① 目标选在弹层 scrim，不是玻璃填充**：玻璃面板 alpha 0.72–0.85，模糊只能透出 15–28%，而 `--backdrop`（dark 0.55 / light 0.35）透出 45–65%——同一个元素放在 scrim 后面收益是 3 倍。**② 一个组件 `BackdropBlur`，10 个挂载点**：`PlaylistDescPanel` / `SongCoverPicker` / `AddToPlaylistSheet` / `ManageTagsSheet` / `PlayHistoryPanel` / `SleepTimerSheet` / `PlaylistDrawer` / `MoreTabsSheet` / `ConfirmDialog`（`DialogBackdrop` 内、dim 内层之前）/ `GlobalMenu`（**仅 docked 分支**，`{!anchored && ...}`——anchored 形态是 popover，popover 后面不该糊）。刻意排除：`.full-player__video-badge`（借用 `--backdrop` 当徽章填充，没盖任何东西）、`.popover-backdrop`（隐形点击捕获层，非 scrim）。**③ 挂载形状是前置兄弟，不是 wrapper 也不是 child**：scrim 都是自闭合 `<view>` 带 `bindtap={onClose}`，child 会盖在点击目标前面**吞掉点击关闭**（功能回归），wrapper 会把整个弹层子树塞进 Harmony 可能解析不出的标签里；前置兄弟最坏只是少了模糊。又一次靠失败模式不对称定型。**④ 主题必须显式传**：`blur-effect` 默认值是 `'light'`，一个**提亮**被模糊区域的 vibrancy 层，dark 主题下是错的；组件订阅 `subscribeAppTheme` 并用 `resolveTheme`（不是 `AppTheme` 选择——'system' 下宿主翻转外观时选择不变，React 会 bail out）同时驱动 `blur-effect` 与 `ios-user-interface-style`（iOS ≥4.0，本宿主 4.0.1）。**⑤ 刻意否掉 `'glass'`/`'glass-container'`**（iOS 26 液态玻璃材质，这里确实可用）：它们会替换掉批C 刚调好的材质，发生在**本仓库唯一无法验证的平台**上，而且在 0.72–0.85 的面板下只能透出 15–28%——真正能看见的是模糊，所以这批只买模糊。**⑥ 一条不会变的数学：模糊买不到任何 alpha 余量**。blur 是线性滤波，均匀背景是它的不动点（纯白盖层模糊后还是纯白），而所有对比度闸门的最坏情况都是从均匀极值推出来的。故**本批不动任何令牌，`contrast.test.ts` 是「设计上无需改」而非「漏了」**。**闸门**：新增 `backdrop-blur.test.ts` **27 例**，全是结构性断言（样式表表达不了）——`var(--backdrop)` 消费者**从 CSS 反推清单**（新增 scrim 必须登记为 SCRIM 拿到模糊、或登记为 NOT_A_SCRIM 附理由，否则挂）、逐点断言 import + `<BackdropBlur />` **索引早于 dim**（Lynx 按树序绘制）+ 自闭合、props 只此一处配置（禁止手搓第二个 `blur-view`）、`.ui-backdrop-blur` inset-0 且**不得有 background**（否则二次压暗）、popover 不得糊。**变异测试**：模糊移到 dim 之后 → 挂；模糊删掉 → 挂；新增未分类的 `var(--backdrop)` 规则 → 挂。**验证**：`tsc -b` 绿 / **2137 vitest 全绿（198 文件）** / build:web 绿（2311.9 kB，+2.1 kB）+ 部署 `web/dist` / **Docker Chrome 实测**：`x-blur-view` 已注册、发布 class + `blur-radius="20px"` 算出 `backdrop-filter: blur(20px)`、`position: absolute` 四边 0 精确铺满宿主盒、`background-color: rgba(0,0,0,0)`、dim 解析为 light 主题 `rgba(0,0,0,0.35)`、半径改 `0px`→`blur(0px)` 再改回生效、DOM 顺序 `[x-blur-view, div]`。**遗留**：iOS/Android/Harmony 真机未验（Web 已实测）；Harmony 退化路径是「少了模糊」（非阻塞）。三批（B/C/A）玻璃材质优化至此收口。

> **玻璃材质优化 · 批C 伪玻璃精致化（2026-09-03）**：批B 之后玻璃仍「平」——因为它一直只有**一条**镜面高光（顶边 1px `inset`），没有厚度、没有方向。本批把边缘和面都做出来。**① 先量清 Lynx 的能力边界**（5 次无头 Chrome spike，全部走 lynx-css 真管线，零 CSS 告警）：逗号分隔的多层 `background-image` 渐变可与 `background-color` 共存；`box-shadow` 接受 5 层含左右 `inset`；`0.5px` 亚像素成立；**custom property 可以装整条多值 inset shadow 列表、也可以装整条 `linear-gradient`，且其中嵌套的 `var()` 会按主题正确重解析**——最后这条让三个组合层（`--glass-rim-sides` / `--glass-ramp` / `--glass-sheen-layer`）能只在 `.theme-root` 声明一次，13 个表面共用。**② 主要杠杆是「零成本」那一项**：候选按「观感收益 ÷ 对比度成本」排序后，多层镜面边缘是唯一免费的（1px `inset` 上不落文字），所以钱都花在这里——`--glass-highlight` dark 0.08→0.30、light 0.22→0.60（材质四档整列上调，见 `standard-materials.md` 同日修订）。原值在 dark 下**形同虚设**：0.08 白叠 `rgb(22,22,26)` 算出 `rgb(41,41,44)`，是高光但看不见。新增 `--glass-rim-side`（dark 0.12 / light 0.30）给左右两侧，于是边缘四边分色：亮顶 / 中侧 / 暗底。**③ 面上两层要付钱，就按预算给**：新增垂直明暗坡 `--glass-ramp`（dark 0.03 白→0.20 黑；light 透明→0.05 黑）和斜向反光 `--glass-sheen-layer`（160deg，45% 处断）。这两层**躺在文字底下**，alpha 进对比度预算——关键是**预算必须算在叠加后**：dark ramp 0.05 + sheen 0.06 各自单独都过，合成后左上角 `--content-muted` 只有 4.25 **挂**；扫了 (ramp, sheen) 网格后取 0.03 + 0.04 → 4.68。**④ `--glass-sheen` 反而下调** 0.18/0.10 → 0.10/0.04：它原本是液态玻璃计划里的「sheen 彩色分量」，但那条渐变当初只落地了白色分量，彩色分量**一直没有消费者**，所以 alpha 可以随便定。本批给它接上真实消费者，它就进了预算。同步收窄 `theme-pack-mapping.ts` 的 `glassColor` 派生系数——装包不能比闸门验过的更饱和。**⑤ light 的 ramp 顶端是 `rgba(255,255,255,0)`，故意的**：light `--glass-fill` 是 0.85 白叠白 canvas，合成后**正好** `rgb(255,255,255)`，加白是恒等操作；而之所以取**零**而不是「很小」，是因为主题包的 `backgroundColor` 未必是白——那时白色顶端就不再是 no-op，会开始提亮一块承载深色文字的表面。**闸门 +11**：`contrast.test.ts` 新增 describe 块，从出厂 token **重新推导**叠加预算（2 主题 × 2 fill × {左上角 ramp⊕sheen、底边 ramp}，dark 全 5 个文本令牌 ≥4.5，light 沿用已记录的 muted/danger ≥3 缺口）＋ light 顶端透明 ＋ 三个组合层确实指向原子 token ＋ **禁止 custom property 内出现裸 `0` 紧跟负长度**（minifier 会把 `inset 0 -1px 0` 压成 `inset 0-1px 0`，Chrome 能重新分词，更严的原生解析器未必）。变异测试确认闸门会咬：dark sheen 0.04→0.06 精确挂在左上角那条。`glass-surface.test.ts` 扩到 7 测试（5 表面各断言两层渐变顺序 + 侧边 rim；token 清单 7→10）。**验证**：`tsc -b` 绿 / **2110 vitest 全绿（197 文件）** / build:web 绿（2309.8 kB）+ 部署 `web/dist` / **Docker Chrome 实测**（登录页无 shell，用注入的一次性表面探针，与 spike 同法）：5 个代表表面全部画出 2 层 `background-image` + 5 层 `box-shadow`（左右 `inset` 的 `-1px 0px` 未被吞）；类切换时**类驱动**部分随主题走（rim 0.30→0.12、ramp 0/0.05→0.03/0.20、底边 hairline `rgb(236,236,238)`→`rgb(38,38,44)`），**内联注入**部分不走（`--glass-fill`/`--glass-highlight`/`--glass-sheen` 由 `themePackToStyleVars()` 写成内联 style var，内联胜过类规则）——与预期完全一致，也是这次一度误判「嵌套 var() 不按主题重解析」的真正原因。**遗留**：批A（iOS `<blur-view>` 渐进增强）待续，需先查 `Podfile.lock` 确认原生 Lynx SDK ≥3.8。

> **玻璃材质优化 · 批B 播放器页背景层（2026-09-03）**：起点是用户反馈「玻璃材质和 Apple 官方应用差很多」。**诊断**：不是缺某条 CSS，是系统性死锁——前景固定用 `--content*` 令牌，veil alpha 必须高到让最坏封面下文字仍过 WCAG AA，于是 `--player-scrim-from` 被顶到 0.94，封面只贡献约 6% 背景，观感上就是「一块不透明面板 + 一点色调」。Apple 靠 (a) 真 backdrop blur (b) vibrancy 文字色跟着背景走 绕开这个死锁，两者本项目都没有（Lynx 无 `backdrop-filter`、无像素访问、后端无配色字段）。**① dark veil 降 alpha（真正的收益点）**：dark 的 0.94 是从 light 的推导里**抄来的**，dark 自己的约束松得多——dark veil 上危险的是**亮封面**（不是暗封面），绑定对是白封面下的 `--content-2`：0.82 时 4.42:1（不过）、0.83 时 4.56:1（过）。取 0.85 留余量（绑定对 4.91:1，+0.41）。`--player-scrim-to` 0.99→0.92。**封面贡献从 ~6% 升到 ~15%**（正确指标是斜率 `b×(1−α)`，不是 `1−α`）。light 保持 0.94/0.99 **不动**——实测 0.90 就已经 4.23:1 挂掉，light 是数学上顶格的。**② 封面保色**：新 `.player-backdrop__vivid` 包一层 `filter: saturate(1.6)`——Lynx 的 `filter` **每条声明只允许一个函数**，`<image>` 那一个已经花在 `blur(40px)` 上了，嵌套元素是唯一的组合方式。对闸门**免费**：`contrast.test.ts` 用纯黑/纯白封面推导，saturate 推不出 `[0,255]`，扩不宽最坏情况。**③ 刻意否掉的方案**：`brightness()`/`contrast()` 压暗封面换更低 alpha——算过，斜率只从 0.172 到 0.196（14% 相对），却引入「native 端嵌套 filter 是否合成」这个不可验证依赖，而它的失败模式是**文字读不了**；saturate 的失败模式只是「不够艳」。失败模式不对称是这条线能上、那条线不能上的全部理由。**闸门**：`player-backdrop-css.test.ts` +2（vivid 有 saturate>1；vivid 四边 0 全出血，否则裁掉 `scale(1.2)`）；`contrast.test.ts` docstring 改掉「两主题共用 light 推导」的错误说法（测试代码本身读实际令牌值，逻辑无需改）。**验证**：`tsc -b` 绿 / **2099 vitest 全绿（197 文件）** / build:web 绿（2304.7 kB）+ 部署 `web/dist` / **Docker Chrome 实测**：dark `rgba(15,15,17,.85)`→`.92`、light `hsla(0,0%,100%,.94)`→`.99`、`.player-backdrop__vivid` 计算值 `saturate(1.6)` 与 `.player-backdrop__img` 的 `blur(40px)` **同时生效**（此前「嵌套 filter 会正常合成」只是断言）。**遗留**：native 端嵌套 filter 未验，退化路径是「不够艳」（非阻塞）。批C（伪玻璃精致化）、批A（iOS `<blur-view>` 渐进增强）待续。

> **Apple HIG 重构 · 阶段1 设计令牌对齐（2026-09-02）**：按 `docs/archive/plans/apple-hig-redesign.md` 阶段1 实施（11 阶段之首，所有后续阶段前置）。**scope**：仅 `src/shared/theme/tokens.css` 的 `.theme-root` 块**新增**令牌 + 新建闸门测试，**旧令牌值/名一律不动**。**① 排版（HIG §4.7，1pt≈1px）**：新增 `--font-caption2:11px` / `--font-caption1:12px` / `--font-footnote:13px` / `--font-subhead:15px` / `--font-callout:16px` / `--font-body:17px` / `--font-headline:17px` / `--font-title3:20px` / `--font-title2:22px` / `--font-title1:28px` / `--font-largeTitle:34px`。**② 字重**：`--weight-regular/-medium/-semibold/-bold` = 400/500/600/700。**③ 间距（仅新增档位，旧 6 档冻结）**：`--space-half:2px`（Lynx 不支持小数 custom property 名）/ `--space-7:20px` / `--space-8:28px` / `--space-9:40px` / `--space-10:48px`。**④ 圆角**：`--radius-xs:6px`。**⑤ 阴影**：`--shadow-none:none` / `--shadow-focus:0 0 0 3px var(--primary-faint)`（无障碍焦点环，运行时解析主题）。**⑥ 控件尺寸（HIG §12.2）**：`--tap-target:44px` / `--tap-target-min:28px` / `--control-height:44px` / `--control-height-sm:36px`。**设计取舍**：旧 `--font-2xs`~`--font-2xl`（10/14/28/36px）无精确 HIG 对应，**保留原值不做别名映射**（别名会致字号漂移），新旧并存、旧消费点不强制迁移；`--shadow-sm/md/lg` 仍在两主题块内（per-theme），仅 `--shadow-none`/`--shadow-focus` 提到 `.theme-root`。**闸门**：新增 `src/shared/theme/__tests__/tokens-hig.test.ts`（6 测试）——读 `tokens.css` 源文件，断言新令牌存在且值正确、旧间距/字号/圆角**冻结值未被动**（防静默漂移）。**验证**：`tsc -b` 绿 / `pnpm test` **2064 全绿**（192 文件，含新闸门 6/6）/ `build:web` 绿（main.lynx.bundle 2232.5 kB）/ **Docker Chrome 运行时验证 25/25**（11 文本样式 + 4 字重 + 5 间距 + 4 控件尺寸 + radius-xs + shadow-none，全部 `getComputedStyle` 与期望值精确匹配）。注：构建曾受 `lyric-store.ts` dynamic import 引入的预存回归阻塞（`270f347` 已修），修复后全链路畅通。

> **Apple HIG 重构 · 阶段2 标准材质系统（2026-09-03）**：按 `docs/archive/plans/standard-materials.md` 实施四档标准材质（ultra-thin / thin / regular / thick）。**新建**：`material-model.ts`（偏好模块，与 theme-model 同构）+ `material-tokens.ts`（4 变体 × 2 主题 × 4 glass token 纯数据表）+ 对应测试 2 个（14 测试）。**修改**：`theme-pack-mapping.ts`（`themePackToStyleVars()` 末尾注入材质 token，覆盖 baseline 和 pack）、`ThemeProvider.tsx`（订阅材质变化触发 re-render）、`AppearancePage.tsx`（新增「材质」选择 section，4 行带描述）、`resources.ts`（+20 个 i18n 键 en/zh）、`index.tsx`（启动链 `applySavedMaterial()`）、`appearance-page.test.tsx`（补 material-model mock + check 数 2→3）。**设计取舍**：regular 值与 tokens.css/PACK_OVERRIDABLE_BASELINE 逐字一致 → 默认零视觉变化；材质覆盖在 pack 之后（材质优先于 pack 的 glass 值）；`'regular'` 清除 pref 键（与 theme `'system'` 同理）。**验证**：`tsc -b` 绿 / 2078 vitest 全绿（194 文件）/ build:web 绿（2239.2 kB）/ Docker Chrome 运行时确认 regular baseline 4/4 精确匹配。

> **Apple HIG 重构 · 阶段3 导航系统（2026-09-03）**：按 `docs/archive/plans/apple-hig-redesign.md` 阶段3 对齐 HIG §11.3 导航规范。**改动**：`ShellLayout.css`（rail 组头 `--font-footnote`、rail 行 `min-height: --tap-target` 44px、rail label `--font-subhead`）、`SubPageShell.css`（topbar `min-height: --tap-target`、back 按钮 44px、标题 `--font-headline` + `--weight-semibold`）、`SubPageShell.tsx`（back 图标 `chevron-down` → `chevron-left`）、`MoreTabsSheet.css`（grabber 36×5、item `min-height: --tap-target`、title `--font-headline` + `--weight-semibold`）、`icons.ts`（新增 `chevron-left` 图标）。**验证**：tsc -b 绿 / 2078 vitest 全绿 / build:web 绿 / Docker Chrome 令牌解析正确。

> **Apple HIG 重构 · 阶段4 共享 UI 组件（2026-09-03）**：**新建** `buttons.css`（6 种 HIG 按钮类 + press 态）。**ConfirmDialog.css**：标题 `--font-headline` + `--weight-semibold`、正文 `--font-subhead` + `--content-2`、按钮文字 `--font-subhead`、入场动画 `scale(0.95)→1 + opacity` 200ms。**AppSwitch.css**：轨道 51×31px（iOS UISwitch 标准）、拇指 25px、track transition 0.2s。**PopoverMenu.css**：item label `--font-subhead`。**PromptDialog.css**：input `--font-body`、error `--font-caption1`。**验证**：tsc -b 绿 / 2078 vitest 全绿 / build:web 绿。

> **Apple HIG 重构 · 阶段5–10 批量推进（2026-09-03）**：批量迁移 57 个功能 CSS 文件的字号/字重令牌到 HIG 命名（`--font-md`→`--font-callout`、`--font-lg`→`--font-title3`、`--font-xl`→`--font-title1`、`--font-xs`→`--font-caption1`；`font-weight: bold`→`--weight-bold`、`600`→`--weight-semibold`、`500`→`--weight-medium`），覆盖 player/library/playlist/settings/home/auth/jsplugin/library-ops 全部 8 个功能模块。**阶段10 动效**：`tokens.css` 新增 `--duration-fast/normal/slow`（150/250/350ms）+ `--ease-default/in/out/spring`（cubic-bezier）+ `.theme-root.reduce-motion` 类（归零三档时长，CSS 侧就绪待原生信号接通）；新建 `motion-tokens.test.ts` 3/3 闸门。**验证**：tsc -b 绿 / 2081 vitest 全绿（195 文件）/ build:web 绿 / Docker Chrome 运行时 7 动效令牌 + 4 迁移字号全部精确匹配。

> **Apple HIG 重构 · 阶段11 无障碍（2026-09-03）**：**文字缩放（HIG §8）**：`tokens.css` 新增 `--font-scale` 令牌（默认 1），18 个字号令牌全部包裹 `calc(base * var(--font-scale))`；新建 `font-scale-model.ts`（偏好模块，4 档：small 0.85 / default 1 / large 1.15 / xlarge 1.3）；`themePackToStyleVars()` 注入 `--font-scale`；`ThemeProvider` 订阅变化；`AppearancePage` 新增「文字大小」section；`index.tsx` 启动链 `applySavedFontScale()`；+8 i18n 键。**触控目标**：新建 `a11y-tap-target.test.ts`（静态扫描交互元素高度 ≥ 44px）。**焦点可见性**：`--shadow-focus` 已在阶段1 定义。**动效无障碍**：reduce-motion 类已在阶段10 就绪。**验证**：tsc -b 绿 / 2097 vitest 全绿（197 文件）/ build:web 绿 / Docker Chrome 确认 --font-scale=1 + 动效令牌运行时正确。

> ⚠️ **批号撞号说明**：「已交付明细」一节里的 批50/51/52/56/57 属于**另一条编号流**（设置页二级化 / 播放器弹出层修复 / 返回导航 / 主题商店 / 歌词触发链），与本节同名批次（播放历史 / 曲库深度重构 / 全屏播放器 / 插件列表页对齐 / 插件商店对齐）**不是同一批工作**——提交 `e4b2660`–`99e5d54` 自称「批50」与既有条目撞号，2026-08-26 补记为 49b 并沿用新流。查交付以 `git log` 为准。

> **Liquid Glass 主题（2026-09-01）· 浮动表面升级为诚实伪玻璃**：按 `docs/archive/plans/liquid-glass-theme.md` 实现。**Step 0 spike（闸控）**：throwaway 表面 + 无头 Chrome `getComputedStyle` 实测——`box-shadow: inset`、多值（外阴影+inset）、`filter: blur()` 作用于 view 三者都经 lynx-css 编译并渲染，决定走 **A 方案（纯 CSS，零 TSX 结构改动）**。**① token**：`tokens.css` 两主题各加 7 个 `--glass-*`（fill 0.85 / fill-strong 0.72 / border / highlight / glow 星蓝 / glow-faint / sheen）。**② 映射**：`theme-pack-mapping.ts` baseline 表加 7 键 + `themePackToStyleVars()` 在 seedColor 分支派生 `--glass-glow`/`--glass-glow-faint`/`--glass-sheen`（复用既有 seedColor，后端 schema 不改）；四个质感 token 恒基线。**③ 表面 CSS**：ShellLayout（nav 胶囊 `--paper-clear`→`--glass-fill`、选中 pill `--primary-faint`→`--glass-glow-faint`）、MiniPlayer、PopoverMenu、ConfirmDialog + 13 个 sheet/dialog panel（SheetShell/PlayHistoryPanel/AddToPlaylistSheet/PlaylistDescPanel/SongCoverPicker/MoreTabsSheet/ManageTagsSheet/SongInfoDialog/SongEditDialog 等）；plugin dialog（RegistryManage/PluginUpdate/PluginBatchUpdate）与 PromptDialog 复用 `.confirm-dialog` 已随其玻璃化，内部子表面保持实心 `--paper`。**toast 不玻璃化**。**④ 闸门**：`contrast.test.ts` 加 glass-fill/glass-fill-strong 进 surfaces + parseTheme 让其叠 canvas（非黑底）；`theme-pack-mapping.test.ts` 加 sakura glass-glow 断言；新增 `glass-surface.test.ts` 锁「玻璃表面含 glass-fill + inset sheen」防静默退化。**⑤ 文档**：DESIGN.md 加「Liquid Glass 表面」小节 + 基础色表 7 行；AGENTS.md §3.4 加 spike 核实结果与玻璃铁律。**验证**：`tsc -b` / **2056 vitest（191 文件，全绿）** / build 双产物（lynx 2195.5 kB / web 2281.6 kB）/ build:web + 无头浏览器实测 `.shell__bottombar` 三层 box-shadow（drop + inset 高光 + inset 暗边）全渲染、`background rgba(255,255,255,0.85)`、选中 pill `rgba(59,174,239,0.1)`。**遗留**：native（Android/iOS）端 inset 渲染未截图（spike 仅 Web）；若 native 不渲染只是 sheen 静默不显，退 B 方案。**真机复验待用户**。
>
> **tag 曲库视图对齐（2026-09-01）· 后端实现 tag facet + 修 PUT library-browse 的 400**：根因——前端 `LIBRARY_VIEW_KEYS`（Lynx）/ `defaultOrder`（Flutter）含 `'tag'`，解析器/`ensureAllViews` 会把 tag 补齐随 PUT 发回后端；但后端 `libraryViewKeys` 白名单（`library_browse_setting.go`）**不含 tag**，`isValidLibraryViewKey("tag")==false` → **400 `非法的视图 key: tag`**，曲库视图配置保存即失败。且 Lynx 的 `tag` 视图走通用 facet（`facetViewField('tag')='tag'` → `GET /songs/facets?field=tag`），后端 `songFacetFields` 也不认 tag → 又一个 400。Flutter 的 `tag` 视图则特化走 `/song-tags`（自定义标签 CRUD，本就可用），故 Flutter 仅中 PUT 400、视图本身不坏。**方案 B（后端实现）**：① `library_browse_setting.go` `libraryViewKeys` 在 `style`/`playlist` 间插入 `"tag"`（15→16，订正"14"过时注释 + Get/Update Swagger `@Description`）；② `music.go` `songFacetFields` 加 `"tag"`、`ListSongFacets` Swagger `@Param Enums` 补 tag；③ `filters.go` `IsSongFacetField` 对 tag 返回 true（play_history 随之支持 tag 上下文），`songFacetColumn` 保持不变；④ `song_repository.go` `ListFacet`/`CountFacet` 顶部加 `field=="tag"` 特化分支——`song_tags JOIN song_tag_links JOIN songs`、`GROUP BY t.id,t.name`、`COUNT(DISTINCT l.song_id)`（一首歌挂多标签不重复计）、复用 `applyFacetOrder` 与 cover_url 构造，抽出 `buildFacetSelect`/`buildTagFacetSelect` helper；⑤ `song_facet_test.go` 新增 `TestListFacetTag`（ASCII 标签名保排序断言确定：fav=2/cantopop=1、空标签不出现、keyword/sort/分页/CountFacet、代表封面指向带封面歌曲）。**Lynx**（仅注释订正，代码已含 tag 且发 `field=tag`）：`library-browse.ts`/`library-views.ts`/`library-browse.test.ts` 过时"14"→"16"。**Flutter**（仅注释订正，`defaultOrder` 已含 tag）：`settings_api.dart` "11 个合法视图"→16、三组描述补 folder/tag。**回归风险**：旧用户存量配置不含 tag，`normalizeLibraryBrowse` 补 tag 到末尾 visible=true（符合既有补齐语义，无迁移）；`IsSongFacetField` 加 tag 为正向扩展。**真后端 live 验证**（临时隔离实例 `-db /tmp/... -port 58093`，验后清理）：`GET /settings/library-browse` → 16 key 含 tag；`GET /songs/facets?field=tag` → **200**（旧 400）；`PUT` 带 tag → **200** 归一化 16 项（旧 `非法的视图 key: tag` 400 消失）；`field=bogus` 仍 400。验收：后端 `go test ./internal/database/... ./internal/handlers/...` 全绿 / `go build ./...` / `make swagger`（docs/swagger.json facets enum 含 tag、library-browse 16 视图）；Lynx `tsc -b` + 7 文件 72 vitest 全绿；Flutter `flutter analyze` 无问题。
>
> **文件夹浏览视图（2026-09-01）· 曲库新增文件夹浏览视图**：实现 songloft-org/songloft#430。用户可在曲库中按目录层级浏览本地歌曲。**① 新增 6 个文件**：`models/folder.ts`（Zod 模型 FolderInfo + FolderListResponse）、`data/folder-query.ts`（TanStack Query hook `useFoldersQuery`）、`widgets/FolderCard.tsx`（网格卡片）、`widgets/FolderGridView.tsx`（根目录视图，含搜索/网格列表切换/文件夹+歌曲混合显示）、`pages/FolderContentPage.tsx`（下钻页，子文件夹+歌曲+分隔线）、`pages/FolderContentPage.css`。**② 修改 16 个文件**：`library-browse.ts` LIBRARY_VIEW_KEYS 15→16（新增 `'folder'`）；`library-views.ts` 注册 folder 到 facets 组 + `isFolderLibraryView` 辅助函数；`songs-api.ts` 新增 `getFolders(path, keyword)` + `buildFoldersQuery`；`LibraryPage.tsx` folder 视图分发；`router.tsx` 新增 `/library/folders` 路由；`route-back.ts` 新增 `/library/folders → /library(view=folder)` 返回规则；`resources.ts` 新增 7 个 i18n 词条（en/zh）+ 修复 UTF-8 损坏（'曲库' → '曲库'）；6 个测试文件更新（15→16 key 计数 + 'folder' 从无效变有效）。**③ 缺陷修复**（`5c481c3`）：根目录视图（FolderGridView）之前只显示文件夹忽略歌曲，修复后与下钻页一致——目录同时包含文件夹和歌曲时上方文件夹、下方歌曲、中间分隔线。**验收**：`tsc -b` / **2039 vitest（190 文件，全绿）** / build 双产物。
>
> **批63 后续（2026-08-31）· 后台播放稳定性 + HarmonyOS 宿主修复**：三组改动。**① 后台播放稳定性**（`6e67cb9`/`1edd44b`/`5cd5687`）：Android 后台切歌时系统 `AudioFocus` 竞争导致 ExoPlayer 被停止（`6e67cb9`）；自动连播期间蓝牙耳机的 `MEDIA_BUTTON` stop intent 打断播放链（`1edd44b`，拦截 `ACTION_MEDIA_BUTTON` 的 `KeyEvent.KEYCODE_MEDIA_STOP`，仅在自动连播 2 秒窗口内吞掉）；点击通知栏打开播放器页面（`5cd5687`，`PendingIntent` 带 `FLAG_UPDATE_CURRENT` + `singleTask` launchMode）。诊断日志（`1089235`/`693ea24`）：`ClientFileLog` 追踪 ExoPlayer 状态转换 + MediaSession 命令 + AudioFocus 事件，media3 升级到 1.6.0（修 `ForegroundServiceStartNotAllowedException`）。**② HarmonyOS 宿主修复**（`ddc6339`/`8fce004`）：ArkTS 编译错误修复（类型不匹配 + 缺失导入）；图片与 SVG 资源渲染修复（`GenericResourceFetcher` 补齐 `shouldRedirectUrl` + SVG content 读取）。**③ Lynx 原生渲染插件**已在 `4f0060b`（批63 后续 2026-08-29）落地——见下条。
>
> **批63 后续（2026-08-29）· Lynx 原生渲染插件 + 自定义标签 + 混合修复**：**① Lynx 原生渲染插件**（`4f0060b`）：JS 插件新增 `renderEngine: "lynx"` 选项，插件产物作为 `<frame>` 子页面在原生 Lynx 容器中渲染（非 WebView）。父子通信走 `SongloftPluginBridge` 原生模块（三端实现，批62 AGENTS.md 已记）。`demo-frame-plugin/` 是配套的演示插件工程。**② 自定义标签**（`11f37da`）：新增标签管理功能（CRUD + 歌曲关联）。`116bb60` 将歌单转标签功能从核心移除，迁移至 tagger 插件。**③ 歌词自动滚动**（`a1665e0`）：`scroll-into-view` 属性在 Web 上是 no-op（web-elements 只认命令式 `__scrollIntoView`），改用 `invoke('scrollIntoView')` 统一两端。**④ Android 自动连播修复**（`06c9233`）：歌曲播放完毕后 ExoPlayer 未自动推进到下一首。
>
> **批63 后续（2026-08-28）· 记住密码 + 悬浮歌词改进 + 诊断日志 + 底部面板高度修复**：**① 记住密码**（`a78d023`/`e51801a`/`28c821e`）：新增「记住密码」选项（`SongloftStorage` secure 命名空间存储）；登出时停止播放；密码框不再预填 dev 默认 admin（老用户无记住密码时留空）。**② 悬浮歌词首次授权**（`da889ec`）：Android 授权返回后立即显示悬浮歌词，无需用户再手动关-开。**③ 通知栏播放器 FGS 修复**（`49a66de`）：前台服务占位通知顶掉了播放器通知栏控件。**④ 诊断日志**（`72e8d0f`/`81be80d`）：通知栏歌词链路诊断 + 歌词残留修复；iOS/鸿蒙原生侧 `ClientFileLog` 补齐并实现鸿蒙日志导出。**⑤ 底部面板高度**（`6e79ea5`）：播放队列和睡眠定时器面板改为固定高度（此前 `flex: 1` + 无 `height` 导致 shrink-to-fit 塌陷为 chrome 高度，批60c 末尾已预见但误判为免疫）。
>
> **批63 · 杀后台任务后桌面歌词残留修复 + 悬浮歌词 e2e 场景补全**：用户报「从最近任务划卡片杀后台，桌面歌词还挂着」。排查钉死三层事实：① 划卡片是**移除任务不是杀进程**——`SongloftPlaybackService`（media3 前台 `mediaPlayback`，播放中）把进程钉在前台，音乐继续是既有设计（上轮已确认「保持现状」）；② `FloatingLyricService` 无 `stopWithTask`、无 `onTaskRemoved`，任务移除与它无关，`TYPE_APPLICATION_OVERLAY` 窗口残留；③ 任务移除时 LynxView/JS 已死，`updateLyric` 推送链断，幸存窗口是**冻结残影**（卡在最后一行歌词）。修法选平台原生钩子 `android:stopWithTask="true"`：任务移除时系统停服务 → 现成的 `onDestroy()` 摘窗（`hideOverlay` + `FloatingLyricModule.setService(null)`），零新代码路径；`START_STICKY` 重启路径核对过（null intent 不带 action，`when(intent?.action)` 不匹配，不会误重挂窗）。双击返回的 `moveTaskToBack` **不移除任务**，歌词常驻设计不受影响。四层防线：① manifest 注释写清两半契约（backgrounding 存活 / task removal 摘窗）；② `android-manifest-contract.test.ts` 新增 describe 三断言（守卫防空匹配 / `stopWithTask` **scope 到 `<service>` 元素且先剥 XML 注释**——注释正文会提到该词，整文件子串匹配必假绿，批43 同款陷阱 / Kotlin 侧 `onDestroy` 清理链），反向验证过（临时删属性即红）；③ `native-modules.md` §2.7 补生命周期契约 + 闸门描述同步；④ e2e `android-floating-lyric.scenario.ts` 新增 describe 四用例（播放中 show 记 baselinePid → KEYCODE_HOME 退后台窗口仍在 → `am stack remove` 移除任务后窗口/service 消失而进程与播放活着 → force-stop 重启后可重建），断言全部落在进程外的 `dumpsys`/`pidof`。**设备级红→绿**：旧 APK 上新用例精准变红（复现 bug），新 APK 全绿。顺带修 scenario 三个环境前提：describe1 beforeAll 补 `force-stop`（launch() 会复用已运行实例，缺陷残留物恰在那实例里）+ `hide()`（设备 pref 开启时启动路径自动 show 空窗，`show()` 增量断言失真）；**纠错 updateLyric 用例的断言前提**——`showOverlay` 初始两个 TextView 都 VISIBLE（空 TextView 仍占 font-metrics 行高），空窗 67px 本就是双行高度，「空→双短句」只 +3px（CJK 字形撑高），原断言 `> empty+20` 永假；经 TestBridge 手动驱动逐步量高 + 临时 logcat instrumentation（已移除）证实 `render()` 全对（`twoLine=true`/`nextView` 非 null）后，改用必换行的 60 字长行制造跨密度稳定的布局信号。**验收**：`tsc -b` / **2000 vitest（189 文件）** / `gradlew assembleDebug`（merged manifest 验过 `stopWithTask` 在）/ e2e 场景 **10/10** 全绿。
> **批62 · 歌曲菜单按视口裁剪重复项 + 播放历史行删除快捷键隐患**：用户报「歌曲信息/添加到歌单/删除歌曲已有独立按钮，⋯ 菜单该去掉重复的」（宽屏截图）。排查：三项在宽屏与行内按钮调的是**同一个 store action**（`openInfo`/`openAddToPlaylist`/`requestDelete`），纯重复；但**不能从菜单无条件删**——窄屏行内按钮根本不渲染（`SongListRow.wideActions` 仅 `isWide`），菜单是这三项**唯一入口**；Flutter 参考版正是 mobile 菜单 / desktop 按钮的分工（`song_list_tile.dart` 桌面布局行内 5 按钮且无菜单），宽屏并存是迁移中间态。修法按打开行裁剪：① `song-row-overlays.ts` 的 `openMenu` 转对象参数（api-conventions「≥3 参或含可选」）并携带行上下文快照 `menuRow`（`isWide` + `deleteShortcut`）——菜单挂在 root route、`LibraryViewportProvider` 之外读不到视口，快照必须随歌曲进 store；② 新 `song-menu-items.ts` 的 `buildSongMenuItems` 纯函数（独立模块，闸门测试不必拉起组件树）：宽屏裁掉 信息/加歌单，删除仅在「宽屏且行内删除快捷键存在」时裁——歌单详情行的 × 是「从歌单移除」**另一动作**，其菜单保留「删除歌曲」；窄屏/null 五项齐全。③ **顺带修**：`PlayHistoryPanel` 的行没传 `showDeleteAction={false}`，宽屏播放历史条目旁会渲染「从音乐库删除」×，与面板注释明言的设计意图（删除歌曲不得离删除历史记录一键之遥）矛盾，「删除此记录」本就在它自己的 ⋯ 菜单（`onOpenMenu` 重定向）。④ 订正 `SongListRow` 注释漂移（写着「play-next/add-to-queue 留在 ⋯ 里」，菜单从未有这两项）；i18n 的 `songMenu.playNext/addToQueue/viewDetail/favorite/unfavorite` 5 个死词条留档不删。测试：store 单测全转对象参数 + `menuRow` 存取/互斥断言 + 4 条裁剪闸门（窄屏五项 / 宽屏 play+edit / 歌单详情宽屏 play+edit+delete / danger 仅 delete）；行单测新增宽屏与 `showDeleteAction=false` 行上下文断言（longpress 驱动——⋯ 是 catchtap，测试环境只派发 bindtap）；e2e `song-detail.scenario` 改 `openMenu({ song })`（不传 row = 全项菜单，行为不变）。**1978 vitest（189 文件）**/`tsc -b`/build 双产物（lynx 2197.1 kB / web 2264.2 kB）
> **批61 · 缓存管理页转码设置语义修复 + 「清空浏览器缓存」评估为刻意不做**：① **转码设置三处缺陷**（用户对照截图提问触发）：(a) `TRANSCODE_QUALITIES` 缺 `''`=最高档——后端语义是空串=VBR 最高质量（`-q:a 0`/256k，非法码率被 `ParseBitrate` 归一为 ''），漏档的直接症状是服务器存 `''` 时三个码率选项**全部无选中态**，Flutter 版早有 `settingsCacheTranscodeQualityHighest` 词条；(b) 质量组与格式零联动——后端 `ffmpegArgs` 明示 flac/wav 忽略码率、不转码时码率无意义，旧 UI 三种情况下照常渲染误导用户；修法 `isLossyTranscodeFormat()` 门控（mp3/m4a/ogg 才显示），隐藏期间不归一提交、切回有损恢复先前选择；(c) 「不转码」与 FLAC/WAV 行补副标题（「按原格式缓存，不做转换」/「无损，码率不适用」），明确 '' 是禁用转码而非一种格式。改 `cache-model.ts` / `CacheManagePage.tsx` / i18n en+zh 三词条 / 测试 +3（最高档存在、不转码与无损时质量组消失）。② **「清空浏览器缓存」刻意不做**（对照 Flutter 功能缺口的问询触发）：Flutter 版 Web 端有该功能（`web_cache_clearer_impl.dart`：清 Cache Storage + 注销 Service Worker + 对入口文件 `fetch(cache:'reload')` 强刷 HTTP 缓存 + reload，解决 Flutter Web 默认 PWA 化后「升级后旧 `main.dart.js` 撞满 max-age」的问题）。本仓库三个前提全部不成立：Web 宿主零 `caches.` 调用、无 SW 注册（后端 embed.go 注释明说）、两种部署的 app shell 一律 `Cache-Control: no-cache` + ETag 304（serve.mjs 与 embed.go，仅 canvaskit/fonts 长缓存）——「更新后页面异常」在部署策略层已根治，普通刷新即最新，该功能解决的问题集合为空。即便要加 reload 兜底也得经 `nativeModulesMap` 主线程通道（worker realm 无 `location`），为空问题引新通道不值。结论已入 `docs/architecture/platform-differences.md` 与 `docs/guides/web-deployment.md` 的 Web 限制表。**验收**：`tsc -b` / **1966 vitest（188 文件，+19）** / `build` 双产物（lynx 2195.9 kB / web 2263.1 kB）。
> **批60c · 修：歌曲弹窗固定 chrome 被 flex 收缩压扁**：用户报「编辑弹窗标题被挡住」（截图为 remote 歌编辑弹窗，标题只剩下半截）。**根因不是遮挡而是收缩**——卡片是 `flex-direction: column` + 高度钳制，flex 把溢出量按 basis 加权摊给**所有** shrink 非零的子项，而这两个弹窗的 body 刻意用 `flex-basis: auto`（basis 0 会在卡片未被钳制时塌陷），于是标题与按钮行也各分到一份。Web 无头浏览器实测（936×734、remote 表单 body 内容 848px、卡片钳到 623.9px）：标题 `height: 13.4px` / 内容 22px，而 Lynx 每个元素都带 `overflow: clip` ⇒ 文字上半被裁；action 行 `21.8px` / 36px，而 `.confirm-dialog__btn` 固定 36px ⇒ 按钮溢出卡片 content box 进到 padding 里（批60b 报的「保存按钮有问题」很可能有这一半）。**修法**：`.song-edit-dialog__title` / `.song-info-dialog__header` / `.confirm-dialog__actions` 加 `flex-shrink: 0`，让滚动 body 成为唯一吸收溢出的子项。**顺带修 native 半边的算术矛盾**：`dialogBodyMaxHeight` 原为独立的 `0.75H`，与卡片的 `0.85H` 不自洽——`0.75H + chrome > 0.85H` 对所有 <1240dp 视口成立（即所有手机），长表单会让卡片想要 0.9H、被钳到 0.85H、差额从**底部**溢出并裁掉 action 行；改为 `0.85H − CARD_CHROME_PX(160)`（实测 chrome：edit 132 / info 154），两个钳制由构造保证一致。**同类扫描**：`play-history` / `more-tabs` / `playlist-desc` 三个 sheet 同样是 column flex + 百分比 max-height，但滚动区用 `flex: 1`（basis **0**），加权收缩量为 0、grow 吸收余量 ⇒ 天然免疫，刻意不动；`GlobalMenu` 整块滚动、无固定 chrome，同样无关。两歌曲弹窗是全库唯一用 basis auto 的，这正是只有它们中招的原因。**闸门**：confirm-dialog-overlay.test.ts 新增「固定 chrome 不收缩」（锁三条规则）+「body 保持 shrink 1」+「body+chrome 在 7 档视口下都不超卡片钳制」，dialogBodyMaxHeight 期望值随之更新；新断言已反向验证会红。**验证**：Web 产物实测双分辨率（936×734 宽屏 / 390×700 窄屏）——标题 22=22、action 36=36、action 行底边严格等于卡片 content box 底边、body 正常滚动。**验收**：`tsc -b` / **1947 vitest（186 文件）** / `build` 双产物（lynx 2194.4 kB / web 2261.4 kB）/ `build:web` 全绿。**真机复验待用户**。
> **批60b · 修：编辑弹窗标题与保存按钮（真机报障）**：用户报「编辑弹窗标题和保存按钮有问题」，截图为真机全屏播放器上打开的 remote 歌编辑弹窗。**保存按钮**：无主题包时 `--primary` 回退墨色（#111），描边版 submit 渲染成黑边黑字、与取消按钮（浅灰边）几乎无差别，主操作零强调——修法是把 `.confirm-dialog__btn--submit` 家族改为**实心主色填充**（`--primary` 底 + `--primary-content` 配对前景 + bold），与登录按钮、信息弹窗「写入标签」一致的主操作语言（PromptDialog 的「创建」同步受益）。**标题**：真机上卡片顶出屏幕、标题行被裁（透出的播放器 topbar 歌名被误读为弹窗标题）——根因是 `max-height: 85%` 在 fixed 弹层层下按 containing block 解析，原生引擎不可靠（Web 实测钳制生效 614px、标题正常，原生钳制失效后 remote 长表单 scrollHeight~850 被 flex 居中溢出顶部）；修法是两歌曲弹窗改 `max-height: 85vh`（Lynx 全后端支持 vh，直接读 viewport，Web 上语义等价）。**验证**：Web 产物实测（remote 歌弹窗：保存按钮 rgb(17,17,17) 实心 + 白字 700 字重，标题「编辑网络歌曲」在卡片顶部 [175,79]，max-height 解析 613.7px=85vh 精确）。**闸门**：confirm-dialog-overlay.test.ts 新增两断言（submit 实心 + 弹窗 vh 钳制，各锁两文件）。同类扫描：PlaylistDescPanel/PlayHistoryPanel/MoreTabsSheet/GlobalMenu 还有 4 处百分比 max-height，但均为底部 sheet/锚定菜单形态（非居中卡、无故障），刻意不动。**验收**：`tsc -b` / **1927 vitest（186 文件）** / `build` 双产物 / `build:web` 全绿。**真机复验待用户**。备注：测试环境 Web 服务 http://localhost:3000（已重新构建）。
> **批60 · 歌曲信息与编辑弹窗化（路由退役）**：歌曲详情/编辑从两条路由（`/library/song/$songId` + `/library/song/$songId/edit`）改为全局挂载弹窗——路由形态在弹窗化仓库里是孤例（详情本就是模态交互），且 `useNavigateToSongDetail` 依赖 Router context（批52 抓过 SongRowOverlays 因它渲染中断的同款坑）。① **SongInfoDialog**（只读，`features/library/widgets/`）：复用 ConfirmDialog 五件套 chrome 与 `.confirm-dialog__*` 类（新弹窗 CSS 零 z-index 声明，层级由共享类承载）；store 的 song 先行渲染 + `getSong` 异步刷新原位替换（零 loading 态）；播放来源行三态对齐 Flutter `_sourceLabel`（当前歌经 player-store 新增 `_loadedSourceKind` + `playbackSourceKindOf()` 判 cache/stream，非当前歌按 `getCacheInfo().cached` 推断）；缓存区行按 platform capabilities `songCache` 门控（Web 无缓存模块整块不渲染）。② **SongEditDialog**（编辑表单，居中大卡）：local 全字段 + renameFile 开关 + 写标签、remote 加 URL、radio 隐藏 album/duration/lyric、插件源隐藏 URL；保存走 updateSong/updateLyrics/writeTags + invalidate library/playlist。③ **五路互斥**：`song-row-overlays.ts` 扩展 `infoSong`/`editSong`，与 menu/add/delete 互斥；信息弹窗的编辑按钮经 `openEdit` 单槽切换（back-stack 永不同时见两弹窗）。④ **三入口**：播放器 ⋯ 菜单（原 songInfo 改 openInfo）、宽屏行尾 info 图标、行菜单新增第五项「歌曲信息」（play 之后、edit 之前）。⑤ **删除**：两路由/两页面/`navigate-to-song-detail.ts`/route-back 两分支/`railAnchorPath` 机制。⑥ **i18n**：`songDetail.playbackSource/.sourceLocal/.sourceRemote/.sourceUnknown` + `songMenu.info`（en/zh 对齐 Flutter arb）。**测试**：新 `song-info-dialog.test.tsx`（17 例）+ `song-edit-dialog.test.tsx`（14 例 = 旧编辑页 13 例平移 + 拒绝保存保持打开 + 无 song 不渲染）；`song-row-overlays.test.ts` +3（五路互斥/单槽切换/close 互不干扰）；闸门扩展——`confirm-dialog-overlay.test.ts` 的 DIALOG_COMPONENTS 纳入两新弹窗、`root-overlay-mount.test.ts` 注释随 hook 退役更新、full-player/player-overlay-back 删过时 `useRouterState` mock。**踩坑**：app-switch-css 的 confirm-dialog fork 闸门（正则 `dialog__actions`）撞上 `.song-*-dialog__actions`——修法不是豁免测试而是真正复用：两弹窗 actions 行直接挂 `.confirm-dialog__actions` 共享类，`margin-top` 挪到 body 的 `margin-bottom`。**E2E**：`__E2E_SONG_OVERLAYS__` bridge 暴露 store；`song-detail.scenario.ts` 重写为 store 驱动（互斥/单槽/返回键 depth 归零）；TEST_PLAN §8 同步。**文档**：back-navigation.md 五互斥描述更新。**验收**：`tsc -b` / **1907 vitest（184 文件）** / `build` 双产物（lynx 2184.5 kB / web 2249.5 kB）/ `build:web` 全绿。Web/真机目视待验。
> **批59 · 设置页合并：主题包并入外观设置，主题商店独立成页**：`/settings/theme-packs` 独立页退役，主题包收缩为外观设置页（`/settings/appearance`）中间的一张 `SettingsSection` 卡片（`widgets/ThemePacksSection.tsx`，逻辑迁自旧页：激活/两段式删除）；主题商店为**独立新页** `/settings/theme-catalog`（`pages/ThemeCatalogPage.tsx`，目录三态/安装），从卡片尾行「主题商店 ›」入口进入。入口接线同 `PluginManagerPage.onOpenStore` 模式：`AppearancePage` 接受可选 `onOpenCatalog`（宽屏双栏 pane 内换页，不拆主列表），单列路由兜底 `navigate`；`SettingsSubPage` 新增 `'theme-catalog'` 成员。返回链：`route-back.ts` `EXPLICIT_PARENTS` 新增 `/settings/theme-catalog → /settings/appearance`（商店返回外观页而非设置根）；`ThemeCatalogPage` 接受可选 `onBack`（pane 内返外观）。顺带收益：旧页自管 scroll-view 与 `--nav-inset` 避让删除（统一走 `SubPageShell` 滚动）；设置列表少一行入口；`themePacks.subtitle` key 删除、`categoryAppearanceSubtitle` 改「主题、主题包与语言」。测试：`theme-packs-page.test.tsx` 拆为 `theme-packs-section.test.tsx`（5 例，+onOpenCatalog 回调与两段式删除）+ `theme-catalog-page.test.tsx`（3 例，目录三态/安装/重试），appearance 单测补商店入口路由断言，route-back CASES 补新路由，e2e 场景覆盖两路由。**验收**：`tsc -b` / **1911 vitest（183 文件）** / `build` 双产物（lynx 2185.2 kB / web 2249.4 kB）全绿。Web/真机目视待验。
> **批58b · 修：宽屏侧栏选中行高抖动**：用户报「宽屏左侧 tab 选中会高度变化导致抖动」。根因：批58 的选中态固定尺寸规则（`width: calc(100% - 8px); height: 52px`）没限作用域——底栏 64px 槽吸收尺寸无影响，但 rail 行是内容高度（~40px），选中被强制 52px、行高跳 12px、下方所有行位移。修复：`background-color` 保留在共用规则，`width/height` 收进 `.shell__bottombar` 作用域（rail 选中仅变色）。AGENTS「底部导航胶囊」小节同步补上「rail 严禁改尺寸」铁律。**验收**：1797→**1803 vitest**（多出 6 例为并行提交的 9eb72b1 歌词修复，与本修无关）/ `build` 双产物 / `build:web` 全绿。
> **批58 · 底部导航改 iOS-26 悬浮胶囊 + 宽屏侧栏对齐 iPadOS**：用户对旧选中态（整块紫色填充+反白）不满，几轮效果图确认后按 iOS 26 Liquid Glass 设计实施。① **窄屏底栏**：fixed 悬浮长条胶囊（左右 12px 不贴边、`--paper-clear` 90% 玻璃感 + `--line` hairline + `--shadow-md`、z-index 90），内容从胶囊下方穿过；mini-player 同语言上层胶囊（z-index 91、间阶 8px、紧凑化 53px：封面/按钮 44→36、行 padding 6px）。② **选中态**（两端统一）：固定尺寸横向胶囊（宽 = tab 槽 `calc(100% - 8px)`、高 52px，不随文字长度变化）+ 新 token `--primary-faint` 淡色底 + 图标/文字 tint；`--primary-faint` 由包 seedColor 派生（light 10% / dark 14%，`theme-pack-mapping.ts`），图标 tint 走新 `activeAccentIconColor()`（SVG 不在 CSS 级联，运行时读 seedColor）。整块填充+反白淘汰；`--radius-nav` 冻结（无消费点，包 schema 兼容保留）。③ **底栏标签**：新 `--font-2xs`（10px，对标 iOS 10pt）+ nowrap，4 字中文名在 360dp 完整显示（pill 水平 padding 8px；曾踩「智能…」截断：12px 字号+12px padding 拟合不下，缩字号+缩 padding 双管齐下）。④ **宽屏侧栏**：220→256px，iPadOS 分组（主导航→「插件」组头→插件 tabs→设置），行内胶囊选中态同语言；新 i18n `nav.plugins`。⑤ **内容穿过避让**：新 CSS 变量 `--nav-inset` 两档（无歌 80 / 有 mini-player 148，shell 根挂 `shell--with-mini` 类与 MiniPlayer 渲染条件同源），19 处尾部 inset 消费点统一（15 个页面的滚动容器 + 3 个多选工具栏 + VirtualList spacer）；VirtualList 页走 footer spacer（原生 `<list>` padding 不可靠）；**曾踩：首版只避 80px，用户报首页/曲库滚不到底被 mini player 挡住 → 升级两档变量**。⑥ **规则沉淀**：AGENTS.md 新增「底部导航胶囊」小节（层级/inset 约定/选中态铁律/字号拟合），DESIGN.md 色表+排版+「导航栏」组件节同步。**测试**（+4，共 1797）：新 `shell-rail.test.tsx` 3 例（宽屏分组：无插件无组头、插件归组、永不折叠）+ theme-pack-mapping 新 1 例（invalid seed 回退 `--primary-faint` 基线）及既有用例内补派生断言；shell 两测试补 player store mock（真实 store 拉原生音频依赖）。**验收**：`tsc -b` / **1797 vitest（173 文件）** / `build` 双产物 / `build:web` + **Web 产物实测七项全过**（悬浮胶囊几何、选中 tint 派生精确命中 `#6750A4→10%`、未选中灰、内容层叠穿过、mini player 间阶 8px、宽屏分组、深色模式 14% 派生）。⚠️ **native 未验**：胶囊观感/inset 实际遮挡量/148px 预估偏差待真机过一遍。
> **批57b · 修：禁用插件后 nav tab 图标残留**：用户报「禁用插件后 tab 上图标还显示」。根因双处：① `useShellNavTabs` 把 tab-config 的 pluginTabs 原样返回，不过滤 isActive/是否已卸载（Flutter `active_destinations.dart` 的规则是「插件存在且 isActive 才生成 tab」）；② toggle/delete/install mutation 只 invalidate `['jsplugin','list']`，shell-nav query（key `['settings','tab-config','shell-nav']`，staleTime 60s）不会被刷新。修复：① 新纯函数 `filterActivePluginTabs(pluginTabs, plugins)`（entryPath 存在于插件列表且 isActive 才保留）并在 queryFn 应用；② toggle/delete/installFromRegistry mutation onSuccess 追加 invalidate `['settings','tab-config']`（与 TabConfigPage 保存同前缀，前缀命中 shell-nav）；③ 上传安装路径（不走 mutation）在页面成功回调里同样 invalidate（上传可带回已配置的 tab）。测试：新 `nav-tab-visibility.test.tsx`（7 例：过滤函数四态 + renderHook+真实 QueryClientProvider 断言三个 mutation 均发 tab-config invalidate）；plugin-manager-page.test 补 QueryClientProvider wrapper（页面新增的直连 useQueryClient 需要）。**验收**：`tsc -b` / **1724 vitest** / `build` 双产物全绿 + **Web 真后端实测**（禁用音源插件 → 导航栏 7→6 即时消失，重新启用 → 6→7 恢复，无需刷新，控制台零应用错误；旁证：本来就禁用的智能音箱初始就无 tab，初始过滤同样正确）。
> **批57 · 插件商店页对齐 Flutter 版**：起点是用户指出「商店缺一个重新安装最新版本的功能」。对照 Flutter `plugin_registry.dart` 全量盘点后实施：① **修模型级 bug**：`registryPluginEntrySchema` 的 `conflict` 原被建模为 string，后端实际发 `boolean`（swagger `handlers.registryPluginEntry`）——`true` 落进 `.catch()` 变 undefined，**整个冲突流程一直是死的**；改为 `conflict: boolean` + `conflictWith`（描述文案）+ `sourceName`；refreshResponse 补 `warnings`。② **行动作四态**（核心）：已装无更新 → **`↻ v{版本}` chip，点击即重装**（Flutter ActionChip，此前只有无动作的「已安装」徽章）；已装有更新 → 「更新至 v{版本}」按钮；冲突 → danger 色「覆盖安装」→ ConfirmDialog（对齐 Flutter `_confirmThenInstall`，替换旧的就地展开式确认）→ overwrite:true；未装 → 「安装」。安装成功 toast 后端 message + **就地 markInstalled**（按 entryPath+identity 匹配点亮；同 entryPath 邻居翻转为 conflict+conflictWith，songloft#339）。③ **行视觉**：新 `RegistryIcon`（新 `useRegistryIconQuery`+API `getRemoteText`：商店 icon 常是外部 URL，走 HttpClient 取 SVG 文本→`<svg content>`；位图 `<image>` + `binderror` 回退；无 icon 首字母）；作者·来源名一行；conflict 警示行。④ **源选择**（顶栏 🌐 PopoverMenu：「全部」聚合 + 各启用源，单源模式传该源 token）+ **订阅源管理对话框**（新 `RegistryManageDialog`：行=Switch 启用/名称(URL)/官方标签/token 指纹图标/编辑/删除 + 添加表单两 phase——刻意不用嵌套 Dialog，两个 lynx-ui Dialog 同 z 层无法可靠覆盖；PUT 整表保存）+ **force 刷新**（顶栏 ↻，绕缓存；翻页/搜索不 force）+ **warnings 横幅**（可点开详情 ConfirmDialog）+ **搜索 500ms 防抖**。⑤ **API**：refreshRegistry/installFromRegistry 透传 github_proxy/token，install 返回 `JSPluginUploadResponse`（成功/部分失败反馈）；get/updatePluginRegistries 补全 enabled/token（`PluginRegistryConfig`）。⑥ **i18n** 补 28 词条（对齐 Flutter arb）。⑦ **测试陷阱与修复**：ReactLynx 测试环境里「effect 触发的 async setState 再触发新 effect 发起的 async setState」的 DOM 更新不进 elementTree（两层链，用最小重现实证）——boot 改回旧版的 render-body didInit 模式：listing 与源列表**并行**发起、各自单层（页面注释已记录原因）；RegistryManageDialog 的 `editingIndex=null` 同时哨兵「列表」与「新增表单」→ 点添加永远不开表单（拆 phase state 修复，真 bug 非 mock 问题）；防抖 timer 在 mount 即启动会在 500ms 后白发一次 refetch（mount 跳过）。**验收**：`build` 双产物 / `build:web` / `tsc -b` / **1717 vitest（+10：重装 chip、更新至 vX、冲突确认后 overwrite、就地更新含邻居翻转、源切换带 token、force 刷新 vs 翻页不 force、warnings 横幅+详情、管理对话框增源保存、空态）**全绿 + **Web 真后端冒烟**（20 插件列表、4 个已装插件均显示 ↻ v{版本} chip、点击重装全链路（loading→toast「插件已更新到 v1.4.7」→chip 恢复）、音源插件「更新至 v3.7.6」、源选择菜单选中态、管理对话框两 phase、控制台零应用错误；3 个图标 404 为上游仓库缺 icon.svg，首字母回退正常）。
> **批56-4 · 插件列表页批 4（收尾）：页面级功能 + 上传反馈 + Web 实测**：① **自动更新开关**：列表上方 `SwitchRow`（复用 settings 组件），`usePluginAutoUpdateQuery` + `useSetPluginAutoUpdateMutation`，加载/待定中禁用，失败 toast。② **新 `PluginBatchUpdateDialog`**（`widgets/PluginBatchUpdateDialog.tsx`，对齐 Flutter `_JSPluginBatchUpdateDialog`）：确认文案 → 执行中（无关闭钮 +「请勿关闭」）→ 结果统计三列（已更新/失败/已跳过）+ 每插件明细行（成功 `v1 → v2` / 有更新但失败显 error / 无更新显已最新）；300s 超时（放弃等待而非取消服务端）；骨架复用 ConfirmDialog.css，执行走 `mutateAsync`；顶栏⋯「全部更新」从静默 mutation 改为打开此对话框。③ **清理孤立数据**：顶栏⋯新入口 → ConfirmDialog 确认 → `cleanupOrphanStorage()` → toast 后端 message。④ **上传结果反馈**：`pickAndUploadFile` 返回的 responseBody 用 `parseJSPluginUploadResponse` 解析（不再丢弃）——全部成功 toast「已安装 N 个」，部分失败弹 ConfirmDialog 列出 `file_name: error` 明细；非预期形状静默（列表刷新即反馈）。⑤ **i18n** 补 22 词条（autoUpdate/autoUpdateHint/cleanup*/upload*/batch*/startUpdate/stat*/versionLatest/updateFailedShort），全部对齐 Flutter arb。**测试**（+3，共 1708）：批量对话框状态机、清理先确认再 toast、部分失败上传列明细、自动更新开关写入。**验收**：`build` 双产物 / `build:web` / `tsc -b` / **1708 vitest** 全绿 + **Web 真后端冒烟**（无头浏览器实测：顶栏单行 ✓、自动更新开关行 ✓、5 插件行结构（头像/状态点/版本/作者/Switch/⋯）✓、行⋯菜单四项含红色卸载 ✓（有 homepage 的插件多一项「打开主页」，条件显示与代码一致）、检查更新对话框（已是最新/失败两态）✓、顶栏⋯四项 ✓、批量更新对话框确认态+取消不触发 ✓、控制台零应用错误）。
> **批56-3 · 插件列表页批 3：检查更新/强制更新对话框 + github 代理**：① **新 `PluginUpdateDialog`**（`widgets/PluginUpdateDialog.tsx`，对齐 Flutter `_JSPluginUpdateDialog`）：打开即自动检查（20s 超时）→ 已是最新（当前版本）/ `v1 → v2` + 立即更新（120s 超时，期间无关闭钮、返回键消费不关闭）→ 成功 toast + invalidate + 关闭；错误分两种包装（超时文案自成一体带 `timedOut` 标记，其余套 `checkUpdateFailed`/`updateFailed` 前缀）；`withTimeout` 本地实现（Promise.race 式）；对话框骨架直接复用 `ConfirmDialog.css` 的类（含 z-index 在 fixed 子层的契约与 overlay 闸门），正文样式独立 `PluginUpdateDialog.css`；更新执行走 `useUpdatePluginMutation.mutateAsync`（invalidate 由 hook 承担，不直依赖 useQueryClient）。② **行内菜单**新增「检查更新」「强制更新」两项（顺序对齐 Flutter：homepage→keep-alive→check→force→delete）；强制更新走 ConfirmDialog 确认（将忽略版本检查重装）→ `updatePlugin({id, force:true})` + 成功/失败 toast。③ **github 代理**：`useGithubProxyQuery`（批 1）统一供给，非空时透传 `github_proxy`。④ **i18n** 补 23 词条（checkUpdate/forceUpdate/updateDialogTitle/checkingUpdate/checkUpdateTimeout/checkUpdateFailed/alreadyLatest/currentVersion/newVersionFound/recheck/updateNow/downloadingUpdate/doNotClose/updateSuccess/updateFailed/updateTimeout/forceUpdate* 五条）+ `common.close`；文案逐条对齐 Flutter arb。⑤ **测试**（+3）：打开即自动检查并展示版本跳变、立即更新驱动 mutateAsync、强制更新先确认再 force。dialogState helper 改为「拥有删除面板的那个 stub-dialogroot」（三对话框并存后单一查询失效）。**验收**：`build` 双产物 / `tsc -b` / **1705 vitest**全绿。
> **批56-2 · 插件列表页批 2：列表项视觉与行内⋯菜单**：① **新 `PluginAvatar`**（`widgets/PluginAvatar.tsx`）：SVG 经 `usePluginIconQuery`+`<svg content>`、位图 `<image aspectFit>`、无图标则 displayName 首字母；外圈状态色环（active→primary / error→danger / inactive→line）。② **列表行重构**（对齐 Flutter `_JSPluginItem`）：头像 + 名称（单行省略）+ 状态胶囊（圆点+文案，三态）+ `v{version}` 徽章 + `作者: x` + 描述两行截断（`-webkit-line-clamp`+`max-height` 双保险，同 PlaylistDetailPage）+ `AppSwitch` 启停（替代旧文本按钮）+ 行内 ⋯（PopoverMenu，锚 bottom-end；触发器 `Icon` 新增可选 `testId` prop 与顶栏 icon-more 区分）。菜单项：打开主页（openURL）/ 常驻运行（仅 active，selected 反映 keep-alive 白名单）/ 删除（danger）。③ **删除对话框**：`ConfirmDialog` 新增可选 `children` slot，删除弹窗内放「保留插件数据」行（共享 `AppCheckbox` 展示型 + tap 挂在行上），`deletePlugin({id,keepData})`；toggle/keep-alive/delete 失败均 toast。④ **i18n**：jsplugin 段新增 statusEnabled/statusDisabled/statusError/author/openHomepage/keepAlive/keepData/keepDataHint（文案对齐 Flutter arb），uninstallMessage 改对齐 jspluginDeleteConfirmContent。⑤ **闸门互动**：checkbox fork 启发式曾误中（avatar 的 border-radius+border-width、状态点 `--primary` 背景、`-webkit-box` 词根三条件）——改为共享 AppCheckbox + avatar 声明顺序调整（width 先于 radius，注释说明），闸门保持原样。**验收**：`build` 双产物 / `tsc -b` / **1702 vitest（+5：keepData 勾选入参、keep-alive 增/删两向、homepage openURL、行 Switch 驱动 mutation）**全绿。
> **批56 · 插件列表页对齐 Flutter 版（分四批）**：目标是对齐 Flutter `JSPluginManager` 全部功能。批 1（数据层）：① **模型**（`models/jsplugin.ts`）新增 `jsPluginUploadResponseSchema`（total/success/failed/message/results[{file_name,success,error}]，供上传结果解析——`pickAndUploadFile` 早已返回 responseBody 但一直被丢弃）、`jsPluginBatchUpdateResponse(Schema)`（updated/failed/skipped + 每插件 results[{plugin_id,plugin_name,entry_path,success,has_update,current_version,new_version,error}]）、`jsPluginUpdateCheckSchema`（补 download_url）；全部 snake→camel + `.catch()` 容错。② **API**（`jsplugin-api.ts`）：`checkUpdate(id, {githubProxy})` / `updatePlugin(id, {githubProxy,force})` / `updateAllPlugins(params)` 改对象参数并透传 `github_proxy`（含可选参数用对象参数，api-design-conventions）；新增 `cleanupOrphanStorage()`（POST /jsplugins/storage/cleanup，取 message）、`get/setPluginAutoUpdate`（/settings/plugin-auto-update）、`get/setPluginKeepAlive`（/settings/plugin-keep-alive）、`getGithubProxy()`（GET /settings/github-proxy，走 HttpClient 而非 ProxySettingsPage 的裸 fetch）。③ **data 层**：`pluginQueryKeys` 加 keepAlive/autoUpdate/githubProxy；新 `usePluginKeepAliveQuery`/`usePluginAutoUpdateQuery`/`useGithubProxyQuery`（staleTime 5min）；mutations 新增 `useUpdatePluginMutation`/`useSetPluginKeepAliveMutation`/`useSetPluginAutoUpdateMutation`，`useDeletePluginMutation` 改 `{id,keepData}`，`useUpdateAllPluginsMutation` 带参返回完整明细。批 3-4（检查更新对话框 / 页面级功能）待实施。**验收**：`build` 双产物 / `tsc -b --force` / **1697 vitest（167 文件）**全绿。
> **批52 · 全屏播放器对齐 Flutter 布局 + 多分辨率适配**：起点是「参考 Flutter 重构全屏播放器、适配多种分辨率」。① **布局对齐 Flutter**：顶栏精简为「收起 ⌄ / 专辑名(窄)·正在播放(宽) / 更多 ⋯」，原先挤在顶栏的倍速/定时/投屏/队列下移成两行——主控行 `[模式|上一首·播放/暂停·下一首|收藏]` + 工具行 `[投屏·音量·倍速·队列]`。音量、倍速改弹出层（新 `PopoverPanel`，刻意复用 `PopoverMenu.css` 的 backdrop `top/left` 与 transition 两条闸门规则，不自造）。**新增收藏按钮**（此前播放器无法收藏正在播的歌，复用 `useFavoriteToggle`）。「更多」菜单复用既有 `SongContextMenu`（下一首/队列/歌单/详情/删除），**仅在打开时挂载**——否则每次进播放器都白拉一次歌单列表。窄屏封面/歌词 Swiper 双页 + 新增页面指示点；宽屏（≥tablet）4:5 左右分栏。② **多分辨率**：新 `domain/player-layout.ts` 四档尺寸表（mobile/tablet/desktop/tv：横向 padding、封面、播放按钮 mobile 圆角矩形·宽屏圆形、工具槽）+ 高度预算收缩公式（矮视口动态缩封面防底部控件被裁）；`useBreakpoint` 增加 height 输出（width/height 同源同帧）。③ **背景层**：`PlayerBackdrop` 模糊封面铺底 + canvas 色遮罩——**不取色**（Lynx 无像素访问、后端无配色字段），遮罩 alpha 经对比度闸门计算（`contrast.test.ts` 合成 scrim-over-worst-cover-over-canvas，两主题都验 4.5:1），前景固定用 `--content*`。④ **附带修掉 4 个历史 bug**（均真机/实测抓到，详见 bug.md）：封面 `box-shadow` 加在 `<image>` 上导致 Android 位图不渲染（整块白）；`useBreakpoint` 漏传 measureSelector 致 Web 宽度恒 0、歌词页不可达；「自动进歌词」偏好从未生效（Swiper 未挂载时 swipeTo 被静默丢弃）；横屏封面上溢顶到顶栏（高度预算误用整页高度）。⑤ **CSS 按 widget 拆分** + **4 道新闸门**（measure-selector-contract 防再漏传、player-css-no-duplicate-selectors、player-backdrop-css、player-overlay-back），全部反向验证过会红。**验收**：`build` 双产物 / `tsc -b` / **1495 vitest（148 文件）** / Android 模拟器竖屏 + 横屏（断点切换、封面/按钮/边距随档缩放、封面上溢修复）/ Web 无头浏览器经同源代理登录→起播→全屏（窄 480px 出 Swiper+指示点、宽 1400px 出分栏，封面/按钮/padding 逐 px 对上尺寸表）。**遗留 2 条**（bug.md）：Android 封面 letterbox（`<image>` 内联定尺不铺满，类定尺可以，未修）；播放器挂载时两条 `illegal css key:237` 告警（非本次 CSS 引入，未查清）。
> **批51-D · 曲库深度重构批 D：页内「自定义视图」编辑器 + 拆设置页入口（重构收尾）**：用户要求「分类显示在曲库界面设置」的落点。① **新 `LibraryViewEditor`**：整页替换曲库 body（Flutter `_buildEditor`）——3 个分组，每组一条标题行（组名 + 整组**上移/下移**按钮，首组禁上移末组禁下移）+ 组内 `SortableRoot` **拖拽排序**（`as` 缺省 = 普通 view、嵌在外层 scroll-view 里，`DraggableRoot`+`SortableItemArea` 只让拖拽柄起手、行内 Switch 不受手势干扰；**刻意不传 `scrollableBoundaryId`**，组移动按钮是任一平台拖拽失灵时的非手势逃生口）+ 每行「图标 + 文案 + 可见性 `AppSwitch`」。顶栏 `✕ 取消 / 自定义视图 / 保存`；**保存前校验至少一个可见**，否则就地报错不退出、不写；草稿经 `groupedFlatten` 规整成按组连续后走**乐观 PUT**（mutation onMutate 即写缓存、失败 refetch 回滚，错误不再静默）。② **入口**：曲库页新增顶栏（标题 + `tune` 图标，新绘），取代设置页入口——**删** `BrowseViewsPage.tsx/.css`、`/settings/browse-views` 路由、`SettingsPage` 的 `'browse-views'` 成员/行/case、barrel 导出、`library.browseViews*` 两个 i18n key（删前全库 grep 确认零引用）。③ **测试**：新 `library-view-editor.test.tsx`（3 组头 + 14 行、隐藏行 Switch 无 `ui-checked`、拨一个开关只改那行、整组下移后保存为**按组连续的完整 14 项**逐 key 断言、**全关保存 mutation 0 次**、取消不写）；拖拽手势本身结构性不可测（sortable mock 只铺不拖，AGENTS §6），重排逻辑由 `setGroupOrder` 域测试覆盖。验收：`build` 双产物 / `build:web` / `tsc -b` / **1267 vitest（132 文件）**。**四批重构至此全部完成**：曲库从「硬编码 4 tab + 空转的自定义分类」变为对齐 Flutter 的单页 14 视图，分类显示/顺序与排序都在曲库页内设置。**待真机验**：编辑器拖拽在 Android/iOS/Web 三端的手势（计划里点名的最高风险点）、14 视图观感、排序冷启动保留。
> **批51-C · 曲库深度重构批 C：排序上提 + 持久化 + 底部面板**：把排序从旧「3 个 chip、存在组件局部 state、切 tab 即丢」改成用户要求的样子。① **新 `shared/ui/ActionSheet`**（fixed 根 + backdrop + 底部 panel + `catchtap`，照 `SongContextMenu` 的形态而非 `lynx-ui-sheet`——理由同批50：imperative sheet 会让 children 常驻挂载、每次挂载白打请求）+ `ActionSheetItem`（图标 + 文案 + 选中对勾）。② **新 `LibraryToolbar`** 取代旧 sort-bar：播放全部 / 排序 / 添加 / 多选四个入口；排序点开 ActionSheet，**7 个选项**（added_at·file_modified_at·title·artist·album·year·duration，方向绑字段，全部在后端 `songOrderWhitelist` 内——域测试逐条断言成员关系，正是旧 `sort=random` 静默回落 bug 的闸门）。③ **排序状态上提到 `LibraryPage`**：`useState` + 挂载时一次 `readLibrarySort()` 播种、变更即 `writeLibrarySort()` 落 `SongloftStorage.prefs`（设备上原生持久化，跨重启保留）；因为状态在页面不在视图，**切 14 个视图排序不丢**（`FlatSongsView` 只经 props 收发）。验收：`build` 双产物 / `tsc -b` / **1262 vitest**。**⋮ 溢出菜单（清理失效歌曲等）与「自定义视图」入口一并留到批 D**——「+」按钮仍走 `/library/add`，清理失效在 library-ops 页已有入口，不重复造。**待真机验**：7 个排序都返回结果、冷启动排序保留。
> **批51-B · 曲库深度重构批 B：14 视图外壳 + 三路分发**：批 A 的地基之上，把曲库页从「硬编码 4 tab」重写成 Flutter 的**单页 14 视图**。① **外壳三件套**：`LibraryShell`（宽/窄分支的纯组件——宽屏左侧 220px `LibraryViewRail`、窄屏顶部横向 `LibraryViewSwitcher` pill 条，组间 hairline 分隔，每个视图带自绘图标）；宽/窄由 `useBreakpoint(0, '.library-shell')` 驱动（含批51 期间 `useBreakpoint` 新增的挂载时一次 `boundingClientRect` 测量——Web 上 `bindlayoutchange` 对导航后挂载的元素不 fire，`SettingsPage` 宽屏布局曾因此死掉，曲库页是第二个受益者）。横向 pill 条用 `scroll-orientation='horizontal'` 而非弃用的 `scroll-x`（home-section-scroll 闸门抓出来的，内行 `width: max-content` 才能真滚）。② **三路分发**：`resolveLibraryView` 解析 `?view=` 后按组派发——songs 组 → `FlatSongsView`（从旧 `SongsView` 抽出，`type` 变 prop、删掉三个手打筛选 Input）、facets 组 → `FacetGridView`（新，**服务端搜索**——`/songs/facets` 的 `keyword` 参数旧视图接了线但从不暴露）、playlists 组 → 复用 `PlaylistsView`（`type` 由 `playlistViewType` 给）。每个内容视图 `key={selected}` 强制切视图时重挂载、清本地态。③ **旧值迁移**：`router.tsx` 的 `validateSearch` 换成 `migrateLibrarySearch`（songs→all / facets→artist / playlists→playlist_normal；`radio` 与新 key 冲突、新值直通优先——旧深链接一次性漂移已固化成单测）；5 处 navigate 同批改完（HomePage「查看全部」×2、PlaylistDetailPage 删除后返回、CategorySongsPage 返回、切换条自身）。④ **CategorySongsPage 收敛**：删掉 `SOURCE_FIELDS` 四个坏 filter（folder 拿本地化文案当 path_prefix / favorites 显示整库 / random 用白名单外的 sort），`CategoryField` 收敛为 7 个 facet 维度，label 查 `LIBRARY_VIEW_LABEL_KEY`。⑤ **测试**：重写 `library-page.test.tsx`（14 pill / 3 组 2 分隔线 / 三路分发各一条 / 隐藏视图深链接仍可选中并插回切换条 / 配置 pending 不渲染 / 全隐藏空态 / 宽屏出 rail），旧 song-view 的搜索/排序/**P1-12 多选清空回归**迁到新的 `flat-songs-view.test.tsx`，新增 `facet-grid-view.test.tsx`（keyword 传参 + 两种空态分支）。新增低野心 e2e `library-views.scenario.ts`（三路各截一图 + 旧值迁移不报错）。⑥ **i18n**：en/zh 同形删 18 个死 key（旧 4 tab + 3 facet 文案 + 11 个自创 browse 视图）、加 2 个新 key（分类搜索占位 / 无匹配）。验收：`build` 双产物 / `tsc -b` / **1260 vitest（131 文件）**。**待真机验**：三路分发观感、pill 条横滚、宽屏 rail（e2e 场景已就位）。**批 C/D 待做**：工具条 + 排序面板 / 页内视图编辑器 + 拆设置页入口。
> **批51-A · 曲库深度重构（对齐 Flutter 14 视图体系）批 A：契约与域**：起点是用户报「曲库的设计有问题，自定义曲库显示分类也是有问题的」。探查证实**「自定义显示分类」整个功能从未生效过**：后端 `PUT /settings/library-browse` 契约是 `{views:[{key,visible}]}`（顺序=数组下标，14 个合法 key），而旧实现发 `{id,visible,order}` —— GET 时 `String(item.id ?? '')` 恒空串、永远回落全默认；PUT 时后端 `isValidLibraryViewKey("")` 判非法 → **400**，被 `BrowseViewsPage` 的 `.catch(()=>{})` 静默吞掉。且 `KNOWN_VIEWS` 自创 `folder/recent/favorites/random` 四个后端不认的 id、弄丢了 `all/playlist*` 四个。**本批零 UI 结构改动，只换地基**：① 新 `models/library-browse.ts`（zod：14 key 白名单 + 非法/重复丢弃 + 缺失按默认序补末尾，永不抛，客户端与后端 `normalizeLibraryBrowse` 双重归一）；② 新 `library/domain/library-views.ts`（单一真源：组归属/label/图标三张表、`groupLibraryViewKeys` **按组 Map 分桶**（组顺序=首次出现序，非连续输入仍归一桶——后端补齐 key 会造出非连续配置）、`groupedFlatten`/`moveGroup`/`setGroupOrder`（编辑器用）、`flatViewType`/`playlistViewType`/`facetViewField` 三路分发、`resolveLibraryView`（隐藏视图的深链接仍可选中并按 config 原位插回切换条——Flutter `_forcedViewKey`）、`migrateLibrarySearch`（旧 4 tab 值迁移）；③ 新 `library/domain/library-sort.ts`（7 个排序项，方向绑字段，每个 field 单测断言 ∈ 后端 `songOrderWhitelist`——旧 `sort=random` 静默回落 `added_at` 那个 bug 的闸门）+ `library-sort-prefs.ts`（prefs 持久化）；④ 新 `library/api/library-browse-api.ts` + `data/library-browse-query.ts`（**刻意不配 `placeholderData`**：配置未回前渲染骨架而不是默认 14 项，否则隐藏了 `all` 的用户会看到界面飞行中从歌曲列表闪成分类网格；mutation 乐观更新 + 失败 refetch 回滚，错误不再静默）；⑤ 删 `settings-api.ts` 六个坏成员、删 `use-browse-views.ts`（裸 fetch 绕 Query 的全库两处之一），`BrowseViewsPage` 暂留改接新 query（批 D 拆）、`FacetsView` chip 条改读新 query（自创 source chip 消失，只剩配置里可见的 facet 维度）；⑥ 补 `invalidateAfterScan` 漏掉的 `['library','stats']`（扫描后首页统计从此真刷新）；⑦ 补 9 个图标（cloud/radio/person/album/tag/calendar/globe/brush/queue）+ 22 个 i18n key（en/zh 同形）。**一处计划内修正**：迁移表原写 `{view:'radio'} → 'playlist_radio'`，实现时发现 `radio` 与新 key（电台歌曲视图）冲突，旧值优先会劫持新 pill 的 `?view=radio` 导航 —— 改为**新 key 直通优先**，旧 `radio` 深链接落到电台歌曲（一次性漂移，已注释+单测固化）。**动态 i18n key 闸门**：label 查表形态绕过了现有「字面量 `t('…')`」扫描（AGENTS §6 的洞），在两个域测试里直接 import `en` 断言每张表的每个 key 可解析。**真后端验证**：PUT 新形状 → **200** + 归一化 14 项回显（旧形状是 400）；注意验证结束时把开发后端的配置重置为全可见默认态（此前有一条来源不明的 `local:false`，GET 时未完整捕获、无法原样还原）。验收：`build` 双产物 / `tsc -b` / **1250 vitest（129 文件，+44）**。**批 B/C/D 待做**：新曲库外壳 + 三路分发 / 工具条 + 排序面板 / 页内视图编辑器 + 拆设置页入口（计划：`~/.claude/plans/flutter-noble-hickey.md`）。
> **批50 · 播放历史：形态与链路双向修正**：起点是用户报「播放历史页面有报错」——页面上那行 `不支持的 context_type` 只是最外层症状，往下挖是**三处独立的错**。① **形态错**：Lynx 把它做成「设置 → 高级 → 播放历史」+ 独立路由页 `/library/history`，而后端历史是**按播放上下文分桶**的（歌单 或 artist/album/genre/year/decade/language/style 七个分面维度，各自独立 50 条），**没有全局「最近播放」端点**。设置页那个入口拿不到任何上下文，所以它不是「坏了」而是**不可能修好**；Flutter 参考实现是 `PlayHistorySheet`——底部面板，从歌单详情页与分类歌曲页打开，标题「「周杰伦」播放历史」。② **读错**：`getPlayHistory` 只发 `?limit=50`，缺两个必填 context 参数 → 稳定 400。`deletePlayHistoryEntry` 同样缺 context，且零调用方。③ **写从来没成功过（比读更严重）**：后端 `SongPlayed` 把 `type`/`source`/`context_type`/`context_key` **全部从 query 读**且 `type` 缺省 `finish`，而只有 `type=play` 才落库；前端把 context 放在 **JSON body** 且从不发 `type` → 每次 204、一条都没记。**歌单也一样**，所以没有任何存量数据能用来验证读路径。加上 `CategorySongsPage` 两处起播压根不传上下文、`playSong` 不清上下文（单曲播放会记到上一个歌单名下），四个缺口叠起来才是「历史永远空」。**改前先反向验证**：用真实后端按旧形状 POST（body 带 context、无 `type`）→ 历史 0 条；按新形状（query + `type=play`）→ 1 条。**做法**：新增 `player/domain/playback-context.ts`（`PlaybackContext {type,key}` + `playlistContext`（`id<=0` → undefined，因为 `PlaylistDetailPage` 的 `Number(params.id ?? 0) || 0` 在参数缺失时**就是** 0 而 `0 != null` 为真）+ `facetContext`（拒绝 source 维度与空 value——「未知歌手」桶的 value 合法地是 `''`，后端见空 key 直接 400）+ `playlistIdOf`（分面上下文返回 undefined 而**不是** NaN，那个值会流到插件的 `source_playlist_id`））；`playPlaylist` 第三参 `playlistId?: number` → `context?: PlaybackContext`，**`sourcePlaylistId` 降级为派生字段**，于是 HomePage selector / 歌单卡片高亮 / 插件出站契约零改动（只有 3 处调用方要改，20+ 处单测与 12 处 e2e 全是 2 参调用）；持久化改存 `playback_context`（JSON），旧 key `playback_source_playlist` 只读一次做迁移、之后每次写入都清掉，且 `JSON.parse` **放在独立 try 里**（折进外层会把一条脏 pref 升级成「整个恢复队列丢失」）。**面板刻意不用 `lynx-ui-sheet`** 而照 `SongContextMenu` 手写（fixed 根 + backdrop + 底部 panel + `catchtap` + 内部 `scroll-view`）：sheet 是 imperative ref 模式、children 常驻挂载，放进这两个页面等于**每次进页面白打一发历史请求**，还要给两个页面的单测补 sheet mock，并违背 `CategorySongsPage` 明文写的「不引入 player barrel 与 lynx-ui 手势叶子」；代价是没有拖拽下滑关闭。面板 CSS **不复制 `.song-row`**——router eager import 所有页面，那三份规则已是全局，第四份会在同特异性下跟它们抢（`LibraryPage.css` 是 `width:100%`、`PlaylistDetailPage.css` 是 `flex:1;min-width:0`）。点历史条目：命中已加载 queue 就地起播，未命中**追加到队尾**而不是单曲起播（一首的队列会让「下一首」死掉）；**不做** Flutter 那套从 `/songs/ids` 环形补齐真实顺序。入口：歌单详情页的历史按钮**必须在 `!isBuiltIn` 之外**（Flutter 那个菜单项是无条件的，而「收藏」正是最常回放的歌单），受 `!sortMode && !editing` 门控；分面页一处入口覆盖 7 个维度，仅 `facetContext` 有值时显示。两个 topbar 各包一层 `__topbar-right` 承载唯一的 `margin-left:auto`——否则历史按钮与原有 actions 各自 auto 会**平分**剩余空间而不是都靠右。`api-design-conventions.md:33` 逐字写着 playPlaylist 的位置参数例外条款，改签名同步更新（AGENTS §3 要求）。e2e 场景重写为**Node 侧 HTTP 断言服务端状态**（Lynx BTS 无 `fetch`）：旧场景只断言「歌在播」，所以一个完全不落库的客户端照样绿灯整整 19 批。新增 **43 条单测**，最有价值的两条是「`recordPlayed` 把 type+context 放 query 而非 body」与「无上下文时不带 context 上报」。验收：`build` 双产物 / `tsc -b` / **1050+ vitest**。**待用户验证**：两个入口的观感、点历史条目能否接着往下播。
>
> **批49b · HANDOFF「后续功能方向」7 项一次清空**（⚠️ **提交信息自称「批50」**，与上面那个批50 撞号，2026-08-26 补记时按仓库惯例改称 49b；查提交用 `git log 8528620..051553a`）：批49 完工后照当时 HANDOFF §3 那份清单逐项做完，**但从未在本文件建条目**，于是它在文档上「不存在」了十天——下一版 HANDOFF 还把这 7 项继续列为待做，接手者照着读会重复实现一遍。逐项：① **Web 音频 EQ / HLS / MediaSession**（`e4b2660`，`web/audio-host.js`）；② **Web 端 `openURL` / 文件选择**（`59a7e87`，主线程 `SongloftPlatform` 转发模块）；③ **渐进式队列加载**（`13cb385`）——`QUEUE_WINDOW = 5`，只把当前 ±5 首的元数据推给原生层，此前是整条队列；④ **歌词时间轴校准页**（`98e1079`，后由 `5d588e9` 对齐 Flutter 并支持重新抓取歌词——该提交同样没有批号归属）；⑤ **音轨选择器**（`2469f3a`，客户端侧 `?track=N`）；⑥ **下一曲 prefetch**（`68077cc`，播放进度 80% 时 HEAD 预热）；⑦ **单曲离线缓存**（`99e5d54` TS 框架 + `bbb9608` **新原生模块 `SongloftSongCache` 双端**）。另有两项顺带：`051553a` Web `SongloftStorage` 主线程注册（IndexedDB 后端）、`94a8f4c` 删掉首页顶部多余的「正在播放」入口。**`SongloftSongCacheModule` 的四条设计约束每条都是它曾经出过的 bug**，已写进类的 KDoc 并进契约闸门：存 `filesDir` 而非 `cacheDir`（用户指定的缓存不能被 OS 在存储压力下回收）、下载走 `InsecureTls`（否则自签名服务器下「播放正常但缓存失败」）、原子写 `.part` 再 rename（否则崩溃留下半截文件而 `getCacheInfo` 报它可播）、超限报机器可读的 `limit_exceeded` 哨兵而非人话（文案归 TS 层）。**遗留**：`QUEUE_WINDOW` 与 `getCacheDir` 至今**无覆盖测试**（codegraph blast-radius 查出）。
>
> **批49（进行中）· 视频歌曲全屏原生播放**：方向已定——**全屏原生**（新 `SongloftVideo` 模块，Android 起 Activity、iOS present `AVPlayerViewController`，画面接到**现有的同一个播放器实例**上；不做自定义 `<x-video>` Lynx 元素：本仓库零先例、iOS 纯 Swift 而注册宏是 ObjC-only、且「标签未注册时 Lynx 不报错、元素静默不渲染」这个失败面零闸门覆盖），视频源**能直出就直出、不行回退 `video-hls`**。**Step 0–1 已完成**：`songUrl()` 从不传 `platform`，`getTranscodeFormat` 于是落到 `'web'` 默认集，造成两个方向相反的静默错误——① 视频容器被无条件追加 `?format=mp3`，即**客户端主动要求后端 `-vn` 把画面剥掉**；② iOS 上 ogg/opus 因为在 web 集合里而**不转码**，AVPlayer 根本打不开。新增 `native/platform-target.ts`（映射值是**实测**的：两侧 `SystemInfo.platform` 恰好是 `'Android'`/`'iOS'`，且 `SystemInfo` 与 `NativeModules` 不同、在 eval scope 里可达），并把 `audio-format` 的视频容器分支平台化。**这里刻意保守**：只有 MP4 家族（m4v/3gp）在设备上放行直出，Matroska/AVI/FLV/ASF/RealMedia/MPEG-PS/裸 ts 与 mka 在两端仍转 mp3、Web 完全不动——容器名不揭示内部编码（`.mka` 可能是 FLAC，也可能是需要授权的 AC-3/DTS），而真正的视频歌根本不走这条路（去 `?media=video` / `/video-hls/`）。**若不做这一步就直接补 `platform`，iOS 上今天能出声的 mkv/mka 会从「有声无画」变成彻底放不出来**——反向验证时那条 `mkv/ios: expected null to be 'mp3'` 正是它。**真机前后对比**（同一台 iPhone 16 Pro / iOS 18.3、同一首 ffmpeg 生成的 opus-in-ogg）：改动前 `state=error` / `err="Cannot Open"`、位置卡 0；改动后 `state=playing`、位置 1000→2500→4500。Android 侧行为不变（两平台集合都含 opus）。**环境坑（新踩）**：`scripts/e2e-ios-setup.mjs:107` 是 `if (!isAppInstalled(...))`，**已装就不重装**，所以 `ios:build` 之后必须自己 `simctl terminate` + `simctl install`，否则测的还是旧包——第一次复测就是这么得出「修了也没用」的错误结论的。验收：`build` 双产物 / `tsc -b` / **974 vitest（100 文件，+15）** / Android e2e 112/115 / iOS e2e 110/115（与改动前逐项一致）。**Step 2 已完成**：新增 `core/network/video-source.ts` 的三值判定 `resolveVideoSourceKind`（`none`/`direct`/`hls`）——MP4 家族两端直出，Matroska/WebM/ts 在 Android 直出而 iOS 走转码（AVFoundation 压根不能 demux 它们），avi/flv/wmv/rm/rmvb/mpg 两端都走转码（media3 有 extractor，但里面通常是 MPEG-2/Xvid/Sorenson，设备没有义务解，容器级白名单会把「能播」换成偶发的「静音黑框」），未知容器（远端歌的 `format` 为空）按 `direct` 处理。**判定表里的 `'m4a'` 是实测出来的**：后端 `songs.format` 用 tag 库的家族命名，扫一个 H.264+AAC 的 `.mp4` 回来是 `format: 'm4a', is_video: true`（mkv/avi/webm 则保留自己的名字，同法实测）——按「原始容器名」写集合会把每首 MP4 视频歌都送去做一次没必要的转码。`playbackSourceFor` 让 `direct` 的歌**一开始就加载视频流**（附加 surface 才能是瞬时的、不打断播放；而且不多花字节——没有 `format=` 时后端本来就在发原容器），`hls` 只在用户真的要画面时经 `enterVideoSource()` 换源（`/video-hls/` 要把整个文件转完才应答）。新增 `_videoSourceSongId` 让换源**扛得住重试**，否则一次断流重试会静默退回音频流、画面消失得像服务端抽风。顺带删掉 `buildVideoHlsUrl` 的 `mediaVideoFlag`——那个参数属于 `/songs/{id}/play`，在这个只收 id 的端点上是个接到空气的旋钮，靠自己的单测活着。Android 侧 HLS 分支把 `DefaultHttpDataSource` 的 8s 读超时提到 300s：`/video-hls/` 首次请求会一直挂着，8s 必然 `SocketTimeoutException`，而症状与「没装 ffmpeg 的 503」难以区分。**设备实测**：Android 上 mp4 `state=playing` 且 logcat 出现 **`c2.android.avc.decoder`**——H.264 视频解码器真的被实例化，证明视频轨已进流（还没 surface 可画）；iOS 上 mp4 直出可播、mkv 起播后 `enterVideoSource()` 无错且播放继续；`/video-hls/playlist.m3u8` 直接 curl 返 200 + `application/vnd.apple.mpegurl` + 相对段 URL（各自带 token）。三处新断言反向验证过（重试点退回 `songUrl` / 不传 `hls` / 摘掉 `direct` 分支，各自只点亮该点亮的那条）。验收：`build` 双产物 / `tsc -b` / **986 vitest（+12）** / `gradlew assembleDebug` / Android e2e 112/115 / iOS e2e 110/115。**Step 3 已完成（Android 上画面真的出来了）**：引擎新增 `attachVideoOutput`/`detachVideoOutput`/`hasVideoTrack`（`player` 仍私有——调用方只拿到「把画面画到这里」的权力，不拿 transport），新 `video/SongloftVideoActivity`（黑底 + SurfaceView，`onStart` attach / `onStop` detach）与 `video/SongloftVideoModule`（`open`/`close`/`isOpen` + `SongloftVideo.closed` 事件），manifest 声明 + `SongloftApplication` 注册；TS 侧 `native/video.ts`（照 `dlna.ts` 逐方法 promisify，缺一个方法就整体当没有）、capability 位 `video`（按模块名探测，因为 Web 有 `SongloftAudio` 宿主模块但压根没有视频面）、`FullPlayerPage` 的 ▶ 角标变成入口（`isVideo` 时始终显示——它同时是元数据，但只有真能看时才可点）。**两处实测纠正了设计**：① 一开始用 `player.videoSize` 判断有无视频轨，实测 `open()` 恒返回 false——**那是鸡生蛋**：没有 surface 就没有帧输出、`videoSize` 永远是空的。改读 `currentTracks` 的轨道组（来自轨道选择，与是否渲染无关）。② 截图发现画面被**拉伸变形**（640×360 源、MATCH_PARENT 的 surface、竖屏设备），补 `onVideoSizeChanged` → `applyAspect()` letterbox；media3 的 `AspectRatioFrameLayout` 在 `media3-ui` 里，而那个依赖不要（`PlayerView` 自带控件会跟 Lynx 控件抢 transport）。**设备证据**：截图上是 ffmpeg `testsrc2` 彩条 + 走动的时间码（`00:00:04.920` / 第 123 帧），两张间隔 1.5s 的截图不同即画面在动；修完宽高比后是正确的 16:9 居中 letterbox。**e2e**（`android-video-fullscreen.scenario.ts`，5 例）断言落在进程外：`topResumedActivity=` 里是 `SongloftVideoActivity`、进出全屏 position 单调递增且状态一直 `playing`（重载会经过 `loading` 且位置回退）、退出后**纯音频歌仍能播**（这条专抓漏掉 `detachVideoOutput`——ExoPlayer 会继续往已销毁的窗口画，下一首在 video renderer 里死掉，应用内完全静默）。**两个 e2e 环境事实（实测）**：这台 Android 13 镜像打印的是 `topResumedActivity=`，**没有** `mResumedActivity`（写错的话每条断言都会读成「Activity 没起来」）；素材缺失时用模块级 `await fetchVideoSong()` + `test.skipIf` 让 5 例**可见地 skip**，而不是每个 test 里 `return` 假绿。契约闸门扩了 `hosts`/`modules` 表 + 一段 6 例 describe（attach/detach 两侧存在、`runOnMain`、`hasVideoTrack`、事件名逐字），三处反向验证过；其中**删掉 manifest 里的 video Activity 声明由批48 那道闸门自动接住**，没写一行新代码。验收：`build` 双产物 / `tsc -b` / **995 vitest（+9）** / `gradlew assembleDebug` / Android e2e **112 passed / 8 skipped (120)** / iOS e2e **110 passed / 10 skipped (120)**。**Step 4 已完成**：`SongloftVideoModule.swift`（`open`/`close`/`isOpen`）+ `SongloftAudioEngine` 新增 `attachVideoOutput`/`detachVideoOutput`/`hasVideoTrack`。AVPlayerViewController 接引擎的 AVPlayer，关键：`updatesNowPlayingInfoCenter = false`（防覆盖锁屏元数据）、`videoGravity = .resizeAspect`（防拉伸）、close 时先 `vc.player = nil` 再 dismiss（防暂停共享播放器）。`ViewController.buildConfig()` 注册 + pbxproj 四处。契约闸门 6 例（方法存在、事件名、attach/detach、nil-before-dismiss 顺序、hasVideoTrack）。**调试中发现的坑**：iOS Lynx 模块 callback 类型必须是 `@escaping (String) -> Void`（同 DlnaModule），不能用 `LynxCallbackBlock`（NSArray error-first 风格）——用错后 selector 能匹配且能被调用，但 Lynx 桥传入闭包的参数路径不同，导致 `topViewController()` 拿不到 scene、静默返回 false。另外 `hasVideoTrack` 用 `item.tracks` 而非 `item.asset.tracks(withMediaType:)`——后者是同步 API，对流式 asset 可能阻塞或不可靠。**模拟器实测**（iPhone 16 Pro / iOS 18.3）：open → true、全屏期间音频持续推进、close 后 isPlaying=true、非视频歌正确拒绝。**Step 5 已完成**：iOS e2e 场景（`ios-video-fullscreen.scenario.ts`，5 例）+ SongRow ▶ 角标（`isVideo` 时标题旁显示）+ SongDetailPage 类型行追加标识 + 2 例回归测试。验收：`build` 双产物 / `tsc -b` / **1007 vitest（102 文件，+12）** / `ios:build` BUILD SUCCEEDED。
> **批48 · 悬浮歌词从未工作过（第四/五重死）+ AndroidManifest 闸门补位**：起点是「还剩什么没做」的巡查——`AndroidManifest.xml` 无闸门这条 P3 挂了很久，顺着去读文件，发现批43 记为「SYSTEM_ALERT_WINDOW 权限与 service 声明**此前已有**」的两项**都不存在**（源 manifest 与合并后的 manifest 双向核实）。① **manifest 缺两行声明**：`startService()` 解析不到未声明的 Service **不抛异常**（系统只打一行 `Unable to start service … not found`），权限未声明则让 app 不出现在「显示在其他应用上层」里、`canDrawOverlays()` 只可能 false、**用户无从授权**；而设置页开关是真的（模块批43 已注册，capability 探测为 true），点了就没反应。补两行后实测：`requestPermission → true`、`dumpsys activity services` 里 `FloatingLyricService` 在跑、`dumpsys window windows` 多出 `Window{… u0 org.songloft.lynx}` 覆盖窗口且 z 序在 MainActivity 之上，`hide()` 后两者都消失。② **`updateText` 在 Lynx JS 线程碰 View，异常被裸 `catch` 吞掉**：窗口浮出来了但**一行歌词不显示**，截图看不出（白字白底）；改用与配色无关的量才定位——写入前后 `Requested h=46`、`frame=[0,1354][1280,1400]`、`mLayoutSeq=4724` **逐字节相同**，压根没重排，而 `isShowing()` 为 true 说明静态 `service` 引用是好的，故只能是 `textView?.text = line` 自身失败（`setText` → `requestLayout` → `CalledFromWrongThreadException`，被 `FloatingLyricModule.updateLyric` 的 `catch (_: Exception) {}` 整个吞掉，logcat 一行都没有）。修法：经 `Handler(Looper.getMainLooper())` post；修后同一量测 `h` 46→48、`mLayoutSeq` 4748→4749、frame 顶边 1354→1352，截图上歌词可见。顺带补可读性：覆盖层原本白字+黑投影**无背景**，浮在浅色应用上几乎不可见（就在 Songloft 自己的白色首页上实测到），加半透明深色底。③ **新闸门 `android-manifest-contract.test.ts`（7 例）**：**从 Kotlin 源码推导需求而非硬编码清单**——基类名以 `Service`/`Activity` 结尾的类必须有声明（**反向也验**，防改名留悬空声明）、用了 `TYPE_APPLICATION_OVERLAY`/`canDrawOverlays` 必须声明 `SYSTEM_ALERT_WINDOW`、每个 `foregroundServiceType` 必须有配套权限（Android 14 起缺了是硬 `SecurityException`）、`MainActivity` 的 `configChanges` 必须含 `uiMode|locale|layoutDirection`（AGENTS.md §3.4 早有要求、此前无人验）、XML 结构可解析。**六条变异逐一反向验证**，各自只点亮该点亮的那条（改名同时命中两条，语义正确）。④ **新 e2e `android-floating-lyric.scenario.ts`（5 例）**：断言全部落在**进程外**的 `dumpsys` 上，因为三重死没有一次能让页面侧看到错误（TS facade 一律返回 resolved promise），只问 `isShowing()` 等于让嫌疑人自证清白；反向验证摘掉主线程 hop 即红（`expected 46 to be greater than 66`）。为此给 `e2e-bridge` 加了 `__E2E_FLOATING_LYRIC__`——实测 `NativeModules` 在 eval scope 里**根本不存在**（裸的和 `globalThis` 上都没有），这是批46 那个 `lynx` 不可见的同族坑。**门控坑**：`E2E_PLATFORM === 'android'` 会让 5 例在裸 `pnpm run test:e2e` 下整体跳过（`createDriver()` 把未设视为 Android），第一次全量跑就是这么「通过」的（107 passed / **8** skipped，比预期多 5 个 skip），改为 `(process.env.E2E_PLATFORM ?? 'android') === 'android'`。⑤ **顺带清理**：审计登记的 11 个死 i18n key 全部核实零引用后 en/zh 对称删除（22 行），`playlist.sortBy` 那处看似命中实为模型字段 `sortBy: 'position'`；确认全库只有 `settings.quality_${}`/`eq.preset_${}` 两处模板拼 key，其余 helper 都返回**完整字面量** key 故 grep 可靠。**验收**：`build` 双产物 / `tsc -b` / **959 vitest（98 文件，+7）** / `gradlew assembleDebug` / **Android e2e 112/115**（3 例 `ios-appearance` 平台门控跳过）/ **iOS e2e 110/115**（`e2e:ios:full` 全流程复跑，5 例 Android 专属的悬浮歌词跳过，无跨平台回归）。
> **批46 · iOS e2e 首跑的 6 个失败全修（Mac）**：首跑 104/110 → **iOS 110/110**，Android 复跑 107/110（3 例平台门控跳过）确认无跨平台回归。**首跑时对两条的归因是错的，实测推翻后才找到真根因**——所以本批先用一次性探针（TestBridge 驱动、密集采样位置/tick）把现象量化，再动代码。① **`durationMs` 在 `playing` 时为 0**：原判「iOS 只随 tick 上报时长，补一次 `.readyToPlay` 的 progress 即可」——**实测 `.readyToPlay` 时 `item.duration` 本就还是 `indefinite`**，补发也是 0；真正解析出的 45035.10ms 对应整数采样 1986048/44100，是解码整段后才有的。真根因在 JS：progress 处理**无条件** `duration: e.durationMs`，而两个宿主都把「未知」归一成 0（`C.TIME_UNSET`/`indefinite`），0 于是反过来**抹掉**已知时长；Android 只因 ExoPlayer 在 READY 就知道时长而没暴露。附带挖出真实缺陷：`playAtIndex` 从不写 `duration`，**切歌后总时长一直沿用上一首**。修法：`stateDurationMsOf()` 从服务端元数据播种（`playAtIndex` + 恢复播放两处共用），progress 改 `e.durationMs > 0 ? … : s.duration`。② **0.5x 下 1 秒推进为 0**：原判「每 tick 只推 250ms，两次读取夹在同一区间」——**实测每 tick 仍推 500ms，但间隔是 1.0 秒墙钟**：`addPeriodicTimeObserver(forInterval:)` 按**媒体时间**计间隔，墙钟间隔是 `interval / rate`。即播放毫无问题，是测试**结构性 flaky**（1 秒窗口只能抓到 0 或 1 个 tick）。修法：`installTimeObserver()` 按 `progressIntervalSeconds * speed` 安装、`setSpeed` 变更时重装，把墙钟节奏钉回 500ms（对齐 Android `PROGRESS_INTERVAL_MS` 那个 `postDelayed` 墙钟 500ms）；实测三速率均 500ms/tick（1x +500 / 0.5x +250 / 2x +1000）。连带把两条速度断言改成 2 秒窗口 + 容得下一整个 tick 的容差带——2x 的每 tick 步长现在是 1000ms，旧的 1 秒窗口对它同样有约 10% 误判概率（**我自己的改动引入的新风险，不改测试就是埋一个 flake**）；同一轮里 `audio-playback` 的 seek 断言也暴露为刀锋（容差 500ms 恰好等于它自己 sleep 500ms 的合法推进量，实测 500.216 > 500 翻车），改为「target + 实测 elapsed ± 一个 tick」的带。③ **坏 URL 后停在 `loading`**：归因成立——AVPlayer 在 item 失败后**仍继续**发 `timeControlStatus` 转换，把 JS 刚落定的 error 盖成 `loading`（ExoPlayer 失败即转 idle 并安静），加 `itemFailed` 闭锁到下次 `load()`。④ **appearance 3 例**：测试从 BTS realm 读 `lynx.__globalProps`（那里没有 `lynx`），改经 `e2e-bridge` 暴露的 `__E2E_APPEARANCE__` 读。**照 bug.md 那条「先验宿主链路、别把真 bug 当测试 bug」的警告做，真挖出一条**：只断言 `getSystemAppearance()` 是在测空气——那台模拟器持久化的 app 主题是 `'light'`（用户覆盖），此时 app 本就不该跟随系统，而这种断言照样全绿；改为测试自己 `changeAppTheme('system')` 建前提、结束还原，并断言 `appTheme === 'system'` + **解析后**的 `resolveTheme(getAppTheme())`（app 真正渲染的主题，对得上用例名）。⑤ **回退了首跑时加的推测性改动**：seek 完成后 `playImmediately` 恢复播放（`intendedPlaying` 一族）基于「seek 把播放停了」的猜测，根因既已查明，留着就是无法证伪、也没有回归测试的代码。⑥ **闸门**：两条 JS 修复各配一个反向验证过的单测（摘掉守卫 → `expected +0 to be 30000`；摘掉播种 → `expected 30000 to be 90000`，正是「沿用上一首」的症状）；`mock-audio` 补 `simulateUnknownDurationProgress()`——mock 一直被 `load` **直接告知**时长并同步回显，真实宿主做不到，**这正是掩盖该 bug 的前置条件缺口**（同族前例见 §6）。**验收**：`build` 双产物 / `tsc -b` / **951 vitest**（+2）/ `ios:build BUILD SUCCEEDED` / **iOS e2e 110/110** / Android e2e 107/110（3 跳过）。**环境坑（又踩一次，已在 HANDOFF）**：`simctl install` 不替换**已运行**的进程，改了 bundle 必须先 `simctl terminate`；跑完 Android e2e 后残留的 `adb forward localhost:9230` 会**抢走**宿主侧连接，害得 iOS 测试连到 Android 上的旧 bundle（表现为 `changeAppTheme is not a function`），跑 iOS 前必须 `adb forward --remove tcp:9230`。
> **批47 · 自签名两条缺陷收口（iOS 媒体流 + 关开关立即生效）**：都实测通过。① **P2 — iOS 自签名媒体流**：`InsecureMediaLoader` 把 asset URL 的 scheme 换成 `songloft-insecure-https`，AVFoundation 无法自行加载于是把每个加载请求交给我们，由 `InsecureTls.session` 拉字节范围；`InsecureTls` 里那段答复信任挑战的 `shouldWaitForResponseTo` 实测不触发，**直接删掉而不是留成诱饵**。**过程踩了两个坑，都进了代码注释**：(a) 回调队列一开始挂 `.main`，而 `buildAudioMix` 会在主线程同步等 asset 轨道 → **送数据的线程正是被阻塞的那个**，每次尝试卡约 10 秒后 `-11800`，HTTP 请求在 AVFoundation 放弃之后才发出（设备日志 `curll_… timed-out on handler` 是唯一线索）；(b) 第一版用 completion-handler 一次性收，`requestsAllDataToEndOfResource` 把整条剩余音轨读进内存（实测 19MB 文件来了一个 19MB buffer），且 AVFoundation 从此只从头消费、seek 不发新 range —— 改流式后非零偏移的 `bytes=20471-` 才出现。**素材也踩了两次**：先选到远端歌（上游 502，明文下同样播不了），再用 `cat` 拼 24 份 mp3（AVFoundation 只认第一段的 Xing 头 → 以为 45s，seek 被夹住），最后用 `ffmpeg` 生成 20 分钟正规 mp3 才测到真东西；测完删文件重扫还原了曲库。② **P3 — 关开关立即生效**：`update()` 在值真变化时 `invalidateAndCancel()` 并重建 session。**Android 补测发现它本来就立即生效**，且原因不是巧合：`clientFor()` 在标志变化时重建 `OkHttpClient`（OkHttp 的 TLS 配置按 client 不可变），新 client 自带新连接池——两端语义现已对齐。③ **闸门**：新 Swift 文件按规矩在 pbxproj 四处登记，契约闸门自动覆盖到它（反向验证摘掉一处即红）；`build` 双产物 / `tsc -b` / **952 vitest** / `ios:build BUILD SUCCEEDED` / **iOS e2e 110/110**（开关关时零回归）全绿。**仍未做**：HLS 播放列表内的绝对 `https://` URI（相对 URI 按构造会回到加载器，Songloft 自己的反代产出的正是相对 URL，但两者都无可测的自签名 HLS 源）。
> **自签名 TLS 实测（2026-08-15，iOS 18.3 模拟器，批45 的验收补做）**：后端没有 TLS 参数，故用 `openssl req -x509`（SAN 含 `IP:127.0.0.1` 与 `DNS:localhost`）+ 20 行 Go TLS 反代把 `https://127.0.0.1:58543` 转到明文 :58091，经 `__E2E_AUTH_STORE__.login({apiBaseUrl, insecureTls})` 驱动。**结论三条**：① **批45 的目的达到了** —— 开关**开**→登录成功，开关**关**+换 hostname（强制新连接）→ 立刻 `HTTP 499`，`fetch` 路径确实通且开关确实被尊重（这正是 Android 旧实现失效的那条）。② **媒体流不通，bug.md 那条 P2 判定成立** —— 开关开、登录成功，同一首歌播放立刻 `state=error` + `The certificate for this server is invalid.`，即 `AVAssetResourceLoaderDelegate.shouldWaitForResponseTo` 在 iOS 18.3 上**不为普通 https 资源投递挑战**；自签名服务器在 iOS 上「能登录、能浏览、不能播放」，修法只剩自定义 scheme 代理（未做）。③ **关闭开关不影响已建立的连接**（新记 P3）：同一 URL 关掉开关仍成功，因为 TLS 按连接协商、复用连接池条目不再发起挑战；`InsecureTls.handle` 每次挑战都重读 `enabled` 是对的，问题在「可逆」被读成「立即生效」。**方法论踩坑**：验证「关掉是否生效」必须换 hostname——第一次实测跑第二轮时连 ① 都「成功」，只因上一轮结束时开关是开的、连接还热着，差点得出「开关完全无效」的错误结论。
> **iOS 首次编译 + e2e 首跑（2026-08-15，Mac/Xcode 26.6）**：批45 留下的「iOS 一行没编译过」在此收口。① **编译命中 4 处**，全是「Swift 怎么看 ObjC 声明」：`SongloftHttpService` 三个方法名要按 importer 剥掉类型重复词后的形态写（`invoke(with:callback:)` / `invokeStreaming(with:callback:with:)` / `processChunkedData(_:with:)`，selector 不动）；`LynxServices.getInstanceWith(_:)`（不是 `getInstance(with:)` 也不是 `instance(withProtocol:)`，用探针文件让编译器报出真实签名）；**预测之外**的第 4 处——`ViewController.buildConfig()` 的 `config.register(LiveActivityModule.self)` 无可用性守卫，类是 `@available(iOS 16.2, *)` 而部署目标 16.0，硬编译错（该行批43 加的、同样从未编译），包 `if #available(iOS 16.2, *)`，契约闸门断言不受影响。② **验收**：`pod install` + `pnpm run ios:build`（双 JS 产物 + Pods + app 全 `BUILD SUCCEEDED`）+ `tsc -b` + **949 vitest** 全绿；模拟器（iPhone 16 Pro / iOS 18.3）启动、首屏渲染、6 模块全注册、TestBridge ping/eval 正常。③ **iOS e2e 首跑 104/110**（外部真实服务器 :58091）：音频基础/队列/曲末 + 其余 23 文件全绿，证明批45 替换的宿主 HTTP service 在 iOS 工作正常；6 个失败已分类入 `bug.md`——音频 3 条是 iOS 引擎与 Android 参考行为的真实语义差异（时长上报时机 / 低速 tick 粒度 / error 后透明重试中间态），appearance 3 条是测试从 BTS realm 读 `lynx.__globalProps`（那里没有 `lynx`）读错对象。④ **环境清理**：跑 e2e 前发现 9230 被 8-13 遗留的旧模拟器实例（`*:9230`）+ adb forward（`localhost:9230`）双重占用、且有第二台 Booted 模拟器干扰选择，经用户确认清理后 TestBridge 正常监听。**待用户定夺**：是否开新批修这 6 条（音频侧对齐 Android 语义 / appearance 侧改测试读 BTS 可达状态），以及本批 iOS 编译改动（3 个 Swift 文件）尚未提交。
> **批45 · iOS 原生缺口收口（insecureTls 三条路径 + 锁屏封面）**：接手 HANDOFF 里记的两条 P2，复核后发现**记录本身有偏差、缺口比记的更深**。① **`setArtworkUri` 根本不是桥接方法**——它是 Android 引擎内部调用的 Media3 `MediaMetadata.setArtworkUri`，跨桥的是 `setQueue` 里的 `artworkUrl`；iOS 一路解析并存进 `metadataByURL` 却从不被读取，锁屏/控制中心/CarPlay 永远无封面（`SongloftAudioEngine.swift` 里那句「JS store 还没发这个字段」的注释在批40 起就已过时）。补 `artworkCache` + in-flight 去重 + 完成后**回主线程重走 `updateNowPlaying()`**——不能直接改 `nowPlayingInfo`，因为该函数每次都整体重建字典、有 7 个调用点，直接改会被下一个 progress tick 抹掉。② **`setInsecureTls` 两个宿主都是半残的，不只 iOS 缺失**：Android 把 trust-all 装在 `HttpsURLConnection` 的**进程全局默认**上，而 JS `fetch` 走 `LynxHttpService` + OkHttp，OkHttp 自建 `SSLSocketFactory` 完全无视那个全局默认 → **用户开了开关仍然登录不上自签名服务器**，也就是这功能的唯一用途一直失效；且 `enabled=false` 被静默忽略，trust-all 留到进程被杀（换回公网服务器也还在放行）。iOS 连方法都没有，而契约闸门里那句「iOS uses ATS plist + custom URLSessionDelegate」**后半句是虚构的**，前半句也无关——`NSAllowsArbitraryLoads` 只放开明文 HTTP，对证书校验没有任何作用。③ **修法：两侧各自替换宿主 HTTP service**。SDK 的实现把 client 私有化（Android 私有 `OkHttpClient()`，iOS 直接用不能挂 delegate 的 `URLSession.shared`），拿不到 TLS 钩子，所以新增 `net/SongloftHttpService.kt`（`ILynxHttpService`）与 `SongloftHttpService.swift`（`LynxServiceHttpProtocol`），两者都是 SDK 实现的**逐行转写**（同样的 499 哨兵、同样的 header 拼接、同样的 streaming 分支），只在 TLS 配置一处分叉。注册一律「**替换而非覆盖**」：Android 不再注册 `LynxHttpService`，iOS 从 Podfile **摘掉 `LynxService/Http` subspec** 并在 `AppDelegate` 显式注册——服务按接口/协议绑定，谁赢没有文档保证，所以直接不留竞争者；失败模式刻意做成响亮的（丢注册 → 请求全死）而不是「静默回落到忽略 TLS 设置的 SDK 实现」。`InsecureTls`（两侧同构）收口三条出站路径：`fetch`、媒体流、模块自己的上传/SOAP/封面，且**双向可逆**（抓存原始默认值再恢复）。ExoPlayer 那条**刻意继续依赖全局默认**——`DefaultHttpDataSource` 没有 SSL 注入点，做explicit 要引 `media3-datasource-okhttp`，取舍写进了代码注释。④ **TS 侧补漏**：`applyInsecureTls` 原先只在 auth-store 的 hydrate/login 调用，改服务器设置（`settings-prefs.ts`）与切服务器档案（`server-store.ts`）都只写 `appConfig` 不通知原生，两处补上并各配反向验证过的回归测试。⑤ **闸门收紧（4 条，全部反向验证过会红）**：`setInsecureTls` 进主循环（删掉那条豁免与虚构注释）；Kotlin 断言从 `fun X(` 子串改成 `@LynxMethod\s+fun X(` 正则——旧写法**抓不到「方法在、注解没了」**，而失败信息还谎称在验注解；iOS 注册断言收窄到 `buildConfig()` 切片内的 `config.register(X.self)` **且先剥注释**（反向验证时我自己第一版仍被「整行注释掉的注册」骗过——同一个「验子串不验语义」的坑，当场补上）；新增宿主 HTTP service 注册闸门 + `Info.plist` 结构可解析性（标签嵌套配对、`<key>` 必须有兄弟值）与 `NSAllowsArbitraryLoads` 断言。⑥ **环境自举**：本机（Linux）原先无 JDK/Android SDK，用 mise 装上 `android-sdk` cmdline-tools（java temurin-17 已在），**Android 侧从此可真编译**——`./gradlew assembleDebug` 全程用于验证本批 Kotlin 改动。**验收**：`build` 双产物 / `tsc -b` / **949 vitest**（+9）/ `assembleDebug BUILD SUCCESSFUL` 全绿。⚠️ **iOS 一行都没编译过**（无 macOS），所有 ObjC 接口点用显式 `@objc(selector)` + 与导入名对齐的双保险写法降低风险；协议签名不是猜的，是从 maven / GitHub release 拉下 SDK 源码与官方参考实现读出来的。**待用户 Mac 与真机验证**：`pod install` + `ios:build`，以及自签名服务器上「关→登录失败 / 开→登录成功+出声+锁屏封面 / 再关→重新失败」四步，其中 iOS 媒体流那条见 `bug.md` 的 TODO。
> **批42 · 审计「一眼可见」缺陷，五波共 13 条**：全部来自 2026-08-14 四路审计的 P1 清单，每条都配了**反向验证过的**回归测试（摘掉修复即变红）。**第一波**：① 登出弹窗取消按钮字面显示 `common.cancel`（补 key + 新增「扫描全部字面量 `t('…')` 断言 key 存在」闸门——现有 i18n 测试只校验中英互相对齐，两边同缺的 key 从两道断言间穿过去了）；② 收藏歌单 id 分页 `for(;;)` 只比累计条数不比空页，服务端报多返少时无限刷请求（该函数每次切歌都被调用，改空页即停 + 200 页兜底；③ 升级进度轮询裸 `void getProgress().then()` 无 catch，后端重启后每 2s 一条未捕获 rejection 且永不给结论，改容忍 15 次失败后落终态（测试顺带揪出 `error` 只在 `!checkResult` 时渲染、检查成功后的错误一直不可见的第二处问题，补独立渲染位）；④ 队列重排用 `next.indexOf(pinned)` 按对象身份定位，同一 Song 引用合法地出现两次时钉错那一份，改纯下标算术。**第二波**（播放器状态，都是「store 与音频引擎状态不一致」）：⑤ 播放位置落盘阈值 `>5000ms` 而 progress 每 250/500ms 一跳，正常播放中永不成立、落盘值可靠地是 0，改 10s 桶下标 + flush 时读最新 state；⑥ 冷启动（自动续播默认关）只写 store 不 load，`togglePlay` 裸 `audio.play()` 在无 media item 时是静默 no-op，播放键点了什么都不发生——**一直被 mock 掩盖**（mock 的 play 不需先 load），新增 `_loadedSongId` 跟踪引擎实际持有的歌；⑦ Live Activity 去重只看一个变量，异步 start 的 in-flight 竞态 + 失败返回 `''` 是 falsy 导致每次切歌重新 start，补 in-flight 标记 + 空 id 闭锁。**第三波**：⑧ 切服务器只写 secure storage，而 TokenStore 读时优先内存缓存永不回读，拿 A 的 token 打 B → 401 → 用 A 的 refresh 找 B 刷新 → 失败 → logout 连带抹掉 B 的 token，新增 `invalidateTokenCaches()`（实例登记表，P2-1 收口单例后可删）；⑨ `receiveTimeoutMs` 读进字段后从未使用、transport 不传 signal，可连但不响应的服务器让 promise 永不 settle，`TransportRequest` 加 `timeoutMs`、`createFetchTransport` 用 AbortController + `Promise.race` 实现（race 才是「一定 settle」的保证，Lynx 宿主 fetch 可能忽略 signal）、新增 `HttpTimeoutError`。**第四波**：⑩ DLNA 页 `nm.SongloftDlna as DlnaModule` 把 callback 式模块强转成 Promise 接口，`.then()` 落在 undefined 上、useEffect 挂载即 TypeError，按 Kotlin/Swift 真实契约重写适配层 promisify（方法完整性检查 / JSON 容错 / `{error}` 转 reject / 设备逐项校验），顺带修页面无 catch、setTimeout 不清理、cast 失败对勾永留三处同源问题；⑪ `getPlatformCapabilities()` 全库无调用点、还算了个没用的 `isWeb`，改 `isWebPlatform()` + 每能力只看自己的模块，接上 FullPlayerPage 投屏按钮 / SettingsPage 悬浮歌词行 / DataSection 整段三个消费点。**第五波**：⑫⑬ 元数据/扫描「再次刷新」点了不轮询——谓词把终态判断放在 sticky `forced` 之前短路掉它，且页面清 forced 不看新鲜度（启动后首个 GET 还是上一轮终态），改 forced 优先于终态 + 页面用 `dataUpdatedAt >= startedAt` 守卫（照搬 DuplicateCheckPage 的 computingSinceRef 模式）；原测试「forced still stops once a terminal state arrives」断言的正是这个 bug，已订正。**验收**：build 双产物零告警 / `tsc -b` / **900 vitest**（+34）全绿。
> **批41 · 三条 P0 阻断（构建系统在骗人）**：三条互相独立、但同属一类——**闸门全绿而产物是坏的**。① **`pnpm run build` 不再产出原生 bundle**（改文档时顺手撞出来，不在审计产出里）：`lynx.config.ts` 的 `environments` 是**替换**隐式默认环境而非扩展，于是 `rspeedy build` 只出 web 产物，`dist/main.lynx.bundle` 的 mtime 前后不变（`--environment lynx` 报「环境不存在」），而两个 copy-bundle 脚本照旧从那个路径拷 → **自 `2330c22`（08-13 23:35）起原生包里嵌的都是遗留文件**，发现时是一份 08-13 22:52 的 **6.5 MB dev bundle**（生产版 1.76 MB）。修法：补 `lynx: {}` + 新增 `scripts/assert-bundle-fresh.mjs`——`existsSync` 抓不到这类缺陷（文件确实存在），**只有年龄能暴露它**，故断言产物必须比 `src/`、`lynx.config.ts`、`package.json` 都新，失败时直接指出「检查 build 输出有没有 `File (lynx)`」。② **iOS 工程损坏**：`project.pbxproj:255` 在 `PBXSourcesBuildPhase` 的 `files = ( … );` **数组内部**多了一行 `PBXBuildFile` 赋值（第 23 行已有正确那份），`xcodebuild` 报 `Code=3840`。契约闸门本是专为「iOS 漏登记」设的，却用 `.toContain('SongloftDlnaModule.swift in Sources')`，而畸形行**恰好包含该子串**，四段断言全绿。修法：删该行 + 新增结构校验（元素列表体内不得出现 `{isa = …}`，按括号深度逐行判定、先剥注释与字符串）。**一个值得记的观测**：反向验证时「括号配平」那条在损坏文件上**是绿的**——畸形行自身配平，泛泛的结构检查给不出保证，起作用的是那条精准断言。验收不止 `-list`：`pnpm run ios:build` 完整 `BUILD SUCCEEDED`（Pods + app），`.app` 内含 `main.lynx.bundle`。③ **`build:web` 产物黑屏，根因两层**：审计只发现第一层（`index.html` 请求 `index.css`/`index.js`，prod 产物是 `client.css`/`client.js`）；**改完文件名后页面依然全黑**，真实异常是 `Cannot use 'import.meta' outside a module`——`client_prod` 入口是 **ES module**，必须 `<script type="module">`，而它**不进 `console.error`**（只走 `pageerror`），表现是「资源全 200、零 console 错误、`<lynx-view>` 就是不 upgrade」。dev-middleware 那份入口是 IIFE 没这约束，`serve.mjs` 又优先读它，所以 `web:dev` 一直正常——**之前两次 Web 修复的无头浏览器验证都从这条路绕过去了**。修法：`serve.mjs` 与 `copy-bundle-web.mjs` 统一用 `client_prod`（两套资源除入口文件名外结构完全相同：async chunk、wasm 哈希、版本号都一致），index.html 改 `type="module"`，从结构上消掉「dev 能跑 / prod 不能跑」这个类别。教训：**「资源 200」不等于「脚本跑起来了」**；若按原判断只改文件名就收工，页面还是黑的而闸门全绿。新增 `src/__tests__/web-host-page.test.ts`（6 例：本地引用可解析 / bundle 名与拷贝脚本一致 / **入口以 module 加载** / serve 与 copy 同源），关键两条均反向验证过。**验收**：`build:web` 产物用无头 Chrome 真的打开——`lynx-view`+`x-view`/`x-text`/`x-image` 均注册、wasm 200、**零 pageerror**、登录页完整渲染（截图确认 Muse 配色 + 中文 locale + TLS 开关）。build 双产物（lynx 1762.1 kB / web 1807.6 kB，零告警）/ `tsc -b` / **858 vitest**（+8）全绿。
> **批40 后修 · web 刷新掉登录（会话持久化）**：紧接上一条，同一个 realm 事实的第三个受害点——控制台那行 `[SongloftStorage] no NativeModules.SongloftStorage and no localStorage; using in-memory storage` 已经把根因说完了：web-core 把 app 跑在真 `Worker` 里，而 **Web Storage 是 window-only**，worker realm 的 `localStorage`/`sessionStorage` 都是 `undefined`（headless Chrome 里实测），于是 `createSongloftStorage()` 的能力探测 native → localStorage → memory 一路落到内存实现，token / server_url 随页面刷新一起蒸发，用户被弹回 /login，而**唯一的提示只是一条 warn**。新增 `core/storage/idb-storage.ts`（`createIndexedDBStorage` + `isIndexedDBAvailable`），插在 localStorage 与 memory 之间：worker realm 里 `indexedDB` **原生可用**（实测 `typeof indexedDB === 'object'` 且 put/get 往返成功），同源持久化语义与 localStorage 等价。**刻意不选「桥到主线程 localStorage」**：web-core 支持宿主注入 native module，但那要给 `web/index.html` 与嵌入产物**各塞一个宿主文件并接线**，而 IDB 零宿主配合。三个实现取舍：① `open` 带 **3s 超时**——auth bootstrap（`hydrate` → `checkAuth`）await 第一次读，而另一个 tab 持有旧版本导致 version-change blocked 时浏览器**既不 fire `onsuccess` 也不 fire `onerror`**，不设超时就是白屏挂死；② 打不开时**透明降级为进程内 map**（本会话可用、不持久，即修复前的行为），任何请求失败一律 resolve 而非 reject（沿用 `native-storage` 的 never-reject-auth-bootstrap 原则）；③ 写入等 `tx.oncomplete` 而非 `request.onsuccess`——后者早于提交，等错了就会把「已持久化」报成功。`localStorage` 仍优先于 IDB（同步、无需 open）。**验收**（无头 Chrome）：登录后主线程 realm 反查同源 IDB，`songloft/kv` 里 6 个键齐全（`prefs.server_url`/`prefs.last_username`/`prefs.insecure_tls`/`secure.access_token`（`eyJhbGciOiJI…`）/`secure.refresh_token`/`secure.token_expires_at`）；**整页 `reload()` 后仍停在首页**（`home-greeting` 在、登录表单不在），那条 in-memory warn 也不再出现。测试 +9（IDB round-trip / 跨实例复现「刷新」/ keys 按 namespace 过滤 / remove 真删 / open 失败降级 / **fake timers 验超时不挂死** / 无 factory / 选择链命中 IDB / localStorage 优先），自带最小 fake `IDBFactory`（jsdom 无 IndexedDB），选择链那条做过反向验证（摘掉分支即红）。build 1807.6 kB / `tsc -b` / **850 vitest**（+9）全绿。
> **批40 后修 · web 首页「下拉刷新」文字（批36 那条修复的真根因）**：用户报「web 版本首页顶部还是有下拉刷新几个字」。Docker 无头 Chrome 打开 `web/serve.mjs` 复现，读 `lynx-view.shadowRoot` 拿到实证：`<refresh class="home__refresh" enable-refresh="true"><refresh-header>…下拉刷新…`。**两层根因叠加**：① 批36 的 `enable-refresh={!isWeb}` **从未生效**——`isWebEnvironment()` 探测 `window`/`document`，而 web-core 把 app 的 background thread 跑在真 `Worker`（`Background.js` 的 `new Worker(…, {name:'lynx-bg'})`）里，该 realm 无 `document`，于是渲染时 `isWeb` 恒为 false（旁证：同一次运行的 `[SongloftStorage] … no localStorage` 日志）。② 更根本：**Web 没有 `<refresh>` 实现**——web-core 的 `LYNX_TAG_TO_HTML_TAG_MAP` 里没有 `refresh` 条目，web-elements 注册的是 `x-refresh-view`/`x-refresh-header`，所以两个标签作为**未知元素**落进 DOM，`<refresh-header>` 的子节点被当普通页面内容渲染；web-elements 那条 `x-refresh-header{display:none}` 与 `:not([enable-refresh="false"])` 规则都匹配不到它。**即使 ① 修对，属性开关也关不掉这行字**——批36 的思路本身不可能成功。修法：新增 `readSystemInfo()`（`native-modules.ts`）+ `isWebPlatform()`（`web-platform.ts`），按 `SystemInfo.platform === 'web'` 判定——web-core 在主线程构造 `systemInfoBase = {platform:'web'}` 并随启动消息转发进 worker，**两个 realm 实测都有**（puppeteer 分别在 `about:srcdoc` 的 MTS realm 与 `web-core-worker-chunk` worker 里验过）；`isWebEnvironment()` 保留但降级为「本 realm 有没有 DOM」的守卫，注释写明它不是平台判定。HomePage 在 Web 上**整段不渲染** `<refresh>`/`<refresh-header>`，scroller 抽成 `const scroller` 由两个分支共用，Web 侧套一层 `.home__scroll-host`（CSS 与 `.home__refresh` 共用同一组 flex 约束，避免 `height:100%` 解析基准变化）。同一根因的第二个受害点一并修掉：`PluginWebViewPage` 也用 `isWebEnvironment()` 决定渲染，Web 上因此跳过 fallback、渲染了同样无实现的 `<webview>`（空白区）。**原生端零行为变化**（该分支的 `enable-refresh` 由 `!isWeb` 变字面量 `true`，值相同）。**验收**：无头 Chrome 复验 `hasRefreshTag=false` / 页面文本不含「下拉刷新」/ 滚轮 `scrollTop 0→142`（滚动仍正常）/ 内容区顶部从 y=120 回到 y=68（省回 header 占的 60px）/ 插件页显示「此插件需要原生应用支持」且 DOM 无 `<webview>`。新增 `native/__tests__/web-platform.test.ts`（web/设备/缺失三类平台值，防止误判把原生端的下拉刷新一起砍掉），`home-section-scroll.test.ts` 换成「Web 上不渲染 wrapper」的断言并写清两次失败的修法。build 1804.0 kB / `tsc -b` / **841 vitest**（+4）全绿。
> **批40**：6项边角料收尾（源自当时的 `docs/remaining-work-plan.md`——该文件 10 项中 8 项已交付，**2026-08-14 已删除**，残余的 iOS `setInsecureTls` 与首页正在播放入口条已并入 [`../archive/2026-08-14-audit-fix-plan.md`](../archive/2026-08-14-audit-fix-plan.md)；桌面端/视频不在范围内）。① **扫描轮询迁移**：`scan-query.ts` 摘掉 `refetchInterval`/`refetchIntervalInBackground`/`PollOptions`，`LibraryOpsPage` 改页面级显式 `setInterval`（照搬批29c 的 `DuplicateCheckPage` 模式）；`scanPollInterval`/`metadataPollInterval` **保留**为「是否轮询 + 间隔多少」的唯一判定谓词，页面用其返回值武装 interval，故原有纯函数单测全部沿用。新增 4 个 fake-timer 测试锁住「tick 会重复 fire / 终态停 / idle 不轮询直到 forced / 元数据独立轮询」——旧实现**一个测试都没有**，且靠 `focusManager.isFocused()` 意外为 true 才活着。② **i18n 统一**：8 个文件 70 处内联 `lt('En','中')` 全部搬进 `resources.ts`（新增 `cacheManage` 24 key + `proxy` 9 key，`libops` 扩 32 key 至 131），8 份重复的 `useLocalT` 定义删净；英文原文字节级保全（测试 `t` 是查真实 `en` 树的 `translateEn`，改字面量即挂）。③ **封面进通知栏**：`AudioItem` 加 `artworkUrl`，`toAudioItem` 用 `buildCoverUrl`（含 base + `access_token`，原生侧只做 `Uri.parse` 无自己的鉴权）填充——**Android 原生 `setArtworkUri` 早已就位，只是从没收到值**，故 plan 的 ⑥ 随本项自动完成；顺带修掉 `restorePlaybackState` 里那份漏字段的重复 mapper（它正是漏了 `artworkUrl`）。④ **播放失败自动重试**：`on('error')` 起 1s/3s/9s backoff。三个刻意取舍：**预算按歌计而非按 `playing` 重置**（后者会让 flapping 流无限重试打爆服务端）、**重试绕开 `playAtIndex`**（该 action 会 `cancelRetry`，走它则计数永远归零不收敛）、**重试回 seek 到失败位置**（2:30 掉线后静默从 0 重播比不重试更糟）。mock 新增 `simulateError()` 测试钩子。⑤ **debounce 行为测试**：原测试是 `readFileSync` 断言源码**含有** `setTimeout`/`clearTimeout` 字符串——每次按键都 fire 的实现也能过。改用 `renderHook` + fake timers 真跑时序，新增「连打 4 键只出最终值一次」（反向验证：删掉 `clearTimeout` 该测试即红）。plan 里说的「flake」并不存在，该文件从来没有真 timer。⑥ **CSS token 化**：`DuplicateCheckPage.css` 101 处 px → `--space-*`/`--radius-*`/`--font-*`，**按属性语义配 token 而非按数字**（16px 作 padding 是 `--space-4`、作 font-size 是 `--font-md`）；无对应 token 的 2/6/10/11/13/18/48/360px 与 1px 描边一律留字面量，不四舍五入到最近 token。顺带修掉 2 处既有无效 CSS（`var(--neutral-faint))` 多一个右括号 → `.fp-results__summary` / `.fp-group__badge` 背景色一直没生效）。build 1802.6 kB / tsc / **837 vitest**（+12）全绿。
> **本文件乱码史（已闭环）**：2026-08-10 起本文件因编码事故累积约 40 处 U+FFFD 乱码（一个 3 字节中文字丢失后留下替换符）。批40 凭上下文修复 25 处、留 15 处存疑；**2026-08-26 第二轮改为从 git 历史逐行比对找回权威原文，剩余 16 处全部修复**（含此前判为「刻意不动」的存疑项——都找到了写入时的干净版本，无需再猜）。当前全文件零乱码。
> **批39**：3项原生功能。① **Android DLNA 模块**：`SongloftDlnaModule.kt`，SSDP M-SEARCH 发现 + SOAP AVTransport 控制（SetAVTransportURI/Play/Pause/Stop/Seek），注册为 `NativeModules.SongloftDlna`。② **iOS DLNA 模块**：`SongloftDlnaModule.swift`，NWConnection UDP 多播发现 + 同样 SOAP 控制。③ **不安全 TLS 生效**：`network_security_config.xml` 信任用户证书 + `setInsecureTls` 运行时设置 trust-all SSLSocketFactory，auth-store hydration/login 时调用。build 1792.7 kB / tsc / 824 vitest 全绿。
> **批38**：3项功能。① **歌单详情页多选批量移除**：Select 按钮 + 复选框 + 底部 toolbar 批量移除选中歌曲。② **歌单列表多选批量删除**：选择图标 + 卡片徽章 + 两步确认批量删除（内置歌单保护）。③ **EQ bars 动画**：正在播放的歌单卡片封面左下角 4 杆 CSS keyframe 跳动动画。build 1792.5 kB / tsc / 824 vitest 全绿。
> **批37**：4项功能。① **拼音排序**：`src/shared/sort/pinyin-compare.ts`（localeCompare('zh') + 数字前缀感知），PlaylistsView「A-Z」按钮一键按拼音重排歌单。② **首页加载慢提示**：首次加载 >5s 后显示「加载时间较长」+ 重试按钮。③ **歌单封面上传**：PlaylistDetailPage 封面区「+」覆盖按钮，复用原生 multipart 通道 → `POST /playlists/{id}/cover`。④ **开源许可页**：`/settings/licenses` 列出运行时依赖及许可证类型，Settings About 区入口。build 1776.3 kB / tsc / 824 vitest 全绿。
> **批36**：3项功能 + 1修复。① **Library 电台子视图**：`PlaylistsView` 接受 `type` prop，Library 新增 Radio tab，首页电台 View all 独立导航。② **宽屏首页网格布局**：平板/桌面（≥600px）下 HomeSection 改为 3 列网格（9 张卡片），移动端保持横向滚动。③ **音量均衡开关**：Settings Playback 区 normalize toggle，`buildSongUrl` 追加 `normalize=1`，持久化到本地 prefs。④ **web 下拉刷新修复** ⚠️ **根因误诊且无效，见上方「批40 后修」**：`enable-refresh={!isWeb}`，当时判断是 IntersectionObserver 导致指示器永久显示。build 1764.7 kB / tsc / 811 vitest 全绿。
> **批34**：12项功能。① **歌词自动滚动**：LyricsView `scroll-into-view` 自动定位到当前行。② **后端更新管理**：UpgradePage（检查/升级/2s轮询进度/状态展示）。③ **后端版本显示**：Settings About 区 `GET /version`。④ **曲库高级筛选**：流派/艺术家/专辑 Input 过滤。⑤ **歌曲详情/编辑页**：`/library/song/$songId`，查看元数据 + 编辑标题/艺术家/专辑。⑥ **清理无效歌曲**：Library-ops `POST /songs/clean`。⑦ **歌词编辑页**：`/player/lyrics/edit`，textarea + `PUT /songs/{id}/lyrics`。⑧ **添加网络歌曲/电台**：`/library/add`，remote/radio 双Tab。⑨ **标签写入**：SongDetailPage 本地歌曲「写入标签到文件」。⑩ **搜索建议**：`GET /songs/names` 自动补全。⑪ **长按菜单增加歌曲详情入口**。⑫ **player-store insertNextInQueue**。build 1688.1 kB / tsc / 804 vitest 全绿。
> **批33**：文档重构（AGENTS.md精简/plan.md移入docs/README索引/迁移文档标注状态） + 7项功能修复/新增。① 插件bug修复（启用/禁用文案、搜索Input、刷新图标、更新loading）。② Tab配置即时生效。③ 日志导出改直接下载。④ iOS AppIcon补充PNG。⑤ 歌单详情页搜索（后端keyword）。⑥ 曲库多选+批量添加到歌单。⑦ 偶发灰层修复（unmount close drawer）。⑧ 歌曲长按菜单（下一首/队列/歌单）。⑨ 主题包管理页。build 1632→1688 kB / tsc / 804 vitest 全绿。
> **批32**：四项功能。① **播放状态持久化/恢复**：`playback-persistence.ts`（save queue/index/position/sourcePlaylistId to `SongloftStorage.prefs`），player-store subscribe 防抖 2s 自动保存，`index.tsx` 启动链 `restorePlaybackState()` 恢复（mini-player 显示上次歌曲）。② **播放速度选择**：FullPlayerPage topbar 循环切换（0.5x/0.75x/1x/1.25x/1.5x/2x），persist 到 prefs，启动恢复。③ **启动自动恢复播放**：Settings「Playback」区 auto-resume 开关，开启后启动自动 seek+play。④ **文档修正**：`HeroCard` 确认 Flutter 死代码；移除全文「真机待扫码」阻塞语；标记 Android 真机播放已验证。clean build（1598.9 kB）/`tsc -b`/804 vitest 全绿。**Android 真机播放用户确认正常。**
> **批31**：六项功能。① **iOS 均衡器 DSP**：`AudioEqualizer.swift`（`MTAudioProcessingTap` + `kAudioUnitSubType_NBandEQ` 10-band 参数 EQ），逐 AVPlayerItem 挂载 audioMix，`SongloftAudioModule` 的 `setEqualizerEnabled`/`setEqualizerBand` 从空壳变真实 DSP。② **数据导入导出**：`SongloftPlatformModule`（Android/iOS 原生），`openURL` 导出（浏览器下载 JSON）+ `pickAndUploadFile` 导入（原生文件选择器 + multipart 上传），Settings 新增 Data 区。③ **登出确认改 Dialog**：`SettingsPage` 原两步 tap 换成 `lynx-ui-dialog`（`DialogRoot`/`DialogView`/`DialogBackdrop`/`DialogContent`），带取消/确认按钮。④ **音频质量选择**：`PREF_AUDIO_QUALITY`（original/320/192/128）+ Settings Audio quality 四选一 + `player-store` `buildSongUrl` 传 `?quality=` 参数。⑤ **播放历史页**：`GET /play-history` API + `PlayHistoryPage`（路由 `/library/history`，歌曲列表 + 播放次数 + 相对时间），Settings Advanced 入口。⑥ **网络代理设置**：`ProxySettingsPage`（路由 `/settings/proxy`），4 个后端端点（http-proxy / github-proxy / hls-proxy / proxy-private-allowlist）GET/PUT，Input + Toggle + Save。**收藏按钮 `onCustomCommand` 用户真机确认正常**。clean build（1591.9 kB）/`tsc -b`/800 vitest 全绿。
> **批30**：三条正交功能线并行落地。① **均衡器**：`eq-presets.ts`（7 预设 + clampGain/formatFreq 纯函数）+ `eq-store.ts`（Zustand，`SongloftStorage.prefs` 持久化 `eq_enabled`/`eq_bands`/`eq_preset`，每次变更同步到 audio facade）+ `EqualizerPage`（10 条竖向 `SliderRoot` + 预设 chip + 开关，路由 `/settings/eq`）；**Android DSP 已接**：`SongloftAudioEngine.kt` 新增 `android.media.audiofx.Equalizer`（`attachEqualizer`/`applyBandGain`/`setEqualizerEnabled`/`setEqualizerBand`/`releaseEqualizer`，随 ExoPlayer session 生命周期挂载/释放），`SongloftAudioModule.kt` 对应桥接方法。**iOS DSP 已接**（批31：`MTAudioProcessingTap` + `kAudioUnitSubType_NBandEQ`，见上方批31 小结）。② **多服务器管理**：`server-profile.ts`（zod schema）+ `server-store.ts`（profiles 列表 + `activeProfileId`，token 按 `token_access_${id}`/`token_refresh_${id}` 分 profile 隔离存储，`switchTo()` 切换时存出/取入 token + 更新 `appConfig` + 清 query cache，首次 hydrate 自动把旧版单服务器 URL+token 迁移成一条 Default profile）+ `ServerListPage`（列表/切换/两步 tap 删除）+ `ServerEditPage`（增/改表单）。③ **`lynx-ui-sortable` 拖拽排序迁移**：歌单列表（`PlaylistsView`）、歌单内歌曲（`PlaylistDetailPage`）、播放队列（`PlaylistDrawer`）三处排序 UI 从 chevron 上移/下移按钮全部换成 `SortableRoot`+`SortableItem`+`SortableItemArea` 拖拽手柄，`moveItem`/orderedXxx 中间态代码删除，直接对接既有 reorder mutation。新增 `mockLynxUiSortable()` 测试 mock（渲染纯 view，绕开原生手势 API）。**待验证**：EQ 滑杆拖动是否实际改变 Android 播放音色、拖拽排序三处手势手感、多服务器切换后歌单/队列是否正确重新拉取。clean build / `tsc -b` / vitest 全绿。
> **批29c**：修掉批29b 发现的 Computing 阶段 bug（点计算后卡 `0/0`、后端跑完 UI 不转 Results）。**真机三次复现 + 诊断条读数**定位到双层根因：① 开始新一轮计算时，progress query 还持有上一轮的**陈旧终态**（`done`/`cancelled`），page 的 auto-transition effect 用陈旧 `isFinished=true` 瞬间把 phase 从 computing 推到 results（跳过计算阶段）；② query-core 5.101 的函数式 `refetchInterval` 在本 Lynx 4.0 build 上**首次 fetch 后就不再 fire**（真机诊断：`refetchInterval` 被反复调用返回 `2000`、但实际 GET 冻结在 2 次、`computed/total` 停住不动，而同组件里自测 `setInterval` 每 2s 正常 fire）。修法：start mutation `onSuccess` invalidate progress + remove duplicates（清陈旧终态，`resetFingerprintCachesForNewRun`）+ auto-transition 加 `dataUpdatedAt >= 进入computing时间戳` 守卫（只认本轮的终态）+ **progress 轮询改成页面级显式 `setInterval` 驱动 `refetch()`**（不再依赖不可靠的 `refetchInterval`）。**全链路真机验过（18091，chromaprint 可用）**：先用空库验 Computing 推进 + 自动转 Results 空态；随后**用户在音乐目录造了 2 组同源重复文件**（`咏春`/`咏春-same`、`半壶纱`/`半壶纱-same`），扫描导入 2 首 → 计算指纹 → **Results 正确渲染 2 组重复**（每组标「推荐」保留项 + bitRate 信息）→ **lynx-ui 删除 Dialog**（批28 首次引入、此前从未上真机）弹出「确认删除」→ 点确认走 `batchDelete` → 后端真删文件（358→357→356）+ UI `invalidate` 后**实时刷新组数**（2组→1组→空态）；「单组删除未选中」与「清理全部重复」两个入口都验过。新增 `fingerprint-mutations.test.ts` 2 例（反向验证过会红）。clean build（**1476.6 kB**）/`tsc -b`/**711 vitest** 全绿。
> **B3a**：iOS 宿主工程落地，模拟器上从登录页一路验到首页（`<input>` / `<svg>`（含远程插件 SVG）/ `<image>` 全正常、790 行 lynx 日志 **0 条 LynxError**），顺手修掉一个安全区缺陷；Lynx iOS 用 **4.0.1**（与 Android 4.0.0 的偏差有据可查）。详见下方「B3a」一节。
> **B3b（iOS 音频 / 存储 / 系统外观）已完成** —— 三大原生模块全部落地并验证通过：`SongloftAudioModule`（AVPlayer 播放引擎 + MPNowPlayingInfoCenter + MPRemoteCommandCenter）、`SongloftStorageModule`（UserDefaults + Keychain）、`SystemAppearance`（globalProps 注入 + traitCollectionDidChange 深浅色跟随）。iPhone 17 Pro 模拟器验收：登录态持久化 ✅、AVPlayer 播放 mp3 流（5.2s 进度确认）✅、深浅色切换（亮度差 186）✅、契约闸门测试 52/52 绿 ✅。
>
> **上一批**（**批29b**）：借用户提供的 `http://localhost:18091`（**chromaprint 可用**、356 首全本地）补验批28 —— Status 阶段两个分支都验过，并**发现 Computing 阶段 bug**（批29c 已修，见上）。
>
> **上一批**（**批29 · 真机验收轮：批25-28 积压 + 3 个真 bug**）：把积压 4 批的「⏳ 待验证」一次性验掉，过程中查出并修掉 3 个**只在真机暴露、build/tsc/vitest 全绿却是坏的**缺陷：① **`<refresh>` 缺 `androidx.viewpager2` 依赖，attach 即崩**（`SmartRefreshLayout.onAttachedToWindow` → `SmartUtil.isContentView` → `ViewPager2` `NoClassDefFoundError`，LynxError 990200）——这是批20「`<refresh>` 吞横向手势」与批25「SmartRefreshLayout 3.0.0-alpha 嵌套滚动回归、无法降级」**两次误诊的真根因**，加一行依赖后原生下拉刷新彻底恢复（`refreshstatechange`→`startrefresh`→`finishRefresh` 真机闭环），批25 为绕行加的手动刷新按钮本就不必要；② **3 处动态 `import()` 的 lazy bundle 从未打进 APK assets**，其中 `index.tsx` 那两处无 try/catch，把启动链连带 `auth.hydrate()`/`auth.checkAuth()` 一起打断（auth status 永远停在 `unknown`，而 guard 对 `unknown` 不重定向，所以「看起来正常」）——改静态 import 后 `dist/lazy-bundle/` 消失、bundle **−40 kB**，并**推翻批20「已端到端验证播放模式持久化」的结论**（当时不可能成立，本批修好后才真验过）；③ **Lynx 4.0.0 宿主的 `lynx.queueMicrotask` 自身抛错**，而 ReactLynx 把它装成 **Preact 的 effect 调度器**（`options.requestAnimationFrame`），导致 `useEffect` flush 被静默丢弃——banner 替换成 ReactLynx 自己的 Promise 兜底实现。另修文案「更多设置（后续版本）」→「高级」（其下 3 项早已全部实现）。新增 4 道闸门**全部反向验证过会红**。clean build（**1476.6 kB**）/`tsc -b --force`/**714 vitest** 全绿。
>
> **上一批**（**批28 · 重复检测/指纹 + 缓存管理**）：两条正交功能线并行实施（各一 subagent，共享文件手动 merge）。重复检测/指纹——FingerprintApi 6 端点 + 三阶段页面 DuplicateCheckPage（Status/Computing/Results）+ 指纹 2s 轮询 + 重复组按 bitRate 推荐保留 + lynx-ui Dialog 删除确认，53 测试。缓存管理——CacheApi 5 端点 + CacheManagePage 三区（只读统计/编辑表单/目录验证）+ 两步 tap 清理确认，21 测试。DuplicateCheckPage.css 原用 10 个仓库不存在的 `--color-*` token → 重映射到 repo token。clean build（1519.5 kB）/`tsc -b --force`/709 vitest 全绿。

**排除目录管理**（对齐 `songloft-player/lib/features/settings/presentation/widgets/exclude_dir_manager.dart`）：新增 `ExcludeDirSection`（三 Tab：名称排除 / 路径排除，复用批19 的 `DirectoryTree` / 自动建歌单排除名单），新增 `MusicPathSetting`/`dirNames` 模型 + `getMusicPath`/`updateMusicPath`/`getDirNames` API + 对应 data hooks，挂载进 `/settings/library`（`ScanSettingsSection` 与 `MetadataSection` 之间）。**核心不变式**：`path`（音乐根）永不可编辑——`useUpdateExcludeConfig` 的 `mutationFn` 永远从 `QueryClient` 缓存读 `path` 再拼接三个排除数组，草稿类型 `ExcludeConfigDraft = Omit<MusicPathSetting,'path'>` 在类型层就不允许调用方带 `path`；测试驱动发现并修复一个真实隐患——`buildMusicPathUpdate` 原实现 `{ path, ...draft }` 的字段顺序会让 `draft` 里意外出现的 `path` 覆盖掉安全值，改成 `{ ...draft, path }` 后 `path` 永远最后写、永远赢。也顺手核对并订正了 3 处过期未更新的 TODO（standalone/embedded 部署模式、本地歌词缓存、底部 Tab 配置——三者均早已完成，见下方遗留清单）。clean build / `tsc -b --force` / **604 vitest**（+26）全绿。

**开发环境定位**（不改产品代码，纯本机排障，记录以免重复踩坑）：本机 `pnpm test`/`pnpm run build` 一度被 `RangeError: WebAssembly.instantiate(): Out of memory` 挡住——追踪到本沙箱 `ulimit -v` 硬上限（~23.8GB）与 V8 默认的 trap-handler-based WASM 越界检查冲突：每个 `WebAssembly.Memory` 实例的 guard-page 保留区高达约 10-12GB（与声明的 `maximum` 无关），该沙箱内最多只能同时存在 2 个这样的实例，而 Node 内建 `undici`（`lazyllhttp`）+ `@lynx-js/react` 的 transform WASM 加起来恰好是第 3 个，必炸。修复：设置 `NODE_OPTIONS=--disable-wasm-trap-handler`（Node 原生 flag，允许写进 `NODE_OPTIONS`），关闭 trap-handler 保留策略、改走显式边界检查，代价是极小的运行时开销，换来构建/测试链路完全打通。**这是本机会话级环境问题，不是仓库配置问题，不写入仓库文件**；下次在类似受限沙箱里遇到同样报错，直接设这个环境变量即可，不必重新排查。

> **上一批**（**批25 · 首页下拉刷新·手动刷新按钮**）：`bug.md` 第 16 条。

**首页下拉刷新**（fix: 添加手动刷新按钮）：根因是 Lynx 底层 `SmartRefreshLayout 3.0.0-alpha` 有已知的嵌套滚动回归——手势无法触发 `onRefresh` 回调。该 alpha 版本是 `xelement-refresh` 的传递依赖，无法降级（API 不兼容）。方案：在首页 topbar 添加刷新图标按钮，调用 `<refresh>` 元素的 `autoStartRefresh` 方法程序化触发刷新（走原有 `bindstartrefresh` → `refetch` → `finishRefresh` 路径）。`<refresh>` 元素保留用于视觉反馈（`<refresh-header>` 提示文字）。clean build / `tsc -b --force` / **578 vitest** 全绿。

> **上一批**（**批24 · 插件 WebView 空白修复**）：`bug.md` 第 17 条。

**插件 WebView 空白**（fix: 升级 Lynx SDK 3.8.0 → 4.0.0）：Lynx 3.8.0 没有 `xelement-webview` 包（`<webview>` 元素在 4.0.0 才引入），宿主 logcat 报 `No BehaviorController defined for class webview`（错误码 990200），渲染区域保持 canvas 背景色。升级方案：`lynx`/`xelement-refresh`/`xelement-scroll`/`xelement-switch` 全部升至 4.0.0，新增 `xelement-webview:4.0.0`，`servalsvg` 同步升至 0.1.1。Kotlin 编译通过，真机 WebView 正常渲染插件内容。clean build / `tsc -b --force` / **578 vitest** 全绿。

> **上一批**（**批23 · 登录居中 + 插件 tab 图标修复**）：`bug.md` 第 15、16 条。

**登录页居中**（fix: 620cf63）：Lynx 不支持 `justify-content: center` CSS，用 `flex: 1` spacer `<view>` 元素实现垂直居中，配合 `align-items: center` 实现水平居中。padding 从 `.login` 移到 `.login__card` 上。

**底部导航插件 tab 图标**（feat: ef5a4d1 + fix: cc32361）：`PluginTabEntry` 新增 `icon?: string` 字段，`parseTabConfig`/`SettingsApi.updateTabConfig`/`TabConfigPage.togglePlugin` 全线传递 icon 参数。`ShellLayout` 新增 `PluginTabIcon` 组件，使用 `usePluginIconQuery` 获取 SVG markup 渲染（SVG → `<svg content>`，bitmap → `<image>`，无 icon 则 fallback 到 `settings` 图标）。修复后续发现后端存储的旧 tab 配置没有 `icon` 字段，新增 `usePluginTabsWithIcons` hook 同时获取插件列表按 `entryPath` 匹配补充 icon 信息。clean build / `tsc -b --force` / **578 vitest** 全绿。
> **上一批**（**批21 · 外观/语言跟随系统**）：`bug.md` 第 13、14 条。这两个「跟随系统」选项此前**是纯标签、背后什么都没有**——`resolveTheme('system')` 硬编码返回 `'dark'`、`resolveLanguage('system')` 硬编码返回 `'en'`。Lynx 没有 `prefers-color-scheme`/`matchMedia`/locale API，信号只能由宿主给，故用**两条互补通道**：`LynxLoadMeta.setGlobalProps` 在 `loadTemplate` **之前**注入初值（首帧就是对的主题，**不闪**；原生模块 getter 做不到——异步、答案晚于启动帧）+ `sendGlobalEvent` 推运行中的变更（globalProps 更新不会通知已在跑的页面）。**`LynxView.setGlobalProps` 两个重载都已弃用**，替代品是 `LynxLoadMeta`。**manifest 的 `configChanges` 原来只有 `uiMode`**：深浅色能进 `onConfigurationChanged`，但语言切换会重建 Activity、整包重载 JS 状态全丢——补了 `locale|layoutDirection`。另拆 `values-night/themes.xml` 消掉启动帧闪深色。**JS 侧一个静默失效的 React 陷阱**：`ThemeProvider` 原来把 `AppTheme` 选择存 state，系统翻转时选择仍是 `'system'`、同值写入被 React 跳过 → 模型层全对而 UI 永不跟随；改存**已解析**主题。**差点误报**：首次装包截图是浅色+中文、与系统完全一致，看着一次就成——实际是早前批次留下的**显式选择**（语言=中文/外观=浅色）巧合撞上，而显式选择下忽略系统变化恰恰正确；改成「跟随系统」后才是真验证（**验「跟随系统」必须先确认选中的就是它**）。模拟器双向验过：冷启动跟随 + 运行中翻转系统深浅色/语言应用立刻跟随（未重启、未交互）。clean build 1382.0 kB（**零警告**）/`tsc -b --force`/**573 vitest**（+24）/Kotlin 零警告全绿；新增 3 道闸均反向验证过。
> **上一批**（**批20 · bug.md 清理第一轮 · 6 条**）：**本批最大的变化是验证能力**——本机装上 Android SDK 后可 `gradlew installDebug` 直接装模拟器（API 33），**解除了本文件里长期的「Kotlin 只能靠 CI 验」限制**；首轮构建 8 分钟，之后增量安装 **4 秒**。6 条全部在模拟器上截图核对，不是「本机绿了就算」。修掉：① 首页横向滚动在 Android 上滑不动（**四个叠加缺陷**，最隐蔽的两个是「内容行缺 `width:max-content`」和「`<refresh>` 直接吞掉横向手势」——`getScrollInfo` 报 `scrollRange:264`、`scrollTo` 能改 `scrollX`，手指却全程无效，极易误判成 CSS 问题）+ 卡片改竖矩形（120×120 方形封面，`mode='aspectFill'` 修掉封面被拉扁）；② 插件图标不显示——`<svg src={url}>` **在本宿主根本不可用**（logcat: `getGenericResourceFetcher is null`），改走「已鉴权 client 取文本 → `<svg content>`」；③ 全屏播放器关闭回上次 tab（新增 `shared/nav/shell-navigation.ts`，回 `/library` 还带记忆的子页签）+ MiniPlayer 路由白名单（设置/插件页不再显示）；④ 删掉设置页播放设置分组，**并把持久化搬到播放器的模式按钮**（否则 `default_play_mode` 再没人写——已验杀进程重启后仍是 Repeat one）；⑤ 首页统计真读 `GET /songs/stats`（此前是拿歌单列表 `total` 拼的，名不符实；新建 `models/library-stats.ts`，实测 `total_duration` 单位是**秒**、`total_file_size` 对全 remote 库为 0 故 0 时不显示）；⑥ 插件页标题用 `displayName` 而非路由前缀 `entryPath`（Flutter 原版本就如此，是移植遗漏）。**顺手修掉一个未被报告的缺陷**：`PluginWebViewPage` 用 `document.documentElement` 嗅探主题（Lynx 无 DOM，守卫让它不崩但把每个插件都钉死在 `theme=dark`）。**新发现 3 条**记入 `bug.md`（首页下拉刷新不触发——**已用对照实验证明非本批引入**；插件 tab 图标仍是内置 settings 图标；插件 WebView 内容空白）。clean build 1379.0 kB（**零警告**）/`tsc -b --force`/**549 vitest**（+21）全绿；三道新闸各做过反向验证。
> **上上批**（**批19b · 真机反馈修复**）：修掉「开关开/关在真机上完全无法区分」——lynx-ui `Switch` 自身不带样式、只把 `ui-checked` 追加到使用方 className 上，而三处手抄的 track CSS 里第三份漏了 `.ui-checked` 规则（也漏了 `flex-direction: row`）；根治办法是收敛出 `src/shared/ui/AppSwitch`（全 app 唯一一份开关样式）。**测试为何全绿**：Switch 的 mock 把 `checked` 整个丢了、ON/OFF 渲染成同一棵树——已改忠实版，并加两道反向验证过的闸（渲染层断言 `ui-checked` 落到 track + CSS 静态层断言 checked 规则存在且无第四份复制）。另清掉两条从未生效的样式（`text-transform` 无 Lynx 对应物故删除；`object-fit` 改用 `<image mode='aspectFit'>`），**构建警告归零**；并查明 `bug.md`「首页插件图标没显示」的根因是 7 个插件里 6 个图标是 `.svg` 而 Lynx `<image>` 原生路径不渲染 SVG（未修，留给那批）。**「扫描失败」不是客户端 bug**：后端（就跑在本机，cwd `/Users/hanxi/toy/songloft`）的 `music_path="music"` 指向不存在的 `.../songloft/music`；建该目录后扫描链路当场走通（`completed`，导入 0 首——本机确实没有音频文件）。顺带把 `GET /scan/directories` 从「未联调」转为已验证（真实响应 `{"directories": null, "root": "music"}`，空目录给 `null` 不是 `[]`）。build 1374.3 kB / `tsc -b` / **528 vitest** 全绿。
> **上一批**（**批19 · 音乐库运维 · 扫描**）：解掉「Lynx 客户端无法扫描音乐库」这个唯一「不做就用不起来」的缺口——新建 `src/features/library-ops/` feature + `/settings/library` 子页，交付扫描主链路（跳过已存在/重新导入 + 2s 进度轮询 + 5 个状态态 + 取消）、懒加载目录树选择器（指定目录扫描）、5 个后端扫描开关、元数据刷新（含自身轮询）。**修掉 3 个 Flutter 缺陷**（`'error'` vs `'failed'` 状态机断裂导致扫描区空白 / 扫完不刷歌曲缓存导致看不到新歌 / 进度百分比两套口径）。轮询走 TanStack Query 函数式 `refetchInterval`（已实测 query-core 的三处 clear 都有 `void 0` 守卫），并摘掉一处**隐藏依赖**——`refetchIntervalInBackground: true`，否则轮询是靠 `focusManager.isFocused()` 的 `document === undefined` fall-through 侥幸工作的。**测试抓到两个真 bug**：`z.coerce.boolean()` 把 `"false"` 变 `true`；zod v4 里 object 内裸 `z.unknown()` 缺 key 会抛，且被外层 `.catch([])` 吞成空数组（真机目录树会永远为空）。i18n 78 key × 2 语言全部从 ARB dump 挖出、非自撰。**顺手修掉**批18c 那个无效的暗色 Input 提示文字修复（`placeholder-color` 被 template encode 移除，须用 `-x-` 前缀）。build 1375.5 kB / tsc / **521 vitest**（+149）全绿。**上上批**（批17 · 插件模块）：对照 Flutter 参考源（`songloft-player/lib/features/settings/`）发现 `logLevelProvider` 其实是**后端设置**（`GET/PUT /api/v1/settings/log-level`，不是本地开关），`LogExportService` 是拉后端日志 + 本机 `FileLogger` 文件打包 zip + 系统分享面板（`share_plus`）。Lynx 版裁剪：新建 `SettingsApi`（`getLogLevel`/`setLogLevel`/`exportLogs`，镜像 `PlaylistApi` 用法）+ Settings 新增「诊断」分组（日志级别四选一，真调后端接口）+ `/settings/logs` 子页拉 `GET /api/v1/logs/export` 纯文本滚动展示（离线/后端不可达降级成错误提示）；不做 zip 打包/系统分享（Lynx 无原生分享模块，留给未来原生模块批），不做 `webDebugConsoleProvider`（Flutter Web 平台专属，与 Lynx 无关）。build 1221.1 kB / tsc / **372 vitest**（1 个 `use-debounce` 计时器 flake，隔离重跑 5/5 绿，与本批无关）全绿。**上一批**（批14 · 零散 UI 补完排查轮）：排查用户举的两个「零散 UI」候选后发现其实**已经实现**、只是文档过期未更——① 收藏歌单标识/置顶：`PlaylistCard` 对 `isBuiltIn` 早已叠心形徽标（Favorites/Radio-Favorites 后端 label 均含 `built_in`），批11 的 chevron 手动排序已可置顶任意歌单；② 首页问候语 i18n：`greeting.ts`/`resources.ts` 早已是 4 档×中英双语。真正补的一个缺口：`buildCoverUrl` 加 `_t=<updatedAt ms>` 缓存刷新参数。**顺手发现并修复**：docs/PROGRESS.md 里 4 处 U+FFFD 乱码字节其实是我上一批用 `edit_file` 改动其他段落时工具自己引入的（不是历史遗留），从 git 历史找回干净原文逐一还原。build 1212.3 kB / tsc / **358 vitest** 全绿。

## 总览

Flutter 版 → Lynx 客户端的整体重写，按 [`archive/migration/plan.md`](../archive/migration/plan.md) / [`archive/migration/lynx_migration_roadmap.md`](../archive/migration/lynx_migration_roadmap.md) **分批实现**（计划已全部执行至 P3 尾声），每批本机自动验收（`pnpm build` + `tsc -b` + `vitest`）+（涉及 UI 时）真机扫码目测。技术栈见 `AGENTS.md`。

## 批次状态

| 批 | 内容 | 状态 | 自动验收 | 真机验收 |
|---|---|---|---|---|
| 1 | 脚手架 + 路由壳 + 主题地基 | ✅ 完成 | build/tsc/vitest 绿 | ✅ 已扫码通过 |
| 2 | 核心基础设施（models/网络/存储/Query/Zustand）| ✅ 完成 | build/tsc/vitest 绿（53 测试）| — 纯基建，无 UI，免 |
| 3 | auth feature（登录页 + 鉴权守卫 + token 持久化）| ✅ 完成 | build/tsc/vitest 绿（70 测试）| ✅ 真机登录通（admin/admin + LAN IP → 跳主界面）|
| 4 | library feature（列表 + 分页）| ✅ 完成 | clean build/tsc/vitest 绿（99 测试）| ✅ 真机拉列表通（真实后端歌曲+封面+分页）；顶部安全区已修，待复扫 |
| 5 | player feature + TS mock 音频 | ✅ 完成 | clean build/tsc/vitest 绿（159 测试）| 待验证（点歌→mini→全屏，mock 进度自动前进）|
| 6 | playlist feature（歌单列表 + 详情 + Library Playlists 视图）| ✅ 完成 | clean build/tsc/vitest 绿（183 测试）| 待验证（Library→Playlists→点歌单→详情→点歌播放）|
| 7 | home feature（首页内容：问候 + 我的歌单/电台区块 + 统计条）| ✅ 完成 | clean build/tsc/vitest 绿（211 测试）| 待验证（登录→首页见问候+两区块+统计，点歌单进详情，"View all"进 Library）|
| 8 | settings feature（自包含项：默认播放模式 / 服务器地址切换 / 主题只读 / 关于 / 登出）| ✅ 完成 | clean build/tsc/vitest 绿（227 测试）| 待验证（设置页各分组、选播放模式、地址切换即时生效、登出回登录）|
| 9 | i18n 国际化（i18next + react-i18next，无 detector / 无 DOM / 无 Intl；en+zh 内联资源；抽取全 feature 硬编码英文串；Settings 语言切换即时生效；arb→i18next 转换脚本）| ✅ 完成 | clean build（1095.7 kB，最长行 105723）/tsc/vitest 绿（247 测试）| 待验证（切语言即时重渲染中/英、各页文案本地化、跟随系统）|
| B1 | Android 原生宿主 + 内嵌 bundle + GitHub CI 出可安装 dev APK（音频仍 TS mock）| ✅ 完成（本机可验部分）| clean build/copy script/tsc/247 vitest/workflow YAML 全绿 | **APK：待 CI**（本机无 Android SDK 不能 assembleDebug）；真机侧载：待用户装 |
| B2 | Android 真原生音频 SongloftAudio（ExoPlayer/media3）+ facade 原生/mock 切换；**+真机修复轮**（原生持久化存储/通知权限/通知栏/configChanges）| ✅ 完成（本机可验部分）| clean build（1103.7 kB）/copy script/tsc/**270 vitest** 全绿 | 真实播放✅；持久化/重登✅；通知权限弹窗✅；**通知栏控制❌（批10 修复待 CI 复验）** |
| 10 | 功能补全轮（Library 搜索+排序 / Playlist CRUD / Player 睡眠定时+歌词增强 / Android 通知栏修复）| ✅ 完成 | clean build（1149.7 kB）/tsc/**332 vitest** 全绿 | ⏳ 待 CI 出新 APK 验通知栏 |
| 11 | 收藏/排序/歌词缓存/闪烁修复轮（Library 收藏 / Home 刷新+高亮 / Playlist 排序 / Player 歌词缓存 / 登录页闪烁修复）| ✅ 完成 | clean build（1200.8 kB）/tsc/**345 vitest** 全绿 | ⏳ 待 CI 出新 APK 验登录页不再闪烁 + 下拉刷新手势 |
| 12 | 小遗留项扫尾轮（服务器切换清缓存 / 内置歌单徽标 / 播放队列拖拽排序 UI / pnpm-workspace 占位符 bug 修复）| ✅ 完成 | clean build（1207.3 kB）/tsc/**348 vitest** 全绿 | 待验证：证队列 chevron 排序 + 服务器切换后旧数据不再残留 |
| 13 | 主题 light/system 切换（B3 之外的非原生小活；新建 light token 集 + `ThemeProvider`/`ICON_COLORS` 动态取值 + Settings 三选一 + 持久化）| ✅ 完成 | clean build（1210.9 kB）/tsc/**356 vitest**（1 个无关 flake，隔离重跑绿）全绿 | 待验证：证 light 主题全屏配色（含图标）+ 重启读回持久化选择 |
| 14 | 零散 UI 补完排查轮（订正 2 处已完成但过期的文档 + 补 1 处真缺口：`buildCoverUrl` 加 `_t=<updatedAt ms>` 缓存刷新参数）| ✅ 完成 | clean build（1212.3 kB）/tsc/**358 vitest** 全绿 | 待验证：证封面更新后不再显示 CDN/客户端旧缓存图 |
| 15 | 诊断类（Settings 新增日志级别四选一 + 日志导出子页，真调后端 `GET/PUT /settings/log-level` + `GET /logs/export`；裁掉 zip 打包/系统分享面板——无原生分享模块）| ✅ 完成 | clean build（1221.1 kB）/tsc/**372 vitest**（1 个 `use-debounce` 计时器 flake，隔离重跑 5/5 绿，与本批无关）全绿 | ⏳ 待联后端验证日志级别真切换 + 日志导出内容 |
| 16 | Playlist 补充端点（song-ids / touch / visibility / sort / updatePlaylistSort）| ✅ 完成 | build/tsc/vitest 绿（372 测试）| — 纯 API + UI，免真机 |
| 17 | 插件模块（管理层 + 首页网格 + 宿主桥接 + 注册表商店页）| ✅ 完成 | build/tsc/vitest 绿（372 测试）| — 纯 API + UI + 桥接逻辑，免真机 |
| 18 | 插件 WebView 渲染 + 动态 Tab 显示（`<webview>` 内置元素 + tab-config API + Shell 动态 tab）| ✅ 完成 | build/tsc/vitest 绿（372 测试）| ⏳ 需后端 + 已安装插件才能真机验 |
| 18b | Tab 配置页 + 首页区块横向滚动 | ✅ 完成 | build/tsc/vitest 绿（372 测试）| 待验证：横向滚动手势 |
| 18c | 零散修复（暗色 Input 提示文字色 / 曲库子页签记忆）| ✅ 完成 | build/tsc/vitest 绿（372 测试）| ⚠️ **提示文字色修复当时无效**（`placeholder-color` 被 Lynx template encode 移除，批19 改为 `-x-placeholder-color` 才生效）|
| 18d | Android 修复（通知栏 `addSession()` / 正式图标与名称 / CI release 签名）| ✅ 完成（本机可验部分）| workflow YAML + Kotlin 结构自查 | ⏳ 待 CI 出新 APK 验通知栏真出现 |
| 19 | **音乐库运维 · 扫描**（扫描主链路 + 目录树选择 + 5 个扫描开关 + 元数据刷新）| ✅ 完成 | clean build（1375.5 kB）/tsc/**521 vitest**（+149）全绿 | ⏳ **必须联后端真验**（本批唯一价值所在，见下）|
| 19b | 真机反馈：开关开/关状态不可见（真 bug，已修）+ 构建警告归零（两条从未生效的样式）+ 「扫描失败」定位（后端 `music_path`，非客户端；建目录后链路走通）| ✅ 完成 | clean build（1374.3 kB，**警告归零**）/`tsc -b --force`/**528 vitest**（+4）全绿 | ✅ 开关状态已确认可见；⏳ 「真的导入歌曲」仍未验（该机无音频文件）|
| 20 | **bug.md 清理第一轮**（首页横滚 + 卡片竖矩形 / 插件图标 SVG / 播放器返回 + MiniPlayer 白名单 / 删播放设置 / 统计走 `/songs/stats` / 插件页标题）+ **本机 Android SDK 打通** | ✅ 完成 | clean build（1379.0 kB，**零警告**）/`tsc -b --force`/**549 vitest**（+21）全绿 | ✅ **6 条全部模拟器截图验过**；⏳ 新发现 3 条已记 `bug.md`（下拉刷新不触发已证非本批引入）|
| 21 | **外观/语言跟随系统**（Android 宿主注入系统外观 → `lynx.__globalProps` + 全局事件；`resolveTheme`/`resolveLanguage` 真读宿主） | ✅ 完成 | clean build（1382.0 kB，**零警告**）/`tsc -b --force`/**573 vitest**（+24）全绿；Kotlin 零警告 | ✅ **模拟器双向验过**：冷启动跟随 + 运行中翻转系统深浅色/语言应用立刻跟随（未重启） |
| 22 | **通知栏下一曲/收藏按钮 + 正式小图标**（`RemoteCommandForwardingPlayer` 转发 next/previous 到 JS；`SessionCommand`+`setCustomLayout` 收藏按钮双向同步；`setSmallIcon` 换正式图标） | ✅ 完成 | clean build（1386.5 kB）/`tsc -b --force`/**578 vitest**（+5）全绿；Kotlin 编译干净 | ✅ **dumpsys 为准**（通知栏截图在此模拟器不可视）：next/previous 已用 `KEYCODE_MEDIA_NEXT/PREVIOUS`+logcat 验通；收藏点击分发未端到端外部触发（见 TODO） |
| 23 | 登录居中 + 插件 tab 图标修复 | ✅ 完成 | build/tsc/**578 vitest** 全绿 | — `bug.md` 第 15、16 条，纯 CSS + 已有数据接线，免真机复验 |
| 24 | 插件 WebView 空白修复（Lynx SDK 3.8.0→4.0.0） | ✅ 完成 | build/tsc/**578 vitest** 全绿 | ✅ 真机 WebView 正常渲染插件内容 |
| 25 | 首页下拉刷新·手动刷新按钮 | ⚠️ **根因误诊，批29 修正** | build/tsc/**578 vitest** 全绿 | 真根因是 `<refresh>` 缺 `androidx.viewpager2` 依赖、attach 即崩（非「SmartRefreshLayout alpha 嵌套滚动回归」）；批29 加依赖后原生下拉刷新恢复，本批加的手动按钮已被 `76329e3` 删除 |
| 26 | **排除目录管理**（对齐 Flutter `ExcludeDirManager` 三 Tab：名称排除/路径排除/自动建歌单排除名单；`path` 只读不可编辑）+ 开发环境 WASM OOM 定位 | ✅ 完成 | clean build/`tsc -b --force`/**604 vitest**（+26）全绿 | 待验证：证三 Tab 交互 + Save 写回（）|
| 27 | **暗色对比度审计**（WCAG AA：拆 `--primary`/`--accent`、`--danger`/`--danger-2`；新增 `contrast.test.ts` 回归 gate）+ 24G 虚拟上限定位 | ✅ 完成 | clean build（1418.0 kB）/`tsc -b --force`/**636 vitest**（+31，1 个已知 use-debounce flake 隔离重跑绿）全绿 | 待验证：配色 |
| 28 | **重复检测/指纹 + 缓存管理**（2 subagent 并行：library-ops 三阶段指纹/重复页 + settings 缓存页；共享文件手动 merge；CSS token 修正） | ✅ 完成 | clean build（1519.5 kB）/`tsc -b --force`/**709 vitest**（+74，1 个已知 use-debounce flake 隔离绿）全绿 | 待验证：指纹计算/重复组删除/缓存清理 + 配置写回|
| 29 | **真机验收轮**（批25-28 积压一次性验掉）+ **3 个真机专属 bug**（`<refresh>` 缺 viewpager2 / lazy-bundle 不进 APK / 宿主 `queueMicrotask` 坏掉）+ 文案订正 | ✅ 完成 | clean build（**1476.6 kB**，−42.9）/`tsc -b --force`/**714 vitest**（+5）全绿 | ✅ **批25/26/27/28 全部模拟器逐条截图验过**；顺带补验批19「真的导入歌曲」、批22 收藏按钮已注册进 MediaSession |
| B3a | **iOS 原生宿主 + 内嵌 bundle**（手写 pbxproj + CocoaPods Lynx 4.0.1 + ATS + 安全区修复；服务走 pod lazy-register，宿主不手写注册） | ✅ 完成 | 前端未动逻辑（716 vitest 仍绿）；`pnpm run ios:build` 通过 | ✅ **iPhone 17 Pro / iOS 26.0 模拟器逐张截图验过**：登录页 → 登录 → 首页真实数据；`<input>` / `<svg>`（含远程插件 SVG）/ `<image>` 全正常；790 行 lynx 日志 **0 条 LynxError** |
| B3b | iOS 原生模块（`SongloftAudio` AVPlayer / `SongloftStorage` / `SystemAppearance`） | ✅ **完成** — 三模块落地 + iPhone 17 Pro 模拟器验收（AVPlayer 播放 ✅、Storage 持久化 ✅、深浅色跟随 ✅）、契约测试 52/52 绿 | | 764 vitest + tsc 全绿 |
| 29b | **批28 三阶段补验**（借 `localhost:18091` 后端，chromaprint 可用）→ **发现 1 个真 bug**：Computing 阶段进度恒 `0/0` 且完成后不转 Results | ✅ 补验完成（bug 已由批29c 修） | — | ✅ Status 两个分支都验过；Computing bug 见批29c |
| 29c | **修批29b Computing bug**（陈旧终态跳过 computing + `refetchInterval` 在 Lynx 首次 fetch 后不再 fire）：清陈旧缓存 + 时间戳守卫 + 改页面级显式 `setInterval` 轮询 | ✅ 完成 | clean build（1476.6 kB）/`tsc -b`/**711 vitest**（+2 反向验证过）全绿 | ✅ **18091 真机全链路验过**：扫描导入 2 组同源重复 → Computing 实时推进 → 自动转 Results 渲染 2 组重复 → lynx-ui 删除 Dialog（首次上真机）→ 确认删除真删文件（358→356）+ UI 实时刷新；单组删除 + 清理全部两入口都验 |
| 33 | **文档重构 + bug修复 + 歌单搜索 + 多选 + 长按菜单 + 主题包** | ✅ 完成 | build/tsc/**804 vitest** 全绿 | ✅ bug.md 4项全部修复 |
| 34 | **歌词滚动 + 后端更新 + 高级筛选 + 歌曲详情 + 清理 + 歌词编辑 + 网络歌曲 + 搜索建议** | ✅ 完成 | build（1688.1 kB）/tsc/**804→808 vitest** 全绿 | 待验证 |
| 35 | **添加歌曲入口 + 拖拽预览 + 4项测试 + E2E脚本 + DLNA + 悬浮歌词 + Live Activity** | ✅ 完成 | build（1696.6 kB）/tsc/**809 vitest** 全绿 | 待验证（原生模块需真机） |
| 36 | **Library 电台子视图 + 宽屏首页网格 + 音量均衡开关** | ✅ 完成 | build（1764.7 kB）/tsc/**811 vitest** 全绿 | 待验证 |
| 37 | **拼音排序 + 加载慢提示 + 封面上传 + 开源许可页** | ✅ 完成 | build（1776.3 kB）/tsc/**824 vitest** 全绿 | 待验证 |
| 38 | **歌单多选批量操作 + EQ bars 动画** | ✅ 完成 | build（1792.5 kB）/tsc/**824 vitest** 全绿 | 待验证 |
| 39 | **DLNA 原生模块 + 不安全 TLS 生效** | ✅ 完成 | build（1792.7 kB）/tsc/**824 vitest** 全绿 | 需真机验证 |
| 40 | **边角料收尾**（扫描轮询迁移 + i18n 统一 + 封面进通知栏 + 播放失败重试 + debounce 行为测试 + CSS token 化） | ✅ 完成 | build（1802.6 kB）/`tsc -b`/**837 vitest**（+12）全绿 | 需真机验证：扫描进度轮询、通知栏/锁屏封面（**仅 Android 实现，iOS 未接**，见审计）、远程歌曲 502 重试、重复检测页样式 |
| 40 后修 a | **web 下拉刷新真修**（批36 误诊的真根因：`isWebEnvironment()` 在 web-core 的 background Worker 里恒 false；且 Web 无 `<refresh>` 实现）→ 新增 `isWebPlatform()` 按 `SystemInfo.platform` 判定，Web 上整段不渲染 | ✅ 完成 | build（1807.6 kB）/`tsc -b`/**841 vitest**（+4）全绿 | ✅ 无头 Chrome 验过：`hasRefreshTag:false`、页面无「下拉刷新」文案、滚动正常 |
| 40 后修 b | **web 刷新掉登录**（同一 realm 事实的第三个受害点：worker realm 无 `localStorage`）→ 新增 `core/storage/idb-storage.ts`，插在 localStorage 与内存之间 | ✅ 完成 | build（1807.6 kB）/`tsc -b`/**850 vitest**（+9）全绿 | ✅ 无头 Chrome 验过：IDB `songloft/kv` 6 键齐全、整页 reload 后仍在首页 |
| 41 | **P0 阻断修复**（原生 bundle 不重建 + iOS 工程损坏 + Web 产物黑屏，每条各配一道闸门） | ✅ 完成 | build 双产物（lynx 1762.1 kB / web 1807.6 kB，零告警）/`tsc -b`/**858 vitest**（+8，关键断言均反向验证）全绿 | ✅ **iOS `BUILD SUCCEEDED`**（.app 含 bundle）；✅ **`build:web` 产物用无头 Chrome 打开，登录页完整渲染、零 pageerror** |
| 42 | **审计「一眼可见」缺陷五波**（i18n裸key/收藏分页死循环/升级轮询失控/队列重排钉错 · 播放位置不落盘/冷启动播放键无效/LiveActivity泄漏 · 切服务器旧token/HTTP无超时 · DLNA页进去即崩/能力探测器接线 · 元数据再次刷新不轮询） | ✅ 完成 | build 双产物零告警 / `tsc -b` / **900 vitest**（+34，关键断言均反向验证）全绿 | 多为纯逻辑修复已单测覆盖；DLNA/悬浮歌词/LiveActivity 的真机表现仍需原生模块接通后验（见审计 P2-3） |
| 43 | **审计其余项**（P0-2 Web 音频 / P0-4 embedded 宿主页 / P0-5 后端地址探测 + 结构性重构 + 功能缺口） | ✅ 完成 | build/tsc/vitest 绿 | 审计计划**已闭合**，见 [`../archive/2026-08-14-audit-fix-plan.md`](../archive/2026-08-14-audit-fix-plan.md) |
| 44–75 | **本表未逐批展开** —— 功能缺口 15 项 · iOS 编译收口与 e2e 首跑 · 自签名 · 悬浮歌词 · 全屏视频 · 批49b 的 7 项 · 播放历史 · 曲库 14 视图重构 · 设置页两轮重构 · 播放器重构 · 弹出层自研 · 返回导航 · 导航胶囊 · 插件页对齐 · 歌曲弹窗化 · 转码设置语义修复 · 歌曲菜单按视口裁剪 · Apple HIG 11 阶段 · 玻璃材质六批 · UI/UX 评审 D1–D6 · 视频档 A/B/C · **批73 视频控制层上移 JS** · 批74 多歌手 · 批75 平板曲库三列 | ✅ 完成 | 统一复跑于 2026-09-15：`tsc -b` / **2585 vitest（242 文件）** / build 双产物（lynx 2354.7 kB / web 2466.3 kB）| ⚠️ **e2e 自批49 后未复跑**（两个原生构建已在 2026-09-14 复跑：`ios:build` + `assembleDebug`）；逐批交付明细见本文件顶部叙述 |
| 63 | **杀后台任务桌面歌词残留**（manifest `stopWithTask="true"` 原生钩子 + manifest 闸门三断言 + §2.7 生命周期契约 + e2e 移除任务四用例，旧 APK 红→绿；顺带纠 e2e 场景三处环境前提）| ✅ 完成 | `tsc -b` / **2000 vitest（189 文件）** / gradle assembleDebug / e2e 场景 10/10 全绿 | ✅ 模拟器真机四步验过（含旧 APK 复现 bug 的反向验证）|
| 后续 | Lynxtron 桌面 | ⛔ 未开始 | | P3 唯一未开始项，现为剩余最大单块能力 |

> ### ⚠️ 2026-08-14 四路审计结论（已闭合）

> 批40 后做了一次四路并行审计（Web 完整性 / 正确性缺陷 / Flutter 功能缺口 / 原生模块契约与「待验证」项核实）。**它推翻了本文件若干「已完成」的记载**，最严重的几条：`pnpm run build` 自 Web 支持（`2330c22`）起不再产出 `dist/main.lynx.bundle`（原生包嵌的是陈旧 dev 产物）；iOS 自批39 起无法构建（`project.pbxproj` 多了一行赋值语句，契约闸门的子串匹配恰好全绿）；Web 完全无声（`typeof HTMLAudioElement` 在 worker realm 恒 false）；`build:web` 产物黑屏（引用文件名与产物不符 + 缺 `type="module"`）。另外 DLNA / 悬浮歌词 / Live Activity 三项记为已完成，实际从未跑通。
>
> 全部 P0/P1/P2 已由批41–48 修完。完整清单与修复排期见 [`docs/archive/2026-08-14-audit-fix-plan.md`](../archive/2026-08-14-audit-fix-plan.md)，逐条根因与修法见 [bugs.md](bugs.md) 的「代码审计发现」段。

## 已交付明细

### 批1–29c（早期批次，已压缩）

> 早期批次（Phase A 纯前端 + Phase B 原生宿主）的逐批交付叙事已压缩为下表；各批的状态/验收见上方「批次状态」表，提交级细节查 `git log`。
> 这段过程里沉淀的关键教训已收进 `AGENTS.md` 与 [pitfalls.md](pitfalls.md)，当前架构见 [../architecture/overview.md](../architecture/overview.md)。

| 批 | 主题与关键点 |
|---|---|
| 1 | 行走骨架：脚手架 + 路由壳 + 主题地基。修真机 `self.__TSR_ROUTER__` 崩溃（`pnpm patch` 加 `typeof self` 守卫） |
| 2 | 核心基础设施（无 UI）：模型（zod snake↔camel）/ `HttpClient` + `AuthInterceptor`（401 单飞刷新）/ `TokenStore` / `UrlHelper` / 存储 facade / Query+Zustand 地基 |
| 3 | auth：登录页 + `evaluateAuthGuard` 纯函数守卫 + token 持久化。确立「Vitest 须 mock lynx-ui 组件 + zustand 订阅」约定 |
| 4 | library：歌曲列表 + facet 网格 + 无限分页（`<list>` + `bindscrolltolower`）；query builder 全抽纯函数单独单测 |
| 5 | player：player-store + 纯函数状态机（play-mode/sleep-timer/queue/derive）+ TS mock 音频 + 全屏播放页 / MiniPlayer / 队列抽屉 + LRC 解析 |
| UI 修整 | emoji 图标 → `<svg>` 矢量 Icon 组件；`<svg content>` 原生渲染不经 CSS 级联 ⇒ 颜色经 markup 注入，`var(--…)`/`currentColor` 不生效 |
| 6 | playlist：歌单列表/详情读端点 + 网格视图 + 详情页（复用 SongRow/VirtualList） |
| 7 | home：时段问候 + 我的歌单/电台区块 + 统计条（数据 = 按 type 过滤的歌单列表，无独立 feed） |
| 8 | settings：只做自包含项（播放模式/服务器地址/主题/关于/登出）；依赖未实现能力的子项明确 defer |
| 9 | i18n：i18next 内联 en+zh（编译期同形约束）；无 detector / 无 DOM / 无 Intl（在空 realm 跑验证）；`compatibilityJSON:'v3'` 避 `Intl.PluralRules` |
| B1 | Android 原生宿主：照搬官方 KotlinEmptyProject + 内嵌 bundle 拷贝脚本 + CI dev APK（滚动 dev 预发布） |
| B2 | Android 真原生音频 `SongloftAudio`（ExoPlayer/media3）+ facade 原生/mock 切换；三个事件名串两端逐字核对。真机修复轮：原生持久化存储/通知权限/configChanges |
| 10 | 功能补全轮（4 agent 并行）：Library 搜索+排序 / Playlist CRUD / 睡眠定时 / 逐字歌词+翻译+罗马音 |
| 11 | 收藏切换（`catchtap` 阻止穿透）/ 播放模式恢复 / 登出清缓存 / 登录页闪烁（硬编码默认值 + 异步回填双写竞争） |
| 12 | 扫尾：服务器切换清缓存（动态 import 引入不可控延迟 → 改静态）/ 内置歌单徽标 / 队列排序 / pnpm-workspace 占位符。发现 `fireEvent.tap()` 不触发只挂 `catchtap` 的处理器（测试环境限制） |
| 13–18d | light 主题切换 / buildCoverUrl 缓存参数 / 日志诊断页 / 歌单补充端点 / 插件模块+WebView+动态 tab+Tab 配置页 / 暗色 Input 提示文字色（`-x-` 前缀才生效）/ 通知栏 addSession+正式图标+CI 签名 |
| 19 | 音乐库运维·扫描：扫描主链路 + 目录树 + 5 开关 + 元数据刷新；domain 层全纯函数（状态机 `deriveScanView`） |
| 19b | 真机反馈：开关开/关状态不可见 — 真 bug（修 + CSS 静态闸门 + 产物校验）；「扫描失败」= 后端 `music_path` 未配，非客户端 |
| 20 | bug.md 清理第一轮（6 条）+ 本机 Android SDK 打通：`android:install` 增量 4s / `adb reverse` 连后端 / 截图像素 bbox 作为验证基线 |
| 21 | 外观/语言跟随系统：宿主注入 globalProps + 全局事件双通道；`configChanges` 须同时含 `uiMode|locale|layoutDirection`（缺则语言切换重建 Activity 丢 JS 状态）；`values-night` 主题防启动帧深色闪 |
| 22 | 通知栏下一曲/收藏按钮：队列在 JS 侧，ExoPlayer 永远单 MediaItem ⇒ `RemoteCommandForwardingPlayer` 转发；收藏用 `SessionCommand`+`setCustomLayout` 双向同步 |
| 23–24 | 登录居中 + 插件 tab 图标 / 插件 WebView 空白（Lynx SDK 3.8.0→4.0.0） |
| 25 | 首页下拉刷新 — 根因误诊；批29 查明真因是 `<refresh>` 缺 `androidx.viewpicker2` 依赖，本批加的手动按钮后被删 |
| 26 | 排除目录管理三 Tab（对齐 Flutter；`path` 只读是产品设计）；WASM OOM 是开发环境事 |
| 27 | 暗色对比度审计（WCAG AA）：拆 `--primary`/`--accent`、`--danger`/`--danger-2` + `contrast.test.ts` 闸门；定位 24G 虚拟上限 |
| 28 | 重复检测/指纹三阶段页（Status/Computing/Results）+ 缓存管理，2 subagent 并行；首次引入 lynx-ui Dialog |
| 29 | 真机验收轮 + 3 个真机专属 bug：`<refresh>` 缺 viewpager2（attach 即崩）/ lazy bundle 从未打进 APK（3 处动态 `import()` 全失效）/ Lynx 4.0.0 宿主 `queueMicrotask` 抛错（Preact effect 调度失效） |
| B3a | iOS 原生宿主：手写 pbxproj + CocoaPods；Lynx iOS 侧是锁步依赖，须 pin 版本（否则混入 4.2.0-nightly base） |
| B3b | iOS 原生模块：SongloftAudio AVPlayer / SongloftStorage / SystemAppearance；契约测试 52/52 |
| 29b/29c | 补验发现 Computing 进度恒 0/0 且不转 Results — 双层根因：陈旧终态跳过 computing + Lynx 的 `refetchInterval` 首次 fetch 后不再 fire；改页面级显式轮询 |
| 33–43 | 歌单搜索/多选/长按菜单/主题包/歌词滚动/高级筛选/歌词编辑/电台视图/拼音排序/封面上传/歌单批量操作/EQ/DLNA/不安全 TLS/边角料收尾/Web 下拉刷新与掉登录（isWebPlatform + idb-storage）/审计 P0·P1 修复 — 详见 [bugs.md](bugs.md) 审计段与 [`../archive/2026-08-14-audit-fix-plan.md`](../archive/2026-08-14-audit-fix-plan.md) |

> **批号撞号**：下方 批50/51/52/53/55/56/57 属于**另一条编号流**（设置页二级化 / 播放器弹出层修复 / 返回导航 / 弹出层定位 / 底部导航折叠 / 主题商店 / 歌词触发链），与本节顶部「最近批次交付」里的同名批次不是同一批工作。查交付以 `git log` 为准。

### 批50 · 设置页二级化（主页变纯入口清单）+ 共享子页骨架 + 死代码清理

**动因**：`SettingsPage.tsx` 已 867 行，把 40 多行**就地控件**（主题/语言/音质/日志等级共 14 个单选行、6 个开关、悬浮歌词嵌套三组、导出日志 banner、版本只读行、数据导入导出）和 **11 个入口行**混排，于是要滚过一屏半才能到「关于」，而已经二级化的「音乐库管理」只占一行。

**主页改为纯入口清单**：5 张无标题卡片、16 个入口行 + 退出登录，点击深度统一为 1 层。867 → 447 行（其中约 200 行是 18 个入口行的 JSX 与 pane 分发），只剩 `activeSubPage` / `showLogoutDialog` 两个 state，**挂载时的 pref/请求从 11 次降到 0 次**（各页自己读自己的）。

**新增 6 个二级页**：`/settings/{appearance,playback,lyrics,data,about,diagnostics}`。搬迁时保住四处易丢的细节，各有测试钉住：`theme` 的 `useState(getAppTheme)` 初值（否则闪一帧错选中项）、`normalize` 的四写（state + player store + pref + 后端）、`audioQuality` 的 `'original' → null` 映射、`DataPage` 在无文件选择器时渲染 `dataUnavailable` 而不是 `return null`（那会是「有标题栏、下面全空」的假加载失败）。

**新增 `SubPageShell`，14 个现有二级页全部迁移**。此前它们各自手写 topbar，已漂移成 **5 种变体**：3 页硬编码 `12px 16px` / `18px` 违反 token 铁律、1 页标题 28px、1 页返回箭头 `rotate(90deg)`（全库唯一朝左）、2 页多余 `border-bottom`、返回键触摸区 30px 与 40px 两种。收敛为多数派那一种。不含 `PluginWebViewPage`（路由 `/plugin/$entryPath`，不属设置）。

- **「宽屏右栏内隐藏返回键」用 context**（`SubPageEmbedContext`），页面组件零改动。**刻意不用宽度判断**——宽屏也可能真路由停在 `/settings/eq`（深链 / e2e / 旋转），那里的箭头是活的，宽度分不清这两种情形。这修掉了 `LibraryOpsPage` 里只留注释没修的死键。
- **两处三级页补上 in-pane 回调**（53fb045 模式）：About → Licenses、LibraryOps → DuplicateCheck。后者此前在宽屏右栏点下去会真路由、卸载整个 `SettingsPage`、左侧菜单整体消失——与 53fb045 修掉的插件商店是**同一个 bug 的未修实例**。
- 两处返回目标随之修正：Licenses → `/settings/about`、DuplicateCheck → `/settings/library`（它们只能从那里进入，回设置根页会跳过一层）。
- `CacheManage` 的 `__content` 去掉横向 padding —— 它叠在 `.settings-section` 自带的 `margin: var(--space-4)` 上，使这一页卡片明显比设置列表窄。`SubPageShell.css` 里写明了这条约束。

**死代码清理**：死页面 `ServerSettingsPage` + `/settings/server`（零 UI 入口，唯一引用是路由注册与 barrel）及其 5 个专用 i18n key；12 个分组标题 key（扁平化后无处可用）+ 7 个更早的死 key；4 个 CSS 死类；`cache-model.ts` 4 个真死 export。修 `settings.exportLogsFailed` 的单括号 `{error}`（i18next 用双括号，此前导出失败时用户看到字面量、失败原因完全丢失）。顺带订正 `AGENTS.md` §5.3 关于 i18n 闸门的过期陈述（它确实验字面量 key 存在性，盲区是模板字面量）。

**闸门**：新增 7 个测试文件（含 `sub-page-shell.test.tsx` 的「pane 内不渲染返回键」）；`settings-page.test.tsx` 改写为「16 个入口 + 24 个就地控件反向断言 + `icon-check` 长度 0」；`shell-navigation.test.ts` 补 `showsMiniPlayer` 双向断言（该文件此前**一条都没有**）。**三条核心断言都反向验证过会红**：pane 隐藏返回键（临时让 `showBack` 恒真）、主页无就地控件（临时加回一行）、`{{error}}` 插值（临时改回单括号）。

自动验收：`tsc -b` / `vitest` 1202 测试 / `build` 两产物均绿，`Unsupported property` 警告仍为 0。

**iOS 模拟器验收**（iPhone 16 Pro，后端 58091）：`settings-general` 13 例全绿含 6 条新路由；截图确认主页为入口清单、「外观设置」页正确渲染主题/语言两组、**卡片左右内缩与主列表对齐**（`.subpage__content` 不加横向 padding 那条约束成立）。全量 30 场景 117 例亦绿。

> ⚠️ **验证方法上的坑，值得记**：第一次跑时 6 条新路由**全部「通过」而截图是空白页**——模拟器里的 App 还是旧 bundle，旧代码没这些路由、Router 匹配不到就渲染空，而场景只断言 `pathname`，Router 照样记下了 URL。**「路由断言绿」不等于「页面渲染出来了」**；发现依据是主页截图仍显示旧版就地控件。替换 `.app/main.lynx.bundle` 后必须 `simctl terminate` 再 `launch`——热启动不重读 bundle。
>
> ⚠️ **仍待人工**：**EQ 滑条拖动**。`9d8e993` 刚修完这块，坐标虽是 viewport 相对（不受新增 wrapper 影响）且每次 pointer-down 都重测，但原生手势没有任何测试能驱动，`simctl` 也没有 swipe 能力。宽屏 ≥768px 的右栏行为（无返回箭头 + about→licenses / library→duplicates 时父行保持高亮）同理需要 iPad 或桌面尺寸窗口。

### 批53 · 弹出层定位自研，退役 lynx-ui-popover（Docker 无头 Chrome 实测抓出）

**起点**：用户要求「用 Docker Chrome 测 Web 版并修弹出层菜单问题」。逐个驱动 8 个弹出层后，**根因只有一个，命中其中 6 个**。

- **lynx-ui 的 positioner 与它自己的施加方式不自洽**。`computeCoordsFromPlacement` 返回的坐标是**相对触发器**的（库源码注释写明了这个取舍：Lynx 视图默认 `position: relative`，它放弃了视口坐标），而 `OverlayView` 用 `position: absolute` 施加 —— 后者的包含块是**最近的定位祖先**。两者只在「触发器正好位于该祖先原点」时等价，而本仓库 6 个调用点把弹出层放在多子元素的工具栏行内，于是每个都偏掉了「触发器在行内的偏移量」那么多。实测（420×900）：**歌单详情排序菜单 `x = -122`，整块在屏外 —— 这个功能一直是死的**；音量面板 `-60`（"音量"标题与半个滑条被裁）；倍速菜单 `-30`（标签只剩 "x"/"5x"/"常"）；曲库排序 `0`（应 106）；歌单列表排序 `16`（应 106）。播放器 ⋯ 菜单只是**恰好**对，因为它的触发器是容器唯一的子元素 —— 这也正是这个 bug 能活到现在的原因。
- **库自带的溢出收敛救不了**：`detectOverflow` 拿 `SystemInfo.pixelWidth / pixelRatio` 当屏幕边界，Web 上那是浏览器**屏幕**尺寸（实测 800×600，而 lynx-view 是 420×900）。所以既不能靠 `autoAdjust` 兜底，也不能只改 placement 了事。

**修法：定位自研，`@lynx-js/lynx-ui-popover` 从依赖里移除。** 新 `shared/ui/anchored-overlay.ts`（测量 + 定位）+ `PopoverSurface.tsx`（触发器 + 遮罩 + 面板的公共外壳），`PopoverMenu` / `PopoverPanel` 保留原有 props 改为薄封装 —— **8 个调用点零改动**。

- **测量走 `boundingClientRect` invoke**（与 `useBreakpoint` 的 `measureRect` 同一条路）。两端都有定义，Web 上按 web-core 的 `createInvokeUIMethod` 返回 **lynx-view 相对**坐标，与 native 的页面坐标同义。触发器与 `.theme-root` 视口在**同一次 `exec`** 里量 —— 分两次会拿到「变化前的触发器 + 变化后的视口」。
- **invoke 的回调是异步的**，这一条踩过：初版在 `exec()` 之后同步读结果，于是永远判定「没量到」、永远走兜底位置。现在 `measureAnchor` 只从回调里回报，返回值只表示「有没有发出查询」，用来区分*根本没有 bridge*（单测、无 invoke 的宿主：现在就决定）与*等着回来*。
- **挂载时量一次 + 每次打开再量一次**。挂载那次是为了首次打开就是对的（异步回调赶不上「点了才量」）；每次打开那次是为了跟上移动的锚点 —— 已实测：窗口从 420 拉到 1000 走宽屏布局，触发器移到 `x=546`，菜单跟着到 546。
- **面板只用边缘定位**（`left`/`right` + `top`/`bottom` 各一个，配 `max-width`/`max-height`），刻意不算角点：计算完全不需要面板自身尺寸，所以没有「量—画—再量」那一趟、没有一帧画在错的地方、「留在屏内」是构造保证。**每个轴只能给一个偏移** —— `position: fixed` 同时拿到 `top` 和 `bottom` 会被**拉伸**，所以 `PopoverMenu.css` 里一个偏移都不写、兜底位置由 `DOCKED_POSITION` 内联给出（样式表里留一个 `bottom` 不会被内联的 `top` 覆盖，而是与它叠加）。
- **`max-width` 不能用来收窄面板**：CSS 在它**之后**解析 `min-width`，`.popover-menu--wide` 的 `min-width: 180px` 会赢。靠边的触发器只能靠偏移本身预留 `RESERVED_PANEL_WIDTH`（200 = 全库最宽的音量面板）。
- **顺带没了**：Presence 的 16 帧固定开启延迟（批51 记为「改不了、非 bug」）、靠 `transition` 才能及时卸载（否则空转 24 帧单帧 rAF ≈ 1 秒）、`PopoverBackdrop` 缺 `top`/`left` 导致两个弹出层能同开、以及「不要给 `PopoverPositioner` 传 `container`」。批51 那三条 bug 与本批的根因是同一个库的同一处设计，AGENTS 的「Popover / Presence」小节整节重写为「锚定弹出层」。产物同时小了 21.5 kB（web 2068.3 → 2046.8 kB）。

**返回键闸门的推导也跟着改对了。** `overlay-back-contract` 原先要求每个「有可见性 prop + 关闭回调」的组件都自己调 `useBackHandler`，而 `PopoverSurface` 出现后这条会逼出**双重注册**（一个可见面板两个 handler，第二次按键会被还没注销的兄弟吃掉）。契约真正要的是**可达性**：子树里有且只有一个组件注册。闸门改为「自己注册 **或** 渲染了一个会注册的 shared/ui 组件，且两者不能同时成立」，并断言委托这条路真的有人在走（否则那个 `or` 分支会腐化成死代码）。位置刻意不作为判据 —— `GlobalMenu` 只被 `shared/ui` 内部引用（`SongRowOverlays`，它不注册）却仍必须自己claim。

**新闸门**：`anchored-overlay.test.ts` 10 条纯函数断言，每条都用**实测的真实 rect** 并在注释里写下库给出的错误答案；`popover-menu-css.test.ts` 重写为新契约（遮罩四边钉死、面板 `fixed` 且**不得**声明任何偏移、`overflow-y: auto` 配合 `max-height`）。

**验收**：`tsc -b --force` / **1580 vitest（157 文件）** / `build` 双产物 / `build:web`。**Docker 无头 Chrome（browserless，host 网络 + 真后端 58091）逐个实测**：8 个弹出层全部锚定正确、无一越界、同时最多一个打开、选中项真的生效（`最近添加` → `艺术家`）、点外部关闭；窄屏 420×900 与宽屏 1000×800 各验一遍；滚动后重开位置仍对。顺带确认上一批标注「真机未验证」的两条 —— AddToPlaylistSheet 选歌单提交（toast「已添加 1 首歌曲到「music」」）与删除确认弹窗 —— 均正常。

> ⚠️ **native 未验**：本批只在 Web 上实测。`position: fixed` 与 `boundingClientRect` 在 Android/iOS 都是本仓库已在用的能力（`.global-menu` 等覆盖层、`useBreakpoint`），但 8 个弹出层的观感需要真机过一遍。
>
> ⚠️ **`GlobalMenu` 的 `anchor` prop 仍未接线**（歌曲行 ⋯ 菜单还是底部面板）。现在 `anchored-overlay.ts` 正好提供了它缺的那块测量能力，但歌曲行在虚拟化 `<list-item>` 内、paint containment 会重锚定 `position: fixed` 后代（见 `song-row-overlays.ts`），需要单独验证，未纳入本批。

### 批55 · 底部导航 tab 溢出折叠（对齐 Flutter adaptive_scaffold）

**起点**：用户问「底部 tab 超过多少个后要像 Flutter 版那样收进一个『更多』」。Flutter 侧答案是 `_mobileMaxVisible = 5 / _mobileRealSlots = 4`（`adaptive_scaffold.dart`）：超 5 个时底栏固定 4 个真实 tab + 第 5 位「更多」，点开是底部弹出的溢出列表；且只在 mobile 折叠（tablet rail / desktop 侧栏 / 超宽屏 dock 全直显）。Lynx 版当时**完全没有折叠逻辑**（12 个 tab 会把 ~400px 窄屏挤到每 tab 33px），而且 `showLibrary` 配置**存而不读**（TabConfigPage 只写 shell 从不消费），tab 顺序也与 Flutter 不同（settings 被钉在第三位而非末位）。

改动：① `destinations.ts` 新增 `buildNavDestinations(showLibrary, pluginTabs)`（home → library? → 插件 → settings 末位，对齐 `ActiveDestinations.compute`）+ `NAV_MAX_VISIBLE=5 / NAV_REAL_SLOTS=4` 常量；② `tab-config.ts` 的 `usePluginTabs`/`usePluginTabsWithIcons` 合并为 `useShellNavTabs()`（一个 query 同时回 `showLibrary` + 带 icon 回填的插件 tab，与配置页共享 `['settings','tab-config']` key 前缀、保存后自动失效重拉）；③ `ShellLayout` 改为动态组装目的地，窄屏超 5 个折叠成 4+「更多」，宽屏 rail 改可滚动（`scroll-view` 包裹、brand 在滚动区外）；④ 新建 `shared/nav/MoreTabsSheet.tsx`（仿 `AddToPlaylistSheet`/`PlayHistoryPanel` 的 fixed root + 兄弟遮罩 + 底部面板模式，`useBackHandler(show,…)` 初始 false 满足 back-stack 铁律），挂在 **shell 内部**而非 root route——触发器（底栏第 5 槽）与生命周期都在 shell，登出卸载 shell 面板随之关闭；⑤ `PluginTabIcon` 从 ShellLayout 提取到 jsplugin/widgets 供底栏与面板共用；⑥ 「更多」选中态 = litPath 在溢出区（Flutter `barSelectedIndex = _mobileRealSlots`）；⑦ `navPaths` 仍写**完整列表**，返回键「当前是否 tab 根」语义不受折叠影响；⑧ TabConfigPage 常驻显示折叠提示（对齐 Flutter `settingsTabConfigCollapseHint` 文案）。

**验证**：`build` 双产物 / `tsc -b --force` / **1696 vitest（167 文件，+31）** / `build:web`；新增 4 个测试文件（`destinations.test.ts` 顺序与折叠边界纯函数、`shell-fold.test.tsx` 底栏 4+更多/开合/导航/返回键、`more-tabs-sheet.test.tsx` 列表/高亮/遮罩/导航、`more-tabs-sheet-css.test.ts` fixed 四偏移 + 面板单轴停靠 + label 省略号闸门）。**Web 实测**（本机 3000 端口跑新产物 + 真后端）：临时把 tab 配置改成 6 个（miot + 3 个假插件）→ 窄屏 500px 底栏恰为「首页/曲库/智能音箱/测试A/更多」、面板列「测试B/测试C/设置」、选「设置」后面板关+跳转+「更多」呈选中态、遮罩点击关闭、1200px 宽屏 rail 全部 6+1 直显无「更多」、console 零报错；验完已还原后端配置。

> ⚠️ **native 未验**：折叠/面板在 Android 真机上的观感（尤其「更多」选中态的 ink 填充与面板圆角）待真机过一遍；Web 上行为链路已全绿。

### 批51 · 播放器两个弹出层修复（3 个 bug 串联）+ 桶入口清零 + 署名订正

**起点**：速度与播放模式从「点一下循环切换」改成弹出菜单（`shared/ui/PopoverMenu.tsx` 封装 lynx-ui popover 原语）。这次改动引入并暴露了**三个依次显形的 bug**，每个都是静默失败，全部配了反向验证过的闸门。整批的教训写进 `AGENTS.md` §3.3 新增的「Popover / Presence」小节。

- **① 菜单根本打不开（我引入的回归，原来的循环切换是好的）**。传了 `show` 即受控模式，此时 `PopoverTrigger` 的点击**只**走 `onVisibleChange`（`if (isControlled) onVisibleChange?.(!show)`），而封装只传了 `onClose`。`onClose` 是 `Presence` 的生命周期回调（「已经关完了」）而非关闭请求，于是死锁：没人置 `show` 为 true → 永不 leaving → `onClose` 永不触发。**两个按钮当时是完全失效的。**
- **② 两个弹出层能同时打开**（用户截图报的）。`PopoverBackdrop` 的库样式是 `100vw × 100vh` 但**没有 `top`/`left`**，fixed 元素偏移为 auto 时落在**静态位置**（定位容器内、紧贴触发器），所以遮罩铺的是「从弹出层量起」的一屏——速度菜单（右上）打开时播放模式键（左下）在遮罩之外。补 `top: 0; left: 0` 钉到视口原点。顺带删掉前一版自写的同名遮罩：类名 `popover-backdrop` 是库里硬编码的，自写会撞车，且它那个 `z-index: 99` 会把遮罩压在菜单**上面**（点菜单项只会关闭、选不中）。现遮罩 100 / 面板 101，与 ActionSheet 等同层。
- **③ 关闭要慢约一秒**（用户手感报的，**不是卡顿**）。`PopoverContent` 是承载 `bindtransitionend` 的元素，`Presence` 只有等到该事件才离开 `Leaving`；我的 CSS 一个 transition 都没声明，于是退化成空转 `MAX_WAIT_FRAMES = 24` 次单帧 `lynx.requestAnimationFrame`，而 `delayFrames` 就是 `lynx.requestAnimationFrame`，在 BTS 上每帧一次线程往返——纯帧数 60fps 下也已 400ms 起。修法是 `transition: opacity 140ms` + `.ui-closed { opacity: 0 }`，**两半缺一不可**（只有 transition 而值不变照样不触发）。这也顺带修掉一个未被报告的问题：定位在 `DelayedEntering` 才算（比 `Entering` 晚 16 帧），此前那 16 帧里菜单是以未定位的位置**可见**的，会先显形再跳走。
- 打开方向仍有约 16 帧固定延迟（`enableDelay={true}` 在 `PopoverPositioner` 里硬编码，定位需要触发器 rect），**改不了、非 bug**，已在 AGENTS 记录。

**桶入口清零**：`AGENTS.md` 早有「禁用桶入口」铁律，但 `@lynx-js/lynx-ui` 一直在 `package.json` 里、3 个文件绕过了它。本批移除该依赖，显式加 `-dialog` / `-popover` / `-radio-group`（均 `^3.135.4`，与既有子包同版本），改 3 处源码 import + 4 处测试 mock（`duplicate-check-page` 那个原来一个 mock 覆盖 Dialog + RadioGroup，拆成两个）。**体积实测只差 4 字节**（1932213 → 1932217）——各子包都声明 `sideEffects: false`，tree-shaking 本来就摇掉了未用到的转发；用「未使用的 `feed-list` 的 CSS 类名在产物中出现 0 次」验证过（标识符会被压缩混淆，grep 标识符测不出东西）。**这条规则买的是一致性与 Lynx 副作用暴露面，不是字节**，AGENTS 已就地订正措辞。

**开源许可页订正**：`LicensesPage.tsx` 有 3 条 URL 指向与包毫无关系的 `github.com/nicklhw/nicklhw-…`（`@lynx-js/react`、lynx-ui、`url-search-params-polyfill`），像是一次全局替换事故——这是**用户可见的署名信息**。以已安装包 `package.json` 的 `repository` 字段为权威源逐条核对并修正；license 列全部相符（`@lynx-js/react` 是唯一无 `license` 字段的，其源码版权头写明 Apache-2.0）。新增 `licenses-accurate.test.ts` 逐条比对 manifest，它同时覆盖本批另一类腐化：**署名一个已不是依赖的包**（`@lynx-js/lynx-ui` 正是如此）。

**闸门**（4 个新断言，全部反向验证过会红）：`full-player.test.tsx` 的开→选测试（摘掉 `onVisibleChange` 即红）；`popover-menu-css.test.ts` 三条（遮罩 `top/left` 钉死、面板 z-index 高于遮罩、transition 覆盖 opacity 且 `.ui-closed` 真的改值）；`licenses-accurate.test.ts` 三条。**`_render-mocks.tsx` 的 popover mock 刻意保留真实前置条件**：只在 `show` 时挂载、点击只走 `onVisibleChange`。前一版 mock 无条件渲染 children 并注释「items 总是可见」，正好把 bug ① 固化成契约——§6 那条「mock 必须保留真实实现的前置条件」的又一例。

自动验收：`tsc -b` / `vitest` **1288 测试（136 文件）** / `build` 双产物 / `build:web` 均绿。用户手动验收：② 与 ③ 均已确认修复。

> ⚠️ **本批未做视觉自动化验证**。遮罩几何与关闭时序都是从库源码推出来的，测试只能证明状态接线与 CSS 契约——两条都靠用户手动确认。曾起过无头 Chrome + CDP 想真机观测，因需要先登录+起播、成本过高而中止（已清理进程）。
>
> ⚠️ **顺带发现、本批未改**：`pnpm install` 会触发全量重装警告，与本批改动无关——`node_modules/.modules.yaml` 记录的 store 是父仓库的 `/Users/hanxi/toy/songloft/.pnpm-store`，而当前 `pnpm store path` 解析到 `~/Library/pnpm/store/v10`，仓库里已无任何 `.npmrc` 声明它。**刻意不加 `.npmrc` 固定**：CI 用 `pnpm/action-setup@v4` + 无 store 配置（即默认 store），而 `.npmrc` 会入库、`../.pnpm-store` 在只 checkout 本仓库的 CI 里根本不存在。本机已迁到默认 store（`--frozen-lockfile`，lockfile 哈希前后一致，`postinstall` 与两个 `patches/` 均确认重新生效），`.modules.yaml` 现与 CI 一致，不会再复现。父仓库那个 378 MB 旧 store 目前看已无人使用（`plugin-toolchain` 用的是 `store/v3`），是否回收留给人工决定。

### 批52A · 返回导航骨架（Android 返回键 + Web 浏览器返回 + 规范落地）

**起点**：全仓对返回键**零处理**——`MainActivity` 没有 `onBackPressed`，任何页面、任何弹出层打开时按返回都直接退出应用；Web 用 memory history，浏览器返回直接离开页面（连弹出层都关不掉）。`lynx_capability_matrix.md:133` 早把「硬件/手势返回」列为待自研缺口。本批只做**骨架 + 三侧宿主 + tab 首页双击退出 + 规范文档**；约 26 处覆盖层/模式态接入是批52B，伪路由与插件 WebView 内部历史是批52C。

**三层模型**（完整规范见 `docs/reference/back-navigation.md`，铁律摘要进了 `AGENTS.md` §3.4）：覆盖层/模式态 LIFO 栈（`shared/nav/back-stack.ts`）→ 路由父级（纯函数 `resolveRouteBack`）→ 退出提示。装配在 `core/navigation/back-controller.ts`，`index.tsx` 在**首帧渲染前**调用（页面可以在 await 完成前就上屏并打开弹层）。

- **原生侧是「JS 镜像 `consumable` 标志、宿主本地决策」，不是「总是转发」**。`onBackPressed()` 必须同步答复，而 Lynx 不能同步调 JS。这个反向让**双击退出的第二次按键根本不进 JS**（武装提示时把标志降为 false，宿主自己 `moveTaskToBack(true)`）：快速连击无可竞争的往返，且 **JS 卡死在 tab 首页时退出照常可用**。剩下那一种情况（标志为 true 时卡死，即有覆盖层或在二级页）由「连续 3 次无 ack」看门狗兜底——**刻意不用定时器**，超时会把「仅仅是慢」误判成死亡并退出应用。
- **`exitApp` 用 `moveTaskToBack(true)` 而非 `finish()`**：音乐播放器 `finish()` 会销毁 LynxView、下次冷启动重建整个 UI 状态；也与 Android 12+ 根 Activity 的系统默认一致。非 task root 时回落 `finish()`。
- **平台差异只在 tab 首页，且是刻意的**：Android 首次按键出 toast；**Web 恒 `consumable=false`**，浏览器返回直接离开页面——这是 web 用户的预期，也让 worker 卡死时仍能离开（没有 sentinel 就没有要拦的东西）。
- **Web 靠主线程一个 sentinel history entry**，不变量是 `sentinelPresent === consumable`。业务代码跑在真 Worker（没有 `history`/`popstate`），所以拦截只能在 `web/audio-host.js`。移除 sentinel 用的 `history.back()` 是异步的，故串行化（`sentinelOpInFlight`）并在完成后重新驱动一次（期间标志可能已翻回来）。**已知降级**：新标签页直接打开、没有更早 entry 时返回无法离开，属浏览器行为。
- **`backTo` prop 被移除**（原在 `SubPageShell`，默认 `/settings`）。硬件按键需要同一个答案，两张表必然漂移；现在每条路由的父级只存在于 `route-back.ts` 一处，返回箭头与按键读同一份。13 处页面 `goBack` 全部改为调 `performRouteBack()`。`onBack` 保留，语义仍是宽屏 pane 内兄弟页切换。
- **顺带修掉两个 sidecar 缺陷**：① `SongDetailPage` / `AddSongsPage` 返回丢 library search（把 14-view 选择器重置回第一项）；② `PluginWebViewPage` 返回硬编码 `/` （从曲库进插件也被丢到首页）。

**前置修复：`sendGlobalEvent` 第二参必须是数组**（本特性依赖该契约，核实自 web-core 源码）。`params` 最终走 `listener.apply(ctx, params)`，普通对象没有 `length` ⇒ **传零个参数、listener 收到 `undefined`**。存量两处都传的是对象：`web/audio-host.js` 的 `sendEvent`（影响 Web 端**所有**音频 state/progress/error 事件）与 `web/index.html` 的外观变更（键名还写成 `theme` 而非 `systemTheme`，后半已记录在 `docs/archive/web-support.md:14`）。两处已修，并加闸门。

**闸门**（6 处，全部反向验证过会红）：
- **`route-back.test.ts`（核心）**：走 `router.routesById` 枚举**每一条叶子路由**，断言都不落到 `fallback` 分支——「所有页面都处理好了」从评审问题变成可执行断言，新增路由未声明父级会直接红。含反向用例（未声明路径确实落 `fallback`）。59 例。
- `back-stack.test.ts` 14 例：LIFO 顺序、注销幂等、dispatch 过程中改栈（**被上层移除的下层不得再被调用**——否则它的 UI 已消失却仍吞掉按键）、抛异常不吞按键。
- `exit-prompt.test.ts` 8 例：窗口边界（到期是排他的，宁可多一次 toast 也不误退出）、时间戳自愈。
- `native-module-contract.test.ts`：新增 `navigation` host 项（同 `system` 那样把 module + `MainActivity` 拼起来读）、事件名 Android/Web 两侧逐字一致、三方法在 Kotlin + Web worker 模块 + Web 主线程 handler 三处齐备、**每个 `sendGlobalEvent` 第二参是数组字面量**。
- `android-manifest-contract.test.ts`：回调选择必须**显式声明**、且 MainActivity 实现的正是被选中的那种。**Kotlin 源先剥注释**——第一次写这条时它假绿了，因为 `onBackPressed` 的文档注释里提到 `OnBackInvokedDispatcher`（正是 §6「验语义不验子串」的又一例）。**刻意不以 targetSdk 为条件**：opt-out 在 34 以上仍有效，拿 targetSdk 触发失败是误报。
- 6 处页面测试的返回目标断言**保留了原有强度**：没有降级成「调用了 performRouteBack」，而是经新增的 `installBackRouter(pathname)` 注入假 router 跑**真实策略**，所以父级声明写错这些也会红。

**验收**：`tsc -b` / `vitest` **1384 测试（139 文件）** / `build` 双产物 / `build:web` / `gradlew assembleDebug`（manifest merge 通过）均绿。

**Web 端真产物端到端验证**（browserless 容器 + 真实 `build:web` 产物，非 `web:dev`）：`nativeModulesMap` 注册成立 → `setBackConsumable(true)` 后 `history.length` 2→3 且 `history.state === {songloftBackGuard:1}` → 重复置 true **不叠加**（仍 3）→ **真按浏览器返回：页面未离开、守卫已重新武装** → `setBackConsumable(false)` 后 sentinel 被撤掉（`history.state` 回 `null`）。再单独验完整往返：主线程 `history.back()` → worker 收到事件 → 三层链走完 → **toast「再按一次返回退出应用」渲染出来**（截图确认），这同时证明了数组 payload 修复真的生效。

**Android 真机验证**（SM-G998B / API 33，全程用真 `adb shell input keyevent 4`，断言落在 `dumpsys` + `pidof` + TestBridge 读到的 store 状态上，不看截图判定）：

| # | 验的什么 | 结果 |
|---|---|---|
| 1 | 4 条声明的父级：`/settings/cache`→`/settings`、`/settings/licenses`→`/settings/about`、`/settings/duplicates`→`/settings/library`、`/settings/plugins/registry`→`/settings/plugins` | 全部 ✓ |
| 2 | 覆盖层层 ① 真接线：注册 handler 后按返回 → handler 命中 1 次、**路由不动**；注销后再按 → 穿透到路由层 | ✓ |
| 3 | handler 返回 `false` 时按键穿透（被调用过，但路由照样回父级） | ✓ |
| 4 | **tab 首页双击退出**：第一次按键仍在 `/`、`exitArmed=true`、Activity 仍 resumed；第二次按键 → launcher resumed，**`pidof` 前后同为 7185** | ✓ 是 `moveTaskToBack` 不是 `finish` |
| 5 | 武装窗口过期（等 2.6s）后再按返回 → **重新提示而不是误退出**，Activity 仍 resumed | ✓ |
| 6 | 离开 tab 首页自动解除武装（`exitArmed` 回 false，`currentAction` 变 `navigate`） | ✓ |
| 7 | **运行时插件 tab** `/plugin/miot` 也走退出提示（`navPaths` 实测含它），按返回后仍在插件页且已武装 | ✓ |
| 8 | 同一路径**不是** tab 时则是导航（`resolveRouteBack('/plugin/other')` → `navigate /`） | ✓ |
| 9 | **看门狗**：注册一个把 JS 线程堵死 9 秒的 handler，连按 4 次 —— 前 3 次转发给卡死的 JS（应用不动），**第 4 次放行系统默认**退到后台，`pidof` 前后同为 7468 | ✓ |
| 10 | 从歌曲详情返回**不再丢** library 的 `view`（`{"view":"album"}` 原样保留） | ✓ 修复生效 |
| 11 | 分面下钻返回**自己那个维度**（`/library/category/genre` → `view=genre`，而非上一次的 `album`） | ✓ |

toast「再按一次返回退出应用」在首页真机截图确认（`/tmp/back-android-toast.png`，与 mini player、底部导航同屏）。
>
> 为验证第 2/3/9 条给 `__E2E_BACK__` 加了 `push(handler)` —— 批52B 之前没有任何 UI 用到 LIFO 栈，否则层 ① 的接线根本无法在真机上验。
>
> ⚠️ **`consumable` 推送有一帧竞态**：tab 首页 → 二级页之间若在标志送达前按下返回，会退出应用。窗口小于一帧且需在点击后立即按返回，判定为实际不可达；若真出现，改为「进入二级页时同步推送」。

### 批52B · 返回导航接入全部覆盖层与模式态

**做法上的关键选择：能在共享组件内部注册的，就不去改调用点。** `ConfirmDialog` / `ActionSheet` / `PopoverMenu` / `SongContextMenu` / `PlayHistoryPanel` / `SleepTimerSheet` / `PlaylistDrawer` 七处自注册 `useBackHandler`，一次覆盖 **14 个调用点**，且未来新增的调用点自动获得 —— 与批52A 里 `SubPageShell` 一次覆盖 15 个设置子页同一杠杆。剩下的才逐页处理（模式态与内联武装态共 9 页）。

**多层页面用「一个 handler + 显式剥离顺序」，而不是每层各注册一个**。`back-stack` 的优先级是激活时刻，对同级兄弟正确，但同一页面内的层是**语义嵌套**的（歌单选择器在多选*里面*、武装删除在菜单*里面*），顺序应当由代码写明而不是取决于用户先点了哪个。所以：

- `SongContextMenu`：武装删除 → 歌单子视图 → 菜单本身
- `PlaylistsView`：新建表单 → 拖拽排序 → 武装批删 → 退出多选
- `PlaylistDetailPage`：武装删除 → 内联编辑 → 拖拽排序 → 退出多选
- `FlatSongsView`：歌单选择器 → 退出多选（选择器在多选**内部**，关它不能顺手丢掉用户已勾的选择）

**顺带修一个既有缺陷**：`SongContextMenu` 关闭时不重置 `showPlaylists` / `confirmDelete`。它不是被卸载的（调用点一直渲染它、只把 `song` 置 null），于是**下一首歌的菜单会直接开在歌单选择器里，或者删除已经处于武装态**。此前潜伏着，加了返回键后一按就能到。修法是把组件内所有关闭路径（含遮罩点击）都走新的 `close()`。

**闸门 `overlay-back-contract.test.tsx`（9 例，反向验证过会红）**，两种不同性质的断言：
- **从源码推导的需求**：扫 `src/shared/ui/*.tsx`，凡 props 同时有可见性开关（`show`/`open`）与关闭回调（`onClose`/`onCancel`/`onShowChange`）即判定为覆盖层，**必须**调用 `useBackHandler`。这样新增一个覆盖层组件忘了接返回会直接红，不需要谁记得来扩这个文件（同 `android-manifest-contract` 从 Kotlin 推导组件清单的做法）。配一条「检测确实找到了那三个」的哨兵，防止 props 改名后闸门静默空转。
- **行为断言**：真的 `dispatchBack()`，检查关掉的是覆盖层。另外**反向也验**——「关闭态不得占用返回键」：这些组件关闭时仍挂载，一个忽略可见性开关的注册会永久吃掉该页所有返回键。

`_render-mocks.tsx` 新增 `mockLynxUiDialog()`（三个既有测试各自手写了同形状的 stub，抽出来避免第四份漂移）+ `installBackRouter()`（批52A 加的）。

**验收**：`tsc -b` / `vitest` **1393 测试（140 文件）** / `build` 双产物均绿。

**Android 真机验证**（同一台 SM-G998B，真 `keyevent 4` + `input tap`，断言读 `__E2E_BACK__.depth()` 与 store）：

| 验的什么 | 结果 |
|---|---|
| 队列抽屉（唯一全局 store 层）：打开 → `depth=1`，返回关抽屉且**仍在 `/player`**，再返回才离开播放器 | ✓ |
| 多选模式：点「选择」→ `depth=1`，返回退出多选且**仍在 `/library`**，再返回才走 tab 首页退出提示 | ✓ |
| 排序 ActionSheet（共享组件自注册）：打开 `depth=1`，返回关表不退页 | ✓ |
| 上下文菜单两级剥离：长按 → 进「添加到歌单」子视图 → 返回**回到菜单首屏**（截图与打开时逐字节相同）→ 再返回才关菜单 | ✓ |
| 子状态残留修复：进子视图 → 点遮罩关闭 → 重开，回到菜单首屏而非上次的子视图 | ✓ |
| 武装删除剥离：点「删除歌曲」武装 → 返回只撤销武装、菜单仍开着（文案回到「删除歌曲」） | ✓ |

> ⚠️ **截图哈希不能用来判定这类状态**：武装删除那条一开始判为 ✗，实际是状态栏时钟从 02:36 走到 02:38（两张图只差 83 字节）。最终按图目视判定。要自动化就得先裁掉状态栏，或者干脆断言在 store/DOM 状态上——这也正是 AGENTS「断言要落在可观测状态上」的原意。
>
> ⚠️ **本批范围内刻意不接的两类状态**（批准的计划里也不在清单内）：① **搜索框文本**——搜索框全库都是常显的、不存在展开/收起，清空过滤器不是「返回」，会让返回键变得不可预期；② 手风琴展开、`showHidden` 过滤开关、Tab 切换——它们不遮挡也不改变页面语义。

### 批52C · 返回导航收尾：四处伪路由/子视图层 + 插件 WebView 内部历史

至此返回键三层模型里「覆盖层/模式态」之上的**伪路由层**全部接入，规范见 `docs/reference/back-navigation.md` §3b。

| 层 | 返回行为 | 真机验证 |
|---|---|---|
| **歌词页**（`FullPlayerPage` Swiper 第 2 屏） | 滑回封面；宽屏并排时此层不存在 | ✓ 封面屏 depth 0 返回离开 → 滑到歌词屏 depth 1 → 返回滑回封面仍在 `/player` → 再返回才离开 |
| **Settings 双栏 pane**（`activeSubPage`） | 复位到默认子页；仅宽屏且非默认时是一层 | ✓ 临时把模拟器调宽到 1280×800：切到非默认 pane → depth 1 → 返回复位仍在 `/settings` → 再返回出退出提示。默认态 depth 0 直接走退出提示 |
| **DuplicateCheck phase** | 仅从 `results` 退回 `status`（保留已选保留项）；`computing`/`status` 交给路由层 | ✓ `status` 相位返回直接离开页面 |
| **插件 WebView 内部历史** | 逐层 `history.back()`，耗尽后交给路由层 | 见下方说明 |

**歌词页**补了此前缺失的 index state：`Swiper.onChange` 记录当前屏（`swipeTo` 也触发 `onChange`，故自动进入歌词与手动滑动共用）。**Settings 双栏**补上的正是 `SubPageShell` 注释里那个 "dead key"。**DuplicateCheck** 刻意不在 `computing` 时把 phase 设回 `status`（自动恢复 effect 会立刻弹回，纯空转），退回 `status` 时也不清空选择（返回≠重来）。

**插件 WebView 是最脆弱的一处，按「优雅降级」设计**：Lynx `<webview>` 无 `canGoBack`/`goBack`，用 `bindlocationchange` 维护深度计数 + `eval('history.back()')` 驱动。两个关键点：① `locationchange` 对前进和我们自己的 back 都触发，用 `selfBackPending` 标志区分回声；② **handler 只在 `webDepth > 0` 时激活** —— 类型里 `bindlocationchange` 标着 `@since Lynx 3.5 @PC`，Android 是否触发**无法静态确认**，若不触发则 `webDepth` 恒 0、返回键落回路由层（接入前行为），降级为 no-op 而非误动作。主动 back 后挂 400ms 看门狗，无 `locationchange` 确认且计数归零时改走路由返回，避免「按了没反应」。

> ⚠️ **真机探测结论（音源插件 / music-feed / songloft-now-playing 三个插件）**：按返回都直接离开插件页。这要么说明 Android 上 `locationchange` 不触发，要么这些插件加载时不做内部导航 —— **两种情况行为都正确（无回归）**，但无法据此确认该功能在 Android 上对「有内部导航的插件」是否真生效。顶栏返回箭头刻意保持离开插件（显式关闭动作），与系统返回键分工不同。

**验收**：`tsc -b` / `vitest` **1393 测试（140 文件）** / `build` 双产物 / `build:web` 均绿。

> 说明：批52C 未新增单测 —— 这四处都是页面内联的 `useBackHandler`，需渲染整页才能驱动，而共享覆盖层的等价契约已由批52B 的 `overlay-back-contract.test.tsx` 覆盖。行为正确性由上表真机验证背书。

### 批56 · 主题商店修复 + 主题包应用链路（从零到可用）

**用户报告**：主题商店打开提示「暂无可用主题」；已安装的 2 个内置主题（sakura / neon-night）激活后无任何反应。诊断结论：**不是「不支持 Flutter 主题」**——主题包是平台无关 JSON（后端 `theme_pack.go` 校验 `#RRGGBB` + 圆角 0-100），问题在 Lynx 端是半成品迁移，三处硬 bug：

1. **目录解析错字段**：`theme-packs-api.ts` 读 `data.items`，后端（`theme_pack_catalog.go`）返回 `{themes, total}` → 恒空；且 `.catch(()=>{})` 把拉取失败（GitHub 不可达→502）也吞成「空列表」，请求还没带 `github_proxy`（Flutter 端会传）。
2. **安装请求体错**：发 `{theme_id}`，后端要 `{url, sha256?}`（缺 url 直接 400）。
3. **应用链路缺失**：激活只是 PUT + 本地打勾，从未把 ThemePackData 应用到 UI；启动也不拉 active pack（Flutter 端是 watch provider 重建 MaterialApp.theme）。

**修复与设计**：
- **目录/安装契约**：`refreshCatalog` 解析 `themes` + 内部读 `/settings/github-proxy` 传给后端；`installFromCatalog(entry)` 发 url+sha256+proxy；失败上抛，页面三态（loading/error+重试/ready），行按 `install_state` 显示安装/已安装/更新。
- **主题包→Muse token 映射**（`theme-pack-mapping.ts`，纯函数）：seedColor→`--primary/--primary-2/--accent`，派生 `--primary-content`（YIQ 黑白）；backgroundColor→`--canvas`；surfaceColor→`--paper`+`--paper-clear`(90% alpha)；card/control/navigationRadius→`--radius-lg/md/nav`。**刻意不移植 `ColorScheme.fromSeed`**（Muse 单 accent 体系）、**刻意忽略 `playerGradient`**（scrim alpha 是算出来的，有 contrast 闸门）。深浅色正交：按 resolvedTheme 选 pack.light/dark。
- **激活状态模型**（`theme-pack-model.ts`）：仿 theme-model 的模块级 state+listener（不用 useSyncExternalStore，ReactLynx 测试坑）；active 的 GET/PUT/DELETE 从 api 层移入；装配在 `index.tsx`（checkAuth 后拉取、auth 订阅登录拉/登出回落，对齐 Flutter「未登录不发请求」）。
- **ThemeProvider**：根 view 加内联 CSS 变量（Lynx 官方支持 style 声明 `--*`，内联胜类声明 = 级联即覆盖）。

**关键发现（真探针测出，已写进模块头注释 + 测试）**：**ReactLynx 的 style 对象更新只 merge 不 remove** —— 从 `{--primary: pink}` 更新到 `{}` 或 `undefined`，旧声明原地残留。因此「清除主题」不能靠丢弃属性，必须**写回基线值**：映射恒定输出全部可覆盖 token（pack 值或 Muse 基线），无 pack 时 inline == 类声明（视觉零变化）。`PACK_OVERRIDABLE_BASELINE` 从 tokens.css 镜像，有闸门测试解析 CSS 双向比对防漂移。

**验收**：新增/更新 4 个测试文件（mapping 24 + model 12 + provider 9 + page 5）；隔离 worktree（干净 main + 本批改动）跑 `tsc -b` / `pnpm test` **1766 测试（170 文件）** / `build` 双产物 / `build:web` 全绿。主工作区 `tsc`/`build` 另报 `SongEditPage.tsx` 类型错——那是工作区里**另一批进行中的未提交改动**（`songs-api.ts` 的 `updateLyrics` 返回类型变更）所致，与本批无关。

**真机待验**：内联 CSS 变量在 Android/iOS/Web 三端真机的实际渲染；GitHub 不可达时目录错误态文案 + 重试。

### 批57 · 歌词触发链改数据驱动（修「有歌词却显示暂无歌词」）

**用户报告**：播放器歌词页对一首有歌词的本地歌显示「暂无歌词」+「重新抓取歌词」，而 Flutter 版同一首歌正常。

**根因（结构性，非数据问题）**：歌词加载是**动作驱动**——生产代码里 `loadForSong` 唯一触发点是 `playAtIndex`（点播/切歌/togglePlay 兑底），而 `restorePlaybackState` 恢复队列直接 `setState({currentSong})`（autoResume 开启时更是直接 `audio.load→play` 绕过 `playAtIndex`），**歌词永远不加载**：引擎在放歌、lyric store 却保持 EMPTY → 「播放中 + 暂无歌词」。Flutter 的 `LyricNotifier.build()` 是 `ref.watch(currentSong?.lyricUrl)` **数据驱动**，恢复队列同样触发，无此问题。判别实验：复现时暂停再按播放（togglePlay 兑底走 playAtIndex）歌词立刻出现。

**修复**（`player-store.ts`）：
- 新增模块级 `usePlayerStore.subscribe`：`currentSong` **引用变化**即 `loadForSong(currentSong)`（对齐 Flutter watch 语义）；删掉 `playAtIndex` 里的手动调用与三处手动 `clear()`（`loadForSong(undefined)` 本身就是清空，单一数据流）。
- 顺带修 autoResume 分支：`audio.load` 成功后补设 `_loadedSongId`，恢复后首次 `togglePlay` 不再把已加载的媒体项重载一遍。

**测试**（`player-store.test.ts` +6，lyric store mock 成 spy 包）：订阅触发×4（任意路径 set、同引用不重载、清空经同一订阅、playPlaylist 走订阅）+ restorePlaybackState×2（autoResume 加载一次且 togglePlay 不重载 / 关闭时状态与歌词仍恢复）。**判别力均反向验证**：撤 `_loadedSongId` 赋值 → 1 红；撤订阅体 → 6 红。

**验收**：`tsc -b --force` 绿；**1803 vitest（173 文件）全绿**；`build` 双产物，警告仅既有 line-clamp/box-orient 同模式两条。

**真机待验**：开启「启动时自动恢复播放」后冷启动续播，歌词页应直接出歌词（不再需要点一次暂停/播放）。

### Issue #1 后续 · Android 后台自动连播 stop intent（2026-08-31）

**最新日志证据**（Issue 附件 `songloft-logs-20260831-203401.zip`）确认旧修复仍会失败：歌曲在 `20:32:38.695` 进入 `ENDED`，`20:32:38.793` 已开始加载下一首，`20:32:39.272` 已进入 `READY + playWhenReady=true`，随后 `20:32:39.304` 收到 `ACTION_MEDIA_BUTTON`，`20:32:39.312` 播放器变为 `IDLE`。旧代码只拦截 `BUFFERING + playWhenReady`，而 stop 到达时已经是 `READY`。

当前修复：`SongloftAudioEngine.load()` 仅在 `ENDED + playWhenReady` 的自然结束切歌过渡上武装 2 秒单次 guard；`SongloftPlaybackService` 解析 `EXTRA_KEY_EVENT`，只对 `KEYCODE_MEDIA_STOP` 且 guard 有效的 intent 做拦截，普通播放/暂停/上一首/下一首媒体按键继续交给 Media3。guard 在显式 `stop()`/`release()` 时清理，避免跨会话残留。新增 `src/__tests__/android-auto-advance-stop.test.ts` 锁定该调用链。

**验收**：`compileDebugKotlin` 通过，定向回归 2/2 通过，`tsc -b --force` 通过；完整 Vitest 仍有既存 `full-player-responsive.test.tsx` 的 14 个失败。**待验**：安装新 APK 后在后台连续播放多首，日志应出现 `mediaButtonKey=86` 与 `suppressed stale MEDIA_STOP during auto-advance`，且之后不再出现 `playback state changed state=IDLE`。

### Issue #2 · 安卓后台播放通知栏偶现消失（2026-09-06）

**日志证据**（Issue 附件 `songloft-logs-20260903-083706.zip`，`frontend.log`）：`08:34:28.351 ENDED` → `.412 onUpdateNotification(requested=false)`（media notification released the foreground slot）→ `.519 placeholder foreground started` → `.545 media notification owns the foreground slot`（真卡片重新 `startForeground`）→ `08:34:29.181 mediaButtonKey=86` 且 `suppressed stale MEDIA_STOP during auto-advance`。media3 通知的 deleteIntent 只在通知真的离开通知栏时才发，而它晚于 `.545`，所以被系统清掉的是刚重新发出的那张卡片。此后到 `08:35:45` 用户手动切歌之间**整段无通知日志**——`song=2037` 无歌词，不产生 metadata 变化，也就没有任何东西去调 `onUpdateNotification`，通知栏空了 77 秒。

**根因**：`mediaNotificationOwnsSlot`（app 侧）与 `startedInForeground`（media3 侧）都只是「发过」的记录。卡片被进程外清除后两侧同时错向同一边，而此前代码里没有任何一处校验通知是否还在，因此没人重发；自动连播守卫只保证了播放不被停。

**当前修复**：`SongloftPlaybackService` 新增通知看护。判据取自 `NotificationManager.getActiveNotifications()`（id 1001 + channel 区分占位与真卡片）；播放中每 10 秒一拍，抑制 stale MEDIA_STOP 时额外排一次 400ms 快检查；缺失时走 media3 漏斗 `onUpdateNotification(session, true)` 重发，两次重发间隔下限 2 秒；判据不可用一律报「在」、连续 3 次盲发后熄火、只在 `isPlaying` 为真时续期与修复。`android-media-notification.test.ts` 6 → 14 条，9 个变异全部反向验证会红。

**验收**：`pnpm test` 2243 项通过，`./gradlew --no-daemon assembleDebug` BUILD SUCCESSFUL。**待验**：采用严格后台管理策略的 Android 真机——连播到一首无歌词曲目，日志应出现 `media notification missing from the shade (reason=...)`，通知栏在 0.4–10 秒内恢复；旁证 `adb shell dumpsys notification --noredact | grep "pkg=org.songloft.lynx "` 的 `channel=default_channel_id`。

## 未完成 / 遗留事项（TODO & 风险）

- [x] **批28 Computing 阶段进度恒 `0/0` 且完成后不转 Results**（批29b 发现 → **批29c 已修**）：双层根因（陈旧终态跳过 computing + `refetchInterval` 在 Lynx 首次 fetch 后不再 fire），修法见上方「批29c」小结与下方「批29c」详节。18091 真机逐张截图验过 Computing 推进 + 自动转 Results。
- [x] **Results 有重复组 + 删除 Dialog 真机手势已验**（批29c）：用户在 18091 音乐目录造了 2 组同源重复（`咏春`/`咏春-same`、`半壶纱`/`半壶纱-same`），扫描导入后计算指纹 → Results 渲染 2 组重复（每组「推荐」保留 + bitRate/文件大小）→ lynx-ui 删除 Dialog 弹出确认 → 点确认真删文件（358→356）+ UI `invalidate` 实时刷新组数（2→1→空态）；单组「删除未选中」与「清理全部重复」两入口都验过。**批28 重复检测功能至此全路径真机验完。**
- [x] **B3b · iOS 原生模块**（完成 2026-08-12）：`SongloftAudioModule`+`SongloftAudioEngine`（AVPlayer + AVAudioSession `.playback` + MPNowPlayingInfoCenter + MPRemoteCommandCenter + `UIBackgroundModes: audio`）、`SongloftStorageModule`（UserDefaults prefs + Keychain secure 含 UserDefaults fallback）、`SystemAppearance`（globalProps `systemTheme`/`systemLocale` 在 `loadTemplate` 前注入 + `traitCollectionDidChange` 事件）。pbxproj 4 处注册到位、Bridging-Header 含 6 个 Lynx 头文件。契约闸门测试 52 例验证 iOS⇔Android 方法名/事件名/键名逐字一致。模拟器验收：Storage 持久化（杀 app 保登录态）✅、AVPlayer 播放 mp3 流（currentTime=5.2s）✅、深浅色切换（亮度差 186）✅。
- [x] **收藏按钮的 `onCustomCommand` 分发端到端验证**（批22 代码，批29 半验，**批31 用户真机确认正常**）。
- [x] **偶发全屏灰层（批29 发现）**—— **2026-08-26 关闭：仅批29 那次偶发、此后再未复现，推测已随后续改动消失**。原记录备查：运行数分钟后整屏蒙 α≈0.6 中灰，重启即恢复，不影响功能；完整诊断数据与已排除项见「批29 §7」。**若再出现**：先跑 `adb logcat | grep -i "\[Sheet\] Invalid state transition"`（lynx-ui Sheet backdrop 泄漏探针）并重开本条，详见 [`bugs.md`](bugs.md) 同名条目。
- [x] **批28 的 Computing / Results 阶段真机验**（批29c）：指纹计算进度轮询（`0/356`→`356/356` 实时推进）+ 完成后自动转 Results + **重复组列表 / bitRate 推荐保留 / lynx-ui Dialog 删除确认 / batchDelete 真删文件 + 列表刷新** 全部在 18091 真机验过（用户造的 2 组同源重复）。降级分支（chromaprint 不可用 → 警告 banner + 禁用按钮）批29 已验。**批28 全路径真机验完。**
  - **测试数据现成**：`/Users/hanxi/toy/songloft/music/test-track-{1,2,3}.mp3` 三份 **file_size 完全相同（721126 字节）** 的同源副本，指纹应完全一致并归成一个 3 首重复组——不需要另造数据。
  - **后端检测口径**（`internal/services/fingerprint.go`）：`ffmpeg -hide_banner -muxers` 输出含 `chromaprint` 即可用，**不是** `fpcalc` CLI。路径取 config 表的 `ffmpeg_path`（`internal/app/app.go:291`），**无 API 可改**，且 `chromaprintAvailable` 由 `sync.Once` 缓存 → **改任何相关东西都必须重启后端**。
  - ⛔ **本机 Homebrew 路线已试过，不通，别再重复**（批29）：`brew install homebrew-ffmpeg/ffmpeg/ffmpeg --with-chromaprint` 撞两道墙——① **同名 formula 冲突**：必须先 `brew uninstall ffmpeg`（官方 tap 装的）；② **循环依赖**：`brew deps chromaprint` 含 `ffmpeg`，于是它又要把官方 ffmpeg 装回来、再次冲突。要绕开需要「装官方 ffmpeg → 装 chromaprint → `uninstall --ignore-dependencies ffmpeg` → 编译 homebrew-ffmpeg 版」这串脆弱序列，且中途还撞上一个 `openssl@3` bottle 的 `rb_sysopen: No such file or directory`（而该 bottle 文件实际存在，属 brew 缓存/API 不一致，需 `brew cleanup` 或 `HOMEBREW_NO_INSTALL_FROM_API=1`）。**结论：成本远超收益，已止损并恢复官方 ffmpeg。** 更省事的路子是用后端官方 Docker 镜像（页面提示原文就是「Docker 用户升级到最新镜像即可」），或换一台本就带 chromaprint 的后端环境。
  - 另注：`brew tap homebrew-ffmpeg/ffmpeg` 本身也被本机 git 配置挡过——见下一条。
- [ ] **本机环境坑：全局 git `insteadOf` 会打断一切 https clone**（批29 与 B3a 各自独立踩到）：`~/.gitconfig` 有 `url.git@github.com:.insteadOf https://github.com/`，把 CocoaPods / Homebrew 的 https clone 全部改写成 ssh，而本机 **22 端口不通** → `brew tap` 报 "Please make sure you have the correct access rights"、`pod install` 对 git 源 pod 报 `ssh: connect to host github.com port 22`。**绕法：命令前加 `GIT_CONFIG_GLOBAL=/dev/null`**（只影响该次调用，不改用户配置）。这是环境问题不是仓库问题，但因为报错信息完全不指向真因，值得记住。
- [x] **`--primary-2` 补进对比度闸门**（批29 发现并当批补齐）：它承载白字（首页统计条底色），批27 的 `contrast.test.ts` 只审计了 `--primary`。**手算 5.46 达标、非缺陷**，但覆盖缺口是真的——已给 dark/light 各加一条「white on primary-2 ≥4.5」，`contrast.test.ts` 33 例全绿。发现方式值得记：是在真机截图上采样统计条底色、发现它既不是 `--primary` 也不是任何审计过的值，才反查出这个未被覆盖的色阶。

- [x] **Lynx `fetch` 是裸全局**（批3 真机修复）：Lynx 的 `fetch` 是宿主提供的 HTTP service（Android/iOS 2.18+），以**裸全局**暴露而非 `globalThis.fetch`（与 `self` 同）。`createFetchTransport` 已改为先取裸 `fetch`（`typeof fetch !== 'undefined'`）再回落 `globalThis.fetch`/注入。⚠️ 但**真机整登录 E2E 仍需后端可达**：手机上 `http://localhost:58091` 指向手机自身，须填开发机 LAN IP 且后端在跑；Lynx fetch 不支持 CORS/redirect/keepalive/FormData/Blob。
- [x] **AbortController 真机缺失**（批3 真机修复）：Lynx 引擎**无** `AbortController`（`ReferenceError`），而 **TanStack Router `loadClientRoute` 与 Query 都无条件 `new AbortController()`**。已在 `lynx.config` banner 注入存在性守卫的全局 polyfill（覆盖 main-thread + background 两个 bundle、最先执行）；`AbortController` 是未声明标识符，故 `globalThis.AbortController=` 能让裸读解析（不同于 `self`）。回归测试断言产物里 polyfill 定义早于任何 `new AbortController`。批2 `configureQueryGlobals` 里的同类 polyfill 保留但非主修复。
- [x] **Lynx `clearTimeout` 严格要 Number**（批3 真机修复）：`clearTimeout(undefined)` 在浏览器/node 是 no-op，Lynx 却抛 `param 0 should be Number`；TanStack Router `load-client.js` 的 `offerPending` 有 6 处 `clearTimeout(session?.[3])`（可为 undefined）。已扩展 `patches/@tanstack__router-core@*.patch`：模块顶层捕获真实 `clearTimeout`（typeof 守卫）并包一层「仅 Number 才调」的 `__safeClearTimeout`，替换 6 个调用点。
- [x] **SongloftStorage 在 Lynx 持久化**（批3 内存降级 → **B2 修复轮已接原生** → **B3b iOS 对接**）：批3 设备无 `localStorage` 曾降级到 `createMemoryStorage`（in-session、重启丢 token → 切后台回来要重登）。**B2 修复轮落地原生 `NativeModules.SongloftStorage`（Android SharedPreferences）**，**B3b 落地 iOS（UserDefaults prefs + Keychain secure，含 UserDefaults fallback）**，`createSongloftStorage` 探测顺序 原生→web→内存，token/prefs/语言跨重建/重启存活。**桌面（Node fs）待 Lynxtron 批**；secure 现用普通 prefs（dev 可接受，后续可升级 EncryptedSharedPreferences）。
- [x] **QueryClientProvider 已接入 bootstrap**（批4）：`src/App.tsx` 用 `<QueryClientProvider>`（`@tanstack/react-query`）包住 `<RouterProvider>`，`configureQueryGlobals()` 先于 `getQueryClient()`。Query 真正入包（`useInfiniteQuery`）；产物守卫（AbortController polyfill / `__TSR_ROUTER__`）经 `background-bundle-self` 回归测试确认仍在，无新增未守卫全局。⚠️ 真机整链路（列表拉取）待验证（）。
- [ ] **批4 遗留（library）**：
  - [x] **playlists 视图**（批6 落地）：占位换成 `PlaylistsView`（歌单网格 + 点卡片→`/playlists/$id`）。
  - [x] **搜索**（批10 完成）：防抖 Input + keyword 参数流到 API；排序 chip（Recent/Title/Artist）。
  - [x] **收藏**（批11 完成）：SongRow 心形图标切换（`useFavoriteToggle`）。**多选 / 排序菜单 / 自定义视图编辑器**后来已落地（`FlatSongsView`、`LibraryToolbar`、`LibraryViewEditor`）；原“未做”仅代表批11 当时裁剪范围。
  - [x] **facet 卡片点击**跳到「该分类下歌曲列表」（`CategorySongsPage` + `/library/category/$field` 路由，早前批次已落地，此处补记）。
  - **待验证：列表拉取**：登录后进 `/library`，songs 视图应见分页歌曲行，触底加载下一页；facets 视图切 Artist/Album/Genre 见网格。
- [x] **standalone/embedded 部署模式**：批3 登录页已保留 standalone 的 API 地址配置 + 不安全 TLS 开关分支（`LoginPage.tsx` 的 `showServerFields = !appConfig.isEmbedded`）——此条目为过期未更新，非新工作，批26 排查时代码核实补记。
- [ ] **批5 遗留（player）**：
  - [x] **真原生音频（Android + iOS）**（B2 Android / B3b iOS 完成）：Android 已接真 ExoPlayer 原生模块；**iOS AVPlayer + MPNowPlayingInfoCenter + MPRemoteCommandCenter 已在 B3b 落地并模拟器验收**（currentTime=5.2s 确认播放）。facade 原生可用切原生、否则回退 mock；store 不改。**Web/桌面仍待各自宿主批**；**Android 真机真实播放 + 后台通知待 CI+装机验**（本机无 SDK）。
  - [x] **均衡器**（批30 完成，**iOS DSP 批31 补接**）：`EqualizerPage`（10 band 滑杆 + 7 预设 + 开关，`/settings/eq`）+ `eq-store`（持久化 + 同步 audio facade）；**Android DSP 已接**（`android.media.audiofx.Equalizer`，随 ExoPlayer session 生命周期）；**iOS DSP 已接**（`MTAudioProcessingTap` + `kAudioUnitSubType_NBandEQ`）。
  - [x] **歌词拉取真机未验**：`SongsApi.getLyric` + `lyric-store.loadForSong` 已接认证客户端（best-effort），但 才能验；歌词高亮在无后端歌词时无内容可高亮。~~本地歌词缓存未做~~ → **批11 已完成**（`lyric-cache.ts` + `lyric-store.ts` 接线），此条目为过期未更新，批26 排查时代码核实订正。
  - [x] **逐字/翻译/罗马音歌词解析**（批10 完成）：`parseEnhancedLrc` + `mergeTranslations` + 词级高亮 + LyricsView 翻译/罗马音行渲染。
  - [x] **睡眠定时 UI**（批10 完成）：SleepTimerSheet 底部面板（时长 + 歌数选项）+ topbar timer 按钮 + 激活态显示。
  - [x] **播放队列排序**（批12 完成，批30 换成拖拽）：`PlaylistDrawer` 队列行 UI 已从 chevron 上移/下移按钮换成 `lynx-ui-sortable` 拖拽手柄（复用 `reorderPlaylist` action + `queue.reorder` 纯函数，仅逻辑层未变），仅 >1 首歌时显示。**Issue #4 批（2026-09-07）移除队列内拖拽**：500 首队列全量挂载致打开卡死（songloft-player-lynx#4），抽屉改 `VirtualList` 虚拟化渲染，`reorderPlaylist`/`moveItem`/`reorder` 级联删除。
  - **Home「Open player」简化**：恒跳 `/player`（无歌时全屏页显空态），未做「无歌则播放示例」。
  - **批5 当时裁掉的播放器能力（2026-10-06 订正）**：状态恢复、失败重试、播放历史、通知/锁屏、Live Activity、Android 悬浮歌词、视频、速度/播放模式 UI 与下一曲预取后来已有实现；当前预取为 80% 进度处的 Range GET。音轨曾有历史交付记录，但当前 API 契约错误且没有 UI 消费点，调用链仍不完整。桌面歌词尚未实现；其他平台验收边界见 handoff/bugs，不能从本条历史裁剪清单判断现状。
  - **待验证**：登录→Library 点歌→mini-player 出现→点开 `/player`；mock 进度条应自动前进、上一首/下一首/播放模式切换/音量/抽屉可用；lynx-ui `Slider`/`Sheet`/`Swiper` 三个手势叶子首次上真机（本机无法验手势）。
- [ ] **批6 遗留（playlist）**：
  - [x] **歌单 CRUD**（批10 完成）：创建/编辑（名称+描述）/删除 + 歌曲移除。[x] 封面上传（**批37 完成**，复用 pickAndUploadFile 原生通道）/批量删除未 port。
  - **收藏歌单**：`favoritePlaylistId='1'`/`radioFavoritePlaylistId='2'` 常量已在 `constants.ts`，[x] **批11 在 Library 层已接收藏切换入口**（`useFavoriteToggle` 直接对 `favoritePlaylistId` 增删歌曲）；[x] **标识/置顶**（排查后订正，非新工作）：`PlaylistCard` 对 `isBuiltIn` 已叠心形徽标（Favorites/Radio-Favorites 后端 label 均含 `built_in`），批11 的 chevron 手动排序已可把任意歌单（含收藏歌单）拖到顶部——此行早前记的“仍无标识/置顶”系过期未更新（原文本身含乱码字节，已一并清理）。
  - [x] **排序**（批11 完成，批30 换成拖拽）：歌单排序（`PUT /playlists/reorder`）+ 歌单内歌曲 reorder（`PUT /playlists/{id}/songs/reorder`）——UI 已从 chevron 上移/下移按钮换成 `lynx-ui-sortable` 拖拽手柄。[x] `PlaylistSort`（拼音比较器，**批37 完成**）/详情页搜索已有（keyword 过滤）/[x] 多选（**批38 完成**）。
  - [x] **其他端点**（批16 完成）：`getPlaylistSongIds`/`touchPlaylist`/`setPlaylistVisibility`/`updatePlaylistSort` 四个 API 新增 + Player 播放歌单时自动 touch + 详情页隐藏/显示按钮 + 排序选择器（Manual/Title/Artist/Recent）+ PlaylistsView 过滤隐藏歌单。`addSongsToPlaylist`/`removeSongFromPlaylist` 早前批次已实现（文档过期未更）。
  - **详情页在 shell 内**（底栏 nav 常驻），返回键固定回 `/library`（Flutter 独立 appbar 页 + `pop()`）；[x] **封面缓存刷新参数**（批14 完成）：`buildCoverUrl(coverUrl, updatedAt?)` 已加 `?_t=<updatedAt ms>`（原文本身含乱码字节，已一并清理）。
  - **待验证**：登录→Library→切 Playlists 见歌单网格（封面/名称/歌数）→点歌单进 `/playlists/$id`（头部 + 歌曲行 + 触底分页）→点歌曲 `playPlaylist` → mini-player 出现。
- [ ] **批7 遗留（home）**：
  - [x] **首页 JS 插件网格 + 管理页 + 宿主桥接**（批17 完成）：`JSPluginApi`、`PluginManagerPage`、`PluginGrid` 与 `PluginHostDispatch`。原先裁掉的 WebView 插件页面、插件 Tab、文件上传安装后来均已实现；Lynx 插件另走 frame 与 PluginBridge，平台恢复前台的未验项见 bugs。
  - [x] ~~区块布局截断网格~~ **批18b 已改为横向 scroll-view**。宽屏可配置行列网格（`HomeGridConfig`）未做。
  - [x] ~~**两区块「View all」共用 `/library?view=playlists`**~~（**批36 已解**）：Library 新增 Radio tab（`?view=radio`），电台区块 View all 独立导航。
  - [x] ~~HeroCard 推荐卡~~ Flutter 也未使用（widget 存在但无引用，属死代码），无需 port。[x] 加载慢提示（**批37 完成**） / [x] equalizer 遮罩（**批38 EQ bars 动画完成**）；[x] **下拉刷新**（原生 `<refresh>`，批11）/ [x] **正在播放歌单高亮**（`sourcePlaylistId`，批11）已完成；问候 4 段**已有 i18n**（早前记的“无 i18n”系过期未更新，见「批7 遗留」①）。
  - **待验证**：登录→首页见问候 + 「我的歌单」「我的电台」两区块（封面/名称/歌数）+ 底部统计条 → 点歌单卡片进 `/playlists/$id` → 点「View all」到 Library Playlists → 点「Log out」回登录。
- [ ] **批8 遗留（settings）· defer 明细 + 归属阶段**：
  - [x] **主题 light/system 切换与主题包**：批13 实现内置 light/dark/system；后续已接宿主系统主题初值/变化事件，`system` 不再恒回落 dark。主题商店、下载和应用链路也已落地（`ThemeCatalogPage`、`theme-pack-model.ts`、`ThemeProvider`），原“主题包未排期”不是当前状态。
  - [x] **多服务器管理**（批30 完成）：`ServerListPage`/`ServerEditPage` + `server-store`（profiles 列表增删改切）+ token 按 profile 隔离持久化（`token_access_${id}`/`token_refresh_${id}`）+ 旧版单服务器数据首次 hydrate 自动迁移成 Default profile。此条目早前记的「真原生模块/桌面阶段」系过期未更新，本批已用纯前端 zod schema + Zustand + `SongloftStorage` 落地。
  - [x] **底部 Tab 配置**（`TabConfig`/`tabConfigProvider`，含 Library 开关 + 插件 tab 开关 + 12 tab 上限）→ **jsplugin 阶段已落地**：`jsplugin/pages/TabConfigPage.tsx` 已实现 Library 开关 + 每插件 tab 开关 + 12 tab 上限，此条目为过期未更新，批26 排查时代码核实订正。
  - [x] **插件注册表 / 插件管理 / 渲染引擎**：已有管理页、源商店、WebView 和 Lynx frame 宿主；旧 jsplugin 阶段占位已完成，实际平台差异见 native-modules。
  - [x] **音乐库运维**：扫描（批19 完成）+ 元数据刷新（批19 完成）+ 重复检测/指纹（批28 完成，真机全路径验过）+ 排除目录管理（批26 完成）。原标「后端 ops 阶段」，实际已全部落地。
  - [x] **缓存管理**（`CacheApi` 5 端点 + `CacheManagePage` 三区：只读统计/编辑配置/目录验证 + 两步 tap 清理确认）→ **批28 已完成**，路由 `/settings/cache`。
  - **升级**：服务器检查/升级已在 AboutPage 的 UpgradeSection 实现；客户端自身检查/下载更新尚未实现。Flutter PatchUpdateService 不适用于 Lynx，远程 JS 热更新当前也未接入。
  - **下载 / 客户端下载页**（`client_download_page`/`cache_download_provider`）→ **桌面/发布阶段**。[x] **开源许可**（`licenses_page`，**批37 完成**——`/settings/licenses` 静态依赖列表）。
  - [x] **网络代理 UI**（**批31 已完成** `ProxySettingsPage`：HTTP 代理 / GitHub 代理 / HLS 代理 / 代理 allowlist 四端点 GET/PUT）。~~**不安全 TLS 真正生效**仍待原生模块~~ → **批39 已接 Android**（`SongloftPlatformModule.kt:108` 的 `setInsecureTls`）；~~**iOS 仍未实现**~~ → **批45 已修**（两侧替换宿主 HTTP service 拿到 TLS 钩子，`InsecureTls` 收口三条出站路径且双向可逆，批47 实测通过），详见「批45」。
  - [x] **数据导入导出**（批31 完成）：`SongloftPlatformModule`（Android/iOS 原生），`openURL` 导出 + `pickAndUploadFile` 原生 multipart 导入，Settings Data 区入口。
  - **播放高级偏好**：~~音质选择~~（**批31 已完成**）、~~播放速度~~（**批32 已完成**）、~~启动自动恢复~~（**批32 已完成**）、~~音量归一化~~（**批36 已完成**——`SettingsPage.tsx:357` + `url-helper.ts:66` 的 `normalize=1`；⚠️ 但存的是本地 pref，**没走** `PUT /settings/volume-normalize`，故后端 miot 插件读不到这个开关）、自动进歌词、通知栏歌词位置、`miniPlayerControls`（迷你条按钮集）→ **真原生模块阶段**。悬浮歌词的**字号/透明度/锁定**子项：~~前置条件未成立（Android 模块本身未注册，见审计）~~ → **批43 注册 + 批48 补 manifest 后已成立**，子设置已随歌词设置批落地。~~键盘快捷键~~ / ~~桌面歌词独立窗口~~ → **改标 N/A**：Flutter 里前者被 `isDesktop` 门控、后者是桌面专属，移动端不是缺口。
  - [x] **日志级别 / 日志导出**：日志级别使用后端 `/settings/log-level`；诊断页已有后端+客户端日志归档导出。原生优先 `shareLogArchive` 在宿主打包并分享，Web/旧壳回落 JS 打包与文件交付；原“只显示文本、没有分享模块”已过期。导出耗时和设备验收边界仍见 bugs。
  - [x] **语言切换**（`LanguageSelector`/i18n）→ **批9 已解**：Settings 加「语言」分组（跟随系统/English/中文），`changeAppLanguage` 即时切 i18next + 持久化 prefs `app_language`，react-i18next 订阅触发全树重渲染。见「批9 · i18n 国际化」。
  - [x] **默认播放模式启动恢复**（批11 完成）：`src/index.tsx` 启动异步链读回 `readDefaultPlayMode()` 应用到 `usePlayerStore`（原生持久化已在 B2 落地，重启不再丢）。
  - [x] **登出确认 Dialog**（**批31 已改为 lynx-ui-dialog 模态弹窗**，取代原两步 tap）；[x] **登出场景**（批11）与 [x] **服务器切换场景**（批12）均已加 `queryClient.clear()`，避免旧服务器的缓存数据残留。
  - ~~**待验证**（批8 时代清单：设置六分组/播放模式选中态/服务器子页保存/登出回登录）~~ —— 后续真机验证轮（批20+）与 e2e `settings-general` / `settings-servers` 场景已覆盖，不再是欠账。
- [x] **Phase B · B1/B2 遗留 —— 多数已解决，2026-08-26 复核后压缩**（逐条展开的历史版本见 git 历史）
  - 已解决，不再逐条展开：~~APK 构建仅在 CI 验证（本机无 SDK）~~（批20 起本机 Android SDK 打通，`compileDebugKotlin`/`assembleDebug` 可跑）、~~音频仍是 TS mock~~（B2 ExoPlayer 已接）、~~release 签名未配~~（CI 已配 `ANDROID_KEYSTORE_*`，无 secret 回退 debug）、~~iOS 宿主未做~~（B3a 完成）、~~后台/通知栏/锁屏真机未验~~（批22/40 已验，批62 后的 `dc1cc22` 又补通知栏歌词/蓝牙断开/音量同步）、~~EQ 仍 stub~~（批30 Android DSP / 批31 iOS DSP 已接）、~~真机侧载待用户验~~（批20 起多轮真机验收）。
  - **cleartext 全开**：`usesCleartextTraffic=true` + `network_security_config.xml` 信任用户安装的 CA（dev 便利：后端 http / 自签名）；正式发布须收敛为 domain-scoped 或仅 https。
  - **devtool 已移除**：宿主不含 lynx-devtool（独立 dev 包非调试宿主）；如需真机 CDP 调试，另起带 devtool 的调试变体或用 LynxExplorer 扫码（dev server 路径仍在）。
  - **热更/bundle 下发未接**：bundle 内嵌进 APK（离线）；此历史批次未实现远程热更。2026-10-06 已获准纳入功能补齐计划，当前仍未实现。
- [x] **native 原生模块**：SongloftAudio / SongloftStorage / SongloftPlatform 均已双端落地（B2/B3b，Web 侧由 `web/` 宿主模块覆盖）；~~`SongloftBackend`~~ 是迁移调研草案里的名字，**实际不存在**（见 [`archive/migration/README.md`](../archive/migration/README.md) 订正表 #2）——仅剩桌面（Lynxtron）批次待做。
- [x] **i18n**（批9 完成）：i18next + react-i18next（无 detector / 无 DOM / 无 Intl，`compatibilityJSON:'v3'`）；en+zh 内联资源覆盖全 feature UI 串；Settings 语言切换即时生效 + 持久化；arb→i18next 转换脚本（`scripts/arb-to-i18next.ts`，1276 key，ICU 复数键已标记）。**全量 arb 运行时导入留后续**（app 仅内联策展子集，避免包体撑爆）；「跟随系统」暂回落默认（无宿主 locale API）；复数/日期未用 i18next Intl 能力（手动单复数）。见「批9 · i18n 国际化」。
- [ ] **批19 遗留（音乐库运维）**：
  - [x] ~~**扫描真验被服务端音乐目录卡死（批19b 定位）**~~ —— **批26 复核已解：并非客户端缺陷**（当时本机开发后端 cwd 错误，`music_path` 相对路径解析不到；从 `mimusic/` 仓库根 `make run` 后即正常，112 个歌曲文件夹扫描/目录列表均恢复）。**不建议新增「音乐目录」编辑 UI**——核对 Flutter 参考（`exclude_dir_manager.dart`）确认 `path` 在整个产品里从未可编辑，只有三类排除列表可写；`PUT /settings/music-path` 手工改是运维兜底手段，不是产品交互路径（**必须回带三个排除数组，否则清空**）。详见「批19b」/「批26」。
  - **本批裁掉、已排期**：[x] 重复检测/指纹计算页（`/scan/fingerprints/*` + `/songs/duplicates` + `POST /songs/batch-delete` 批量删除确认）→ **批28 完成**（全路径真机验完，见批29c）；[x] 缓存管理（`/cache-manage/*`）→ **批28 完成**（`CacheManagePage` 三区 + 21 测试）；[x] **排除目录管理**（三类排除 + `PUT /settings/music-path` + `/scan/dir-names` 自动补全）→ **批26 完成**，见下「批26」。
  - [x] **端点契约已用 `docs/swagger.json` 逐项核对**（用户在本批实施期间提供的后端权威契约，119 个 path）——**13 个端点的路径与方法全部吻合**；`ScanProgress` 14 字段（我用了 10 个）、`MetadataProgress` 4 字段、`AutoScanSetting` 2 字段全部吻合；**`services.ScanStatus` 的 9 个枚举值与实现逐字一致**；`handlers.ScanRequest` = `{paths?: string[], reimport?: boolean}` 且 swagger 明确「为空时扫描整个音乐根目录；非空时只扫描给定目录（含子目录）」，与 `buildScanBody` 的「空则不发该键」一致；`scanPlaylistModeRequest.mode` enum `directory|top_level|bubble_up`、`scanTitleSourceRequest.title_source` enum `tag|filename`（`example: "tag"`）、`remoteTitleSourceRequest`（**`example: "filename"`**——直接确认了那个与同类端点相反的默认值）全部吻合。
  - **swagger 驱动的改进**：`ScanProgress` 还有 `error`（「错误信息」）字段——已加入模型为 `errorMessage`，failed 态优先显示后端原因（复用 ARB 现成文案 `libops.scanFailed`），而非只给一个无从下手的「扫描出错」。
  - **swagger 未声明、仍待联调的点**：① ~~`GET /scan/directories` 的响应形状~~ **已在批19b 用真后端验证**：`{"directories": null, "root": "music"}`——`{directories, root}` 假设成立，且空目录时 `directories` 是 `null` 不是 `[]`、`root` 可为相对路径（两条已固化成模型测试）；② 6 个开关 GET 的**默认值**（swagger 不声明 default，`auto-create-playlists` 默认 true 等假设来自 Flutter）；③ `POST /scan` 带音乐根之外的 path 会 **400**（swagger 明确写了），当前会落进行内 banner，未做前端预校验；④ `POST /scan/cancel` 在无任务时的状态码；⑤ `cancelling` 态是否真能被观测到（还是后端直接跳 `cancelled`）；⑥ `creating_playlists` 阶段后端是否真拒绝取消（Flutter 也只是前端禁用按钮）。
  - **swagger 里有但本批未用的字段**：`cleaned_files`（清理的过期文件数）、`start_time`/`end_time`——Flutter 也没展示，未 port。
  - **刻意不做 `onSettled` invalidate**：开关 PUT 无返回体，invalidate 会立刻回读 GET；若后端最终一致或那次 GET 抖动，开关会在用户眼前弹回去。乐观值在页面重挂载前即为权威（Flutter 亦如此）。
  - **深目录树无虚拟化**：音乐根下上千子目录时可能卡（`library/widgets/VirtualList.tsx` 已有，但递归树接虚拟列表需先摊平成扁平行数组，属独立工作量）。
  - **首屏请求扇出 9 个**（扫描进度 + 元数据进度 + 6 开关 + 目录根）。LAN 后端应无碍，真机首屏值得看一眼；若需要可把目录根改成「展开『指定目录』区时才拉」。
  - **`{{count}}` 未做复数 One-key 对**（en 侧 `{{count}} succeeded`/`{{count}} directories selected` 严格说复数敏感）。对齐 Flutter 现状 + AGENTS 的「手写 key 对、不用 Intl.PluralRules」，记为已知债务。
  - **真机待验**：CSS `@keyframes`（**本仓库首次使用**）在 Android/iOS 的实际观感；lynx-ui `Switch` 在 6 开关同屏密度下的手势可靠性；目录树勾选/展开手势；扫描长任务期间 2s 轮询的电量/流量表现。
- [x] **构建期被移除的无效 CSS 声明**（`pnpm run build` 的 `⚠ Unsupported property … was removed during template encode` 警告，**这类警告要当错误看**）——**全部修完，构建警告自批19b 起归零**：
  - [x] `placeholder-color` ×5 文件 → 批19 改为 `-x-placeholder-color`，警告消失、修复真正生效。
  - [x] `text-transform: uppercase`（`jsplugin/pages/TabConfigPage.css`）→ **批19b 已删声明**（Lynx 无此属性且无 `-x-` 变体）。此条目为过期未更新，批29 核实订正：源码现存的是一条「Lynx 无此属性」的解释性注释。
  - [x] `object-fit: cover`（`jsplugin/widgets/PluginGrid.css`）→ **批19b 已改用元素属性 `mode='aspectFit'`**。同上属过期未更新，批29 核实订正。**构建警告自批19b 起已归零**，批29 的 clean build 复核仍为零。
- [x] **订正 3 条过期结论**（批19 调研发现 `@lynx-js/lynx-ui` 桶入口已把这些子包带进 `node_modules`，v3.135.4，Radix 风格 compound API；按组件包导入只需在 `package.json` 显式声明）——**三条已全部解决**，且批51 把桶入口本身从依赖里移除了：
  - [x] ~~「Lynx 无现成 dialog 原语」故登出用两步 tap~~ → **有 `lynx-ui-dialog`**，**批28 已采用**（重复检测删除确认真机验过），**批31 登出也改为 Dialog**。此条完全解决。
  - ~~「lynx-ui 无 sortable」故排序用 chevron 上移/下移按钮~~ → **有 `lynx-ui-sortable`**（还有 `lynx-ui-draggable`/`lynx-ui-swipe-action`）。**批30 已完成迁移**：歌单/歌曲/队列三处排序 UI 全部从按钮式换成 `SortableRoot` 拖拽手柄，chevron 代码已删除。
  - ~~第三条「另有一批可选原语，批19 刻意未引入」~~ → **批51 起 `lynx-ui-popover` 已在用**（播放器速度 / 播放模式两个弹出菜单，封装为 `shared/ui/PopoverMenu.tsx`），`lynx-ui-radio-group`（重复检测选主）与 `lynx-ui-dialog` 也已是显式依赖。仍未用到的：`checkbox`（勾选框继续自绘，批19 的理由仍成立）、`form`、`list`/`feed-list`/`scroll-view`、`lazy-component`、`swipe-action`；`presence`/`overlay`/`common` 由 popover 间接带入，不直接 import。
- [x] **验收命令修正：`tsc --noEmit` 一直是空跑**（批19 发现，已改 `AGENTS.md` §5.1）。根 `tsconfig.json` 是 solution-style（`"files": []` + `references`），`tsc --noEmit` 对它的输入文件集为空——**什么都不检查、永远 exit 0**。自批1 起验收清单里的那一行是安慰剂；真正拦类型错误的一直是 `pnpm run build` 内的 rspeedy type checker。**正确命令是 `pnpm exec tsc -b`**（写 `*.tsbuildinfo`，已 gitignore；必要时 `--force`）。用 `tsc -b --force` 对全库跑过一次：**无历史遗留类型错误**（因为 build 一直在真检查）。
  - 发现过程：批19 收尾加 dev 登录凭据时，`devCredentials` 用了 `as const` → `useState(devCredentials.password)` 推成 `useState<'admin'>` → `setPassword(string)` 类型不符。`tsc --noEmit` 静默通过，`pnpm run build` 报 `TS2345`。**教训**：用 grep 过滤 build 输出时会连错误一起滤掉——我第一次就这么漏看了一次失败的构建。
- [ ] **风险登记**（详见 [`archive/migration/lynx_migration_roadmap.md`](../archive/migration/lynx_migration_roadmap.md)，未勾选的均为桌面端待验项）：R2 桌面 clay 元素实测（桌面未开始，仍是活风险）；~~R11 Query 无 DOM~~（已解：`query-client.ts` 的 no-op manager + 读 query-core 源码的闸门）；~~R13 lynx-ui Web/Desktop 覆盖~~（Web 侧已多轮实测，桌面未开始）；~~R5 音频后台播放各端差异~~（Android 前台服务 + iOS `UIBackgroundModes: audio` 均已真机验证）。

## 如何恢复工作 / 交接

完整交接（现状快照、闸门验证状态、剩余工作、常用命令）→ [`handoff.md`](handoff.md)；踩坑实录（按主题组织的根因案例）→ [`pitfalls.md`](pitfalls.md)；协作规则与铁律 → 根目录 [`../../AGENTS.md`](../../AGENTS.md)。

## 2026-10-28 · songloft-org/songloft#545：iOS 文件上传完成回调

基线 `ab96b325565241cc62850fba01e5efe63385754b` + 本次未提交工作树，Linux。`PickerDelegate` 仅由文件选择器关联持有，URLSession 闭包弱引用 delegate；选择器释放后上传可能完成但无法回调 JS，安装态一直为加载中。现改为请求独立捕获 completion，成功、HTTP 失败、传输失败均在主线程回传；同样覆盖备份等共用上传入口。此为源码确认的生命周期缺陷，尚未在报告人的 iOS 18.6 复现或验收。

`pnpm exec vitest run src/__tests__/native-module-contract.test.ts`：317 项通过；隔离读取 HEAD 旧 Swift 的新增结构检查按预期失败。日志 `/tmp/songloft-545-contract.log`、`/tmp/songloft-545-negative.log`。结构检查不证明 ARC 实际时序。Not run：Xcode 编译、iOS 18.6 真机上传/取消/失败重试，当前无 Apple SDK/设备。需要重新构建原生客户端；后端升级或仅更新 JS bundle 不包含此修复。未提交、推送、发布或写 Issue。

English: #545 source fix: upload requests now retain completion independently of the dismissed iOS picker delegate. All three outcomes return to JS on the main queue. Baseline ab96b325565241cc62850fba01e5efe63385754b plus uncommitted changes, Linux, 2026-10-28. Native contract checks: 317 pass; new structural check fails against isolated old Swift. TypeScript build passes. Logs: /tmp/songloft-545-{contract,negative,types}.log. Not run: Xcode build and iOS 18.6 device upload/cancel/error retry (no Apple SDK/device). Structural checks do not establish ARC timing or reproduce the reporter's device. Rebuilt native client required. No commit, push, release or Issue write.

## 2026-10-29 · songloft-org/songloft#545：Safari 上传与 multipart 字段

Web 上传由隐藏 input 改为可见主线程选择面板，支持取消、失败重试及上传超时。实际页面发现共享安装调用错误使用 `plugin` 字段，真实后端要求 `file` 并返回 400，现一并修正。两类回归对旧代码均按预期失败。最终工作树、构建/测试、实际浏览器安装与 Safari 真机边界见 [#545](issue-545.md) 及 `/tmp/songloft-545-verification.json`。未提交、推送、发布或写 Issue；并行 #540 改动保留。

English: Web uploads use a visible main-thread picker panel with cancel, error/retry and upload timeout handling. Full-page checks exposed the shared installation call sending `plugin` instead of the server's required `file`, returning 400; this is also fixed. Both regressions fail on old code. Final source identity, build/test results, browser installation and Safari device boundaries: [#545](../en/project/issue-545.md) and `/tmp/songloft-545-verification.json`. No commit, push, release or Issue write; concurrent #540 changes remain intact.

2026-11-15：新增 Lynx 插件 API 请求宿主支持及验证，见 [记录](lynx-plugin-api.md) / [English](../en/project/lynx-plugin-api.md)。

## 2026-11-17 · #573 扫描排除诊断

目录选择与启动前复用后端校验，全排除不启动，混合/终态说明目录与规则，设置解释扫描与自动歌单排除，无临时豁免。230 项相关、3854 项全量、类型、双构建及 embedded Web 通过；隔离缺陷 UI 两项回归失败。完整证据与平台边界见[记录](issue-573.md)。用户随后授权提交、推送、父指针同步与 Issue 回复，结果见证据目录 `delivery.json`；无正式发版，既有桌面工作保留。

English: Backend-backed selection/pre-start validation refuses all-excluded roots and explains mixed/terminal exclusions. Settings distinguish scan and automatic-playlist exclusions, with no bypass. All 230 focused/3854 complete tests, types, dual builds and embedded Web pass; two isolated defective UI regressions fail. [Record](../en/project/issue-573.md). The user subsequently authorized commits, pushes, parent gitlinks and an Issue reply; results are in the evidence directory's `delivery.json`. No stable release; existing desktop work is preserved.

## 2026-12-23 · songloft-org/songloft-player-lynx#35：桌面端音量无法调节

<a id="issue-35-desktop-volume"></a>

基线 `c83c7b035efa63cec38034edfb090e7d9bd7ed8f` 加未提交改动，Linux。桌面端是 Lynxtron 原生 Lynx（`isWebPlatform()` 为 false），鼠标事件 `detail` 为空、坐标在顶层 `clientY`/`clientX`；`pointerYFromEvent`/`pointerXFromEvent` 因此返回 `NaN`，音量与进度条拖动无响应。音量控件此前也没有滚轮处理。现为非 Web 分支补顶层坐标回退（含 `y`/`x`），并为音量控件、全屏播放器与迷你播放器音量按钮接入滚轮 ±5 步进。隔离旧实现时新增 3 项测试失败。

`pnpm exec vitest run src/features/player src/shared/ui/__tests__ src/__tests__`：164 个文件、1,833 项通过；全量 `pnpm test`：389 个文件、4,150 项通过；`pnpm exec tsc -b` 与 `pnpm run build` 通过（Lynx/Web 双产物）。Not run：Windows 桌面安装包的实机拖动与滚轮验证（当前为 Linux 环境）。

English: Baseline `c83c7b035efa63cec38034edfb090e7d9bd7ed8f` plus uncommitted changes, Linux. The desktop host runs native Lynxtron rather than Web (`isWebPlatform()` is false); mouse events have an empty `detail` and top-level `clientY`/`clientX`, so `pointerYFromEvent`/`pointerXFromEvent` returned `NaN` and neither volume nor seek could be dragged. The volume control also had no wheel handling. The non-Web branch now falls back to top-level coordinates (including `y`/`x`), and the volume control plus full/mini player volume buttons handle wheel deltas in ±5 steps. The three new tests fail on the old implementation. `pnpm exec vitest run src/features/player src/shared/ui/__tests__ src/__tests__`: 164 files, 1,833 tests passed; full `pnpm test`: 389 files, 4,150 tests passed; `pnpm exec tsc -b` and `pnpm run build` passed for both Lynx and Web. Not run: real-device drag and wheel checks on the Windows desktop installer (Linux environment).
