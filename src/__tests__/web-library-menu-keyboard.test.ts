import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { expect, test, vi } from 'vitest'

const { JSDOM } = createRequire(import.meta.url)('jsdom') as {
  JSDOM: new (html: string, options: { url: string, runScripts: 'outside-only' }) => {
    window: Window & typeof globalThis
  }
}
const script = readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8')

test.each([false, true])('Tab dismisses the library picker without overriding browser focus (shift=%s)', async (shiftKey) => {
  const { window } = new JSDOM('<lynx-view id="app"></lynx-view>', {
    url: 'https://music.example/',
    runScripts: 'outside-only',
  })
  try {
    window.customElements.define('lynx-view', class extends window.HTMLElement {})
    const app = window.document.getElementById('app')!
    const root = app.attachShadow({ mode: 'open' })
    root.innerHTML = `
      <div id="library-view-menu-trigger"></div>
      <div class="library-view-menu">
        <div class="popover-menu__item popover-menu__item--selected">Music</div>
      </div>
      <input aria-label="Search songs">
    `
    const menu = root.querySelector('.library-view-menu')!
    const sendGlobalEvent = vi.fn(() => menu.remove())
    Object.assign(app, { sendGlobalEvent })
    window.eval(script)
    await Promise.resolve()

    const row = menu.querySelector<HTMLElement>('.popover-menu__item')!
    expect(row.getAttribute('role')).toBe('menuitemradio')
    row.focus()
    const tab = new window.KeyboardEvent('keydown', {
      key: 'Tab', shiftKey, bubbles: true, composed: true, cancelable: true,
    })
    row.dispatchEvent(tab)

    expect(sendGlobalEvent).toHaveBeenCalledExactlyOnceWith('SongloftNavigation.backPressed', [{ seq: 1 }])
    expect(tab.defaultPrevented).toBe(false)
  } finally {
    window.close()
  }
})
