import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DesktopPlayer } from '../host/player.mjs'
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('audio facade reports volume in contract units and rejects stale source readiness', async (t) => {
  const calls = [],
    events = []
  let status = {
    generation: 0,
    ready: false,
    volume: 0.75,
    error: '',
    positionMs: 0,
    paused: true,
  }
  const player = new DesktopPlayer({
    native: {
      player(...args) {
        calls.push(args)
        return args[0] === 'status' ? status : null
      },
    },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  player.on('event', (event) => events.push(event))
  await player.command({ method: 'volumeQuery' })
  assert.equal(
    events.find((event) => event.type === 'volumeChanged').volume,
    75,
  )
  await player.command({
    method: 'load',
    value: 'https://media.invalid/old',
    options: { sourceId: 'old', autoplay: true },
  })
  await player.command({
    method: 'load',
    value: 'https://media.invalid/new',
    options: { sourceId: 'new', initialPositionMs: 7000, autoplay: true },
  })
  await player.command({ method: 'pause' })
  status = { ...status, generation: 1, ready: true, positionMs: 3000 }
  await wait(150)
  assert.equal(events.filter((event) => event.type === 'sourceReady').length, 0)
  status = { ...status, generation: 2, positionMs: 7000 }
  await wait(150)
  assert.deepEqual(
    events
      .filter((event) => event.type === 'sourceReady')
      .map((event) => [event.sourceId, event.positionMs]),
    [['new', 7000]],
  )
  assert.ok(
    calls.some(
      (call) => call[0] === 'set' && call[1] === 'pause' && call[2] === 'yes',
    ),
    'pending pause must survive readiness',
  )
})

test('plugin EQ overrides the desktop output and clearing restores the user curve', async (t) => {
  const calls = []
  const player = new DesktopPlayer({
    native: { player(...args) { calls.push(args); return null } },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  const command = (method, value, options) => player.command({ method, value, options })
  await command('equalizerEnabled', true)
  await command('equalizerBand', 2, { index: 0 })
  assert.match(calls.at(-1)[2], /g=2,/)
  assert.equal(await command('pluginEqualizerAvailable'), true)
  await command('pluginEqualizer', JSON.stringify({ gains: Array(10).fill(-4) }))
  assert.match(calls.at(-1)[2], /g=-4,/)
  await command('equalizerBand', 3, { index: 0 })
  assert.match(calls.at(-1)[2], /g=-4,/)
  await command('pluginEqualizer', '')
  assert.match(calls.at(-1)[2], /g=3,/)
  await assert.rejects(command('pluginEqualizer', '{"gains":[99]}'), /Invalid plugin equalizer/)
})

test('plugin effects wait for the filter reply and failed writes preserve the previous profile', async (t) => {
  let request = 0
  let pending = ''
  let filterError = ''
  const calls = []
  const player = new DesktopPlayer({
    native: { player(method, ...args) {
      if (method === 'setAudioFilters') {
        pending = args[0]
        return ++request
      }
      if (method === 'status') return { filterReply: request, filterError }
      calls.push([method, ...args])
    } },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  const spatial = { side: 1.5, dry: 0.4, taps: [{ milliseconds: 11, gain: -0.1 }] }
  await player.command({ method: 'pluginAudioEffects', value: JSON.stringify({ gains: null, spatial }) })
  assert.match(pending, /pan=stereo/)
  assert.match(pending, /adelay=528S/)
  filterError = 'filter rejected'
  await assert.rejects(player.command({ method: 'pluginAudioEffects', value: '' }), /filter rejected/)
  await player.command({ method: 'equalizerEnabled', value: true })
  assert.match(calls.at(-1)[2], /equalizer=.*adelay=528S/)
})

test('plugin rotation adds a time-varying equal-power pan filter', async (t) => {
  let pending = ''
  const player = new DesktopPlayer({
    native: { player(method, ...args) {
      if (method === 'status') return { filterReply: 1 }
      if (method === 'setAudioFilters') { pending = args[0]; return 1 }
    } },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  const spatial = { side: 1, dry: 1, taps: [], rotation: { rateHz: 0.16, depth: 0.9 } }
  await player.command({ method: 'pluginAudioEffects', value: JSON.stringify({ gains: null, spatial }) })
  // FFmpeg 8.0.1 pan accepts only static coefficients. Rotation must use
  // aeval's per-sample expressions so the dominant channel actually swaps.
  assert.match(pending, /aeval=exprs=val\(0\)\*cos\(\(sin\(2\*PI\*0\.16\*t\)/)
  assert.match(pending, /val\(1\)\*sin\(\(sin\(2\*PI\*0\.16\*t\)\*0\.9\+1\)/)

  // Invalid rotation must be rejected before any filter is written.
  pending = ''
  const invalid = { side: 1, dry: 1, taps: [], rotation: { rateHz: 9, depth: 0.9 } }
  await assert.rejects(player.command({
    method: 'pluginAudioEffects', value: JSON.stringify({ gains: null, spatial: invalid }),
  }), /Invalid plugin spatial profile/)
  assert.equal(pending, '')
})

test('plugin dynamics, texture and surround append real audio filters', async (t) => {
  let pending = ''
  const player = new DesktopPlayer({
    native: { player(method, ...args) {
      if (method === 'status') return { filterReply: 1 }
      if (method === 'setAudioFilters') { pending = args[0]; return 1 }
    } },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  const spatial = {
    side: 1,
    dry: 0.22,
    taps: [],
    dynamics: { thresholdDb: -18, ratio: 4, attackMs: 10, releaseMs: 160, makeupDb: 2 },
    texture: { drive: 1.1, mix: 0.18, noise: 0.012 },
    surround: { delayMs: 23, rearGain: 0.32, lfeGain: 0.18 },
  }
  await player.command({ method: 'pluginAudioEffects', value: JSON.stringify({ gains: null, spatial }) })
  assert.match(pending, /acompressor=threshold=-18dB:ratio=4/)
  assert.match(pending, /aeval=exprs=val\(0\)\+0\.0120\*\(random\(0\)\*2-1\)/)
  assert.match(pending, /aecho=0\.8:0\.320:23\|29:0\.224\|0\.144/)
  assert.match(pending, /pan=stereo\|c0=c0\+0\.180\*c1/)
  assert.match(pending, /alimiter=limit=0\.95/)

  pending = ''
  const invalid = { ...spatial, surround: { delayMs: 900, rearGain: 0.32, lfeGain: 0.18 } }
  await assert.rejects(player.command({
    method: 'pluginAudioEffects', value: JSON.stringify({ gains: null, spatial: invalid }),
  }), /Invalid plugin spatial profile/)
  assert.equal(pending, '')
})

test('host EQ edits wait for an in-flight plugin filter write', async (t) => {
  let request = 0
  let reply = 0
  const writes = []
  const player = new DesktopPlayer({
    native: { player(method, ...args) {
      if (method === 'status') return { filterReply: reply }
      if (method === 'setAudioFilters') {
        writes.push(args[0])
        return ++request
      }
      if (method === 'set' && args[0] === 'af') writes.push(args[1])
    } },
    network: { options: { insecureTls: false, proxy: null } },
  })
  t.after(() => player.close())
  const spatial = { side: 1.5, dry: 0.4, taps: [{ milliseconds: 11, gain: -0.1 }] }
  const plugin = player.command({ method: 'pluginAudioEffects', value: JSON.stringify({ spatial }) })
  await Promise.resolve()
  const user = player.command({ method: 'equalizerEnabled', value: true })
  try {
    await Promise.resolve()
    assert.equal(writes.length, 1)
  } finally {
    reply = 1
    await Promise.all([plugin, user])
  }
  assert.match(writes.at(-1), /equalizer=.*adelay=528S/)
})
