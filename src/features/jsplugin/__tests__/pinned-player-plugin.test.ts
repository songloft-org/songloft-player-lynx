import { beforeEach, describe, expect, test, vi } from 'vitest'

const store = vi.hoisted(() => ({ value: null as string | null }))
vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({
    prefs: {
      get: vi.fn(async () => store.value),
      set: vi.fn(async (_key: string, value: string) => { store.value = value || null }),
      remove: vi.fn(),
      keys: vi.fn(async () => []),
    },
  }),
}))

const {
  getPinnedPlayerPlugin,
  setPinnedPlayerPlugin,
} = await import('../data/pinned-player-plugin.js')

describe('pinned player plugin preference', () => {
  beforeEach(() => { store.value = null })

  test('set then read keeps the entry path', () => {
    setPinnedPlayerPlugin('audio-fx')
    expect(getPinnedPlayerPlugin()).toBe('audio-fx')
  })

  test('unpinning clears the entry path', () => {
    setPinnedPlayerPlugin('audio-fx')
    setPinnedPlayerPlugin(undefined)
    expect(getPinnedPlayerPlugin()).toBeUndefined()
  })

  test('a new pin replaces the previous one', () => {
    setPinnedPlayerPlugin('audio-fx')
    setPinnedPlayerPlugin('my-eq')
    expect(getPinnedPlayerPlugin()).toBe('my-eq')
  })
})
