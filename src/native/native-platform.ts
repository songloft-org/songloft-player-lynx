import { readNativeModules } from './native-modules.js'
import { desktopPlatformModule } from '../desktop/platform.js'
import { isWebEnvironment, webOpenURL, webPickAndUploadFile } from './web-platform.js'

interface SongloftPlatformNative {
  getCookies(origin: string, callback: (error: string | null, cookiesJson: string | null) => void): void
  setKeepScreenOn(enabled: boolean): void
  openURL(url: string): void
  openExternalURL?(url: string, callback: (error: string | null) => void): void
  savePluginFile?(base64: string, fileName: string, callback: (error: string | null, saved: boolean) => void): void
  requestPluginClipboard?(callback: (text: string | null) => void): void
  downloadPluginFile?(url: string, authorization: string, callback: (error: string | null, base64: string | null) => void): void
  showAirPlayPicker?(callback: (error: string | null) => void): void
  pickAndUploadFile(
    uploadUrl: string,
    fieldName: string,
    mimeType: string,
    callback: (error: string | null, responseBody: string | null) => void,
  ): void
  setInsecureTls(enabled: boolean): void
  setClipboard(text: string): void
  setClipboardWithResult(text: string, callback: (error: string | null) => void): void
  /** Append one already-formatted line to the client log file (fire-and-forget). */
  logWrite(line: string): void
  /** Read the current client log file; content is `null` when no file exists. */
  logRead(callback: (error: string | null, content: string | null) => void): void
  /** Hand a base64-encoded file to the OS share sheet. */
  shareFile(
    base64: string,
    fileName: string,
    mimeType: string,
    callback: (error: string | null) => void,
  ): void
  /**
   * Build the log archive on the native side and hand it to the OS share sheet.
   * `callback` receives (error, resultJson) where resultJson is
   * `{"hasBackend":bool,"hasFrontend":bool}`.
   */
  shareLogArchive(
    backendLogUrl: string,
    authHeader: string,
    fileName: string,
    callback: (error: string | null, resultJson: string | null) => void,
  ): void
}

/** Cookie store access belongs to the native browser, including HttpOnly cookies. */
export function getHostCookies(origin: string): Promise<Record<string, string>> {
  const mod = getModule()
  if (!mod || typeof mod.getCookies !== 'function') {
    return Promise.reject(new Error('getCookies is not available on this platform (requires a newer native client)'))
  }
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (error: string | null, json: string | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error !== null) { reject(new Error(error || 'getCookies failed')); return }
      try {
        if (typeof json !== 'string') throw new Error('invalid cookie response')
        const data: unknown = JSON.parse(json)
        if (!data || typeof data !== 'object' || Array.isArray(data)
          || Object.values(data).some(value => typeof value !== 'string')) throw new Error('invalid cookie response')
        resolve(data as Record<string, string>)
      } catch (error) { reject(error) }
    }
    const timer = setTimeout(() => finish('getCookies timeout', null), 10000)
    try { mod.getCookies(origin, finish) }
    catch (error) { finish(String(error), null) }
  })
}

function getModule(): SongloftPlatformNative | null {
  const desktop = desktopPlatformModule()
  if (desktop) return desktop as unknown as SongloftPlatformNative
  const mods = readNativeModules()
  if (!mods) return null
  const mod = mods.SongloftPlatform as Record<string, unknown> | undefined
  if (!mod) return null
  if (typeof mod.openURL !== 'function') return null
  return mod as unknown as SongloftPlatformNative
}

export function isNativePlatformAvailable(): boolean {
  return getModule() !== null || isWebEnvironment()
}

export function showAirPlayPicker(): Promise<void> {
  const mod = getModule()
  return new Promise((resolve, reject) => {
    if (typeof mod?.showAirPlayPicker !== 'function') {
      reject(new Error('airplay_picker_unavailable'))
      return
    }
    const timeout = setTimeout(() => reject(new Error('airplay_picker_unavailable')), 5_000)
    try {
      mod.showAirPlayPicker((error) => {
        clearTimeout(timeout)
        if (error === null) resolve()
        else reject(new Error(error || 'airplay_picker_unavailable'))
      })
    } catch (error) {
      clearTimeout(timeout)
      reject(error)
    }
  })
}

export function openURL(url: string): void {
  const mod = getModule()
  if (mod) {
    mod.openURL(url)
  } else if (isWebEnvironment()) {
    webOpenURL(url)
  }
}

export function canOpenExternalURL(): boolean {
  return typeof getModule()?.openExternalURL === 'function'
}

export function canSavePluginFile(): boolean {
  return typeof getModule()?.savePluginFile === 'function'
}

export function canReadPluginClipboard(): boolean {
  return typeof getModule()?.requestPluginClipboard === 'function'
}

export function readPluginClipboard(): Promise<string | null> {
  const mod = getModule()
  return new Promise(resolve => {
    if (!mod?.requestPluginClipboard) {
      resolve(null)
      return
    }
    mod.requestPluginClipboard(text => resolve(typeof text === 'string' && text.length ? text : null))
  })
}

export function canDownloadPluginFile(): boolean {
  return canSavePluginFile() && typeof getModule()?.downloadPluginFile === 'function'
}

export function downloadPluginFile(url: string, authorization: string): Promise<string> {
  const mod = getModule()
  const download = mod?.downloadPluginFile
  if (!mod || typeof download !== 'function') return Promise.reject(new Error('saving plugin files is unavailable'))
  return new Promise((resolve, reject) => {
    download.call(mod, url, authorization, (error, base64) => {
      if (error || typeof base64 !== 'string') reject(new Error(error || 'download failed'))
      else resolve(base64)
    })
  })
}

let savingPluginFile = false

export async function savePluginFile(base64: string, fileName: string): Promise<boolean> {
  const mod = getModule()
  const save = mod?.savePluginFile
  if (!mod || !save) throw new Error('saving plugin files is unavailable')
  if (savingPluginFile) throw new Error('a file save is already in progress')
  savingPluginFile = true
  try {
    return await new Promise<boolean>((resolve, reject) => {
      save.call(mod, base64, fileName, (error, saved) => {
        if (error) reject(new Error(error))
        else resolve(saved === true)
      })
    })
  } finally {
    savingPluginFile = false
  }
}

/** Open a plugin link and receive the result of handing it to the OS. */
export function openExternalURL(url: string): Promise<void> {
  const mod = getModule()
  const open = mod?.openExternalURL
  if (!mod || typeof open !== 'function') return Promise.reject(new Error('external URLs are unavailable'))
  return new Promise((resolve, reject) => {
    const finish = (error: string | null) => {
      clearTimeout(timer)
      if (error === null) resolve()
      else reject(new Error(error || 'could not open external URL'))
    }
    const timer = setTimeout(() => finish('external URL request timed out'), 5000)
    try { open.call(mod, url, finish) }
    catch (error) { finish(String(error)) }
  })
}

/**
 * Push the user's "allow insecure TLS" choice into the host transport.
 *
 * The interface declares `setInsecureTls` as **required** so `tsc` and the
 * native-module contract gate keep all three sides (TS / Kotlin / Swift) in
 * step — it was optional before, and the optional chain silently swallowed the
 * fact that iOS never implemented it at all.
 *
 * The runtime `typeof` check stays regardless: a JS bundle can be hot-updated
 * onto an older native shell, and calling a method that shell lacks would throw
 * on a path (login / server switch) where throwing is worse than not relaxing.
 *
 * No-op on Web — the browser owns certificate trust.
 */
export function applyInsecureTls(enabled: boolean): void {
  const mod = getModule()
  if (mod && typeof mod.setInsecureTls === 'function') {
    mod.setInsecureTls(enabled)
  }
}

export function pickAndUploadFile(uploadUrl: string, fieldName: string, mimeType: string): Promise<string> {
  const mod = getModule()
  if (mod) {
    return new Promise((resolve, reject) => {
      mod.pickAndUploadFile(uploadUrl, fieldName, mimeType, (error, responseBody) => {
        if (error) {
          reject(new Error(error))
        } else {
          resolve(responseBody ?? '')
        }
      })
    })
  }
  if (isWebEnvironment()) {
    return webPickAndUploadFile(uploadUrl, fieldName, mimeType)
  }
  return Promise.reject(new Error('SongloftPlatform native module not available'))
}

/** Resolve only after the host confirms writing. Old void-only shells cannot confirm success. */
export function copyToClipboard(text: string): Promise<void> {
  const mod = getModule()
  if (!mod || typeof mod.setClipboardWithResult !== 'function') {
    return Promise.reject(new Error('clipboard_unavailable'))
  }
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (error: string | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error !== null) reject(new Error(error || 'clipboard_failed'))
      else resolve()
    }
    const timer = setTimeout(() => finish('clipboard_timeout'), 15000)
    try { mod.setClipboardWithResult(text, finish) }
    catch { finish('clipboard_failed') }
  })
}

/**
 * Append one already-formatted line to the native client log file.
 *
 * Fire-and-forget by design: logging must never throw into the code path being
 * logged, and there is nothing useful a caller could do about a write failure.
 * The `typeof` guard is the hot-update bargain (same as `applyInsecureTls`):
 * a JS bundle can land on an older native shell that lacks the method.
 * Returns `false` when the native module (or the method) is unavailable, so
 * the caller can fall back to its in-memory buffer (Web does this always).
 */
export function appendClientLog(line: string): boolean {
  const mod = getModule()
  if (mod && typeof mod.logWrite === 'function') {
    mod.logWrite(line)
    return true
  }
  return false
}

/**
 * Read the native client log file content, or `null` when no log file exists
 * yet / the native module is unavailable. Never rejects: log export treats an
 * unreadable client log as "no frontend logs", same as the Flutter reference.
 */
export function readClientLogFile(): Promise<string | null> {
  const mod = getModule()
  if (!mod || typeof mod.logRead !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    mod.logRead((error, content) => {
      resolve(error ? null : content)
    })
  })
}

/**
 * Hand a base64-encoded file to the OS share sheet (Android `ACTION_SEND`
 * chooser / iOS `UIActivityViewController`). The native side decodes, stages
 * the file in a shareable location and presents the sheet; the promise
 * resolves once the sheet was presented (not when the user finishes sharing —
 * the OS gives no completion signal worth waiting for).
 */
export function shareFile(base64: string, fileName: string, mimeType: string): Promise<void> {
  const mod = getModule()
  if (!mod || typeof mod.shareFile !== 'function') {
    return Promise.reject(new Error('SongloftPlatform.shareFile not available'))
  }
  return new Promise((resolve, reject) => {
    mod.shareFile(base64, fileName, mimeType, (error) => {
      if (error) {
        reject(new Error(error))
      } else {
        resolve()
      }
    })
  })
}

/** Which sides the native host actually got into the archive. */
export interface LogArchiveResult {
  hasBackend: boolean
  hasFrontend: boolean
}

/**
 * Build the log archive **natively** and present the share sheet.
 *
 * The reason this exists next to `shareFile`: doing it in JS meant deflating up
 * to 30 MB (10 MiB backend + 20 MB client log) with `fflate` and base64-encoding
 * the result by hand, all on the JS thread of an engine with no JIT — and moving
 * the same bytes across the bridge twice (client log out, base64 in). That is
 * what made "export logs" take a long visible pause before the share sheet
 * appeared, while the Flutter build (AOT Dart + a file path handed to
 * `share_plus`) felt instant. Here JS passes only three short strings and the
 * host does the download, the file copy, the zip and the sheet.
 *
 * `backendLogUrl` empty means "skip the backend side". `authHeader` is sent
 * verbatim as `Authorization` (empty = no header). A backend fetch failure does
 * not fail the export — the host writes `backend-error.txt` into the archive
 * instead, same bargain as the JS path and the Flutter reference.
 *
 * Rejects when the method is unavailable (callers must gate on
 * `getPlatformCapabilities().fastLogExport`) or when there was nothing to
 * export / the share failed.
 */
export function shareLogArchive(
  backendLogUrl: string,
  authHeader: string,
  fileName: string,
): Promise<LogArchiveResult> {
  const mod = getModule()
  if (!mod || typeof mod.shareLogArchive !== 'function') {
    return Promise.reject(new Error('SongloftPlatform.shareLogArchive not available'))
  }
  return new Promise((resolve, reject) => {
    mod.shareLogArchive(backendLogUrl, authHeader, fileName, (error, resultJson) => {
      // `!= null` rather than a truthiness test: an **empty** error string is
      // still an error, and `if (error)` would read it as success and show the
      // success toast for a failed export. Three hosts hand-roll this argument
      // from a caught exception's message, and a blank message is exactly what a
      // caught exception can carry.
      if (error != null) {
        reject(new Error(error.length > 0 ? error : 'log_archive_failed'))
        return
      }
      // The archive is already shared at this point, so a missing or malformed
      // payload must not turn into a rejection. Report the conservative answer
      // instead: the success toast then claims less, never more.
      resolve(parseLogArchiveResult(resultJson))
    })
  })
}

function parseLogArchiveResult(resultJson: string | null): LogArchiveResult {
  if (!resultJson) return { hasBackend: false, hasFrontend: false }
  try {
    const parsed = JSON.parse(resultJson) as Record<string, unknown>
    return {
      hasBackend: parsed.hasBackend === true,
      hasFrontend: parsed.hasFrontend === true,
    }
  } catch {
    return { hasBackend: false, hasFrontend: false }
  }
}
