import { afterEach, expect, test, vi } from 'vitest'

import { HttpClient, type Transport } from '../../../core/network/http-client.js'
import { JSPluginApi } from '../api/jsplugin-api.js'

afterEach(() => vi.unstubAllGlobals())

function navigationApi(contentType: string) {
  const transport = vi.fn<Transport>(async (request) => {
    if (request.method === 'HEAD' && (globalThis as { SystemInfo?: { platform?: string } }).SystemInfo?.platform === 'Android') {
      throw new Error('method HEAD must not have a request body.')
    }
    return {
      status: request.headers.Range && !contentType.includes('text/html') ? 206 : 200,
      headers: { 'Content-Type': contentType },
      body: '',
    }
  })
  const api = new JSPluginApi(new HttpClient({ getBaseUrl: () => 'https://songloft.test', transport }))
  return { api, transport }
}

test('Android can check a native MIoT entry using a single byte from its bundle', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  const { api, transport } = navigationApi('application/octet-stream')

  await expect(api.checkNavigationEntry('miot', 'main.lynx.bundle', {})).resolves.toBe(true)
  expect(transport).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    url: 'https://songloft.test/api/v1/jsplugin/miot/static/main.lynx.bundle',
    method: 'GET',
    headers: expect.objectContaining({ Range: 'bytes=0-0' }),
  }))
})

test('Android rejects the HTML fallback when the requested bundle is missing', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  const { api } = navigationApi('text/html; charset=utf-8')
  await expect(api.checkNavigationEntry('miot', 'main.lynx.bundle', {})).resolves.toBe(false)
})

test('Android opens an HTML entry through the same GET path used by its WebView', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'Android' })
  const { api, transport } = navigationApi('text/html; charset=utf-8')
  await expect(api.checkNavigationEntry('downloader', undefined, {})).resolves.toBe(true)
  expect(transport).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    url: 'https://songloft.test/api/v1/jsplugin/downloader/',
    method: 'GET',
  }))
})

test('iOS still checks the entry with HEAD', async () => {
  vi.stubGlobal('SystemInfo', { platform: 'iOS' })
  const { api, transport } = navigationApi('application/octet-stream')
  await expect(api.checkNavigationEntry('miot', 'main.lynx.bundle', {})).resolves.toBe(true)
  expect(transport.mock.calls[0]?.[0].method).toBe('HEAD')
})
