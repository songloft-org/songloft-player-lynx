import { beforeEach, describe, expect, test, vi } from 'vitest'

const store = vi.hoisted(() => ({
  value: null as string | null,
  get: vi.fn<() => Promise<string | null>>(),
  set: vi.fn<(key: string, value: string) => Promise<void>>(),
}))
vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({
    prefs: {
      get: store.get,
      set: store.set,
      remove: vi.fn(),
      keys: vi.fn(async () => []),
    },
  }),
}))

let prefs: typeof import('../data/pinned-player-plugin.js')

describe('pinned player plugin preference', () => {
  beforeEach(async () => {
    vi.resetModules()
    store.value = null
    store.get.mockReset().mockImplementation(async () => store.value)
    store.set.mockReset().mockImplementation(async (_key, value) => { store.value = value || null })
    prefs = await import('../data/pinned-player-plugin.js')
  })

  test('set then read keeps and persists the entry path', async () => {
    prefs.setPinnedPlayerPlugin('audio-fx')
    expect(prefs.getPinnedPlayerPlugin()).toBe('audio-fx')
    await vi.waitFor(() => expect(store.value).toBe('audio-fx'))
  })

  test('unpinning clears the entry path', async () => {
    prefs.setPinnedPlayerPlugin('audio-fx')
    prefs.setPinnedPlayerPlugin(undefined)
    expect(prefs.getPinnedPlayerPlugin()).toBeUndefined()
    await vi.waitFor(() => expect(store.set).toHaveBeenLastCalledWith('pinned_player_plugin', ''))
  })

  test('a delayed first write cannot overwrite the latest pin', async () => {
    let finishFirstWrite!: () => void
    store.set.mockImplementationOnce(async (_key, value) => {
      await new Promise<void>(resolve => { finishFirstWrite = resolve })
      store.value = value
    })
    prefs.setPinnedPlayerPlugin('audio-fx')
    prefs.setPinnedPlayerPlugin('my-eq')
    expect(prefs.getPinnedPlayerPlugin()).toBe('my-eq')
    await Promise.resolve()
    expect(store.set).toHaveBeenCalledTimes(1)
    finishFirstWrite()
    await vi.waitFor(() => expect(store.value).toBe('my-eq'))
  })

  test.each(['my-eq', undefined])('an older storage read preserves the new pin %s', async entryPath => {
    let finishRead!: (value: string) => void
    store.get.mockImplementationOnce(() => new Promise(resolve => { finishRead = resolve }))
    expect(prefs.getPinnedPlayerPlugin()).toBeUndefined()
    prefs.setPinnedPlayerPlugin(entryPath)
    finishRead('old-plugin')
    await Promise.resolve()
    expect(prefs.getPinnedPlayerPlugin()).toBe(entryPath)
  })
})
