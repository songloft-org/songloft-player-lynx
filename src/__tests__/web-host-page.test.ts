import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

import { describe, expect, test } from 'vitest'

/**
 * Gate for the Web deployable: `web/index.html` must reference files that
 * `scripts/copy-bundle-web.mjs` actually produces.
 *
 * **Why.** The host page asked for `/web-core/static/{css/index.css,js/index.js}`
 * — the dev-middleware naming — while the copy script ships @lynx-js/web-core's
 * `client_prod` assets, named `client.css` / `client.js`. So `build:web` emitted a
 * page that 404'd both entry files: `<lynx-view>` was never upgraded, nothing
 * rendered, and **no application-level error was logged**. It went unnoticed
 * because `web/serve.mjs` read a third directory (the dev middleware's
 * `www/static`, which does have `index.js`), so `web:dev` worked fine and even
 * headless-browser verification of Web fixes went through the working path.
 *
 * These assertions resolve against checked-in / installed inputs only, so they
 * need no prior build and cannot rot: if either side is renamed, this fails.
 */

const repoRoot = path.resolve(__dirname, '..', '..')
const read = (relative: string): string => readFileSync(path.join(repoRoot, relative), 'utf8')

test.each([
  ['background/background-apis/createPerformanceApis.js', 'createPerformanceApis'],
  ['mainthread/createMainThreadLynxPerformance.js', 'createMainThreadLynxPerformance'],
])('Web Core opts out of User Timing by default in %s', (file, factory) => {
  const source = read(`node_modules/@lynx-js/web-core/dist/client/${file}`)
  const recording = vm.runInNewContext(
    `${source.replace('export function', 'function')}\n
    [${factory}(null).isProfileRecording(), ${factory}(null, true).isProfileRecording()]`,
    { performance: { mark() {}, measure() {} } },
  )

  expect(recording).toEqual([false, true])
})

test('mobile Web sizes its contained Lynx viewport below browser chrome and above the IME', () => {
  const html = read('web/index.html')
  const viewport = html.match(/<meta\s+name="viewport"\s+content="([^"]+)"/)?.[1]
  expect(viewport).toContain('interactive-widget=resizes-content')
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n')
  const view = styles.match(/lynx-view\s*\{([^}]+)\}/)?.[1]
  expect(view).toMatch(/height:\s*100vh\s*;[\s\S]*height:\s*100dvh\s*;/)
})

/**
 * The page background is what iOS paints into the standalone-PWA status-bar
 * band: under the default status-bar style the webview is inset below the bar,
 * and the strip it leaves shows the body background. A single fixed `#000` read
 * as a black edge over a light app, and absent theme-color metas left Safari's
 * top/bottom bars default grey in normal browsing (songloft-org/songloft#538).
 *
 * So the static values must (a) form a scheme-dependent pair whose members
 * match the theme-color metas, and (b) be overridable at runtime — the app
 * theme is a user choice that can diverge from the system scheme, and theme
 * packs override `--system-background` outright. A sync script watches the
 * app's theme root in the <lynx-view> shadow root and rewrites the body
 * background and every meta content from the resolved token.
 */
describe('the host page paints the status-bar band and browser chrome from the app theme', () => {
  const html = read('web/index.html')

  const metaColors = new Map(
    [...html.matchAll(
      /<meta\s+name="theme-color"\s+media="\(prefers-color-scheme: (light|dark)\)"\s+content="([^"]+)"/g,
    )].map(m => [m[1] as 'light' | 'dark', m[2]!]),
  )

  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n')
  const baseBackground = styles.match(/html, body\s*\{[^}]*?background:\s*([^;]+);/)?.[1]?.trim()
  const darkOverride = styles.match(
    /@media\s*\(prefers-color-scheme: dark\)\s*\{\s*html, body\s*\{\s*background:\s*([^;]+);/,
  )?.[1]?.trim()

  test('theme-color metas exist for both schemes', () => {
    expect(metaColors.has('light')).toBe(true)
    expect(metaColors.has('dark')).toBe(true)
  })

  test('the body background is a scheme pair, not one fixed color', () => {
    expect(baseBackground, 'base body background missing').toBeTruthy()
    expect(darkOverride, 'dark scheme body background override missing').toBeTruthy()
    expect(baseBackground).not.toBe(darkOverride)
  })

  test('each scheme\'s theme-color matches that scheme\'s body background', () => {
    expect(metaColors.get('light')).toBe(baseBackground)
    expect(metaColors.get('dark')).toBe(darkOverride)
  })

  test('a sync script rewrites both from the app-resolved --system-background', () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1])
    const sync = scripts.find(script => script.includes('--system-background'))
    expect(sync, 'no inline host script reads the app-resolved background token').toBeTruthy()
    expect(sync).toMatch(/getComputedStyle\([^)]*\)\.getPropertyValue\('--system-background'\)/)
    expect(sync, 'the resolved color must land on the body background').toMatch(
      /document\.body\.style\.backgroundColor\s*=/,
    )
    expect(sync, 'the resolved color must reach the theme-color metas').toMatch(
      /meta\[name="theme-color"\]/,
    )
    expect(sync).toMatch(/setAttribute\('content'/)
  })
})

/**
 * The web-core asset directory both serve.mjs and copy-bundle-web.mjs use.
 *
 * Resolved through the symlink pnpm maintains — after a patch update several
 * `@lynx-js+web-core@…patch_hash=…` directories coexist under .pnpm, and
 * scanning for the first match reads a stale copy the installed tree never
 * references. All three consumers (serve.mjs, copy-bundle-web.mjs,
 * patch-web-core-client.mjs) resolve the same way; a regression here desyncs
 * what is served from what is patched.
 */
function webCoreStatic(): string {
  const link = path.join(repoRoot, 'node_modules', '@lynx-js', 'web-core')
  expect(existsSync(link), '@lynx-js/web-core is not installed').toBe(true)
  return path.join(realpathSync(link), 'dist', 'client_prod', 'static')
}

test.each([
  ['x-list', 'hidden scroll', 'clip scroll'],
  ['x-list[scroll-orientation=horizontal]', 'scroll hidden', 'scroll clip'],
])('Web Core retains scrolling on browsers without overflow: clip for %s', (selector, fallback, preferred) => {
  const source = readFileSync(path.join(webCoreStatic(), 'js/async/web-core-main-chunk.js'), 'utf8')
  const rule = `${selector}{overflow:${fallback}!important;overflow:${preferred}!important}`
  expect(source.includes(rule), `missing ordered overflow fallback for ${selector}`).toBe(true)
})

describe('web/index.html references files the build actually ships', () => {
  const html = read('web/index.html')

  /** Local (non-http) refs from href="…" / src="…" / url="…". */
  const refs = [...html.matchAll(/(?:href|src|url)="(\.\/[^\"]+)"/g)].map((m) => m[1]!.slice(1))

  test('the host page has local refs at all', () => {
    expect(refs.length).toBeGreaterThanOrEqual(4)
  })

  test.each(refs.filter((r) => r.startsWith('/web-core/static/')))(
    '%s exists in web-core client_prod',
    (ref) => {
      const relative = ref.replace('/web-core/static/', '')
      const target = path.join(webCoreStatic(), relative)
      expect(
        existsSync(target),
        `${ref} is not in client_prod/static — copy-bundle-web.mjs will never produce it`,
      ).toBe(true)
    },
  )

  /**
   * The filename mismatch was only half the bug. Once the names lined up, the
   * page was *still* black: client_prod's entry uses `import.meta`, so a classic
   * `<script>` throws "Cannot use 'import.meta' outside a module" — an uncaught
   * exception that never reaches `console.error`, leaving zero diagnostic. Only
   * `type="module"` works. (The dev-middleware build is a plain IIFE, hence the
   * long-lived illusion that `web:dev` proved anything about `build:web`.)
   */
  test('the web-core entry script is loaded as a module', () => {
    const tag = html.match(/<script[^>]*\/web-core\/static\/js\/[^>]*>/)
    expect(tag, 'no <script> tag loads the web-core entry').toBeTruthy()
    expect(
      tag![0],
      'client_prod uses import.meta — a classic script dies before registering <lynx-view>',
    ).toContain('type="module"')
  })

  test('the bundle ref matches the filename the copy script writes', () => {
    // Exactly one ref, not one *distinct* ref: the only legitimate mention of the
    // bundle is `<lynx-view url=…>`. A second one would be a preload hint, which
    // the next test explains can never be served from cache.
    const bundleRefs = refs.filter((r) => r.endsWith('.bundle'))
    expect(bundleRefs, 'index.html must load exactly one bundle').toHaveLength(1)
    // copy-bundle-web.mjs renames dist/web/main.web.bundle → <dest>/main.lynx.bundle
    expect(read('scripts/copy-bundle-web.mjs')).toContain(
      `'${bundleRefs[0]!.replace(/^\//, '')}'`,
    )
  })

  /**
   * Preload hints on this page are a trap, and both halves of it were shipped
   * once before being measured.
   *
   * `crossorigin` makes the hint's credentials mode `omit` while web-core fetches
   * with a bare `fetch()` (`same-origin`); mismatched, the entry is never reused
   * and each asset downloads twice. Preloading `/main.lynx.bundle` is worse — it
   * cannot be reused *at all*, because web-core fetches it from a Worker
   * (`web-core-template-loader-thread.js`) and the preload cache is per-realm.
   * Measured page weight was 5270 KB with that hint vs 3346 KB without, first
   * content unchanged (~0.2 s).
   *
   * Both mistakes are silent apart from a console warning that reads like a
   * tuning suggestion ("preloaded … but not used within a few seconds"), so they
   * need a gate rather than a comment.
   */
  test('preload hints cannot be the self-defeating kind', () => {
    const preloads = [...html.matchAll(/<link\s+rel="preload"[^>]*>/g)].map((m) => m[0])
    for (const tag of preloads) {
      expect(
        tag,
        'a preload with crossorigin cannot match web-core\'s same-origin fetch, so the asset downloads twice',
      ).not.toContain('crossorigin')
      expect(
        tag,
        'the bundle is fetched from a Worker; the document preload cache is per-realm, so this only ever double-downloads 1.9 MB',
      ).not.toContain('.bundle')
    }
  })

  /**
   * Both writers of the deployed/served HTML rewrite the hashed wasm filenames
   * from the installed web-core. Their regexes have to still match the tags in
   * index.html — when the tags lost `crossorigin="anonymous"`, a pattern that
   * required it silently stopped matching, leaving stale hashes (a 404'd preload)
   * in the output with no error anywhere.
   */
  test('the wasm-preload rewriters still match the tags in index.html', () => {
    const wasmTags = [...html.matchAll(/<link\s+rel="preload"[^>]*\.module\.wasm"[^>]*>/g)]
      .map((m) => m[0])
    expect(wasmTags.length, 'expected wasm preload tags to rewrite').toBeGreaterThan(0)

    for (const [name, source] of [
      ['web/serve.mjs', read('web/serve.mjs')],
      ['scripts/copy-bundle-web.mjs', read('scripts/copy-bundle-web.mjs')],
    ] as const) {
      const literal = source.match(
        /\/<link rel="preload" as="fetch" href=".*?\/g/,
      )
      expect(literal, `${name} must contain the wasm-preload rewrite regex`).toBeTruthy()
      // Rebuild the pattern from the source and check it actually matches.
      const pattern = new RegExp(
        literal![0].replace(/^\//, '').replace(/\/g$/, ''),
        'g',
      )
      for (const tag of wasmTags) {
        expect(
          tag.match(pattern),
          `${name}'s rewrite regex does not match ${tag} — it would leave stale hashes`,
        ).toBeTruthy()
      }
    }
  })

  test('audio-host.js is referenced and exists in web/', () => {
    const audioRefs = refs.filter((r) => r.endsWith('/audio-host.js'))
    expect(audioRefs, 'index.html must load audio-host.js').toHaveLength(1)
    expect(
      existsSync(path.join(repoRoot, 'web', 'audio-host.js')),
      'web/audio-host.js does not exist',
    ).toBe(true)
    expect(
      read('scripts/copy-bundle-web.mjs'),
      'copy-bundle-web.mjs must copy audio-host.js',
    ).toContain("'audio-host.js'")
  })

  /**
   * The plugin iframe host registers `NativeModules.SongloftWebview`; it must
   * load after audio-host.js (it merges into the nativeModulesMap that file
   * creates) and before the web-core client module (the map must be complete
   * when <lynx-view> upgrades). A script that loads out of order registers
   * nothing — silently: the module probe in `web-webview.ts` just reports
   * `available: false` and the plugin tab degrades to a message.
   */
  test('webview-host.js is referenced once, in the right slot, and exists', () => {
    const webviewRefs = refs.filter((r) => r.endsWith('/webview-host.js'))
    expect(webviewRefs, 'index.html must load webview-host.js').toHaveLength(1)
    expect(
      existsSync(path.join(repoRoot, 'web', 'webview-host.js')),
      'web/webview-host.js does not exist',
    ).toBe(true)
    expect(
      read('scripts/copy-bundle-web.mjs'),
      'copy-bundle-web.mjs must copy webview-host.js',
    ).toContain("'webview-host.js'")

    const audioIdx = html.indexOf('/audio-host.js')
    const webviewIdx = html.indexOf('/webview-host.js')
    const clientIdx = html.indexOf('/web-core/static/js/client.js')
    expect(
      audioIdx,
      'webview-host.js must load after audio-host.js — its nativeModulesMap merge assumes the map exists',
    ).toBeLessThan(webviewIdx)
    expect(
      webviewIdx,
      'webview-host.js must load before the web-core client module — the map must be complete when <lynx-view> upgrades',
    ).toBeLessThan(clientIdx)
  })
})

/**
 * Gate for the event-dispatch crash chain fixed in two layers:
 *
 * 1. `patches/@lynx-js__web-core@0.26.9.patch` (applied by pnpm) — the
 *    unminified `WASMJSBinding.js` guards `currentTarget` in `runWorklet` /
 *    `publishEvent`.
 * 2. `scripts/patch-web-core-client.mjs` (postinstall) — the same guard
 *    hand-minified into `client_prod`'s `web-core-main-chunk.js`.
 *
 * **Why.** `VerticalSlider` binds `global-bindmouseup`; when its popover is
 * unmounted, the element leaves the wasm DOM registry at flush, while the
 * stale global-bind EventInfo survives until the *next* flush's gc(). A
 * mouseup in that window dispatches with a dead `currentTarget`, and the
 * unguarded `generateTargetObject(undefined)` throws
 * `Cannot read properties of undefined (reading 'Symbol(uniqueId)')`. That
 * TypeError crosses the wasm boundary and poisons wasm-bindgen's externref
 * borrows — every later flush throws "recursive use of an object … unsafe
 * aliasing in rust" until the whole element tree is destroyed (blank page,
 * zero further errors). A guard-less reinstall (a botched `pnpm install`, an
 * upgrade renaming the minified identifiers) resurfaces it only as the
 * original crash, so both layers get asserted here.
 */
describe('web-core event-dispatch guards are applied on both code paths', () => {
  const link = realpathSync(path.join(repoRoot, 'node_modules', '@lynx-js', 'web-core'))

  test('WASMJSBinding drops events whose currentTarget is gone (pnpm patch)', () => {
    const src = readFileSync(
      path.join(link, 'dist', 'client', 'mainthread', 'elementAPIs', 'WASMJSBinding.js'),
      'utf8',
    )
    expect(
      (src.match(/!resolvedTarget \|\| !currentTarget/g) ?? []).length,
      'worklets, element closures and published events must guard a missing currentTarget '
        + '— see patches/@lynx-js__web-core@0.26.9.patch',
    ).toBe(3)
  })

  test('the minified main-thread chunk carries the same guard (postinstall patch)', () => {
    const src = readFileSync(
      path.join(link, 'dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
      'utf8',
    )
    expect(
      src.includes('s=o??a;s&&a&&(') && src.includes('s=o??a;if(!s||!a)return;') && src.includes('A=a??s;A&&s&&('),
      'runWorklet / publishEvent guard missing from web-core-main-chunk.js — '
        + 'run `node scripts/patch-web-core-client.mjs` and check for identifier renames',
    ).toBe(true)
  })
})

/**
 * `nativeModulesMap` values are **ESM URLs** the background worker `import()`s.
 * web-core does `Promise.all` over every entry, so a single value that is not a
 * resolvable URL — a plain object, or a path to a file that was never created /
 * copied — rejects the whole lot and `NativeModules` loses *every* custom module.
 * That is exactly how the file picker, the clipboard and Web audio were all
 * silently dead at once. These assertions keep each registered URL pointing at a
 * real file that the copy script ships.
 */
describe('nativeModulesMap points at real, shipped ESM modules', () => {
  /*
   * Derived from index.html, never hardcoded.
   *
   * This list used to be `['web/audio-host.js', 'web/webview-host.js']`, which
   * quietly exempted `web/lynx-frame-host.js` — and that file's two module URLs
   * (`songloft-lynx-frame-module.js`, `songloft-lynx-bridge-module.js`) were
   * missing from the deploy script for as long as the lynx render engine existed.
   * Whatever index.html loads is what has to be checked.
   */
  const hostScripts = Array.from(
    read('web/index.html').matchAll(/<script[^>]+src="\.\/([a-z0-9._-]+\.js)"/g),
  )
    .map((m) => `web/${m[1]!}`)
    // web-core's own client entry is not ours and ships with the engine assets.
    .filter((f) => existsSync(path.join(repoRoot, f)))
  const copyScript = read('scripts/copy-bundle-web.mjs')

  test('the host-script list was derived (guard against a silent empty list)', () => {
    expect(hostScripts).toContain('web/audio-host.js')
    expect(hostScripts).toContain('web/webview-host.js')
    expect(hostScripts).toContain('web/lynx-frame-host.js')
  })

  /*
   * Every `<script src="/…">` in index.html must be in the deploy list, or the
   * deployed page 404s on it. `lynx-frame-host.js` failed exactly this.
   */
  test.each(hostScripts)('%s is copied by the deploy script', (f) => {
    const file = f.replace(/^web\//, '')
    expect(
      copyScript,
      `copy-bundle-web.mjs must copy ${file} or the deployed page 404s on its script tag`,
    ).toContain(`'${file}'`)
  })

  // Parse full expressions, including URL constructor commas, rather than
  // assuming every registry value is a string literal. Comments never qualify.
  const entries = hostScripts.flatMap(file => {
    const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
    const found: Array<{ name: string; expression: string }> = []
    const visit = (node: ts.Node): void => {
      if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && /^Songloft\w+$/.test(node.name.text)) {
        found.push({ name: node.name.text, expression: node.initializer.getText(source) })
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    return found
  })
  const evaluate = (expression: string, baseURI: string): unknown =>
    vm.runInNewContext(expression, { URL, document: { baseURI } })

  test('the map registers at least the platform, audio, webview and lynx-frame modules', () => {
    const names = entries.map(entry => entry.name)
    expect(names).toContain('SongloftPlatform')
    expect(names).toContain('SongloftAudio')
    expect(names).toContain('SongloftWebview')
    expect(names).toContain('SongloftLynxFrame')
    expect(names).toContain('SongloftPluginBridge')
  })

  test('every registered value is a URL string, not a plain object', () => {
    // A non-string value is the regression that sank everything: web-core does
    // `import(value)`, so an object becomes `import("[object Object]")`, rejects,
    // and `Promise.all` drops *every* custom module at once.
    for (const { expression } of entries) {
      const value = evaluate(expression, 'https://music.example/songloft/')
      expect(
        typeof value === 'string',
        `nativeModulesMap entry must be a URL string, got: ${value}`,
      ).toBe(true)
    }
  })

  test.each(['https://music.example/', 'https://music.example/nested/songloft/'])(
    'every registry URL resolves from the page directory, including the child bridge: %s', baseURI => {
      for (const { expression } of entries) {
        const value = evaluate(expression, baseURI) as string
        expect(value).toBe(new URL(path.basename(new URL(value, baseURI).pathname), baseURI).href)
      }
    },
  )

  const moduleUrls = entries.map(entry => evaluate(entry.expression, 'https://music.example/') as string)

  test.each(moduleUrls)('%s exists in web/ and is copied by the deploy script', (url) => {
    const file = path.basename(new URL(url).pathname)
    expect(
      existsSync(path.join(repoRoot, 'web', file)),
      `web/${file} is registered in nativeModulesMap but does not exist`,
    ).toBe(true)
    expect(
      copyScript,
      `copy-bundle-web.mjs must copy ${file} or the deployed product 404s on it`,
    ).toContain(`'${file}'`)
  })

  test.each(moduleUrls)('%s has a default-export factory', (url) => {
    const file = path.basename(new URL(url).pathname)
    const src = read(path.join('web', file))
    expect(
      src,
      `${file} must default-export the (nativeModules, call) => module factory web-core invokes`,
    ).toMatch(/export default function/)
  })
})

/**
 * The dev server must not serve bytes it read before the last build.
 *
 * `serve.mjs` keeps an in-memory file cache and sends `Cache-Control: no-cache`
 * — but the cache itself had no invalidation, so it held whatever it read first
 * until the process exited. After a `web:sync` the browser kept getting the
 * previous bundle, and a whole round of Web verification "failed" against code
 * that was never loaded (the tell was a Content-Length disagreeing with the file
 * on disk). Keyed by mtime+size, the cache refreshes itself.
 */
test('serve.mjs invalidates its file cache when a file changes on disk', () => {
  const serve = read('web/serve.mjs').replace(/\/\*[\s\S]*?\*\//g, '')
  expect(
    serve,
    'serveFile must stat the file (mtime/size) so a rebuilt bundle is re-read',
  ).toMatch(/statSync\(filePath\)/)
  expect(
    serve,
    'the cache entry must carry the mtime stamp it was read at',
  ).toMatch(/mtimeMs/)
})

/**
 * The divergence that hid the bug: two copies of the same web-core, differing
 * only in entry filename. Keep the dev server and the deployable on one set.
 */
test('serve.mjs and copy-bundle-web.mjs resolve the same web-core assets', () => {
  const serve = read('web/serve.mjs')
  const copy = read('scripts/copy-bundle-web.mjs')
  for (const [name, source] of [
    ['serve.mjs', serve],
    ['copy-bundle-web.mjs', copy],
  ] as const) {
    expect(source, `${name} must use web-core's client_prod assets`).toContain('client_prod')
    expect(
      source,
      `${name} must not fall back to the dev middleware — its entry file is named differently`,
    ).not.toContain('web-rsbuild-server-middleware')
  }
})

/**
 * The standalone deploy-mode tag: three parties must agree, byte for byte.
 *
 * `web/index.html` tags the page as a standalone deploy (static server, no
 * backend behind the origin) via the `global-props` attribute — read
 * synchronously when web-core upgrades the element, so the tag reaches the
 * worker before the bundle runs (a `lynxviewready`-style assignment cannot:
 * that event does not exist in web-core 0.23.1). The worker reads it under
 * `GLOBAL_PROP_DEPLOY_MODE` in `app-config.ts`, and `copy-bundle-web.mjs
 * --embedded` strips the attribute for same-origin builds. If any one drifts,
 * an embedded page shows the API-address field and defaults to the dev
 * backend, or a standalone one hides the field and defaults to a server with
 * no API. Both fail only in a fresh browser (a stale persisted server URL
 * masks them), which is exactly why this needs a gate.
 */
/**
 * `<blur-view>` only works on Web because the host page aliases the tag.
 *
 * **Why.** web-core creates every element with
 * `document.createElement(LYNX_TAG_TO_HTML_TAG_MAP[tag] ?? tag)`, and that map
 * holds only view/text/image/raw-text/scroll-view/wrapper/list/page/input/
 * textarea/svg/frame. So the **identity fallback** applies to `blur-view` and it
 * lands in the DOM as the literal tag — an inert `HTMLUnknownElement` whose
 * attributes do nothing. web-elements ships the real implementation, but under
 * the name `x-blur-view`, and registers a bare `blur-view` nowhere. The element
 * and the tag both exist and never meet.
 *
 * Failure mode if this alias goes: every modal backdrop blur silently no-ops **on
 * Web only** — no error, no warning, just an un-blurred page under a 0.35–0.55
 * scrim, which is how it first shipped. The runtime check that "verified" Web had
 * constructed an `x-blur-view` by hand and so bypassed the one mapping step that
 * mattered.
 *
 * Both halves are asserted here because either one alone is worthless: the alias
 * must exist in the page, and the framework must still be registering the
 * implementation under the name the alias reads. If web-core ever adds
 * `blur-view` to its own map, this gate is what makes that visible — the alias
 * becomes a harmless no-op (it early-returns on an already-defined name) rather
 * than a silent conflict.
 */
describe('blur-view is aliased onto web-core\'s x-blur-view', () => {
  const html = read('web/index.html')

  test('the host page defines the alias', () => {
    expect(html).toMatch(/customElements\.whenDefined\('x-blur-view'\)/)
    expect(html).toMatch(/customElements\.define\('blur-view',/)
    // Idempotent: web-core adding the tag to its map later must not throw.
    expect(html).toMatch(/if \(customElements\.get\('blur-view'\)\) return/)
  })

  test('web-elements still registers the implementation as x-blur-view, and not as blur-view', () => {
    const elements = path.join(webCoreStatic(), 'js', 'async', 'web-elements.js')
    expect(existsSync(elements), 'web-elements chunk not found').toBe(true)
    const src = readFileSync(elements, 'utf8')
    // The registration helper is called with the tag name as its first argument.
    const registered = new Set(
      [...src.matchAll(/\(\s*"([a-z][a-z0-9-]*)"\s*,\s*\[/g)].map((m) => m[1]!),
    )
    expect(registered.has('x-blur-view'), 'x-blur-view is no longer registered').toBe(true)
    expect(
      registered.has('blur-view'),
      'web-core now registers blur-view itself — the host alias is redundant, drop it',
    ).toBe(false)
  })

  test('blur-view is absent from the tag map, which is what makes the alias necessary', () => {
    const constants = path.join(
      realpathSync(path.join(repoRoot, 'node_modules', '@lynx-js', 'web-core')),
      'dist',
      'constants.js',
    )
    const src = readFileSync(constants, 'utf8')
    const map = src.match(/LYNX_TAG_TO_HTML_TAG_MAP[\s\S]*?\{([\s\S]*?)\}/)
    expect(map, 'LYNX_TAG_TO_HTML_TAG_MAP not found').not.toBeNull()
    expect(map![1]).not.toMatch(/'blur-view'/)
    // The identity fallback is the other half of the mechanism.
    const createEl = readFileSync(
      path.join(
        realpathSync(path.join(repoRoot, 'node_modules', '@lynx-js', 'web-core')),
        'dist', 'client', 'mainthread', 'elementAPIs', 'createElementAPI.js',
      ),
      'utf8',
    )
    expect(createEl).toMatch(/LYNX_TAG_TO_HTML_TAG_MAP\[tagName\] \?\? tagName/)
  })
})

describe('the deployMode host tag is consistent across its three parties', () => {
  const html = read('web/index.html')
  const copy = read('scripts/copy-bundle-web.mjs')
  const appConfig = read('src/core/config/app-config.ts')

  /** The exact attribute string — identical on both sides of the strip. */
  const TAG = `global-props='{"deployMode":"standalone"}'`

  test('the host page tags the standalone deploy as a lynx-view attribute', () => {
    expect(html).toContain(TAG)
  })

  test('the embedded copy pass strips exactly what the page writes', () => {
    // Same literal both sides — a rewording on one side leaves embedded builds
    // shipping the tag (the script throws at build time when the strip misses).
    expect(copy).toContain(TAG)
    expect(copy).toContain('--embedded')
  })

  test('the worker reads the same key the page writes', () => {
    expect(appConfig).toContain("export const GLOBAL_PROP_DEPLOY_MODE = 'deployMode'")
  })
})
