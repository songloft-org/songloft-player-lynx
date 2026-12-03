import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import vm from 'node:vm'
import { expect, test, vi } from 'vitest'

interface Dom { window: Window & typeof globalThis }
const { JSDOM } = createRequire(import.meta.url)('jsdom') as { JSDOM: new (html: string, options: { url: string }) => Dom }

test('Web getVolume forwards the real audio volume through the existing event channel', () => {
  const dom = new JSDOM('<body><lynx-view id="app"></lynx-view></body>', { url: 'https://music.example/songloft/' })
  try {
    const app = dom.window.document.getElementById('app') as HTMLElement & {
      sendGlobalEvent: (name: string, values: unknown[]) => void
      onNativeModulesCall: (name: string, data: unknown[], moduleName: string) => void
    }
    const events: { name: string; values: unknown[] }[] = []
    app.sendGlobalEvent = (name, values) => { events.push({ name, values }) }
    const context = vm.createContext({
      window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
      Audio: dom.window.Audio, URL, setTimeout, clearTimeout, setInterval, clearInterval,
    })
    vm.runInContext(readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8'), context)
    app.onNativeModulesCall('getVolume', [], 'SongloftAudio')
    expect(events.at(-1)).toEqual({ name: 'SongloftAudio.volumeChanged', values: [{ volume: 100 }] })
    app.onNativeModulesCall('setVolume', [0.37], 'SongloftAudio')
    app.onNativeModulesCall('getVolume', [], 'SongloftAudio')
    expect(events.at(-1)).toEqual({ name: 'SongloftAudio.volumeChanged', values: [{ volume: 37 }] })
  } finally { dom.window.close() }
})

test('Web media play and pause send explicit user intent even when audio is already paused', () => {
  const dom = new JSDOM('<body><lynx-view id="app"></lynx-view></body>', { url: 'https://music.example/' })
  const handlers = new Map<string, () => void>()
  const events: { name: string; values: unknown[] }[] = []
  const play = vi.spyOn(dom.window.HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const pause = vi.spyOn(dom.window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  try {
    Object.defineProperty(dom.window.navigator, 'mediaSession', { value: {
      setActionHandler: (name: string, handler: () => void) => handlers.set(name, handler),
    } })
    const app = dom.window.document.getElementById('app') as HTMLElement & {
      sendGlobalEvent: (name: string, values: unknown[]) => void
      onNativeModulesCall: (name: string, data: unknown[], moduleName: string) => void
    }
    app.sendGlobalEvent = (name, values) => { events.push({ name, values }) }
    const context = vm.createContext({
      window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
      Audio: dom.window.Audio, MediaMetadata: class {}, URL, setTimeout, clearTimeout, setInterval, clearInterval,
    })
    vm.runInContext(readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8'), context)
    app.onNativeModulesCall('setQueue', [[{ id: 1, title: 'Station', url: 'https://radio.test/live' }], 0], 'SongloftAudio')
    handlers.get('pause')!()
    handlers.get('play')!()
    expect(pause).toHaveBeenCalled()
    expect(play).toHaveBeenCalled()
    expect(events.filter(e => e.name === 'SongloftAudio.remoteCommand').map(e => e.values[0])).toEqual([
      { command: 'pause' }, { command: 'play' },
    ])
  } finally {
    play.mockRestore()
    pause.mockRestore()
    dom.window.close()
  }
})

test('Web plugin EQ waits for an active context and clearing restores the user gains', async () => {
  const dom = new JSDOM('<body><lynx-view id="app"></lynx-view></body>', { url: 'https://music.example/' })
  const createMediaElementSource = vi.fn(() => ({ connect() {}, disconnect() {} }))
  const filters: { gain: { value: number } }[] = []
  let unlocked = false
  class AudioContext {
    get state() { return unlocked ? 'running' : 'suspended' }
    readonly destination = {}
    createMediaElementSource = createMediaElementSource
    async resume() {}
    async close() {}
    createBiquadFilter() {
      const filter = { frequency: {}, Q: {}, gain: { value: 0 }, connect() {}, disconnect() {} }
      filters.push(filter)
      return filter
    }
  }
  try {
    const app = dom.window.document.getElementById('app') as HTMLElement & {
      onNativeModulesCall: (name: string, args: unknown[], namespace: string) => unknown
    }
    const context = vm.createContext({
      window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
      Audio: dom.window.Audio, AudioContext, URL, setTimeout, clearTimeout, setInterval, clearInterval,
    })
    vm.runInContext(readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8'), context)
    const audio = (method: string, args: unknown[] = []) => app.onNativeModulesCall(method, args, 'SongloftAudio')
    const profile = JSON.stringify({ gains: Array(10).fill(-3) })
    audio('setEqualizerBand', [0, 2])
    expect(await audio('setPluginEqualizer', [profile])).toBe(false)
    expect(createMediaElementSource).not.toHaveBeenCalled()
    unlocked = true
    expect(await audio('setPluginEqualizer', [profile])).toBe(true)
    expect(filters[0].gain.value).toBe(-3)
    expect(await audio('setPluginEqualizer', [''])).toBe(true)
    expect(filters[0].gain.value).toBe(2)
  } finally { dom.window.close() }
})

test('Web user sound-effect profile builds compression and vinyl nodes', async () => {
  const dom = new JSDOM('<body><lynx-view id="app"></lynx-view></body>', { url: 'https://music.example/' })
  const created: string[] = []
  const param = () => ({ value: 0 })
  const node = () => ({ connect() {}, disconnect() {} })
  const source = { connect() {}, disconnect() {} }
  class AudioContext {
    get state() { return 'running' }
    readonly destination = {}
    readonly sampleRate = 48000
    createMediaElementSource = () => source
    async resume() {}
    async close() {}
    createBiquadFilter() { return { type: '', frequency: {}, Q: {}, gain: param(), ...node() } }
    createGain() { return { gain: param(), ...node() } }
    createChannelSplitter() { return node() }
    createChannelMerger() { return node() }
    createConvolver() { created.push('convolver'); return { normalize: true, buffer: null, ...node() } }
    createDynamicsCompressor() {
      created.push('compressor')
      return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), ...node() }
    }
    createWaveShaper() {
      created.push('waveshaper')
      return { curve: null, oversample: '', connect() {}, disconnect() {} }
    }
    createBuffer(_ch: number, length: number) {
      const data = new Float32Array(length)
      return { getChannelData: () => data }
    }
  }
  try {
    const app = dom.window.document.getElementById('app') as HTMLElement & {
      sendGlobalEvent: (name: string, values: unknown[]) => void
      onNativeModulesCall: (method: string, args: unknown[], namespace: string) => Promise<unknown>
    }
    app.sendGlobalEvent = () => {}
    const context = vm.createContext({
      window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
      Audio: dom.window.Audio, AudioContext, URL, setTimeout, clearTimeout, setInterval, clearInterval,
      Float32Array, Math,
    })
    vm.runInContext(readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8'), context)
    const audio = (method: string, args: unknown[] = []) => app.onNativeModulesCall(method, args, 'SongloftAudio')
    const profile = JSON.stringify({
      gains: Array(10).fill(0),
      spatial: { side: 1.65, dry: 0.3, taps: [{ milliseconds: 11, gain: 0.05 }] },
      compression: 0.2,
      vinyl: 0.85,
    })
    expect(await audio('setPluginAudioEffects', [profile])).toBe(true)
    expect(created).toContain('compressor')
    expect(created).toContain('waveshaper')
    // Old profiles without the new fields still apply cleanly.
    created.length = 0
    const legacy = JSON.stringify({ gains: Array(10).fill(0), spatial: { side: 1, dry: 1, taps: [] } })
    expect(await audio('setPluginAudioEffects', [legacy])).toBe(true)
    expect(created).not.toContain('compressor')
  } finally { dom.window.close() }
})
