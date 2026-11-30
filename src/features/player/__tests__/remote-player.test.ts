import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createMemoryStorage, getSongloftStorage, setSongloftStorage } from '../../../core/storage/index.js'
import { setCachedAccessToken } from '../../../core/network/token-cache.js'
import { appConfig } from '../../../core/config/app-config.js'
import { duringAuthTransition, useAppSessionStore } from '../../../store/app-session.js'
import { useAuthStore } from '../../auth/store/index.js'
import { startRemotePlayer } from '../data/remote-player.js'
import { executeRemotePlaybackAction } from '../store/player-store.js'
import type { RequestOptions } from '../../../core/network/http-client.js'

const network = vi.hoisted(() => ({
  request: vi.fn(),
  release: vi.fn(),
}))
vi.mock('../../../core/network/api-client.js', async importOriginal => ({
  ...(await importOriginal<object>()),
  getSharedClient: () => ({ request: network.request }),
  createPublicClient: () => ({ request: network.release }),
}))
vi.mock('../store/player-store.js', async importOriginal => ({
  ...(await importOriginal<object>()),
  executeRemotePlaybackAction: vi.fn(async () => 'accepted'),
}))
vi.mock('../../../native/platform-target.js', () => ({ getPlatformTarget: () => 'android' }))

const first = 'http://server-a.test'
const second = 'http://server-b.test'
let stop: () => void
const nextTurn = () => new Promise<void>(resolve => setTimeout(resolve, 0))
async function until(predicate: () => boolean) {
  for (let i = 0; i < 100 && !predicate(); i++) await nextTurn()
  expect(predicate()).toBe(true)
}

beforeEach(async () => {
  vi.clearAllMocks()
  setSongloftStorage(createMemoryStorage())
  appConfig.reset()
  appConfig.baseUrl = first
  appConfig.resolvedBaseUrl = first
  useAppSessionStore.getState().setBaseUrl(first)
  useAuthStore.setState({ status: 'authenticated' })
  await getSongloftStorage().prefs.set('remote_player:' + first, 'on')
  setCachedAccessToken('session-a')
  network.release.mockResolvedValue({})
})

afterEach(() => {
  stop?.()
  setCachedAccessToken(null)
  useAuthStore.setState({ status: 'unknown' })
  appConfig.reset()
})

test('releases a delayed registration using only the credential sent to its server', async () => {
  let finishRegistration: (value: unknown) => void = () => {}
  let finishSwitch: () => void = () => {}
  let authorization = 'Bearer session-a'
  network.request.mockImplementation((path: string, options: RequestOptions) => {
    options.assertCurrent?.()
    options.onSendAuthorization?.(authorization)
    if (path.endsWith('/keys')) return Promise.resolve({ data: { key: 'stable', owner: 'owner-a' } })
    if (path.endsWith('/registration')) return new Promise(resolve => { finishRegistration = resolve })
    throw new Error('unexpected media request')
  })
  stop = startRemotePlayer()
  await until(() => network.request.mock.calls.some(([path]) => path.endsWith('/registration')))
  const switching = duringAuthTransition(async () => {
    authorization = 'Bearer session-b'
    setCachedAccessToken('session-b')
    await new Promise<void>(resolve => { finishSwitch = resolve })
    appConfig.baseUrl = second
    appConfig.resolvedBaseUrl = second
    useAppSessionStore.getState().setBaseUrl(second)
  })
  finishRegistration({ data: { lease: 'lease-a' } })
  await until(() => network.release.mock.calls.length === 1)
  expect(network.release).toHaveBeenCalledWith(first + '/api/v1/media-player-client/registration', {
    method: 'DELETE',
    body: { key: 'stable', lease: 'lease-a' },
    headers: { Authorization: 'Bearer session-a' },
  })
  finishSwitch()
  await switching
})

test('authorization failure for a delivered command prevents playback dispatch', async () => {
  let exchanges = 0
  network.request.mockImplementation(async (path: string, options: RequestOptions) => {
    options.assertCurrent?.()
    options.onSendAuthorization?.('Bearer session-a')
    if (path.endsWith('/keys')) return { data: { key: 'stable', owner: 'owner-a' } }
    if (path.endsWith('/registration')) return { data: { lease: 'lease-a' } }
    if (path.endsWith('/command-claim')) throw new Error('lease replaced')
    if (++exchanges === 1) return { data: { command: { id: 'stale', action: 'pause' } } }
    return new Promise(() => {})
  })
  const dispatched = vi.fn()
  vi.mocked(executeRemotePlaybackAction).mockImplementationOnce(async (_action, _volume, verify) => {
    try { await verify() } catch { return 'unavailable' }
    dispatched()
    return 'accepted'
  })
  stop = startRemotePlayer()
  await until(() => exchanges === 2)
  expect(dispatched).not.toHaveBeenCalled()
  expect(network.request.mock.calls.at(-1)?.[1].body.ack).toEqual({ id: 'stale', result: 'unavailable' })
})
