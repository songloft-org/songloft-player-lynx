import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import vm from 'node:vm'
import { afterEach, expect, test, vi } from 'vitest'

interface Dom { window: Window & typeof globalThis }
const { JSDOM } = createRequire(import.meta.url)('jsdom') as { JSDOM: new (html: string, options: { url: string }) => Dom }
const script = readFileSync(resolve(__dirname, '../../web/audio-host.js'), 'utf8')
let dom: Dom

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  dom.window.close()
})

function setup() {
  dom = new JSDOM('<body><lynx-view id="app"></lynx-view></body>', { url: 'https://music.example/' })
  const { window } = dom
  const { document } = window
  const elements: HTMLAudioElement[] = []
  const app = document.getElementById('app') as HTMLElement & {
    sendGlobalEvent: (name: string, values: unknown[]) => void
    onNativeModulesCall: (name: string, data: unknown[], moduleName: string) => unknown
  }
  const events: { name: string; value: unknown }[] = []
  let clock = 0
  vi.spyOn(window.performance, 'now').mockImplementation(() => clock)
  app.sendGlobalEvent = (name, [value]) => { events.push({ name, value }) }
  vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(window.HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  Object.assign(window, { mpegts: {
    Events: { ERROR: 'error' },
    getFeatureList: () => ({ mseLivePlayback: true }),
    createPlayer: () => ({ on() {}, attachMediaElement() {}, load() {}, destroy() {} }),
  } })
  vm.runInNewContext(script, {
    window, document, navigator: window.navigator, URL,
    Audio: function () {
      const audio = new window.Audio()
      elements.push(audio)
      return audio
    },
    // Simulate a Web wrapper that defers JS intervals while media still plays.
    setInterval: () => 1, clearInterval: () => {},
    setTimeout, clearTimeout,
  })
  const video = document.querySelector('video')!
  return {
    advance(ms: number) { clock += ms },
    emit(element: HTMLMediaElement, name: string) { element.dispatchEvent(new window.Event(name)) },
    slowProgress() { app.onNativeModulesCall('slowProgressUpdates', [], 'SongloftAudio') },
    load(url = 'https://music.example/song.mp3') {
      app.onNativeModulesCall('load', [url, null], 'SongloftAudio')
      return elements.at(-1)!
    },
    videoAction(name: 'open' | 'close') { return app.onNativeModulesCall(name, [], 'SongloftVideo') },
    events,
    progress() { return events.filter(event => event.name === 'SongloftAudio.progress').at(-1)?.value },
    video,
  }
}

function setMediaState(media: HTMLMediaElement, duration: number, position: number, ended = false) {
  Object.defineProperties(media, {
    readyState: { configurable: true, value: media.HAVE_CURRENT_DATA },
    duration: { configurable: true, value: duration },
    ended: { configurable: true, value: ended },
  })
  media.currentTime = position
}

test('Web progress follows media timeupdates and excludes inactive elements', () => {
  const host = setup()
  const outgoing = host.load()
  const active = host.load()
  setMediaState(active, 12, 3.5)
  host.emit(active, 'play')
  host.emit(active, 'timeupdate')
  expect(host.progress()).toMatchObject({ positionMs: 3500, durationMs: 12000, sampledAtMs: expect.any(Number) })

  host.events.length = 0
  setMediaState(outgoing, 60, 58)
  setMediaState(host.video, 70, 60)
  host.emit(outgoing, 'timeupdate')
  host.emit(outgoing, 'ended')
  host.emit(host.video, 'durationchange')
  expect(host.events).toEqual([])
})

test('Web publishes duration corrections even while playback is paused', () => {
  const host = setup()
  const audio = host.load()
  setMediaState(audio, 70, 0)
  host.emit(audio, 'loadedmetadata')
  setMediaState(audio, 35, 0)
  host.emit(audio, 'durationchange')
  expect(host.progress()).toMatchObject({ positionMs: 0, durationMs: 35000 })
})

test('Web limits routine samples while reporting seeks and completion immediately', () => {
  const host = setup()
  const audio = host.load()
  setMediaState(audio, 70, 1)
  host.emit(audio, 'timeupdate')
  host.slowProgress()

  for (let step = 1; step <= 9; step++) {
    host.advance(100)
    audio.currentTime = 1 + step / 10
    host.emit(audio, 'timeupdate')
  }
  expect(host.progress()).toMatchObject({ positionMs: 1000 })

  host.advance(100)
  audio.currentTime = 2
  host.emit(audio, 'timeupdate')
  expect(host.progress()).toMatchObject({ positionMs: 2000 })

  audio.currentTime = 60
  host.emit(audio, 'seeked')
  expect(host.progress()).toMatchObject({ positionMs: 60000 })
  expect(host.progress()).not.toHaveProperty('sampledAtMs')

  setMediaState(audio, 70, 70, true)
  host.emit(audio, 'ended')
  expect(host.events.slice(-2)).toMatchObject([
    { name: 'SongloftAudio.progress', value: { positionMs: 70000 } },
    { name: 'SongloftAudio.stateChanged', value: { state: 'completed' } },
  ])
})

test('Web completion publishes the current media clock before notifying the queue', () => {
  const host = setup()
  const audio = host.load()
  setMediaState(audio, 20, 0)
  host.emit(audio, 'loadedmetadata')
  setMediaState(audio, 10, 10, true)
  host.emit(audio, 'ended')
  expect(host.events.slice(-2)).toMatchObject([
    { name: 'SongloftAudio.progress', value: { positionMs: 10000, durationMs: 10000 } },
    { name: 'SongloftAudio.stateChanged', value: { state: 'completed' } },
  ])
})

test('Web reports indefinite media duration as unknown while position advances', () => {
  const host = setup()
  const audio = host.load()
  setMediaState(audio, Infinity, 0)
  host.emit(audio, 'loadedmetadata')
  audio.currentTime = 4
  host.emit(audio, 'timeupdate')
  expect(host.progress()).toMatchObject({ positionMs: 4000, durationMs: 0 })
})

test('Web FLV reports buffering and reconnects a media stall that does not recover', async () => {
  vi.useFakeTimers()
  const host = setup()
  const flv = 'https://music.example/api/v1/songs/1/play.flv'
  host.load(flv)
  await vi.advanceTimersByTimeAsync(0)
  const { video, events } = host
  Object.defineProperty(video, 'paused', { configurable: true, value: false })
  host.emit(video, 'loadedmetadata')
  host.emit(video, 'playing')
  host.emit(video, 'waiting')
  expect(events.at(-1)).toMatchObject({ name: 'SongloftAudio.stateChanged', value: { state: 'loading' } })

  await vi.advanceTimersByTimeAsync(2000)
  host.emit(video, 'playing')
  await vi.advanceTimersByTimeAsync(5000)
  expect(events.at(-1)).toMatchObject({ value: { state: 'playing' } })

  await host.videoAction('open')
  expect(video.style.display).toBe('block')
  host.emit(video, 'waiting')
  await vi.advanceTimersByTimeAsync(5000)
  expect(events.at(-1)).toMatchObject({ name: 'SongloftAudio.error', value: { code: 'flv_stream_error' } })
  host.load(flv)
  await vi.advanceTimersByTimeAsync(0)
  expect(video.style.display).toBe('block')

  host.emit(video, 'loadedmetadata')
  host.emit(video, 'playing')
  host.emit(video, 'waiting')
  await vi.advanceTimersByTimeAsync(5000)
  await host.videoAction('close')
  host.load(flv)
  expect(video.style.display).toBe('none')
})

test('Web FLV gives up waiting for metadata and cancels its timer when replaced', async () => {
  vi.useFakeTimers()
  const host = setup()
  const flv = 'https://music.example/api/v1/songs/1/play.flv'
  host.load(flv)
  await vi.advanceTimersByTimeAsync(5000)
  host.load()
  await vi.advanceTimersByTimeAsync(10000)
  expect(host.events.some(event => event.name === 'SongloftAudio.error')).toBe(false)

  const window = dom.window as Window & { mpegts?: { createPlayer: () => unknown } }
  const mpegts = window.mpegts!
  const createPlayer = vi.spyOn(mpegts, 'createPlayer')
  delete window.mpegts
  // Let the second attempt wait on the library, as on a cold page.
  host.load(flv)
  const oldScript = window.document.querySelector('script[src*="mpegts.js"]') as HTMLScriptElement
  expect(oldScript).not.toBeNull()
  await vi.advanceTimersByTimeAsync(10000)
  expect(host.events.at(-1)).toMatchObject({ name: 'SongloftAudio.error', value: { code: 'flv_stream_error' } })
  expect(oldScript.isConnected).toBe(false)
  host.load(flv)
  const newScript = window.document.querySelector('script[src*="mpegts.js"]') as HTMLScriptElement
  expect(newScript).not.toBeNull()
  expect(newScript.src).not.toBe(oldScript.src)
  window.mpegts = mpegts
  oldScript.dispatchEvent(new dom.window.Event('load'))
  await vi.advanceTimersByTimeAsync(0)
  expect(createPlayer).not.toHaveBeenCalled()
  newScript.dispatchEvent(new dom.window.Event('load'))
  await vi.advanceTimersByTimeAsync(0)
  expect(createPlayer).toHaveBeenCalledTimes(1)
})
