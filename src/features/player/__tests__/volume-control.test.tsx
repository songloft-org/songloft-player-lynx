import { act, fireEvent, render, waitFor } from '@lynx-js/react/testing-library'
import { beforeEach, expect, test, vi } from 'vitest'

const player = vi.hoisted(() => ({ volume: 10, setVolume: vi.fn(), toggleMute: vi.fn() }))
const slider = vi.hoisted(() => ({ change: (_ratio: number) => {} }))

vi.mock('react-i18next', async () => (await import('../../../__tests__/_render-mocks.js')).mockReactI18next())
vi.mock('../../../shared/ui/VerticalSlider.js', () => ({
  VerticalSlider: ({ onChange }: { onChange: (ratio: number) => void }) => {
    slider.change = onChange
    return <view />
  },
}))
vi.mock('../store/index.js', () => ({
  isMuted: (state: typeof player) => state.volume === 0,
  usePlayerStore: Object.assign((select: (state: typeof player) => unknown) => select(player), { getState: () => player }),
}))

const { VolumeControl } = await import('../widgets/VolumeControl.js')

beforeEach(() => {
  player.volume = 10
  player.setVolume.mockReset()
  player.setVolume.mockImplementation(async (value: number) => { player.volume = value })
  player.toggleMute.mockReset()
})

test('mute waits for the final drag value while an earlier volume write is pending', async () => {
  const firstWrite = Promise.withResolvers<void>()
  player.setVolume.mockImplementation(async (value: number) => {
    if (value === 25) await firstWrite.promise
    player.volume = value
  })
  const volumeAtMute = vi.fn()
  player.toggleMute.mockImplementation(async () => { volumeAtMute(player.volume) })
  const { getByTestId } = render(<VolumeControl />)

  await act(async () => { slider.change(0.25) })
  expect(player.setVolume).toHaveBeenCalledExactlyOnceWith(25)
  await act(async () => {
    slider.change(0.6)
    slider.change(0.8)
    fireEvent.tap(getByTestId('volume-mute'))
  })
  expect(player.toggleMute).not.toHaveBeenCalled()

  await act(async () => { firstWrite.resolve() })
  await waitFor(() => expect(volumeAtMute).toHaveBeenCalledExactlyOnceWith(80))
  expect(player.setVolume.mock.calls).toEqual([[25], [80]])
})

test('mouse wheel steps the volume by 5 and clamps at the ends', async () => {
  const { getByTestId } = render(<VolumeControl />)

  await act(async () => { fireEvent.wheel(getByTestId('volume-control'), { deltaY: -120, eventType: 'catchEvent' }) })
  await waitFor(() => expect(player.setVolume).toHaveBeenCalledWith(15))

  await act(async () => { fireEvent.wheel(getByTestId('volume-control'), { deltaY: 120, eventType: 'catchEvent' }) })
  await waitFor(() => expect(player.setVolume).toHaveBeenLastCalledWith(10))

  player.volume = 98
  await act(async () => { fireEvent.wheel(getByTestId('volume-control'), { deltaY: -120, eventType: 'catchEvent' }) })
  await waitFor(() => expect(player.setVolume).toHaveBeenLastCalledWith(100))
})
