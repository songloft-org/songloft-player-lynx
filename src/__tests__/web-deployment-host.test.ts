import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'

const { JSDOM } = createRequire(import.meta.url)('jsdom') as {
  JSDOM: new (html: string, options: { url: string; runScripts: string }) => {
    window: Window & typeof globalThis & { eval: (source: string) => void }
  }
}
const html = readFileSync(resolve(__dirname, '../../web/index.html'), 'utf8')

test('the deployment starts Lynx without constructable stylesheets', async () => {
  const dom = new JSDOM(html, { url: 'http://192.168.1.23/songloft/', runScripts: 'outside-only' })
  const { document, customElements, HTMLElement } = dom.window
  dom.window.matchMedia = () => ({ matches: false }) as MediaQueryList
  Object.defineProperty(dom.window, 'CSS', { value: { supports: () => false } })
  try {
    dom.window.eval(document.querySelector('script[data-songloft-deployment]')!.textContent!)
    class LynxView extends HTMLElement {
      static observedAttributes = ['url']
      injectStyleRules?: string[]

      attributeChangedCallback() {
        if (this.injectStyleRules?.length) return
        this.attachShadow({ mode: 'open' })
      }
    }
    customElements.define('lynx-view', LynxView)
    await Promise.resolve()
    const app = document.querySelector<LynxView>('lynx-view')!
    expect(app.getAttribute('url')).toBe('http://192.168.1.23/songloft/main.lynx.bundle')
    expect(app.shadowRoot?.querySelector('style')?.textContent).toContain('x-list::part(content)')
    expect(dom.window.getComputedStyle(app).userSelect).toBe('none')
    expect(app.shadowRoot?.querySelector('style')?.textContent).toMatch(/x-input, x-textarea, input, textarea[^{}]*\{[^{}]*user-select: text/)
  } finally { dom.window.close() }
})

function startupPage(query = '?token=private', setup?: (window: InstanceType<typeof JSDOM>['window']) => void) {
  const dom = new JSDOM(html, { url: 'http://192.168.1.23/' + query, runScripts: 'outside-only' })
  const { window } = dom
  const setTimeout = window.setTimeout.bind(window)
  let showPanel = () => {}
  window.setTimeout = ((handler: () => void, delay: number) => {
    if (delay !== 8000) return setTimeout(handler, delay)
    showPanel = handler
    return 0
  }) as typeof window.setTimeout
  setup?.(window)
  // Select the first inline script so the test can also run on the old host.
  window.eval(window.document.querySelector('script:not([src])')!.textContent!)
  return { window, showPanel: () => showPanel() }
}

test('a Web Core module failure is visible and copyable over plain HTTP', () => {
  const { window, showPanel } = startupPage()
  const { document } = window
  try {
    expect(document.querySelector<HTMLElement>('#startup-fallback')?.hidden).toBe(true)
    document.querySelector('script[src$="/client.js"]')!.dispatchEvent(new window.Event('error'))
    showPanel()
    expect(document.querySelector<HTMLElement>('#startup-fallback')?.hidden).toBe(false)
    expect(document.getElementById('startup-toggle')?.hidden).toBe(true)
    expect(document.getElementById('startup-body')?.hidden).toBe(false)
    expect(document.getElementById('startup-code')?.textContent).toBe('web-core-load-error')
    document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
    const details = document.querySelector<HTMLTextAreaElement>('#startup-details')!
    expect(details.hidden).toBe(false)
    expect(details.value).toContain('Stage: web-core-load-error\n')
    expect(details.value).toContain('Protocol: http:\n')
    expect(details.value).not.toMatch(/192\.168|token|private/)
    expect(details.selectionEnd).toBe(details.value.length)
  } finally { window.close() }
})

test('the fallback follows startup milestones and clears when app content arrives', async () => {
  const { window, showPanel } = startupPage()
  const { document, customElements, HTMLElement } = window
  try {
    showPanel()
    const panel = document.querySelector<HTMLElement>('#startup-fallback')!
    const code = document.getElementById('startup-code')!
    expect(code.textContent).toBe('web-core-not-defined')

    customElements.define('lynx-view', class extends HTMLElement {})
    const app = document.getElementById('app')!
    const root = app.attachShadow({ mode: 'open' })
    root.innerHTML = '<iframe></iframe><style>.theme-root { color: red; }</style>'
    app.dispatchEvent(new window.Event('load'))
    await Promise.resolve()
    expect(code.textContent).toBe('mts-not-ready')
    const frame = root.querySelector('iframe')!
    const sourceFrame = document.createElement('iframe')
    document.body.appendChild(sourceFrame)
    Object.defineProperty(frame, 'contentWindow', { value: sourceFrame.contentWindow })
    function realmEvent(target: HTMLIFrameElement, detail: string) {
      target.dispatchEvent(new window.CustomEvent('songloft-web-mts', {
        bubbles: true, composed: true, detail,
      }))
    }
    realmEvent(sourceFrame, 'mts-ready')
    realmEvent(frame, 'mts-frame-created')
    expect(code.textContent).toBe('mts-not-ready')
    realmEvent(frame, 'mts-frame-unavailable')
    expect(code.textContent).toBe('mts-frame-unavailable')
    expect(document.getElementById('startup-stage')?.textContent).toContain('Open the page in your browser')
    document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
    const report = document.querySelector<HTMLTextAreaElement>('#startup-details')!.value
    expect(report).toContain('Stage: mts-frame-unavailable\n')
    expect(report).toContain('mts-frame-created=')
    expect(report).not.toContain('mts-ready=')

    realmEvent(frame, 'mts-ready')
    expect(code.textContent).toBe('first-content-timeout')
    expect(panel.hidden).toBe(false)

    const bundleUrl = 'https://private.example/songloft/main.lynx.bundle?token=private'
    app.setAttribute('url', bundleUrl)
    function milestone(code: string, url?: string) {
      window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
        detail: { code, url },
      }))
    }
    milestone('bundle-worker-created')
    expect(code.textContent).toBe('bundle-worker-not-ready')
    milestone('bundle-worker-ready')
    expect(code.textContent).toBe('bundle-fetch-not-started')
    milestone('bundle-fetch-start', 'https://plugins.example/main.lynx.bundle')
    expect(code.textContent).toBe('bundle-fetch-not-started')
    milestone('bundle-fetch-start', bundleUrl)
    expect(code.textContent).toBe('bundle-fetch-timeout')
    milestone('bundle-fetch-ok', bundleUrl)
    expect(code.textContent).toBe('bundle-decode-timeout')
    milestone('background-worker-created')
    milestone('bundle-decoded', bundleUrl)
    expect(code.textContent).toBe('background-worker-not-ready')
    milestone('background-worker-ready')
    expect(code.textContent).toBe('first-content-timeout')

    const content = document.createElement('div')
    content.className = 'theme-root'
    content.appendChild(document.createElement('x-view'))
    root.appendChild(content)
    await Promise.resolve()
    expect(panel.hidden).toBe(true)
    expect(window.getComputedStyle(panel).pointerEvents).toBe('none')

    milestone('background-worker-error')
    expect(panel.hidden).toBe(true)
  } finally { window.close() }
})

test('opt-in diagnostics stay available after rendering and report later worker failures', async () => {
  const { window } = startupPage('?startup-diagnostics=1&token=private')
  const { document, customElements, HTMLElement } = window
  try {
    customElements.define('lynx-view', class extends HTMLElement {})
    const app = document.getElementById('app')!
    const root = app.attachShadow({ mode: 'open' })
    root.innerHTML = '<div class="theme-root"><x-view></x-view></div>'
    app.dispatchEvent(new window.Event('load'))
    await Promise.resolve()
    const panel = document.getElementById('startup-fallback')!
    const toggle = document.querySelector<HTMLButtonElement>('#startup-toggle')!
    const body = document.getElementById('startup-body')!
    const stage = document.getElementById('startup-code')!
    expect(panel.hidden).toBe(false)
    expect(panel.classList.contains('startup-fallback--diagnostics')).toBe(true)
    expect(toggle.hidden).toBe(false)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(body.hidden).toBe(true)
    expect(stage.textContent).toBe('first-content-ready')

    app.dispatchEvent(new window.Event('pointerdown', { bubbles: true, composed: true }))
    window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
      detail: { code: 'background-worker-proxy-error', error: { phase: 'define', key: 'setCard', value: 'private-value' } },
    }))
    expect(stage.textContent).toBe('first-content-ready')
    app.dispatchEvent(new window.CustomEvent('error', { detail: { error: new Error('raw render error') } }))
    expect(stage.textContent).toBe('post-render-lynx-render-error')
    window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
      detail: {
        code: 'background-worker-unhandled-rejection',
        error: {
          name: 'ReferenceError',
          message: "Can't find variable: requestIdleCallback",
          stack: [
            'initialize@https://private.example/songloft/web-core/static/js/async/lynx-core-chunk.js:2:391',
            'at rawFunction (https://private.example/web-core/static/js/async/lynx-core-chunk.js:5:12)',
            'global code@https://private.example/web-core/static/js/async/web-core-worker-chunk.js:7:15',
            'at unrelated (https://private.example/private-file.js:1:5)',
            'raw stack tail',
          ].join('\n'),
        },
      },
    }))
    expect(stage.textContent).toBe('background-worker-error')
    expect(body.hidden).toBe(true)
    toggle.click()
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(body.hidden).toBe(false)
    document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
    const report = document.querySelector<HTMLTextAreaElement>('#startup-details')!.value
    expect(report).toContain('Stage: background-worker-error\n')
    expect(report).toContain('First gesture: not observed\n')
    expect(report).toContain('first-content=')
    expect(report).toContain('post-render-background-worker-unhandled-rejection=')
    expect(report).toContain('post-render-lynx-render-error=')
    expect(report).toContain("Worker error: ReferenceError: Can't find variable: requestIdleCallback @ lynx-core-chunk.js:2:391\n")
    expect(report).toContain('Worker stack: lynx-core-chunk.js:5:12 ← web-core-worker-chunk.js:7:15\n')
    expect(report).toContain('Worker proxy: CachedFunctionProxy define (setCard)\n')
    expect(report).not.toMatch(/raw render error|raw stack tail|rawFunction|token=|private/)
    toggle.click()
    expect(body.hidden).toBe(true)
  } finally { window.close() }
})

test('opt-in diagnostics compare Home and Library swipes using the actual list scroller', async () => {
  const listeners = new Map<string, EventListener>()
  const settleScroll: Array<() => void> = []
  const { window } = startupPage('?startup-diagnostics=1', (window) => {
    const { document } = window
    const add = document.addEventListener.bind(document)
    document.addEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type.startsWith('touch') && typeof listener === 'function') listeners.set(type, listener)
      add(type, listener, options)
    }
    const setTimeout = window.setTimeout.bind(window)
    window.setTimeout = ((handler: () => void, delay: number) => {
      if (delay !== 300) return setTimeout(handler, delay)
      settleScroll.push(handler)
      return 0
    }) as typeof window.setTimeout
  })
  const { document } = window
  try {
    window.customElements.define('lynx-view', class extends window.HTMLElement {})
    const app = document.getElementById('app')!
    const root = app.attachShadow({ mode: 'open' })
    root.innerHTML = `
      <div class="theme-root">
        <scroll-view class="home__scroll" style="overflow-y: scroll"></scroll-view>
        <x-list class="library__list" style="--flex: 1; overflow-y: scroll">
          <list-item data-song="private song"><x-text></x-text></list-item>
        </x-list>
      </div>`
    const home = root.querySelector<HTMLElement>('scroll-view')!
    const list = root.querySelector<HTMLElement>('x-list')!
    const row = list.querySelector('x-text')!
    const content = list.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'))
    content.setAttribute('part', 'content')
    content.innerHTML = '<slot></slot>'
    content.style.overflowY = 'scroll'
    for (const [element, height, scrollHeight] of [[home, 500, 800], [list, 450, 999], [content, 450, 2600]] as const) {
      element.getBoundingClientRect = () => new window.DOMRect(0, 0, 320, height)
      Object.defineProperties(element, { clientHeight: { value: height }, scrollHeight: { value: scrollHeight } })
    }
    app.dispatchEvent(new window.Event('load'))
    await Promise.resolve()

    function touch(type: string, path: Element[], x: number, y: number, isTrusted = true) {
      // jsdom cannot dispatch trusted device input. Feed the capture listener
      // the composed path and Touch shape provided by a browser.
      const point = { clientX: x, clientY: y, identifier: 0 }
      const event = {
        type, isTrusted, defaultPrevented: false, touches: [point], changedTouches: [point], composedPath: () => path,
      }
      listeners.get(type)?.(event as unknown as Event)
      return event
    }
    function copyReport() {
      document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
      return document.querySelector<HTMLTextAreaElement>('#startup-details')!.value
    }

    const listPath = [row, list, app]
    touch('touchstart', [home, app], 50, 300)
    touch('touchmove', [home, app], 50, 100)
    home.scrollTop = 170
    touch('touchcancel', [home, app], 50, 100)
    home.remove()

    touch('touchstart', listPath, 50, 300)
    touch('touchmove', listPath, 180, 295)
    touch('touchend', listPath, 180, 295)
    expect(copyReport()).toContain('Library songs swipe: not observed')
    touch('touchstart', listPath, 50, 300, false)
    touch('touchend', listPath, 50, 120, false)
    const missed = copyReport()
    expect(missed).toMatch(/Library songs swipe: not observed\n  host: [^\n]+\n  content: [^\n]*scrollHeight=2600[^\n]*\n  scrollTop at copy: 0/)

    touch('touchstart', listPath, 50, 300)
    touch('touchmove', listPath, 50, 120)
    touch('touchend', listPath, 50, 120)
    // The scroll offset may update after touchend and before momentum settles.
    content.scrollTop = 180
    for (const measure of settleScroll.splice(0)) measure()
    const report = copyReport()
    expect(report).toContain('Home swipe: dy=-200 end=touchcancel')
    expect(report).toContain('scrollTop: 0 → 170')
    expect(report).toContain('Library songs swipe: dy=-180 end=touchend')
    expect(report).toContain('host: rect.height=450 clientHeight=450 overflow-y=scroll touch-action=unavailable --flex=1')
    expect(report).toContain('content: rect.height=450 clientHeight=450 scrollHeight=2600 overflow-y=scroll')
    expect(report).toContain('scrollTop: 0 → 180')
    expect(report).not.toContain('scrollHeight=999')
    expect(report).not.toContain('private song')

    content.scrollTop = 0
    const start = touch('touchstart', listPath, 50, 300)
    const firstMove = touch('touchmove', listPath, 50, 296)
    // A later listener can cancel the gesture before it crosses the swipe threshold.
    start.defaultPrevented = true
    firstMove.defaultPrevented = true
    touch('touchmove', listPath, 50, 100)
    touch('touchend', listPath, 50, 100)
    for (const measure of settleScroll.splice(0)) measure()
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
    const blocked = copyReport().split('Library songs swipe: ')[1]
    expect(blocked).toContain('dy=-200 end=touchend startPrevented=true firstMovePrevented=true')
    expect(blocked).toContain('clientHeight=450 scrollHeight=2600 overflow-y=scroll')
    expect(blocked).toContain('scrollTop: 0 → 0')
  } finally { window.close() }
})

test('default startup diagnostics keep the first worker failure and omit arbitrary error text', async () => {
  const { window, showPanel } = startupPage()
  const { document } = window
  try {
    window.customElements.define('lynx-view', class extends window.HTMLElement {})
    await Promise.resolve()
    function fail(error?: { message: string; filename: string; line: number }) {
      window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
        detail: { code: 'background-worker-error', error },
      }))
    }
    window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
      detail: { code: 'background-worker-proxy-error', error: { phase: 'read', key: 'https://private.example' } },
    }))
    fail()
    fail({
      message: 'Uncaught TypeError: upload failed for account fixture-user with Bearer fixture-credential',
      filename: 'https://private.example/songloft/web-core/static/js/async/web-core-worker-chunk.js?token=private',
      line: 3,
    })
    fail({
      message: 'Uncaught SyntaxError: Unexpected token \'{\'',
      filename: 'https://private.example/private-file.js',
      line: 42,
    })
    showPanel()
    document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
    const report = document.querySelector<HTMLTextAreaElement>('#startup-details')!.value
    expect(report).toContain('Worker error: TypeError @ web-core-worker-chunk.js:3\n')
    expect(report).toContain('Worker proxy: CachedFunctionProxy read\n')
    expect(report).not.toMatch(/fixture-user|fixture-credential|private|SyntaxError/)
  } finally { window.close() }
})

test.each([
  ['bundle-fetch-error', 404, 'bundle-fetch-error'],
  ['bundle-decode-error', 200, 'bundle-decode-error'],
  ['bundle-worker-error', undefined, 'bundle-worker-error'],
  ['background-worker-unhandled-rejection', undefined, 'background-worker-error'],
])('copies structured startup diagnostics for %s', async (eventCode, status, stage) => {
  const { window, showPanel } = startupPage()
  const { document } = window
  try {
    window.customElements.define('lynx-view', class extends window.HTMLElement {})
    await Promise.resolve()
    const bundleUrl = 'https://private.example/main.lynx.bundle?token=secret'
    document.getElementById('app')!.setAttribute('url', bundleUrl)
    window.dispatchEvent(new window.CustomEvent('songloft-web-startup', {
      detail: { code: eventCode, url: bundleUrl, status },
    }))
    showPanel()
    document.querySelector<HTMLButtonElement>('#startup-copy')!.click()
    const report = document.querySelector<HTMLTextAreaElement>('#startup-details')!.value
    expect(report).toContain('Stage: ' + stage + '\n')
    expect(report).toContain(eventCode + '=')
    if (status !== undefined) expect(report).toContain('Bundle HTTP status: ' + status + '\n')
    else expect(report).not.toContain('Bundle HTTP status:')
    expect(report).not.toMatch(/private\.example|token=|secret/)
  } finally { window.close() }
})

test('a WebAssembly compilation error has its own startup code', () => {
  const { window, showPanel } = startupPage()
  try {
    window.dispatchEvent(new window.ErrorEvent('error', { error: new window.WebAssembly.CompileError() }))
    showPanel()
    expect(window.document.getElementById('startup-code')?.textContent).toBe('wasm-error')
  } finally { window.close() }
})

test.each([
  ['Mozilla/5.0 Firefox/134.0', true, false],
  ['Mozilla/5.0 Firefox/133.0', false, false],
  ['Mozilla/5.0 Version/18.2 Safari/605.1.15', true, false],
  ['Mozilla/5.0 Version/18.1 Safari/605.1.15', false, false],
  ['Mozilla/5.0 Version/26.0 Safari/605.1.15', true, false],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/141.0 Mobile Safari/604.1', true, false],
  ['Mozilla/5.0 (iPad; CPU OS 18_2 like Mac OS X) AppleWebKit/605.1.15 FxiOS/141.0 Mobile Safari/605.1.15', true, false],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/141.0 Mobile Safari/604.1', false, false],
  ['Mozilla/5.0 Chrome/153.0 Safari/537.36', false, true],
])('glass selects a verified optical backend for %s', (userAgent, scene, backdrop) => {
  const dom = new JSDOM(html, { url: 'https://music.example/', runScripts: 'outside-only' })
  dom.window.matchMedia = () => ({ matches: false }) as MediaQueryList
  Object.defineProperty(dom.window.navigator, 'userAgent', { value: userAgent })
  Object.defineProperty(dom.window, 'CSS', { value: { supports: () => true } })
  try {
    dom.window.eval(dom.window.document.querySelector('script[data-songloft-deployment]')!.textContent!)
    const props = JSON.parse(dom.window.document.getElementById('app')!.getAttribute('global-props')!)
    expect(props.webGlassSceneSupported).toBe(scene)
    expect(props.webTabGlassSupported).toBe(backdrop)
    expect(props.webGlassSupported).toBe(scene || backdrop)
  } finally { dom.window.close() }
})

test.each(['/', '/songloft/', '/nested/音乐/index.html?preview=1#player'])(
  'the host resolves resources and pre-upgrade global props at %s', async path => {
    const pageUrl = new URL(path, 'https://music.example')
    const base = new URL('.', pageUrl)
    for (const embedded of [false, true]) {
      const source = embedded ? html.replace(`global-props='{"deployMode":"standalone"}'`, '') : html
      const dom = new JSDOM(source, { url: pageUrl.href, runScripts: 'outside-only' })
      dom.window.matchMedia = (query: string) => ({ matches: false }) as MediaQueryList
      Object.defineProperty(dom.window, 'CSS', { value: { supports: () => true } })
      Object.defineProperty(dom.window.ShadowRoot.prototype, 'adoptedStyleSheets', { value: [] })
      try {
        const document = dom.window.document
        const bootstrap = document.querySelector('script[data-songloft-deployment]')
        expect(bootstrap, 'deployment props must arrive before web-core upgrades the view').not.toBeNull()
        dom.window.eval(bootstrap!.textContent!)
        expect(document.getElementById('app')!.hasAttribute('url')).toBe(false)
        // Model web-core's class field so setting the hook before upgrade fails.
        const HTMLElement = dom.window.HTMLElement
        dom.window.customElements.define('lynx-view', class extends HTMLElement {
          injectStyleRules?: string[]
        })
        await Promise.resolve()
        const app = document.getElementById('app')!
        const injectedRules = (app as HTMLElement & { injectStyleRules?: string[] }).injectStyleRules
        expect(injectedRules).toContain('x-list::part(content) { content-visibility: visible !important; }')
        // Web-core drops boolean false attributes, including recyclable=false.
        // The real footer must stay laid out rather than use a viewport-sized
        // placeholder. Ordinary song rows retain browser virtualization.
        const style = document.createElement('style')
        style.textContent = injectedRules?.join('\n') || ''
        document.head.append(style)
        const list = document.createElement('x-list')
        list.innerHTML = '<list-item item-key="1"></list-item><list-item item-key="__footer__"></list-item>'
        document.body.append(list)
        expect(dom.window.getComputedStyle(list.lastElementChild!).contentVisibility).toBe('visible')
        expect(dom.window.getComputedStyle(list.firstElementChild!).contentVisibility).not.toBe('visible')
        expect(app.getAttribute('url')).toBe(new URL('main.lynx.bundle', base).href)
        expect(JSON.parse(app.getAttribute('global-props')!)).toEqual({
          ...(embedded ? {} : { deployMode: 'standalone' }), webBaseUrl: base.href,
          systemTheme: 'light', systemLocale: 'en-US', systemReduceMotion: false,
          pluginMediaSupported: false,
          systemReduceTransparency: false, systemIncreaseContrast: false, backdropBlurSupported: true,
          webTabGlassSupported: false,
          webGlassSceneSupported: false,
          karaokeTextFillSupported: true,
          webGlassSupported: false,
        })
        for (const element of document.querySelectorAll('script[src], link[href]')) {
          const raw = element.getAttribute('src') ?? element.getAttribute('href')!
          expect(new URL(raw, document.baseURI).pathname).toMatch(new RegExp(`^${base.pathname}`))
        }
      } finally { dom.window.close() }
    }
  },
)
