import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getSongloftStorage } from '../../../core/storage/index.js'
import {
  applyStartupTasks,
  getStartupTasks,
  hydrateStartupTasks,
  registerStartupTask,
  resetStartupTasksForTests,
  clearStartupTasks,
  setStartupTasksPlayerReader,
  unregisterStartupTask,
} from '../store/plugin-startup-tasks.js'
import { endPluginPlayback } from '../store/plugin-audio-effects.js'
import { useDlnaStore } from '../store/dlna-store.js'
import { useAppSessionStore } from '../../../store/app-session.js'

const h = vi.hoisted(() => ({
  isPlaying: false,
  hasSong: false,
  writes: [] as string[],
}))

const store = new Map<string, string>()
vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({
    prefs: {
      get: async (key: string) => store.get(key) ?? null,
      set: async (key: string, value: string) => { store.set(key, value) },
      remove: async (key: string) => { store.delete(key) },
      keys: async () => [...store.keys()],
    },
  }),
}))

const nativeAudio = {
  getPluginAudioEffects: (reply: (mask: number) => void) => reply(7),
  setPluginAudioEffects: (profile: string, reply: (ok: boolean) => void) => {
    h.writes.push(profile)
    reply(true)
  },
}

function flushWrites() {
  return new Promise<void>(resolve => setTimeout(resolve, 0))
}

beforeEach(() => {
  store.clear()
  h.isPlaying = false
  h.hasSong = false
  h.writes = []
  resetStartupTasksForTests()
  setStartupTasksPlayerReader(() => ({ isPlaying: h.isPlaying, currentSong: h.hasSong ? { id: 1 } : undefined }))
  vi.stubGlobal('NativeModules', { SongloftAudio: nativeAudio })
})

afterEach(() => {
  endPluginPlayback()
  vi.unstubAllGlobals()
})

test('register persists a task, survives re-hydration, and unregister removes it', async () => {
  registerStartupTask({
    owner: 'audio-fx',
    kind: 'audioEffects',
    effects: { reverb: { preset: 'hall' } },
    updatedAt: 1000,
  })
  expect(getStartupTasks()).toHaveLength(1)
  await flushWrites()
  expect(store.get('plugin_startup_tasks')).toContain('audio-fx')

  // Simulate a cold start: drop the in-memory cache, then read from storage.
  resetStartupTasksForTests()
  await hydrateStartupTasks()
  expect(getStartupTasks()).toMatchObject([{ owner: 'audio-fx', kind: 'audioEffects' }])

  unregisterStartupTask('audio-fx')
  await flushWrites()
  resetStartupTasksForTests()
  await hydrateStartupTasks()
  expect(getStartupTasks()).toEqual([])
})

test('a task is replayed only while local playback is active', async () => {
  registerStartupTask({
    owner: 'audio-fx',
    kind: 'audioEffects',
    effects: { reverb: { preset: 'hall' } },
    updatedAt: 1000,
  })

  h.isPlaying = false
  h.hasSong = false
  await applyStartupTasks()
  expect(h.writes).toHaveLength(0)

  h.isPlaying = true
  h.hasSong = true
  await applyStartupTasks()
  expect(h.writes.length).toBeGreaterThan(0)
  expect(JSON.parse(h.writes.at(-1)!).spatial).toBeTruthy()
})

test('replay skips casting and does not touch native effects', async () => {
  registerStartupTask({
    owner: 'audio-fx',
    kind: 'audioEffects',
    effects: { reverb: { preset: 'hall' } },
    updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true
  useDlnaStore.setState({ activeDevice: { id: 'tv', name: 'TV' } as never })
  try {
    await applyStartupTasks()
    expect(h.writes).toHaveLength(0)
  } finally {
    useDlnaStore.setState({ activeDevice: null })
  }
})

test('corrupt stored data is ignored instead of breaking replay', async () => {
  store.set('plugin_startup_tasks', '{not json')
  resetStartupTasksForTests()
  await hydrateStartupTasks()
  expect(getStartupTasks()).toEqual([])

  store.set('plugin_startup_tasks', JSON.stringify([
    { owner: 'x', kind: 'unknownKind', effects: {} },
    { owner: 'y', kind: 'audioEffects', effects: null },
    { owner: 'z', kind: 'audioEffects', effects: { reverb: { preset: 'room' } } },
  ]))
  resetStartupTasksForTests()
  await hydrateStartupTasks()
  expect(getStartupTasks().map(task => task.owner)).toEqual(['z'])
})

test('registering the same owner twice replaces the old task', async () => {
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'room' } }, updatedAt: 1,
  })
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 2,
  })
  await flushWrites()
  expect(getStartupTasks()).toHaveLength(1)
  expect(getStartupTasks()[0].effects).toEqual({ reverb: { preset: 'hall' } })
})

test('replayed task becomes the applied effect for its owner', async () => {
  const { hasPluginAudioEffects, getPluginAudioEffects, endPluginPlayback } =
    await import('../store/plugin-audio-effects.js')
  const effects = { reverb: { preset: 'hall' } }
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true
  await applyStartupTasks()

  const { playbackId, applied } = await getPluginAudioEffects('audio-fx', true)
  expect(playbackId).toBeTruthy()
  expect(applied).toMatchObject(effects)
  expect(hasPluginAudioEffects()).toBe(true)
  endPluginPlayback()
})

test('repeat replay does not duplicate native writes while a session is live', async () => {
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'room' } }, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true
  await applyStartupTasks()
  const first = h.writes.length
  await applyStartupTasks()
  await applyStartupTasks()
  // The second and third calls see a live session owned by audio-fx and skip.
  expect(h.writes.length).toBe(first)
})

test('unregister during the capability query cancels the pending native write', async () => {
  // Hold the capability callback so the replay sits inside its await, then
  // drop the task exactly there — as a switch-off / disable / uninstall would.
  let heldCapabilities: ((mask: number) => void) | undefined
  const heldAudio = {
    getPluginAudioEffects: (reply: (mask: number) => void) => { heldCapabilities = reply },
    setPluginAudioEffects: (profile: string, reply: (ok: boolean) => void) => {
      h.writes.push(profile)
      reply(true)
    },
  }
  vi.stubGlobal('NativeModules', { SongloftAudio: heldAudio })
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true

  const replay = applyStartupTasks()
  // Let the await reach the held capability query (hydrate -> borrow -> query).
  for (let i = 0; i < 20 && !heldCapabilities; i++) await flushWrites()
  expect(heldCapabilities).toBeTypeOf('function')
  unregisterStartupTask('audio-fx')
  // Release the capability query; replay resumes with the task now gone.
  heldCapabilities!(7)
  await replay
  expect(h.writes).toHaveLength(0)
})

test('unregister while the effect write is pending prevents the native write', async () => {
  // Let the first capability query through, then hold the second one — the
  // check inside setPluginAudioEffects right before the native write. Turning
  // the task off (or disabling/uninstalling its plugin) at that point must
  // win over the queued replay write.
  const pending: Array<(mask: number) => void> = []
  const heldAudio = {
    getPluginAudioEffects: (reply: (mask: number) => void) => { pending.push(reply) },
    setPluginAudioEffects: (profile: string, reply: (ok: boolean) => void) => {
      h.writes.push(profile)
      reply(true)
    },
  }
  vi.stubGlobal('NativeModules', { SongloftAudio: heldAudio })
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true

  const replay = applyStartupTasks()
  for (let i = 0; i < 20 && pending.length < 1; i++) await flushWrites()
  expect(pending).toHaveLength(1)
  pending[0](7)
  for (let i = 0; i < 20 && pending.length < 2; i++) await flushWrites()
  expect(pending).toHaveLength(2)
  unregisterStartupTask('audio-fx')
  pending[1](7)
  await replay
  expect(h.writes).toHaveLength(0)
})


test('concurrent cold-start and playing replays write the native effect only once', async () => {
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true
  await Promise.all([applyStartupTasks(), applyStartupTasks(), applyStartupTasks()])
  expect(h.writes).toHaveLength(1)
})

test('a task registered by another account or server is never replayed', async () => {
  const previous = useAppSessionStore.getState()
  try {
    useAppSessionStore.setState({ baseUrl: 'http://server-a', username: 'alice' })
    registerStartupTask({
      owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 1000,
    })
    useAppSessionStore.setState({ baseUrl: 'http://server-b', username: 'bob' })
    h.isPlaying = true
    h.hasSong = true
    await applyStartupTasks()
    expect(h.writes).toHaveLength(0)
    useAppSessionStore.setState({ baseUrl: 'http://server-a', username: 'alice' })
    await applyStartupTasks()
    expect(h.writes.length).toBeGreaterThan(0)
  } finally {
    useAppSessionStore.setState({ baseUrl: previous.baseUrl, username: previous.username })
  }
})

test('clearStartupTasks drops every task on sign-out or server switch', async () => {
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { reverb: { preset: 'hall' } }, updatedAt: 1000,
  })
  expect(getStartupTasks()).toHaveLength(1)
  clearStartupTasks()
  await flushWrites()
  expect(getStartupTasks()).toEqual([])
  expect(store.get('plugin_startup_tasks')).toBe('[]')
})

test('an unsupported stored preset is dropped instead of retrying on every play', async () => {
  registerStartupTask({
    owner: 'audio-fx', kind: 'audioEffects', effects: { bogus: { preset: 'x' } } as never, updatedAt: 1000,
  })
  h.isPlaying = true
  h.hasSong = true
  await applyStartupTasks()
  expect(h.writes).toHaveLength(0)
  expect(getStartupTasks()).toEqual([])
  await applyStartupTasks()
  await applyStartupTasks()
  expect(h.writes).toHaveLength(0)
  expect(getStartupTasks()).toEqual([])
})
