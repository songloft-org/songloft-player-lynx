/**
 * Patch @lynx-js/web-core's bundled production files (client_prod) in place.
 *
 * Several fixes, all applied the same way — a literal string replacement on the
 * minified bundle — because a unified diff over a single-line 100 KB file would
 * embed two whole lines in the patch. Fixes shared with the dev middleware also
 * live in `patches/@lynx-js__web-core@0.26.9.patch`. This script covers the
 * production assets used by serve.mjs and copy-bundle-web.mjs.
 *
 * 1. `client.js` — `nativeModulesMap` is a plain class field on LynxViewElement
 *    (no initializer), overwriting any value set on the element before the
 *    custom element is upgraded. Replaced with a getter/setter, matching the
 *    `onNativeModulesCall` pattern that already works. Without it,
 *    `NativeModules` on the Web platform is always empty (see upstream issue
 *    lynx-stack#3559).
 *
 * 2. `web-core-main-chunk.js` — `runWorklet` / `publishEvent` guard only
 *    `target ?? currentTarget`, then generate `eventObject.currentTarget` from
 *    `currentTarget` unguarded. When the element that registered the handler
 *    was unmounted (its wasm DOM-registry entry is dropped at flush, while the
 *    stale global-bind EventInfo only dies at the next flush's gc()), a DOM
 *    event landing on any surviving element dispatches with a dead
 *    `currentTarget` and `generateTargetObject(undefined)` throws
 *    `Cannot read properties of undefined (reading 'Symbol(uniqueId)')`. That
 *    TypeError crosses the wasm boundary and poisons wasm-bindgen's externref
 *    borrows: every later flush throws "recursive use of an object detected
 *    which would lead to unsafe aliasing in rust" until the whole element tree
 *    is destroyed. The patch makes a missing `currentTarget` drop the event
 *    instead — there is no handler left to deliver to.
 *
 * Input/textarea event enables may also arrive before custom-element upgrade.
 * Queue and replay those enables when the definition is ready, accounting for
 * handlers removed before upgrade. Otherwise real keystrokes never reach Lynx.
 *
 * 5. `web-core-main-chunk.js` — refresh compatibility layout attributes when
 *    the runtime stylesheet loads or the app installs a stylesheet. Firefox
 *    can connect elements before either stylesheet is ready.
 *    Reset the non-inherited flex shorthand in the same compatibility layout.
 *
 * Invoked by the `postinstall` script in package.json. Idempotent: each
 * replacement is skipped when its output marker is already present.
 */

import { copyFileSync, readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(import.meta.url)
const repoRoot = resolve(here, '..', '..')

// Resolve through the symlink pnpm maintains at node_modules/@lynx-js/web-core.
// Scanning .pnpm for the first `@lynx-js+web-core@…` match instead grabs
// whichever patch-hash directory happens to be listed first — after a patch
// update several coexist, and this script silently patched a stale copy the
// installed tree never read (the tell: serve.mjs kept shipping the bug).
const webCoreLink = resolve(repoRoot, 'node_modules', '@lynx-js', 'web-core')
if (!existsSync(webCoreLink)) {
  console.log('[patch-web-core-client] @lynx-js/web-core not installed, skipping')
  process.exit(0)
}

// The symlink resolves straight to the installed package root.
const webCoreDir = realpathSync(webCoreLink)
if (!existsSync(join(webCoreDir, 'dist', 'client_prod'))) {
  console.log('[patch-web-core-client] Unexpected layout at', webCoreDir, '— skipping')
  process.exit(0)
}

// Match the feature check used by web-elements to enable its layout fallback.
const WATCH_LAYOUT_STYLES = `
function watchSongloftLayoutStyles(root, stylesheet) {
  if (CSS.supports('content-visibility: auto') &&
      CSS.supports('transition-behavior: allow-discrete') &&
      CSS.supports('-webkit-box-reflect: above')) return;

  const layoutProperties = [
    ['lynx-computed-display', '--lynx-display'],
    ['lynx-linear-orientation', '--lynx-linear-orientation'],
  ];
  function refresh() {
    const changes = [];
    for (const element of root.querySelectorAll('[lynx-computed-display], [lynx-linear-orientation]')) {
      const style = getComputedStyle(element);
      for (const [attribute, property] of layoutProperties) {
        const previous = element.getAttribute(attribute);
        if (previous === null) continue;
        const value = style.getPropertyValue(property).trim();
        if (value !== previous) changes.push([element, attribute, value]);
      }
    }
    for (const [element, attribute, value] of changes) element.setAttribute(attribute, value);
  }

  const observer = new MutationObserver(records => {
    if (records.some(({ addedNodes }) =>
      Array.from(addedNodes).some(node => node.nodeName === 'STYLE'))) refresh();
  });
  observer.observe(root, { childList: true });
  stylesheet?.addEventListener('load', refresh, { once: true });
  return () => {
    observer.disconnect();
    stylesheet?.removeEventListener('load', refresh);
  };
}
`

const WEB_CORE_JS = join('dist', 'client_prod', 'static', 'js')

// Read the live list geometry in one bridge call. In Web Core getVisibleCells
// can lag a jump, while doing the binary search from the worker sends a bridge
// round trip for every comparison and can force layout between frames.
const READ_VISIBLE_SONG_ROWS = `
songloftVisibleRows({ start, count, target }) {
  const content = this.#iy();
  const { top, bottom } = content.getBoundingClientRect();
  const children = this.children;
  let low = start;
  let high = Math.min(start + count, children.length);
  const end = high;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (children[middle].getBoundingClientRect().bottom <= top) low = middle + 1;
    else high = middle;
  }
  const first = low < end ? children[low].getBoundingClientRect() : undefined;
  const index = first && first.top < bottom ? low - start : undefined;
  const row = target >= start && target < end ? children[target].getBoundingClientRect() : undefined;
  return { index, rowHeight: first?.height, targetVisible: !!row && row.bottom > top && row.top < bottom };
}
`

// WebKit bug 236843: a parenthesized expression in a class field can lose
// its outer bindings. The first decorator then throws before x-input is
// registered. Call the helper with the same undefined receiver and arguments.
function patchWebElementDecorators() {
  const file = join(webCoreDir, WEB_CORE_JS, 'async', 'web-elements.js')
  const source = readFileSync(file, 'utf8')
  const original = '}=(0,oB._)(this,'
  const compatible = '}=oB._.call(void 0,this,'
  const patched = source.replaceAll(original, compatible)
  // Web Core 0.26.9 emits 69 such initializers. Check on repeated installs too.
  if (patched.split(compatible).length - 1 !== 69) {
    throw new Error('Unexpected Web Core decorator initializers in ' + file)
  }
  if (patched !== source) writeFileSync(file, patched)
}

// Only send plain fields across the worker boundary. Rejection reasons may be
// arbitrary objects, including values that cannot be cloned or have getters.
function readSongloftWorkerError(reason, event) {
  const text = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : undefined
  const detail = event ? {
    message: text(event.message, 512),
    filename: text(event.filename, 2048),
    line: event.lineno,
    column: event.colno,
  } : { message: text(reason, 512) }
  try {
    if (reason instanceof Error || reason instanceof DOMException) {
      detail.name = text(reason.name, 64)
      detail.message = text(reason.message, 512) || detail.message
      detail.stack = text(reason.stack, 4096)
    }
  } catch { /* keep the browser event fields when an error getter throws */ }
  return detail
}

const START_OBSERVED_WORKER = `function startObservedSongloftWorker(url, options, role) {
  const readError = ${readSongloftWorkerError};
  function report(code, url, status, error) {
    window.dispatchEvent(new CustomEvent('songloft-web-startup', {
      detail: { code, url, status, error },
    }));
  }
  let worker;
  try {
    worker = new Worker(url, options);
  } catch (error) {
    report(role + '-error', undefined, undefined, readError(error));
    throw error;
  }
  report(role + '-created');
  worker.addEventListener('error', (event) => {
    report(role + '-error', undefined, undefined, readError(event.error, event));
  });
  worker.addEventListener('messageerror', () => report(role + '-message-error'));
  worker.addEventListener('message', ({ data }) => {
    if (!data) return;
    if (data.songloftStartup) {
      report(data.songloftStartup === 'unhandled-rejection'
        ? role + '-unhandled-rejection' : data.songloftStartup, data.url, data.status, data.error);
    } else if (role === 'bundle-worker') {
      if (data.type === 'ready') report('bundle-worker-ready');
      if (data.type === 'done') report('bundle-decoded', data.url);
    }
  });
  return worker;
}`

const PREVIOUS_WORKER_OBSERVER = {
  from: /function startObservedSongloftWorker\(url, options, role\) \{\n  function report\(code, url, status\) \{[\s\S]*?\n\}/,
  to: START_OBSERVED_WORKER,
}

// Worker rejections do not propagate to the document's unhandledrejection handler.
const OBSERVE_WORKER_REJECTIONS = `
self.addEventListener('unhandledrejection', (event) => {
  const readError = ${readSongloftWorkerError};
  self.postMessage({ songloftStartup: 'unhandled-rejection', error: readError(event.reason) });
});
`
const PREVIOUS_REJECTION_OBSERVER = {
  from: `
self.addEventListener('unhandledrejection', () => {
  self.postMessage({ songloftStartup: 'unhandled-rejection' });
});
`,
  to: OBSERVE_WORKER_REJECTIONS,
}

// Prefer the same-origin document for WebViews that stall on about:srcdoc.
// Also try srcdoc if the navigation stalls or the deployment blocks URL frames.
// Both paths use the marker instead of depending on a load event.
const MTS_REALM_PATH = './mts-realm.html'
const LOAD_MTS_FRAME = `async function loadSongloftMtsFrame(parent) {
  function createFrame() {
    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.sandbox = 'allow-same-origin allow-scripts';
    frame.loading = 'eager';
    return frame;
  }
  function report(frame, code) {
    frame.dispatchEvent(new CustomEvent('songloft-web-mts', { bubbles: true, composed: true, detail: code }));
  }
  function isReady(frame) {
    const doc = frame.contentDocument;
    return frame.contentWindow && doc?.body && doc.querySelector('meta[name="songloft-mts-realm"]');
  }
  const frame = createFrame();
  frame.src = new URL('${MTS_REALM_PATH}', import.meta.url).href;
  parent.appendChild(frame);
  report(frame, 'mts-frame-created');
  return new Promise(resolve => {
    const started = performance.now();
    let fallback;
    function checkDocument() {
      const ready = isReady(frame) ? frame : fallback && isReady(fallback) ? fallback : null;
      if (ready) {
        if (ready === frame) fallback?.remove();
        else frame.remove();
        report(ready, 'mts-ready');
        resolve(ready);
        return;
      }
      const elapsed = performance.now() - started;
      if (elapsed >= 10000) {
        report(frame, 'mts-frame-unavailable');
        frame.remove();
        fallback?.remove();
        resolve(null);
        return;
      }
      if (!fallback && elapsed >= 1000) {
        fallback = createFrame();
        fallback.srcdoc = '<!doctype html><html><head><meta name="songloft-mts-realm"></head><body></body></html>';
        parent.appendChild(fallback);
      }
      setTimeout(checkDocument, 50);
    }
    checkDocument();
  });
}`
const CREATE_MTS_REALM = `let t=await (${LOAD_MTS_FRAME})(e);if(!t)return null;let n=t.contentWindow;`

// Safari added class static initialization blocks in 16.4. The background
// runtime uses them for simple assignments that can be expressed as fields.
const LYNX_CORE_STATIC_FIELDS = [
  ['count', '0'],
  ['nodePool', '{}'],
  ['__registerSharedDataCounter', '0'],
  ['EXECUTE_LOADED_SCRIPT', '"executeLoadedScript"'],
  ['kDefaultSourceMapURL', '"default"'],
  ['kGetSourceMapReleaseErrorName', 'Ee'],
  ['_$factoryCache', '{}'],
  ['_$loadScriptCache', '{}'],
]

// @lynx-js/lynx-core 0.1.4: src/util/cachedFunctionProxy.ts. The bundled
// constructor folds cache initialization into the for-in expression. Keep
// each step distinct in diagnostics and preserve the original exception.
const OBSERVED_CACHED_FUNCTION_PROXY = `class CachedFunctionProxy {
  constructor(target) {
    let phase = 'initialize';
    let key;
    try {
      this._cachedFunctions = {};
      phase = 'enumerate';
      for (const property in target) {
        phase = 'define';
        key = property;
        Object.defineProperty(this, property, {
          get() {
            try {
              if (this._cachedFunctions[property]) return this._cachedFunctions[property];
              const value = target[property];
              if (typeof value === 'function') this._cachedFunctions[property] = value;
              return value;
            } catch (error) {
              reportSongloftProxyError('read', property);
              throw error;
            }
          },
        });
        phase = 'enumerate';
        key = undefined;
      }
    } catch (error) {
      reportSongloftProxyError(phase, key);
      throw error;
    }
  }
  static create(target) {
    return new CachedFunctionProxy(target);
  }
};
function reportSongloftProxyError(phase, key) {
  try {
    self.postMessage({
      songloftStartup: 'background-worker-proxy-error',
      error: { phase, key: /^[\\w$]{1,64}$/.test(key ?? '') ? key : undefined },
    });
  } catch { /* diagnostics must not replace the original exception */ }
}
`

/** A single minified-bundle replacement. `marker` is the patched form. */
const REPLACEMENTS = [
  {
    file: join(WEB_CORE_JS, 'client.js'),
    marker: CREATE_MTS_REALM,
    oldText: String.raw`let t=document.createElement("iframe"),r=new Promise(e=>{let r=n=>{"lynx:mtsready"===n.data&&n.source===t.contentWindow&&(e(),globalThis.removeEventListener("message",r))};globalThis.addEventListener("message",r)});t.style.display="none",t.srcdoc='<!DOCTYPE html><html><head><script nonce="'+c+'">parent.postMessage("lynx:mtsready","*")<\/script></head><body style="display:none"></body></html>',t.sandbox="allow-same-origin allow-scripts",t.loading="eager",e.appendChild(t),await r;let n=t.contentWindow;`,
    newText: CREATE_MTS_REALM,
    previous: {
      from: /let t=await \(async function loadSongloftMtsFrame\(parent\) \{[\s\S]*?\n\}\)\(e\)(?:,n=t\.contentWindow;|;if\(!t\)return null;let n=t\.contentWindow;)/,
      to: CREATE_MTS_REALM,
    },
  },
  {
    file: join(WEB_CORE_JS, 'client.js'),
    marker: 'let t=await e;if(!t){this.#E=!1;return}if(this.#g)',
    oldText: 'let t=await e;if(this.#g)',
    newText: 'let t=await e;if(!t){this.#E=!1;return}if(this.#g)',
  },
  ...LYNX_CORE_STATIC_FIELDS.map(([name, value]) => ({
    file: join(WEB_CORE_JS, 'async', 'lynx-core-chunk.js'),
    marker: `static ${name}=${value};`,
    oldText: `static{this.${name}=${value}}`,
    newText: `static ${name}=${value};`,
  })),
  {
    file: join(WEB_CORE_JS, 'async', 'lynx-core-chunk.js'),
    marker: 'function reportSongloftProxyError(',
    oldText: 'class r{constructor(e){for(let t in this._cachedFunctions={},e)Object.defineProperty(this,t,{get(){if(this._cachedFunctions[t])return this._cachedFunctions[t];let s=e[t];return"function"==typeof s&&(this._cachedFunctions[t]=s),s}})}static create(e){return new r(e)}};',
    newText: OBSERVED_CACHED_FUNCTION_PROXY,
  },
  {
    file: join(WEB_CORE_JS, 'client.js'),
    marker: 'function report(code, url, status, error)',
    previous: PREVIOUS_WORKER_OBSERVER,
    oldText: 'new Worker(new URL(r.p+r.u("d"),r.b),Object.assign({},{type:"module"},{type:"module"}))',
    newText: `(${START_OBSERVED_WORKER})(new URL(r.p+r.u("d"),r.b), { type: 'module' }, 'bundle-worker')`,
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-core-main-chunk.js'),
    marker: 'function report(code, url, status, error)',
    previous: PREVIOUS_WORKER_OBSERVER,
    oldText: 'new Worker(new URL(n.p+n.u("t"),n.b),Object.assign({},{type:"module",name:"lynx-bg"},{type:"module"}))',
    newText: `(${START_OBSERVED_WORKER})(new URL(n.p+n.u("t"),n.b), { type: 'module', name: 'lynx-bg' }, 'background-worker')`,
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-core-template-loader-thread.js'),
    marker: 'error: readError(event.reason)',
    previous: PREVIOUS_REJECTION_OBSERVER,
    oldText: 'var b=u("C");await b;',
    newText: `${OBSERVE_WORKER_REJECTIONS}var b=u("C");await b;`,
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-core-template-loader-thread.js'),
    marker: "songloftStartup: 'bundle-fetch-start'",
    oldText: 'transformREM:d}=t;try{let t=await fetch(s,{headers:{Accept:"application/octet-stream, application/json"}});if(!t.body||200!==t.status)throw Error(`Failed to fetch template: ${t.statusText}`);',
    newText: `transformREM:d}=t;
      let responseStatus, decoding = false;
      postMessage({ songloftStartup: 'bundle-fetch-start', url: e });
      try {
        let t = await fetch(s, { headers: { Accept: "application/octet-stream, application/json" } });
        responseStatus = t.status;
        if (!t.body || responseStatus !== 200) throw Error(\`Failed to fetch template: \${t.statusText}\`);
        decoding = true;
        postMessage({ songloftStartup: 'bundle-fetch-ok', url: e, status: responseStatus });`,
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-core-template-loader-thread.js'),
    marker: "'bundle-decode-error'",
    oldText: 'catch(t){postMessage({type:"error",url:e,error:t.message})}',
    newText: `catch(t) {
        postMessage({
          songloftStartup: decoding ? 'bundle-decode-error' : 'bundle-fetch-error',
          url: e,
          status: responseStatus,
        });
        postMessage({type:"error",url:e,error:t.message});
      }`,
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-core-worker-chunk.js'),
    marker: 'error: readError(event.reason)',
    previous: PREVIOUS_REJECTION_OBSERVER,
    oldText: 'i("Tw");',
    newText: `${OBSERVE_WORKER_REJECTIONS}i("Tw");
self.postMessage({ songloftStartup: 'background-worker-ready' });`,
  },
  {
    // Input/textarea event bindings can arrive before their custom element is
    // upgraded. The optional call silently lost those enables. Replay queued
    // counts after upgrade, accounting for handlers removed in the meantime.
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: '__songloftPendingEvents',
    oldText: 'enableElementEvent(e,t){this.#ec(e,t,"enableEvent")}disableElementEvent(e,t){this.#ec(e,t,"disableEvent")}#ec(e,t,n){let r=e.deref();if(!r)return;let l=i.im[t]??t;if(r[n])return void r[n](l);let o=r.ownerDocument.defaultView?.customElements;o&&r.localName.includes("-")&&o.whenDefined(r.localName).then(()=>{let t=e.deref();t&&(o.upgrade(t),t[n]?.(l))})}',
    newText: 'enableElementEvent(e,t){let r=e.deref();if(!r)return;let l=i.im[t]??t;if(typeof r.enableEvent==="function"){r.enableEvent(l);return}let o=r.ownerDocument.defaultView?.customElements;if(!o||!r.localName.includes("-"))return;let a=r.__songloftPendingEvents??=new Map;a.set(l,(a.get(l)??0)+1);o.whenDefined(r.localName).then(()=>{let t=e.deref(),n=a.get(l)??0;a.delete(l);if(!t||!n)return;o.upgrade(t);for(let e=0;e<n;e++)t.enableEvent?.(l)})}disableElementEvent(e,t){let r=e.deref();if(!r)return;let l=i.im[t]??t,o=r.__songloftPendingEvents,a=o?.get(l)??0;if(a>0){a===1?o.delete(l):o.set(l,a-1)}else r.disableEvent?.(l)}',
  },
  {
    // Fix 1, on client.js (wasm-bindgen glue):
    // `nativeModulesMap;` class field → getter/setter (lynx-stack#3559).
    file: join('dist', 'client_prod', 'static', 'js', 'client.js'),
    marker: '#nm;get nativeModulesMap',
    oldText: 'nativeModulesMap;',
    newText: '#nm;get nativeModulesMap(){return this.#nm}set nativeModulesMap(e){this.#nm=e};',
  },
  {
    // Songloft registers a blur-view subclass for the moving tab lens.
    file: join('dist', 'client_prod', 'static', 'js', 'client.js'),
    marker: '"refresh-header":"x-refresh-header","scroll-coordinator"',
    oldText: '"refresh-header":"x-refresh-header","blur-view":"x-blur-view","scroll-coordinator"',
    newText: '"refresh-header":"x-refresh-header","scroll-coordinator"',
  },
  {
    // Keep a stale handler's currentTarget from crossing the WASM boundary.
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 's=o??a;s&&a&&(',
    oldText: 's=o??a;s&&(',
    newText: 's=o??a;s&&a&&(',
  },
  {
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 's=o??a;if(!s||!a)return;',
    oldText: 's=o??a;if(!s)return;',
    newText: 's=o??a;if(!s||!a)return;',
  },
  {
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'A=a??s;A&&s&&(',
    oldText: 'A=a??s;A&&(',
    newText: 'A=a??s;A&&s&&(',
  },
  {
    // Older WebKit drops the whole overflow shorthand when it contains clip.
    // Keep a scrollable axis on the list host so its content can inherit it.
    file: join(WEB_CORE_JS, 'async', 'web-core-main-chunk.js'),
    marker: 'x-list{overflow:hidden scroll!important;overflow:clip scroll!important}',
    oldText: 'x-list{overflow:clip scroll!important}x-list[scroll-orientation=horizontal]{overflow:scroll clip!important}',
    newText: 'x-list{overflow:hidden scroll!important;overflow:clip scroll!important}'
      + 'x-list[scroll-orientation=horizontal]{overflow:scroll hidden!important;overflow:scroll clip!important}',
  },
  {
    // Fix 3a, on web-core-main-chunk.js: x-input placeholder colour.
    // web-elements hard-codes `--placeholder-color: grey` on the input part, and the
    // Lynx `-x-placeholder-color` property never reaches it on Web (the browser drops
    // the unknown property, and a document-scope `::part()` rule cannot pierce
    // lynx-view's shadow root), so every placeholder stayed the library grey. Point
    // the default at the theme's muted text colour — the same value the native side
    // uses (`-x-placeholder-color: var(--content-muted)`) — keeping `grey` as the
    // fallback for when the variable is undefined. Verified via Chrome CDP: the part
    // inherits `--content-muted` from `.theme-root` and the placeholder follows the
    // theme. (Setting the `placeholder-color` attribute per input also works but would
    // need the attribute on all ~16 fields; patching the default is the one-place fix.)
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'x-input::part(input){--placeholder-color:var(--content-muted,grey)',
    oldText: 'x-input::part(input){--placeholder-color:grey',
    newText: 'x-input::part(input){--placeholder-color:var(--content-muted,grey)',
  },
  {
    // Fix 3b, same for x-textarea.
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'x-textarea::part(textarea){--placeholder-color:var(--content-muted,grey)',
    oldText: 'x-textarea::part(textarea){--placeholder-color:grey',
    newText: 'x-textarea::part(textarea){--placeholder-color:var(--content-muted,grey)',
  },
  {
    // Fix 4, on web-elements.js: horizontal `initial-scroll-offset` restore.
    // `ScrollAttributes` computes `leftScrollDistance` for a `scroll-left` or
    // `initial-scroll-offset` attribute, but its condition tests
    // `scrollOrientation === 'vertical'` instead of `'horizontal'`. On a
    // horizontal scroll-view the initial offset therefore never reaches
    // `scrollLeft` and a remounted strip (the narrow library view switcher)
    // snaps back to the start. Native scrollers apply the offset along the
    // scroll axis; this keeps Web agreeing with them.
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-elements.js'),
    marker: 'l=("scroll-left"===i||"initial-scroll-offset"===i)&&(""===o||"true"===o||"horizontal"===n||"both"===n)',
    oldText: 'l=("scroll-left"===i||"initial-scroll-offset"===i)&&(""===o||"true"===o||"vertical"===n||"both"===n)',
    newText: 'l=("scroll-left"===i||"initial-scroll-offset"===i)&&(""===o||"true"===o||"horizontal"===n||"both"===n)',
  },
  {
    file: join(WEB_CORE_JS, 'async', 'web-elements.js'),
    marker: 'songloftVisibleRows({ start, count, target })',
    oldText: '__scrollLeft(){return super.scrollLeft}scrollToPosition(e){',
    newText: '__scrollLeft(){return super.scrollLeft}' + READ_VISIBLE_SONG_ROWS + 'scrollToPosition(e){',
  },
  {
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'function watchSongloftLayoutStyles(',
    oldText: 'B.blocking="render";let k=',
    newText: `B.blocking="render";${WATCH_LAYOUT_STYLES}let k=`,
  },
  {
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'this.stopWatchingSongloftLayoutStyles=watchSongloftLayoutStyles',
    oldText: ',d||this.rootDom.append(B.cloneNode(!1)),this.#er',
    newText: ';const stylesheet=d?void 0:B.cloneNode(!1);this.stopWatchingSongloftLayoutStyles=watchSongloftLayoutStyles(this.rootDom,stylesheet),stylesheet&&this.rootDom.append(stylesheet),this.#er',
  },
  {
    file: join('dist', 'client_prod', 'static', 'js', 'async', 'web-core-main-chunk.js'),
    marker: 'this.stopWatchingSongloftLayoutStyles?.(),',
    oldText: 'this.boundingClientRectService.dispose(),this.intersectionObserverService.dispose(),await this.backgroundThread',
    newText: 'this.stopWatchingSongloftLayoutStyles?.(),this.boundingClientRectService.dispose(),this.intersectionObserverService.dispose(),await this.backgroundThread',
  },
  {
    // Older browsers ignore @property. Reset --flex on every element just like
    // the longhands, so a parent's shorthand cannot override a child's sizing.
    file: join(WEB_CORE_JS, 'async', 'web-core-main-chunk.js'),
    marker: '--align-self:auto;--flex:initial}',
    oldText: '--align-self:auto}[lynx-computed-display=linear]',
    newText: '--align-self:auto;--flex:initial}[lynx-computed-display=linear]',
  },
  {
    // The main chunk also carries an expanded copy of the compatibility CSS.
    file: join(WEB_CORE_JS, 'async', 'web-core-main-chunk.js'),
    marker: String.raw`--align-self: auto;\n    --flex: initial;`,
    oldText: String.raw`--align-self: auto;\n  }\n\n  [lynx-computed-display="linear"]`,
    newText: String.raw`--align-self: auto;\n    --flex: initial;\n  }\n\n  [lynx-computed-display="linear"]`,
  },
  {
    // WebKit #218923: with a delegated click listener on the shadow root,
    // older WebKit can discard a tap because the shadow root has no renderer.
    // Register a passive listener on the rendered page. Web Core still
    // dispatches the browser's click through its normal event delegation.
    file: join(WEB_CORE_JS, 'async', 'web-core-main-chunk.js'),
    marker: 'function allowSongloftPageClick()',
    oldText: 'return n[o.Fd]=y.create_element_common(0,n,new WeakRef(n),t,e)',
    newText: `if (!('adoptedStyleSheets' in ShadowRoot.prototype)) {
      n.addEventListener('click', function allowSongloftPageClick() {}, { passive: true });
    }
    return n[o.Fd]=y.create_element_common(0,n,new WeakRef(n),t,e)`,
  },
]

let failures = 0
patchWebElementDecorators()
for (const { file, marker, oldText, newText, previous } of REPLACEMENTS) {
  const filePath = join(webCoreDir, file)
  if (!existsSync(filePath)) {
    console.log(`[patch-web-core-client] ${file} not found, skipping`)
    continue
  }
  const content = readFileSync(filePath, 'utf-8')
  if (content.includes(marker)) {
    console.log(`[patch-web-core-client] ${file}: already patched`)
    continue
  }
  let patched = previous ? content.replace(previous.from, () => previous.to) : content
  if (patched === content) patched = content.replace(oldText, () => newText)
  if (patched === content) {
    // A web-core upgrade renamed the minified identifiers: fail loudly rather
    // than ship the unpatched bundle and let the bug resurface at runtime.
    console.error(`[patch-web-core-client] Unexpected: pattern not found in ${file}`)
    failures++
    continue
  }
  writeFileSync(filePath, patched)
  console.log(`[patch-web-core-client] ${file}: patched`)
}

if (failures > 0) process.exit(1)
copyFileSync(join(repoRoot, 'web', MTS_REALM_PATH), join(webCoreDir, WEB_CORE_JS, MTS_REALM_PATH))
