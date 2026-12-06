import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import test from 'node:test'
import ts from 'typescript'

const tick = () => new Promise(done => setImmediate(done))
// Real module/controller/engine sources, with hardware SDK adapters. No ArkTS compilation/device claim.
async function host(t, options = {}) {
  const calls = { metadata: [], states: [], media: [], logs: [], events: [], destroyed: 0, creating: false }
  const callbacks = new Map(), mediaCallbacks = new Map()
  const session = {
    activate: async () => {}, deactivate: async () => {}, destroy: async () => { calls.destroyed++ },
    on: (name, callback) => callbacks.set(name, callback),
    setAVMetadata: async metadata => {
      if (options.delay) await options.delay(metadata)
      if (options.failMetadata) throw new Error('card unavailable')
      calls.metadata.push(structuredClone(metadata))
    },
    setAVPlaybackState: async state => calls.states.push(structuredClone(state)),
  }
  const player = {
    state: 'idle', currentTime: 0, duration: 42000,
    on: (name, callback) => mediaCallbacks.set(name, callback),
    reset: async () => {
      await options.beforeReset?.()
      player.state = 'idle'
      player.currentTime = 0
      mediaCallbacks.get('stateChange')?.('idle')
    },
    prepare: async () => {
      if (options.beforePrepare) await options.beforePrepare(player.url)
      assert.equal(player.state, 'initialized', 'prepare cancelled by reset')
      player.state = 'prepared'
      mediaCallbacks.get('stateChange')?.('prepared')
    },
    play: async () => {
      calls.media.push(['play', player.url])
      assert.ok(['prepared', 'paused', 'completed'].includes(player.state), `play in ${player.state}`)
      if (options.beforePlay) await options.beforePlay(player.url)
      player.state = 'playing'
      mediaCallbacks.get('stateChange')?.('playing')
    },
    pause: async () => {
      calls.media.push(['pause'])
      assert.ok(['playing', 'paused'].includes(player.state), `pause in ${player.state}`)
      player.state = 'paused'
      mediaCallbacks.get('stateChange')?.('paused')
    },
    stop: async () => {
      calls.media.push(['stop'])
      if (options.beforeStop) await options.beforeStop()
      assert.ok(['prepared', 'playing', 'paused', 'completed', 'stopped'].includes(player.state), `stop in ${player.state}`)
      player.state = 'stopped'
      mediaCallbacks.get('stateChange')?.('stopped')
    },
    seek: time => {
      calls.media.push(['seek', time, player.url])
      const finish = () => {
        player.currentTime = time
        mediaCallbacks.get('seekDone')?.(time)
      }
      if (options.beforeSeekDone) options.beforeSeekDone(time).then(finish)
      else finish()
    },
    setSpeed: speed => calls.media.push(['speed', speed]),
    setVolume: volume => calls.media.push(['volume', volume]), release: async () => {},
  }
  const globals = {
    Map, Date, Number, Promise, setInterval, clearInterval,
    media: { createAVPlayer: async () => player,
      PlaybackSpeed: { SPEED_FORWARD_0_75_X: .75, SPEED_FORWARD_1_00_X: 1, SPEED_FORWARD_1_25_X: 1.25,
        SPEED_FORWARD_1_75_X: 1.75, SPEED_FORWARD_2_00_X: 2 } },
    LocalAudioSource: class { assign(_player, url) {
      player.url = url
      player.state = 'initialized'
      calls.media.push(['load', url]); queueMicrotask(() => mediaCallbacks.get('stateChange')?.('initialized'))
    } close() {} },
    BackgroundTaskManager: class { startBackgroundTask() {} stopBackgroundTask() {} },
    LynxModule: class { constructor(context) { this.context = context } },
    ClientFileLog: { init() {}, truncText: String, truncUrl: String, write: (...values) => calls.logs.push(values) },
    avSession: { createAVSession: async () => {
      calls.creating = true
      if (options.creation) await options.creation
      if (options.failCreate) throw new Error('unavailable')
      return session
    }, PlaybackState: { PLAYBACK_STATE_PLAY: 2, PLAYBACK_STATE_PAUSE: 3, PLAYBACK_STATE_STOP: 6,
      PLAYBACK_STATE_PREPARE: 1, PLAYBACK_STATE_COMPLETED: 7, PLAYBACK_STATE_ERROR: 9, PLAYBACK_STATE_IDLE: 10 },
    LoopMode: { LOOP_MODE_SEQUENCE: 0, LOOP_MODE_SINGLE: 1, LOOP_MODE_LIST: 2, LOOP_MODE_SHUFFLE: 3 } },
  }
  const load = name => {
    const source = readFileSync(new URL('../../harmony/entry/src/main/ets/modules/audio/' + name + '.ets', import.meta.url), 'utf8').replace(/^import .*$/gm, '')
    const result = ts.transpileModule(source, { reportDiagnostics: true,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } })
    assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0)
    const exports = {}; runInNewContext(result.outputText, { ...globals, exports }); Object.assign(globals, exports)
  }
  load('AVSessionController'); load('SongloftAudioEngine'); load('SongloftAudioModule')
  const context = { sendGlobalEvent: (name, params) => calls.events.push({ name, params: structuredClone(params) }) }
  const module = new globals.SongloftAudioModule(context, {})
  t.after(async () => { module.dispose(); await tick(); globals.SongloftAudioEngine.release(); await tick() })
  if (!options.creation) await tick()
  return { module, calls, callbacks, mediaCallbacks, player, controller: module.sessionController,
    engine: await globals.SongloftAudioEngine.getInstance() }
}
const item = (id, url) => ({ id, url, title: '歌曲 ' + id, artist: '歌手', durationMs: 40000, artworkUrl: 'https://art/' + id })
async function track(h, id) {
  h.module.load('https://song/' + id, { sourceId: String(id), autoplay: false })
  await tick()
}

test('HarmonyOS starts the next source when play arrives before or during reset', async t => {
  for (const duringReset of [false, true]) {
    await t.test(duringReset ? 'during reset' : 'immediately after load', async t => {
      let resetGate, finishReset
      const h = await host(t, { beforeReset: () => resetGate })
      await track(h, 1)
      h.module.play()
      await tick()
      h.player.state = 'completed'
      h.mediaCallbacks.get('stateChange')('completed')
      assert.ok(h.calls.events.some(e => e.params[0].state === 'completed' && e.params[0].sourceId === '1'))

      resetGate = new Promise(done => { finishReset = done })
      h.module.load('https://song/2', { sourceId: '2', autoplay: false })
      if (duringReset) await tick()
      h.module.play()
      await tick()
      finishReset()
      await tick()

      assert.deepEqual(h.calls.media.filter(([command]) => command === 'play'),
        [['play', 'https://song/1'], ['play', 'https://song/2']])
      assert.ok(h.calls.events.some(e => e.params[0].state === 'playing' && e.params[0].sourceId === '2'))
      assert.ok(h.calls.events.some(e => e.name === 'SongloftAudio.sourceReady' && e.params[0].sourceId === '2'))
      assert.ok(!h.calls.events.some(e => e.name === 'SongloftAudio.error'))
    })
  }
})

test('HarmonyOS keeps a pause during reset through the new source’s initial seek', async t => {
  let resetGate, finishReset
  const h = await host(t, { beforeReset: () => resetGate })
  await track(h, 1)
  h.module.play()
  await tick()

  resetGate = new Promise(done => { finishReset = done })
  h.module.load('https://song/2', { sourceId: '2', initialPositionMs: 1200, autoplay: true })
  await tick()
  h.module.pause()
  await tick()
  finishReset()
  await tick()

  assert.deepEqual(h.calls.media.filter(([command]) => command === 'play' || command === 'pause'),
    [['play', 'https://song/1']])
  assert.equal(h.player.state, 'prepared')
  const ready = h.calls.events.find(e => e.name === 'SongloftAudio.sourceReady' && e.params[0].sourceId === '2')
  assert.equal(ready?.params[0].positionMs, 1200)
  h.module.play()
  await tick()
  assert.equal(h.player.state, 'playing')
})

test('HarmonyOS retains play requested before the audio module initializes', async t => {
  let finishCreation
  const h = await host(t, { creation: new Promise(done => { finishCreation = done }) })
  h.module.load('https://song/1', { sourceId: '1', autoplay: false })
  h.module.play()
  finishCreation()
  await tick()
  assert.deepEqual(h.calls.media.filter(([command]) => command === 'play'), [['play', 'https://song/1']])
  assert.ok(h.calls.events.some(e => e.params[0].state === 'playing' && e.params[0].sourceId === '1'))
})

test('HarmonyOS stop invalidates queued load and play commands', async t => {
  const h = await host(t)
  await track(h, 1)

  h.module.load('https://song/2', { sourceId: '2', autoplay: false })
  h.module.play()
  h.module.stop()
  await tick()

  assert.deepEqual(h.calls.media.filter(([command]) => command === 'load' || command === 'play'),
    [['load', 'https://song/1']])
  assert.equal(h.player.state, 'stopped')
})

test('HarmonyOS applies a pause made while native play is still starting', async t => {
  let finishPlay
  const playGate = new Promise(done => { finishPlay = done })
  const h = await host(t, { beforePlay: () => playGate })
  h.module.load('https://song/1', { sourceId: '1', autoplay: false })
  h.module.play()
  await tick()
  assert.equal(h.player.state, 'prepared')
  assert.deepEqual(h.calls.media.filter(([command]) => command === 'play'), [['play', 'https://song/1']])
  h.module.pause()
  await tick()
  finishPlay()
  await tick()

  assert.equal(h.player.state, 'paused')
  assert.equal(h.calls.states.at(-1)?.state, 3)
  const events = h.calls.events.filter(e => e.params[0].sourceId === '1')
  assert.ok(!events.some(e => e.name === 'SongloftAudio.error'))
  const readyIndex = events.findIndex(e => e.name === 'SongloftAudio.sourceReady')
  const pausedIndex = events.findIndex(e => e.params[0].state === 'paused')
  assert.ok(pausedIndex >= 0 && readyIndex > pausedIndex)
})

test('HarmonyOS stop during an in-flight reset publishes idle without stopping an idle player', async t => {
  let resetGate, finishReset
  const h = await host(t, { beforeReset: () => resetGate, beforeStop: () => resetGate })
  await track(h, 1)
  h.module.play()
  await tick()
  assert.equal(h.calls.states.at(-1)?.state, 2)
  resetGate = new Promise(done => { finishReset = done })
  h.module.load('https://song/2', { sourceId: '2', autoplay: true })
  await tick()
  h.module.stop()
  await tick()
  finishReset()
  await tick()

  assert.equal(h.player.state, 'idle')
  assert.equal(h.calls.states.at(-1)?.state, 10)
  assert.ok(h.calls.events.some(e => e.params[0].state === 'idle' && e.params[0].sourceId === '2'))
  assert.deepEqual(h.calls.media.filter(([command]) => command === 'load'), [['load', 'https://song/1']])
  assert.ok(!h.calls.media.some(([command]) => command === 'stop'))
})

test('HarmonyOS stop cancels native preparation before a later source starts', async t => {
  let finishPrepare
  const prepareGate = new Promise(done => { finishPrepare = done })
  const h = await host(t, { beforePrepare: url => url.endsWith('/1') ? prepareGate : Promise.resolve() })
  h.module.load('https://song/1', { sourceId: '1', autoplay: true })
  await tick()
  assert.equal(h.player.state, 'initialized')
  h.module.stop()
  await tick()
  assert.equal(h.player.state, 'idle')
  finishPrepare()
  await tick()

  h.module.load('https://song/2', { sourceId: '2', autoplay: true })
  await tick()
  assert.deepEqual(h.calls.media.filter(([command]) => command === 'play'), [['play', 'https://song/2']])
  assert.ok(!h.calls.events.some(e => e.name === 'SongloftAudio.error'))
})

test('HarmonyOS applies load, seek and play in order across a delayed reset', async t => {
  let resetGate, finishReset
  const h = await host(t, { beforeReset: () => resetGate })
  await track(h, 1)
  h.module.play()
  await tick()
  resetGate = new Promise(done => { finishReset = done })
  h.module.load('https://song/2', { sourceId: '2', autoplay: false })
  h.module.seek(12000)
  h.module.play()
  await tick()
  finishReset()
  await tick()

  assert.deepEqual(h.calls.media.filter(([command]) => command === 'seek' || command === 'play'),
    [['play', 'https://song/1'], ['seek', 12000, 'https://song/2'], ['play', 'https://song/2']])
  const ready = h.calls.events.find(e => e.name === 'SongloftAudio.sourceReady' && e.params[0].sourceId === '2')
  assert.equal(ready?.params[0].positionMs, 12000)
})

test('HarmonyOS starts at the latest position when another seek arrives during the initial seek', async t => {
  let finishFirstSeek
  const firstSeekGate = new Promise(done => { finishFirstSeek = done })
  const h = await host(t, { beforeSeekDone: time => time === 12000 ? firstSeekGate : Promise.resolve() })
  h.module.load('https://song/1', { sourceId: '1', initialPositionMs: 12000, autoplay: true })
  await tick()
  h.module.seek(23000)
  h.module.seek(0)
  await tick()
  assert.deepEqual(h.calls.media.filter(([command]) => command === 'seek'), [['seek', 12000, 'https://song/1']])
  finishFirstSeek()
  await tick()

  assert.deepEqual(h.calls.media.filter(([command]) => command === 'seek' || command === 'play'),
    [['seek', 12000, 'https://song/1'], ['seek', 0, 'https://song/1'], ['play', 'https://song/1']])
  const ready = h.calls.events.find(e => e.name === 'SongloftAudio.sourceReady' && e.params[0].sourceId === '1')
  assert.equal(ready?.params[0].positionMs, 0)
})

test('HarmonyOS legacy load still starts at its requested position without a tagged event', async t => {
  const h = await host(t)
  h.module.load('https://song/1', { initialPositionMs: 12000 })
  await tick()
  assert.equal(h.player.state, 'playing')
  assert.equal(h.player.currentTime, 12000)
  assert.ok(!h.calls.events.some(e => e.name === 'SongloftAudio.sourceReady'))
  assert.ok(!h.calls.media.some(([command]) => command === 'speed' || command === 'volume'))
})

test('HarmonyOS ignores old preparation while a new reset is queued', async t => {
  const h = await host(t)
  await track(h, 1)
  h.calls.events.length = 0

  const loaded = h.engine.load('https://song/2', 0, true, '2')
  h.mediaCallbacks.get('stateChange')('prepared')
  await loaded
  await tick()

  assert.deepEqual(h.calls.media.filter(([command]) => command === 'play'), [['play', 'https://song/2']])
  const ready = h.calls.events.filter(e => e.name === 'SongloftAudio.sourceReady')
  assert.deepEqual(ready.map(e => e.params[0].sourceId), ['2'])
})

test('HarmonyOS real source preserves metadata, toggles lyric slots and clears on switch/stop', async t => {
  const h = await host(t)
  h.module.setQueue([item(1, 'https://song/1'), item(2, 'https://song/2')], 0)
  await track(h, 1)
  h.module.updateNotificationLyricWithLayout('歌词🎵', true); await tick()
  const meta = h.calls.metadata.at(-1)
  assert.equal(meta.assetId, '1'); assert.equal(meta.title, '歌词🎵'); assert.equal(meta.subtitle, '歌曲 1')
  assert.equal(meta.artist, '歌手'); assert.equal(meta.duration, 40000); assert.equal(meta.mediaImage, 'https://art/1')
  h.module.updateNotificationLyric('第二句', false); await tick()
  assert.equal(h.calls.metadata.at(-1).title, '歌曲 1'); assert.equal(h.calls.metadata.at(-1).subtitle, '第二句')
  h.module.updateNotificationLyric(null, true); await tick()
  assert.equal(h.calls.metadata.at(-1).title, '歌曲 1'); assert.equal(h.calls.metadata.at(-1).subtitle, '')
  h.module.updateNotificationLyric('旧歌词', true); await track(h, 2)
  assert.equal(h.calls.metadata.at(-1).title, '歌曲 2'); assert.equal(h.calls.metadata.at(-1).subtitle, '')
  h.module.play(); await tick()
  h.module.updateNotificationLyric('暂停保留', true); h.module.pause(); await tick()
  assert.equal(h.calls.metadata.at(-1).title, '暂停保留'); assert.equal(h.calls.states.at(-1).state, 3)
  h.module.stop(); await tick()
  assert.equal(h.calls.metadata.at(-1).title, '歌曲 2'); assert.equal(h.calls.states.at(-1).state, 10)
})

test('HarmonyOS commands preserve seek/speed parameters and only send valid Worker commands', async t => {
  const h = await host(t); h.module.setQueue([item(1, 'https://song/1')], 0); await track(h, 1)
  h.callbacks.get('play')(); h.callbacks.get('pause')(); h.callbacks.get('seek')(12345); h.callbacks.get('setSpeed')(1.25)
  h.callbacks.get('playNext')(); h.callbacks.get('playPrevious')(); h.callbacks.get('stop')()
  h.callbacks.get('toggleFavorite')('old'); h.callbacks.get('toggleFavorite')('1')
  await tick()
  assert.ok(h.calls.media.some(c => c[0] === 'play')); assert.ok(h.calls.media.some(c => c[0] === 'pause'))
  assert.ok(h.calls.media.some(c => c[0] === 'seek' && c[1] === 12345))
  assert.ok(h.calls.media.some(c => c[0] === 'speed' && c[1] === 1.25))
  const commands = h.calls.events.filter(event => event.name === 'SongloftAudio.remoteCommand')
  assert.deepEqual(commands.map(event => event.params[0].command),
    ['play', 'pause', 'seek', 'next', 'previous', 'stop', 'toggleFavorite'])
  const seekEvent = commands[2]
  assert.equal(seekEvent.params[0].positionMs, 12345)
  const seekProgress = h.calls.events.findIndex(event =>
    event.name === 'SongloftAudio.progress' && event.params[0].positionMs === 12345)
  assert.ok(seekProgress > h.calls.events.indexOf(seekEvent))
  h.module.setVolume(.37); h.module.getVolume(); h.module.setFavorite(true); h.module.setRepeatMode('one'); await tick()
  assert.equal(h.calls.events.filter(e => e.name === 'SongloftAudio.volumeChanged').at(-1).params[0].volume, 37)
  assert.equal(h.calls.states.at(-1).isFavorite, true); assert.equal(h.calls.states.at(-1).loopMode, 1)
  assert.equal(h.calls.states.at(-1).position.elapsedTime, 12345)
  h.module.setShuffle(true); await tick(); assert.equal(h.calls.states.at(-1).loopMode, 3)
})

test('metadata writes remain ordered when an old lyric is delayed; stale progress cannot change new duration', async t => {
  let finish, block = false
  const h = await host(t, { delay: async metadata => { if (block && metadata.title === 'old') await new Promise(done => { finish = done }) } })
  h.module.setQueue([item(1, 'https://song/1'), item(2, 'https://song/2')], 0); await track(h, 1)
  block = true; h.module.updateNotificationLyric('old', true); await tick()
  await track(h, 2); h.module.updateNotificationLyric('new', true)
  h.module.expectedSourceId = '3'; h.mediaCallbacks.get('durationUpdate')(99999)
  finish(); await tick()
  assert.equal(h.calls.metadata.at(-1).title, 'new'); assert.equal(h.calls.metadata.at(-1).assetId, '2')
  assert.equal(h.calls.metadata.at(-1).duration, 40000)
})

test('SDK update/create failures do not reject audio; media errors become source-tagged events', async t => {
  for (const options of [{ failMetadata: true }, { failCreate: true }]) {
    const h = await host(t, options)
    h.module.setQueue([item(1, 'https://song/1')], 0); await track(h, 1)
    assert.ok(h.calls.media.some(c => c[0] === 'load'))
    assert.ok(h.calls.events.some(e => e.name === 'SongloftAudio.sourceReady'))
    assert.ok(h.calls.logs.some(c => c[0] === 'E'))
    h.player.play = async () => { throw new Error('media refused') }
    h.module.play(); await tick()
    assert.ok(h.calls.events.some(e => e.name === 'SongloftAudio.error' && e.params[0].sourceId === '1'))
  }
})

test('disposing during session creation releases the late session and does not bind media callbacks', async t => {
  let finish
  const h = await host(t, { creation: new Promise(done => { finish = done }) })
  await tick()
  assert.equal(h.calls.creating, true)
  h.module.dispose(); finish(); await tick()
  assert.equal(h.controller.session, null)
  assert.equal(h.calls.destroyed, 1)
  h.mediaCallbacks.get('stateChange')('playing'); await tick()
  assert.equal(h.calls.events.length, 0)
})

test('disposal after initialization blocks late progress, volume, commands and pending load', async t => {
  const h = await host(t)
  h.module.setQueue([item(1, 'https://song/1')], 0)
  h.module.load('https://song/1', { sourceId: '1', autoplay: false })
  h.module.getVolume()
  h.module.dispose()
  h.mediaCallbacks.get('durationUpdate')(99999)
  h.callbacks.get('playNext')()
  await tick()
  assert.equal(h.calls.events.length, 0)
  assert.ok(!h.calls.media.some(c => c[0] === 'load'))
  assert.equal(h.calls.destroyed, 1)
})
