import { apiPrefix, appConfig } from '../../../core/config/app-config.js'
import { getSharedTokenStore } from '../../../core/network/api-client.js'
import { downloadPluginFile, savePluginFile } from '../../../native/native-platform.js'
import { captureAuthSession } from '../../../store/app-session.js'

let downloading = false

/** Relative download URLs are relative to the current plugin's root. */
export async function savePluginFileFromUrl(
  entryPath: string,
  url: string,
  filename: string,
  isActive: () => boolean,
): Promise<boolean> {
  if (downloading) throw new Error('a file download is already in progress')
  const assertSession = captureAuthSession()
  const assertCurrent = () => {
    assertSession()
    if (!isActive()) throw new Error('plugin page is no longer active')
  }
  assertCurrent()

  const apiRoot = `${appConfig.resolvedBaseUrl}${appConfig.basePath}${apiPrefix}/`
  const pluginRoot = `${apiRoot}jsplugin/${encodeURIComponent(entryPath)}/`
  const [path] = url.split(/[?#]/, 1)
  const absolute = /^https?:\/\/([^/?#]+)/i.exec(url)
  if (!path || /[\\\s\u0000-\u001f\u007f#]/.test(url) || url.startsWith('//') ||
      (absolute ? absolute[1].includes('@') : /^[^/]*:/.test(path))) {
    throw new Error('invalid download URL')
  }
  const crossesPath = path.split('/').some(segment => segment === '..') || /%(?:2e|2f|5c|25)/i.test(path)
  if (!absolute && crossesPath) throw new Error('invalid download URL')

  let address = url
  if (!absolute) {
    address = path.startsWith(`${apiPrefix}/`)
      ? `${apiRoot}${url.slice(apiPrefix.length + 1)}`
      : `${pluginRoot}${url.replace(/^\.\/|^\//, '')}`
  }
  // Decode only query keys so an explicitly signed URL keeps its own credentials.
  const queryIndex = url.indexOf('?')
  const signed = queryIndex >= 0 && new URLSearchParams(url.slice(queryIndex + 1)).has('access_token')

  downloading = true
  try {
    const token = !crossesPath && address.startsWith(apiRoot) && !signed
      ? await getSharedTokenStore().getAccessToken(assertCurrent) : null
    assertCurrent()
    const base64 = await downloadPluginFile(address, token ? `Bearer ${token}` : '')
    assertCurrent()
    return await savePluginFile(base64, filename)
  } finally {
    downloading = false
  }
}
