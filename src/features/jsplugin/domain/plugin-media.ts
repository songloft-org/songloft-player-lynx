import { desktopCall, desktopConfig } from '../../../desktop/client.js'
import { readLynxGlobal, readNativeModules } from '../../../native/native-modules.js'
import { usePlayerStore } from '../../player/store/index.js'

interface Platform {
  updatePluginMedia?(json: string, callback: (error: string | null) => void): void
}

let owner: symbol | undefined
let serial = 0

export function createPluginMedia(push: (action: unknown) => void) {
  const runtime = readLynxGlobal()
  if (runtime?.__globalProps?.pluginMediaSupported === false) return undefined
  const modules = readNativeModules()
  const desktop = desktopConfig()
  const platform: Platform | undefined = desktop ? {
    updatePluginMedia(json, callback) {
      void desktopCall('player.command', { method: 'pluginMedia', value: json })
        .then(() => callback(null), () => callback('media session unavailable'))
    },
  } : (modules?.SongloftAudio as Platform | undefined)?.updatePluginMedia
    ? modules?.SongloftAudio as Platform : modules?.SongloftPlatform as Platform | undefined
  const event = desktop ? 'SongloftAudio.mediaAction' : 'SongloftPlugin.mediaAction'
  if (!platform?.updatePluginMedia) return undefined
  const emitter = runtime?.getJSModule?.('GlobalEventEmitter')
  if (!emitter?.addListener || !emitter.removeListener) return undefined
  const key = Symbol()
  let unsubscribe: (() => void) | undefined
  let session = 0
  const receive = (message: { session: number; action: string; position?: number }) => {
    if (owner === key && message.session === session) {
      push({ action: message.action, position: message.position })
    }
  }
  const send = (json: string) => new Promise<void>((resolve, reject) => {
    platform.updatePluginMedia!(json, error => error ? reject(new Error(error)) : resolve())
  })
  const clear = async () => {
    if (owner !== key) return
    owner = undefined
    unsubscribe?.()
    emitter.removeListener?.(event, receive)
    await send('')
  }
  const release = () => { void clear().catch(() => {}) }
  async function update(data: Record<string, unknown> | null) {
    if (!data) return clear()
    if ((owner && owner !== key) || usePlayerStore.getState().isPlaying)
      throw new Error('media session busy')
    const { title, playing, duration = 0, position = 0, artist, album } = data
    if (typeof title !== 'string' || !title.trim() || typeof playing !== 'boolean'
      || [artist, album].some(v => v !== undefined && typeof v !== 'string')
      || [duration, position].some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 2147483647))
      throw new Error('invalid media metadata')
    if (!owner) {
      session = ++serial
      owner = key
      emitter.addListener!(event, receive)
      unsubscribe = usePlayerStore.subscribe(state => { if (state.isPlaying) release() })
    }
    const coverUrl = typeof data.coverUrl === 'string' && /^https:\/\/[^/@\\\s]+(?:\/[^\\\s]*)?$/i.test(data.coverUrl)
      ? data.coverUrl : ''
    const current = session
    try {
      await send(JSON.stringify({
        session, title, playing, duration, artist, album, coverUrl,
        position: duration ? Math.min(Number(duration), Number(position)) : position,
      }))
    } catch (error) {
      if (current === session) release()
      throw error
    }
  }
  return { update, release }
}
