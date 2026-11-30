import { create } from 'zustand'

import { apiPrefix, appConfig } from '../../../core/config/app-config.js'
import { getSharedClient, createPublicClient } from '../../../core/network/api-client.js'
import { ApiError, type RequestOptions } from '../../../core/network/http-client.js'
import { getSongloftStorage } from '../../../core/storage/index.js'
import { desktopConfig } from '../../../desktop/client.js'
import { getPlatformTarget } from '../../../native/platform-target.js'
import { useAppSessionStore } from '../../../store/app-session.js'
import { useAuthStore } from '../../auth/store/index.js'
import { useDlnaStore } from '../store/dlna-store.js'
import { executeRemotePlaybackAction, usePlayerStore } from '../store/player-store.js'

const endpoint = apiPrefix + '/media-player-client'
type Status = 'off' | 'connecting' | 'online' | 'standby' | 'unavailable'
type Result = 'accepted' | 'conflict' | 'unavailable' | 'interaction_required'
type Command = { id: string; action: string; volume?: number }
type Preference = { mode: 'off' | 'on' | 'remove'; revision: number }

function decodePreference(raw: string | null): Preference {
  if (raw === 'on') return { mode: 'on', revision: 1 }
  if (raw === 'remove') return { mode: 'remove', revision: 2 }
  if (raw) {
    try {
      const value = JSON.parse(raw)
      if (['off', 'on', 'remove'].includes(value?.mode) &&
        Number.isSafeInteger(value.revision) && value.revision > 0) return value
    } catch { /* Invalid local preference. */ }
  }
  return { mode: 'off', revision: 0 }
}

export const remotePlayer = create<{ enabled: boolean; status: Status }>(() => ({
  enabled: false,
  status: 'off',
}))

function platform() {
  const desktop = desktopConfig()
  if (desktop) return desktop.os === 'darwin' ? 'macos' : 'windows'
  return getPlatformTarget()
}

function scope() {
  if (useAuthStore.getState().status !== 'authenticated' || useAppSessionStore.getState().pendingAuthTransitions > 0) return null
  const { baseUrl, basePath, bundleBackendBaseUrl } = appConfig
  const address = appConfig.resolvedBaseUrl + basePath
  const profile = baseUrl && baseUrl === bundleBackendBaseUrl ? 'bundle' : baseUrl + basePath
  return { address, pref: 'remote_player:' + profile }
}

async function preference(pref: string): Promise<Preference> {
  return decodePreference(await getSongloftStorage().prefs.get(pref))
}

function localState() {
  const player = usePlayerStore.getState()
  const casting = !!useDlnaStore.getState().activeDevice
  const song = casting ? undefined : player.currentSong
  const isPlaying = !!song && player.isPlaying
  const position = song && !song.isLive ? player.currentTime / 1000 : null
  const cover = song && (song.id > 0 && !song.sourceUrl
    ? '/api/v1/songs/' + song.id + '/cover'
    : (song.sourceCoverUrl ?? song.coverUrl))
  const capabilities = casting ? [] : ['set_volume']
  if (song) capabilities.push('play', 'pause', 'stop')
  if (song && player.playlist.length > 1) capabilities.push('next', 'previous')
  return {
    available: true,
    playback_state: song ? player.isBuffering ? 'buffering' : isPlaying ? 'playing' : 'paused' : 'idle',
    capabilities,
    media: song ? { title: song.title, artist: song.artist ?? '', album: song.album ?? '', cover_url: cover || null } : null,
    position,
    duration: song && !song.isLive && player.duration > 0 ? player.duration / 1000 : null,
    position_updated_at: position == null ? null : new Date().toISOString(),
    playback_rate: song ? player.speed : null,
    volume: casting ? null : player.volume / 100,
  }
}

function stateSignature(state: ReturnType<typeof localState>) {
  const { position, position_updated_at, ...semantic } = state
  return JSON.stringify(semantic)
}

function profileSecret(pref: string) {
  return pref + ':key'
}

interface Session {
  address: string
  pref: string
  cancelled: boolean
  takeover: boolean
  key?: string
  lease?: string
  authorization?: string
  revision?: number
  request?: AbortController
  wake?: () => void
}

let session: Session | null = null
let settingsWrite: Promise<void> = Promise.resolve()
let preferenceWrites: Promise<void> = Promise.resolve()

function current(s: Session) {
  const active = scope()
  return session === s && !s.cancelled && active?.address === s.address && active.pref === s.pref
}

function assertCurrent(s: Session) {
  if (!current(s)) throw new Error('Obsolete remote player session')
}

function sleep(s: Session, ms: number) {
  return new Promise<void>(resolve => {
    const timer = setTimeout(wake, ms)
    s.wake = wake
    function wake() {
      clearTimeout(timer)
      s.wake = undefined
      resolve()
    }
  })
}

function cancel(s: Session, release: boolean) {
  s.cancelled = true
  s.wake?.()
  s.request?.abort()
  if (release && s.key && s.lease && s.authorization) {
    // Captured endpoint and credential belong to the old server. The shared
    // client may already be using another profile when this release is sent.
    void createPublicClient({
      getBaseUrl: () => '',
      getBasePath: () => s.address.startsWith('http') ? '' : s.address,
    }).request((s.address.startsWith('http') ? s.address : '') + endpoint + '/registration', {
      method: 'DELETE', body: { key: s.key, lease: s.lease },
      headers: { Authorization: s.authorization },
    }).catch(() => {})
  }
}

async function run(s: Session) {
  const client = getSharedClient()
  const storage = getSongloftStorage()
  let owner: string | undefined
  let sequence = 0
  let ack: { id: string; result: Result } | undefined
  let retryMs = 1000
  function send<T>(path: string, options: RequestOptions) {
    assertCurrent(s)
    return client.request<T>((s.address.startsWith('http') ? s.address : '') + endpoint + path, {
      ...options, assertCurrent: () => assertCurrent(s),
      onSendAuthorization: header => { s.authorization = header },
    })
  }

  while (current(s)) {
    try {
      const setting = await preference(s.pref)
      assertCurrent(s)
      if (setting.mode !== 'on') {
        remotePlayer.setState({ enabled: false, status: 'off' })
        s.lease = undefined
        if (setting.mode === 'remove') {
          const key = await storage.secure.get(profileSecret(s.pref))
          if (key) await send('/registration', { method: 'DELETE', body: { key, revision: setting.revision } })
          assertCurrent(s)
          await writePreference(s.pref, value =>
            value.mode === 'remove' && value.revision === setting.revision ? { ...value, mode: 'off' } : value,
          )
        }
        // Web tabs share preferences. Check shared storage while idle so a
        // tab opened before enabling can later become the playback owner.
        if (platform() !== 'web') return
        await sleep(s, 2500)
        continue
      }
      if (s.revision !== setting.revision) s.lease = undefined
      if (!s.lease) {
        remotePlayer.setState({ enabled: true, status: 'connecting' })
        if (!owner) {
          const { data } = await send<{ key: string; owner: string }>('/keys', { method: 'POST' })
          const key = profileSecret(s.pref)
          if (storage.secure.getOrSet) {
            s.key = await storage.secure.getOrSet(key, data.key)
          } else {
            s.key = await storage.secure.get(key)
              ?? await storage.secure.set(key, data.key).then(() => data.key)
          }
          assertCurrent(s)
          owner = data.owner
        }
        if (!await enabledRevision(s, setting.revision)) continue
        const target = platform()
        const deviceName = 'Lynx ' + ({ ios: 'iOS', macos: 'macOS', android: 'Android', harmony: 'HarmonyOS', web: 'Web', windows: 'Windows', native: 'Desktop' }[target])
        const { data } = await send<{ lease: string }>('/registration', {
          method: 'PUT', body: { key: s.key, owner, name: deviceName, platform: target, takeover: s.takeover, revision: setting.revision },
        })
        s.lease = data.lease
        s.revision = setting.revision
        if (!current(s)) {
          if (s.cancelled) cancel(s, true)
          return
        }
        s.takeover = false
        ack = undefined
      }

      const controller = new AbortController()
      s.request = controller
      const { data } = await send<{ command: Command | null }>('/exchange', {
        method: 'POST', signal: controller.signal, receiveTimeoutMs: 22_000,
        body: { key: s.key, lease: s.lease, sequence: ++sequence, state: localState(), ack },
      }).catch(error => {
        if (controller.signal.aborted && current(s)) return { data: { command: null } } as const
        throw error
      })
      s.request = undefined
      assertCurrent(s)
      // Recheck the shared setting before applying a command received by a
      // Web tab other than the one on which the setting was turned off.
      if (!await enabledRevision(s, setting.revision)) continue
      assertCurrent(s)
      remotePlayer.setState({ enabled: true, status: 'online' })
      retryMs = 1000
      if (data.command) {
        const { id, action, volume } = data.command
        const lease = s.lease
        const authorize = async () => {
          if (!await enabledRevision(s, setting.revision)) throw new Error('Remote control disabled')
          const started = Date.now()
          const { data: permit } = await send<{ remaining_ms: number }>('/command-claim', {
            method: 'POST', receiveTimeoutMs: 8_000, body: { key: s.key, lease, id },
          })
          assertCurrent(s)
          if (Date.now() - started >= permit.remaining_ms) throw new Error('Remote command expired')
        }
        const result = await executeRemotePlaybackAction(action, volume, authorize)
        assertCurrent(s)
        ack = { id: data.command.id, result }
      }
    } catch (error) {
      s.request = undefined
      if (!current(s)) return
      if (error instanceof ApiError && error.status === 409) {
        s.lease = undefined
        remotePlayer.setState({ enabled: true, status: 'standby' })
      } else {
        remotePlayer.setState({ status: remotePlayer.getState().enabled ? 'unavailable' : 'off' })
      }
      await sleep(s, retryMs)
      retryMs = Math.min(retryMs * 2, 12000)
    }
  }
}

function reconcile(restart = false) {
  const active = scope()
  if (!restart && session && active?.address === session.address && active.pref === session.pref) return
  if (session) cancel(session, true)
  session = active ? { ...active, cancelled: false, takeover: false } : null
  remotePlayer.setState({ enabled: false, status: 'off' })
  if (session) void run(session)
}

async function enabledRevision(s: Session, revision: number) {
  const setting = await preference(s.pref)
  assertCurrent(s)
  return setting.mode === 'on' && setting.revision === revision
}

async function writePreference(pref: string, change: (previous: Preference) => Preference) {
  const prefs = getSongloftStorage().prefs
  const update = (raw: string | null) => JSON.stringify(change(decodePreference(raw)))
  if (prefs.update) await prefs.update(pref, update)
  else {
    const write = preferenceWrites.then(async () => prefs.set(pref, update(await prefs.get(pref))))
    preferenceWrites = write.catch(() => {})
    await write
  }
}

export function setRemotePlayerEnabled(enabled: boolean) {
  const active = scope()
  if (!active) return
  if (session) cancel(session, true)
  session = null
  remotePlayer.setState({ enabled, status: enabled ? 'connecting' : 'off' })
  settingsWrite = settingsWrite.catch(() => {}).then(async () => {
    await writePreference(active.pref, previous => ({ mode: enabled ? 'on' : 'remove', revision: previous.revision + 1 }))
    reconcile(true)
  }).catch(() => {
    remotePlayer.setState({ enabled, status: 'unavailable' })
  })
}

export function startRemotePlayer() {
  const unsubscribeAuth = useAuthStore.subscribe(reconcileSession)
  const unsubscribeSession = useAppSessionStore.subscribe(reconcileSession)
  let lastReport = localState()
  let signature = stateSignature(lastReport)
  const stateChanged = () => {
    const s = session
    const next = localState()
    const nextSignature = stateSignature(next)
    const elapsed = lastReport.position_updated_at && next.position_updated_at
      ? (Date.parse(next.position_updated_at) - Date.parse(lastReport.position_updated_at)) / 1000
      : 0
    const expected = (lastReport.position ?? 0) + (lastReport.playback_state === 'playing' ? elapsed * (lastReport.playback_rate ?? 1) : 0)
    const positionChanged = next.position != null && Math.abs(next.position - expected) > 1.5
    if (s && (nextSignature !== signature || positionChanged)) {
      if (!s.lease && next.playback_state === 'playing' && lastReport.playback_state !== 'playing') s.takeover = true
      s.request?.abort()
      s.wake?.()
      lastReport = next
      signature = nextSignature
    }
  }
  const unsubscribePlayer = usePlayerStore.subscribe(stateChanged)
  const unsubscribeDlna = useDlnaStore.subscribe(stateChanged)
  reconcile()
  return () => {
    unsubscribeAuth()
    unsubscribeSession()
    unsubscribePlayer()
    unsubscribeDlna()
    if (session) cancel(session, true)
    session = null
  }
}

function reconcileSession() {
  reconcile()
}
