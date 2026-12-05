import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { expect, test, vi } from 'vitest'

const { JSDOM } = createRequire(import.meta.url)('jsdom') as {
  JSDOM: new (html: string, options: { url: string; runScripts: string }) => {
    window: Window & typeof globalThis & { eval: (script: string) => void }
  }
}
const source = readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8')

test('clicking an app label clears an old range and clicking an editor preserves selection', () => {
  const { window } = new JSDOM('<lynx-view id="app"></lynx-view><button>Outside</button>', {
    url: 'https://music.example/',
    runScripts: 'outside-only',
  })
  try {
    window.eval(source)
    const { document } = window
    const root = document.getElementById('app')!.attachShadow({ mode: 'open' })
    root.innerHTML = '<div class="palette-choice"><span>Teal</span></div><x-input></x-input><div contenteditable>Editable</div>'
    const input = root.querySelector('x-input')!.attachShadow({ mode: 'open' })
    input.innerHTML = '<input>'
    const removeAllRanges = vi.fn()
    Object.defineProperty(document, 'getSelection', {
      value: () => ({ type: 'Range', isCollapsed: true, removeAllRanges }),
    })
    const click = (node: Element) => {
      node.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true }))
    }

    click(input.querySelector('input')!)
    click(root.querySelector('[contenteditable]')!)
    click(document.querySelector('button')!)
    expect(removeAllRanges).not.toHaveBeenCalled()
    click(root.querySelector('.palette-choice span')!)
    expect(removeAllRanges).toHaveBeenCalledOnce()
  } finally {
    window.close()
  }
})

test('browser Back clears a cross-shadow range before sending the app back event', () => {
  const { window } = new JSDOM('<lynx-view id="app"></lynx-view>', {
    url: 'https://music.example/',
    runScripts: 'outside-only',
  })
  try {
    window.eval(source)
    const app = window.document.getElementById('app')! as HTMLElement & {
      onNativeModulesCall: (name: string, data: unknown[], module: string) => void
      sendGlobalEvent: (name: string, data: unknown[]) => void
    }
    const removeAllRanges = vi.fn()
    Object.defineProperty(window.document, 'getSelection', {
      value: () => ({ type: 'Range', isCollapsed: true, removeAllRanges }),
    })
    app.sendGlobalEvent = vi.fn(() => {
      expect(removeAllRanges).toHaveBeenCalledOnce()
    })
    app.onNativeModulesCall('setBackConsumable', [true], 'SongloftNavigation')
    expect(removeAllRanges).not.toHaveBeenCalled()
    window.dispatchEvent(new window.PopStateEvent('popstate'))
    expect(removeAllRanges).toHaveBeenCalledOnce()
    expect(app.sendGlobalEvent).toHaveBeenCalledWith('SongloftNavigation.backPressed', [{ seq: 1 }])
  } finally {
    window.close()
  }
})
