import { afterEach, expect, test, vi } from 'vitest'
import { usePlayerStore } from '../../player/store/index.js'
import { createPluginMedia } from '../domain/plugin-media.js'

afterEach(() => {
  usePlayerStore.getState().reset()
  vi.unstubAllGlobals()
})

test('media control is exclusive, ignores stale events and returns to host playback', async () => {
  const writes: string[] = []
  const updatePluginMedia = (json: string, done: (error: string | null) => void) => {
    writes.push(json)
    done(null)
  }
  const emitter = { addListener: vi.fn(), removeListener: vi.fn() }
  vi.stubGlobal('NativeModules', { SongloftPlatform: { updatePluginMedia } })
  vi.stubGlobal('lynx', {
    __globalProps: { pluginMediaSupported: false }, getJSModule: () => emitter,
  })
  expect(createPluginMedia(vi.fn())).toBeUndefined()
  vi.stubGlobal('lynx', { getJSModule: () => emitter })
  const push = vi.fn()
  const first = createPluginMedia(push)!
  const other = createPluginMedia(push)!
  const snapshot = { title: 'Demo', playing: true, duration: 10, position: 2.25 }
  await expect(first.update({ ...snapshot, duration: -1 })).rejects.toThrow()
  expect(writes).toHaveLength(0)
  await first.update(snapshot)
  const { session } = JSON.parse(writes[0])
  await expect(other.update(snapshot)).rejects.toThrow('busy')
  other.release()
  expect(writes).toHaveLength(1)
  const [event, receive] = emitter.addListener.mock.calls[0]
  expect(event).toBe('SongloftPlugin.mediaAction')
  receive({ session, action: 'seek', position: 1.75 })
  expect(push).toHaveBeenCalledWith({ action: 'seek', position: 1.75 })
  usePlayerStore.setState({ isPlaying: true })
  expect(writes[1]).toBe('')
  expect(emitter.removeListener).toHaveBeenCalledWith(event, receive)
  receive({ session, action: 'next' })
  expect(push).toHaveBeenCalledTimes(1)
  await expect(first.update(snapshot)).rejects.toThrow('busy')
})
