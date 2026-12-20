import { beforeEach, expect, test, vi } from 'vitest'
import { savePluginFileFromUrl } from '../domain/plugin-file-download.js'

const mocks = vi.hoisted(() => ({
  token: vi.fn(),
  download: vi.fn(),
  save: vi.fn(),
}))

vi.mock('../../../core/config/app-config.js', () => ({
  apiPrefix: '/api/v1',
  appConfig: { resolvedBaseUrl: 'https://songloft.example', basePath: '/music' },
}))
vi.mock('../../../core/network/api-client.js', () => ({
  getSharedTokenStore: () => ({ getAccessToken: mocks.token }),
}))
vi.mock('../../../native/native-platform.js', () => ({
  downloadPluginFile: mocks.download,
  savePluginFile: mocks.save,
}))
vi.mock('../../../store/app-session.js', () => ({ captureAuthSession: () => () => {} }))

beforeEach(() => {
  vi.resetAllMocks()
  mocks.token.mockResolvedValue('fixture')
  mocks.download.mockResolvedValue('AP+AKg==')
  mocks.save.mockResolvedValue(true)
})

test.each([
  ['./api/cover', 'https://songloft.example/music/api/v1/jsplugin/example/api/cover', 'Bearer fixture'],
  ['/api/v1/songs/1/cover', 'https://songloft.example/music/api/v1/songs/1/cover', 'Bearer fixture'],
  ['https://songloft.example/music/api/v1/cover?%61ccess_token=signed', 'https://songloft.example/music/api/v1/cover?%61ccess_token=signed', ''],
  ['https://images.example/cover', 'https://images.example/cover', ''],
  ['https://songloft.example/music/api/v1/../cover', 'https://songloft.example/music/api/v1/../cover', ''],
])('scopes authentication when saving %s', async (input, address, authorization) => {
  expect(await savePluginFileFromUrl('example', input, 'cover.png', () => true)).toBe(true)
  expect(mocks.download).toHaveBeenCalledWith(address, authorization)
  expect(mocks.save).toHaveBeenCalledWith('AP+AKg==', 'cover.png')
})

test('rejects unsafe targets and drops downloads from an inactive page before opening the dialog', async () => {
  for (const url of ['file:///cover.png', '//other/cover', '../cover', 'https://u:p@other/cover']) {
    await expect(savePluginFileFromUrl('example', url, 'cover.png', () => true)).rejects.toThrow('invalid download URL')
  }
  expect(mocks.download).not.toHaveBeenCalled()
  let active = true
  mocks.download.mockImplementationOnce(async () => {
    active = false
    return 'AP+AKg=='
  })
  await expect(savePluginFileFromUrl('example', './api/cover', 'cover.png', () => active))
    .rejects.toThrow('plugin page is no longer active')
  expect(mocks.save).not.toHaveBeenCalled()
  mocks.save.mockResolvedValueOnce(false)
  expect(await savePluginFileFromUrl('example', './api/cover', 'cover.png', () => true)).toBe(false)
})
