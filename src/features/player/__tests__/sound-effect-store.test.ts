import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const storageMock = {
  prefs: {
    get: vi.fn(async (_key: string) => null as string | null),
    set: vi.fn(async (_key: string, _value: string) => {}),
  },
}
const writeMock = vi.fn(async (_profile: string) => true)
const eqSupported = { value: true }

vi.mock('../../../core/storage/index.js', () => ({ getSongloftStorage: () => storageMock }))
vi.mock('../../../native/platform-capabilities.js', () => ({
  getPlatformCapabilities: () => ({ equalizer: eqSupported.value }),
}))
vi.mock('../store/plugin-audio-effects.js', () => ({
  writeUserSoundEffectProfile: writeMock,
  setUserEffectRestorer: vi.fn(),
  setManualEqEditHandler: vi.fn(),
}))

const { useSoundEffectStore } = await import('../store/sound-effect-store.js')

beforeEach(() => {
  eqSupported.value = true
  useSoundEffectStore.setState({ effect: 'original', applying: false })
  vi.clearAllMocks()
})

afterEach(() => vi.clearAllMocks())

describe('sound effect selection', () => {
  test('selecting a preset writes its full profile and persists the name', () => {
    useSoundEffectStore.getState().select('d3')
    expect(useSoundEffectStore.getState().effect).toBe('d3')
    expect(writeMock).toHaveBeenCalledOnce()
    const profile = JSON.parse(writeMock.mock.calls[0][0])
    expect(profile.spatial.side).toBeGreaterThan(1)
    expect(profile.compression).toBeGreaterThan(0)
    expect(storageMock.prefs.set).toHaveBeenCalledWith('sound_effect', 'd3')
  })

  test('returning to original writes an empty profile to restore passthrough', () => {
    useSoundEffectStore.setState({ effect: 'd3' })
    useSoundEffectStore.getState().select('original')
    expect(writeMock).toHaveBeenCalledWith('')
    expect(useSoundEffectStore.getState().effect).toBe('original')
  })

  test('re-selecting the active preset is a no-op', () => {
    useSoundEffectStore.setState({ effect: 'd3' })
    useSoundEffectStore.getState().select('d3')
    expect(writeMock).not.toHaveBeenCalled()
  })

  test('ignores unknown preset names', () => {
    useSoundEffectStore.getState().select('nope' as never)
    expect(useSoundEffectStore.getState().effect).toBe('original')
    expect(writeMock).not.toHaveBeenCalled()
  })
})

describe('hydrate', () => {
  test('restores a stored preset and reapplies its profile', async () => {
    storageMock.prefs.get.mockResolvedValueOnce('vinyl')
    await useSoundEffectStore.getState().hydrate()
    expect(useSoundEffectStore.getState().effect).toBe('vinyl')
    const profile = JSON.parse(writeMock.mock.calls[0][0])
    expect(profile.vinyl).toBeGreaterThan(0)
  })

  test('unknown stored values fall back to original', async () => {
    storageMock.prefs.get.mockResolvedValueOnce('deleted-preset')
    await useSoundEffectStore.getState().hydrate()
    expect(useSoundEffectStore.getState().effect).toBe('original')
    expect(writeMock).toHaveBeenCalledWith('')
  })

  test('does nothing on unsupported platforms', async () => {
    eqSupported.value = false
    await useSoundEffectStore.getState().hydrate()
    expect(writeMock).not.toHaveBeenCalled()
  })
})
