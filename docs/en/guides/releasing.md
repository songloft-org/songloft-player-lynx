# Building and releasing

[简体中文](../../guides/releasing.md)

## Triggers and artifacts

`.github/workflows/build-and-release.yml` replaces the three independent manual dev workflows.

| Trigger                    | Behavior                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------- |
| Code push to `main`        | Validate/build all platforms, then update the `dev` prerelease                      |
| Push `vX.Y.Z`              | Validate tag against package.json and publish a stable release                      |
| Push `vX.Y.Z-beta.N`, etc. | Publish a versioned prerelease without making it latest                             |
| Actions → Run workflow     | Select main to rebuild dev, or a v\* tag to build that version                      |
| Pull request               | Validate/build; Android uses debug signing and HarmonyOS is unsigned; no publishing |

Documentation/license changes do not automatically trigger builds. Manual builds on other branches produce artifacts only. Dev and stable publishing require Android, iOS, HarmonyOS, and both Web modes to succeed. When enabled, desktop publishing also requires verified packages for Windows x64, macOS arm64, and macOS x64. Failed runs retain available workflow artifacts.

The publisher rechecks the tip of `main` before updating `dev`. If any commit lands during the build, including a docs-only commit, the older run exits successfully and leaves the existing `dev` release in place. If the log says `A newer main commit is available; skipping this dev release.`, select the latest `main` under **Actions → Build and Release → Run workflow**. Start a new run after changing signing secrets or variables as well. Verify the target commit of `dev` and its assets alongside the workflow result.

Assets upload to a draft and become public only after every upload succeeds. Dev is temporarily hidden during replacement. The publisher retries individual operations with backoff when the GitHub API returns 5xx. Reruns keep assets whose SHA-256 matches the current build, and the publisher verifies all current build assets before making the draft public. If retries run out, the draft remains available for inspection. Existing stable and preview releases, including drafts, are protected from overwrites. Inspect any failed draft before manually deleting or publishing it. Desktop installers use fixed asset names in the form `songloft-lynx-{variant}-{target}.{ext}`, and dev replacement removes legacy assets whose names contain a version or content hash.

See [installation](installation.md) for filenames. Releases include `version.json` and `checksums.txt`. The new workflow replaces the separate `dev-harmony` entry point; historical releases are not automatically deleted.

This repository publishes Standard, HarmonyOS, and Web packages. All Desktop Standard targets use the same business bundle. The backend repository separately publishes Android, iOS, and desktop Bundles from pinned backend and Lynx commits and FFmpeg assets. See the [package inventory](https://github.com/songloft-org/songloft/blob/main/docs/en/release-packages.md).

Use the values of this repository's `ANDROID_*` secrets for the backend's Lynx-specific `LYNX_ANDROID_*` secrets to preserve in-place upgrades. Desktop updates use the same `DESKTOP_UPDATE_*` key pair. Trigger each workflow in its own repository. See the [backend signing and release guide](https://songloft.hanxi.cc/en/bundle-mode#release-triggers-and-signing).

Set `DESKTOP_SDK_INDEX_URL`, `DESKTOP_SDK_INDEX_SHA256`, and the [desktop update keys](../../../desktop/README.en.md#ci-and-acceptance) to publish installers and per-architecture signed manifests to the shared `dev` or stable `vX.Y.Z` Release. When both SDK variables are absent, the workflow builds the mobile and Web packages. Prerelease tags continue to build mobile and Web packages.

Dev, preview, and stable release bodies contain categorized Conventional Commits with commit links. `.github/release-notes.md` retains only installation links to the [Chinese README](../../../README.md#安装与下载) and [English README](../../../README.en.md#installation-and-downloads). Installation and deployment of each platform package, server connection requirements, and SHA-256 verification are maintained in the README files. The range compares the current commit with the most recent merged `v*` tag, skipping tags pointing to the current commit; without a previous version tag, it falls back to the first commit. Only commit types supported by the Flutter workflow are included. If there are no changes to list, only the installation links remain.

After a version-tag release succeeds, a separate job updates the Chinese-only root `CHANGELOG.md` from the latest `main`, localizes generated category headings and author labels, and commits it back. Updates for different versions run serially. Dev builds do not write this file, and changelog commits do not trigger another build. An English CHANGELOG is intentionally omitted as requested.

## iOS native build caching

The iOS release job installs runtime dependencies from `ios/release/Podfile.lock`. It shares dependency declarations with local Debug builds through `ios/pods.rb`. `ios/Podfile` retains Devtool for local simulator and Inspector use; the separate Release installation graph excludes LynxDevtool, BaseDevtool, DebugRouter, SocketRocket, and the PrimJS debugging subspecs. CocoaPods cannot assign subspecs of the same pod to different build configurations, so the two entry points maintain separate lockfiles that must both be updated when changing dependencies.

The workflow enables Xcode 26's content-addressed compilation cache and saves `.build/ios-compilation-cache`, along with CocoaPods downloads and specs. Caches are isolated by runner OS/architecture, macOS build, Xcode build, iPhoneOS SDK build, dependency declarations/Release lockfile, and the Xcode project. Matching inputs restore the latest successful cache; each successful build saves a new entry. Pull requests may restore caches but do not save them.

Caches contain no installation packages, bundles, or previous build metadata. Each run still builds and inspects the current IPA. The first build, or a build after toolchain/dependency changes, needs to warm the cache; no particular speedup is guaranteed. Logs include compilation-cache hit diagnostics and `Build Timing Summary`; compare subsequent cold and warm native-build durations to measure the effect.

To reproduce the CI dependency installation locally:

```bash
cd ios/release
pod _1.16.2_ install --deployment
```

This still generates `ios/SongloftLynx.xcworkspace`. Both entry points share `ios/Pods` so existing xcconfig references remain valid when switching. Run `pnpm run ios:pods` again when returning to local Debug/Inspector development to restore the Debug dependencies and matching lockfile check.

## One-time setup

Repository Actions must allow workflow execution and `contents: write` for the release job. Configure repository secrets:

| Secret                           | Purpose                             |
| -------------------------------- | ----------------------------------- |
| `ANDROID_KEYSTORE_BASE64`        | Base64 Android release keystore     |
| `ANDROID_KEYSTORE_PASSWORD`      | Keystore password                   |
| `ANDROID_KEY_ALIAS`              | Signing alias                       |
| `ANDROID_KEY_PASSWORD`           | Private-key password                |
| `HARMONY_SIGNING_KEY_BASE64`     | Base64 `.p12` private-key container |
| `HARMONY_SIGNING_PROFILE_BASE64` | Base64 `.p7b` profile               |
| `HARMONY_SIGNING_CERT_BASE64`    | Base64 certificate chain            |
| `HARMONY_KEYSTORE_PASSWORD`      | Container password                  |
| `HARMONY_SIGNING_KEY_PASSWORD`   | Private-key password                |
| `HARMONY_KEY_ALIAS`              | Optional; defaults to `songloft`    |

Keep the same Android signing identity across development/stable releases to preserve upgrade compatibility. A HarmonyOS profile determines authorized target devices. Missing signing materials fail published builds instead of falling back to debug/unsigned packages. Unsigned PR artifacts only validate compilation.

iOS builds a device Release app explicitly labeled `nosign`. Certificate import and App Store upload are not implemented.

Bundle updates use an independent RSA signing identity: repository variable `LYNX_UPDATE_PUBLIC_KEY` (SPKI PEM public key) and secret `LYNX_UPDATE_PRIVATE_KEY` (PKCS#8 PEM private key). Only the release job receives the private key; it never enters JS, packages, artifacts, or logs. Prepare embeds the public key into the immutable same-build shell snapshot. The key ID derives from its hash. See [client update protocol](../reference/client-updates.md).

Full packages still publish when the private key is absent. Publishing fails if a configured private key lacks its matching public key or if the public key changes between build and publishing. Mobile hot updates require a native shell with the updater and trusted public key installed. During key rotation, update the native shell before publishing a manifest signed by the new key.

## Manual release script

As with the Flutter client, you can run `scripts/bump-version.sh` directly. This entry delegates to `scripts/bump-version.mjs`, locates its repository regardless of the working directory, and preserves arguments and exit status. It requires the project's supported Node.js version. The existing `pnpm run release` entry remains available.

```bash
./scripts/bump-version.sh --help
./scripts/bump-version.sh patch --dry-run
./scripts/bump-version.sh patch
./scripts/bump-version.sh minor
./scripts/bump-version.sh major
./scripts/bump-version.sh 0.2.0-beta.1
./scripts/bump-version.sh release       # Remove the current prerelease suffix
```

Equivalent pnpm commands:

```bash
pnpm run release patch --dry-run
pnpm run release patch
pnpm run release minor
pnpm run release major
pnpm run release 0.2.0-beta.1
pnpm run release release       # Remove the current prerelease suffix
```

`--dry-run` prints the version and operations without editing, committing, connecting to the network, or pushing; a dirty working tree is allowed for previewing. Actual releases require `main`, a clean tree, a newer version, an unused local/remote tag, and local main containing remote main. The script checks these prerequisites before asking for confirmation.

Version plans and confirmation prompts go to stderr and remain visible when the one-command release script captures stdout. On success, stdout contains only `v<version>`. Confirmation accepts only `y` / `yes` (case-insensitive); Enter, rejection, or end of input returns a nonzero exit code, cancelling this repository and stopping subsequent release steps. Releases already completed in other repositories are preserved.

It synchronizes package.json and native iOS/HarmonyOS versions, makes a Chinese Conventional Commit, creates an annotated `v*` tag, then pushes main and that exact tag using `git push --atomic`. Pushing the tag starts CI. Android reads defaults from package.json/build metadata instead of maintaining another version constant.

`--yes` skips the script's interactive prompt. `--no-push` creates the local commit/tag only; remote preflight still runs. Published versions are immutable. Failures preserve local results for inspection; the script never deletes tags, resets, or automatically rolls back.

```bash
pnpm run release minor --no-push
# After reviewing, push the exact generated tag:
git push --atomic origin HEAD:refs/heads/main refs/tags/v0.2.0
```

Do not rerun the bump script to retry the same version: it calculates another version. Retry failed builds in Actions on the existing tag. Rerunning a tag with an existing stable/preview release refuses to overwrite it.

## Shared version and build number

`package.json.version` is the sole base semantic version. CI generates `.build/version.json` once and distributes it together with the exact Lynx/Web bundles to platform jobs.

- Dev displays `dev`; stable/preview displays the version tag without `v`.
- iOS uses the base `X.Y.Z` as MARKETING_VERSION, without prerelease suffixes. JS displays the complete version.
- All native hosts use the same `build_number`: UTC build seconds minus `2020-01-01T00:00:00Z`. It grows across channels without depending on workflow run counters or rerun numbering.
- About displays the client version, source commit, and UTC build time.
- `SONGLOFT_BUILD_METADATA` points to metadata validated against package.json. Corrupt/mismatched metadata fails the build.

To inject local CI-style metadata:

```bash
node scripts/prepare-build.mjs
SONGLOFT_BUILD_METADATA="$PWD/.build/version.json" pnpm run build
```

This generates dev metadata. Ordinary local builds also display dev and carry no release source provenance. In-app client update checks remain unimplemented; version.json provides accurate metadata for future integration.

## Release gates

Prepare runs typechecking, production builds for both JS targets, the full JS suite, and release-tool regressions. Platform jobs compile hosts and inspect embedded bundles, versions/build numbers, Lynx libraries, signatures, and Web asset references. The release job requires all seven nonempty mobile and Web packages and generates SHA-256 hashes and a version.json asset manifest. When the desktop SDK is configured, it also validates both standard and bundled desktop assets.

With update signing configured, release also validates the prepared shell snapshot, production bundle, and self-contained resource contract, then publishes the native bundle, compatibility declarations, and `version.json.sig`. Signatures cover original manifest bytes; checksums include manifest and signature. Java verification regressions require a JDK and visibly skip if unavailable; other Node protocol tests still run.

Production JS replaces the devtools/E2E entry point by default. Native TestBridge registration/startup is Debug-only and listens on `127.0.0.1:9230`. Downloadable dev packages are Release builds too and cannot be used for TestBridge E2E. See [testing](testing.md) for test builds.

CI verifies compilation and packages. Background playback, permissions, DLNA, video, and HarmonyOS still require device testing. After the new workflow first succeeds, check all seven mobile and Web downloads, both desktop variants, metadata and signing identities, then test installation and upgrade behavior on actual devices.
