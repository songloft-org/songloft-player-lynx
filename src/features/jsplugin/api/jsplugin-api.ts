import { apiPrefix, appConfig } from '../../../core/config/app-config.js'
import { getCachedAccessToken } from '../../../core/network/token-cache.js'
import { ApiError, type HttpClient, type RequestOptions } from '../../../core/network/http-client.js'
import { getPlatformTarget } from '../../../native/platform-target.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { captureAuthSession } from '../../../store/app-session.js'
import { i18n } from '../../../i18n/index.js'

import {
  parseJSPlugin,
  parseJSPluginListResponse,
  parseRegistryRefreshResponse,
  parseJSPluginBatchUpdateResponse,
  parseJSPluginUpdateCheck,
  parseJSPluginUploadResponse,
  type JSPlugin,
  type JSPluginListResponse,
  type JSPluginBatchUpdateResponse,
  type JSPluginUpdateCheck,
  type JSPluginUploadResponse,
  type RegistryRefreshResponse,
} from '../../../models/jsplugin.js'

const INSTALL_TIMEOUT_MS = 4 * 60_000
const BATCH_UPDATE_TIMEOUT_MS = 30 * 60_000
const INSTALL_POLL_MS = 1000

export const registryInstallStageLabel = {
  queued: 'jsplugin.installQueued',
  downloading: 'jsplugin.installDownloading',
  installing: 'jsplugin.installInstalling',
  activating: 'jsplugin.installActivating',
} as const

export type RegistryInstallStage = keyof typeof registryInstallStageLabel
export type RegistryInstallResult = JSPluginUploadResponse & { activationError?: string }

function canRetryInstallRequest(error: unknown): boolean {
  if (error instanceof ApiError) return error.status <= 0 || [408, 502, 503, 504].includes(error.status)
  return !(error instanceof Error && error.name === 'AbortError')
}

/** A plugin registry source as stored in Settings → Plugin registries. */
export interface PluginRegistryConfig {
  url: string
  name?: string
  token?: string
  enabled?: boolean
}

export interface RegistryRefreshParams extends GithubProxyParams {
  /** Pin compatible reads to their initiating server during asynchronous authentication. */
  serverBaseUrl?: string
  assertCurrent?: RequestOptions['assertCurrent']
  registryUrl?: string
  allSources?: boolean
  page?: number
  pageSize?: number
  search?: string
  /** Only for a private single source; the "all" mode resolves tokens server-side. */
  token?: string
  force?: boolean
}

export interface InstallFromRegistryParams extends GithubProxyParams {
  downloadUrl: string
  sourceUrl?: string
  overwrite?: boolean
  token?: string
  onProgress?: (stage: RegistryInstallStage) => void
}

/**
 * The GitHub proxy prefix configured in Settings → Network Proxy. The update
 * endpoints accept it so downloads can bypass regions where raw.githubusercontent
 * is unreachable; empty string means "no proxy".
 */
export interface GithubProxyParams {
  githubProxy?: string
}

export class JSPluginApi {
  constructor(private readonly client: HttpClient) {}

  async getPlugins(options?: Pick<RequestOptions, 'assertCurrent'>): Promise<JSPluginListResponse> {
    const res = await this.client.get<unknown>(`${apiPrefix}/jsplugins`, options)
    return parseJSPluginListResponse(res.data)
  }

  async checkNavigationEntry(
    entryPath: string,
    bundle: string | undefined,
    options: Pick<RequestOptions, 'assertCurrent' | 'signal'>,
  ): Promise<boolean> {
    const path = `${apiPrefix}/jsplugin/${encodeURIComponent(entryPath)}/`
    // Installed Android hosts attach a body to HEAD, which OkHttp rejects.
    // GET also keeps this probe compatible with JavaScript-only app updates.
    const android = !isWebPlatform() && getPlatformTarget() === 'android'
    const response = await this.client.request(path + (bundle ? `static/${bundle}` : ''), {
      ...options,
      method: android ? 'GET' : 'HEAD',
      ...(android && bundle ? { headers: { Range: 'bytes=0-0' } } : {}),
      parseJson: false,
      receiveTimeoutMs: 2500,
    })
    const contentType = Object.entries(response.headers)
      .find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? ''
    // Static requests may return index.html when a bundle is missing.
    const isHtml = contentType.includes('text/html')
    return bundle ? contentType.length > 0 && !isHtml : isHtml
  }

  /**
   * `GET /jsplugin/{entryPath}/static/{path}` as **text**, for SVG icon markup.
   *
   * `parseJson: false` (same as `SettingsApi.exportLogs`) keeps the body raw. The
   * markup is fetched here rather than handed to `<svg src>` because the native SVG
   * element cannot fetch a URL unless the Android host registers a
   * `GenericResourceFetcher`, which this host does not — on device it logs
   * `getGenericResourceFetcher is null, svg fetch src failed!` and renders nothing.
   * `<svg content>` needs no host support and is the path the built-in icons use.
   *
   * Despite swagger declaring this endpoint auth-free, it answers 401 without a
   * token — so it goes through the authenticated client.
   */
  async getStaticText(
    entryPath: string,
    path: string,
    options?: Pick<RequestOptions, 'assertCurrent' | 'signal'>,
  ): Promise<string> {
    const res = await this.client.get<string>(
      `${apiPrefix}/jsplugin/${entryPath}/static/${path}`,
      { ...options, parseJson: false },
    )
    return typeof res.data === 'string' ? res.data : ''
  }

  async getPlugin(id: number): Promise<JSPlugin> {
    const res = await this.client.get<unknown>(`${apiPrefix}/jsplugins/${id}`)
    const data = res.data as Record<string, unknown> | undefined
    return parseJSPlugin(data?.plugin)
  }

  async enablePlugin(id: number): Promise<JSPlugin> {
    const res = await this.client.post<unknown>(`${apiPrefix}/jsplugins/${id}/enable`)
    const data = res.data as Record<string, unknown> | undefined
    return parseJSPlugin(data?.plugin)
  }

  async disablePlugin(id: number): Promise<JSPlugin> {
    const res = await this.client.post<unknown>(`${apiPrefix}/jsplugins/${id}/disable`)
    const data = res.data as Record<string, unknown> | undefined
    return parseJSPlugin(data?.plugin)
  }

  async deletePlugin(id: number, keepData = false): Promise<void> {
    const query: Record<string, string> = {}
    if (keepData) query.keep_data = 'true'
    await this.client.delete(`${apiPrefix}/jsplugins/${id}`, { query })
  }

  async checkUpdate(id: number, params: GithubProxyParams = {}): Promise<JSPluginUpdateCheck> {
    const query: Record<string, string> = {}
    if (params.githubProxy) query.github_proxy = params.githubProxy
    const res = await this.client.get<unknown>(`${apiPrefix}/jsplugins/${id}/check-update`, {
      query, receiveTimeoutMs: 45_000,
    })
    return parseJSPluginUpdateCheck(res.data)
  }

  async updatePlugin(
    id: number,
    params: GithubProxyParams & { force?: boolean } = {},
  ): Promise<void> {
    const body: Record<string, unknown> = {}
    if (params.githubProxy) body.github_proxy = params.githubProxy
    if (params.force) body.force = true
    await this.client.post(`${apiPrefix}/jsplugins/${id}/update`, body, {
      receiveTimeoutMs: INSTALL_TIMEOUT_MS,
    })
  }

  async updateAllPlugins(
    params: GithubProxyParams & { force?: boolean } = {},
  ): Promise<JSPluginBatchUpdateResponse> {
    const body: Record<string, unknown> = {}
    if (params.githubProxy) body.github_proxy = params.githubProxy
    if (params.force) body.force = true
    const res = await this.client.post<unknown>(`${apiPrefix}/jsplugins/update-all`, body, {
      receiveTimeoutMs: BATCH_UPDATE_TIMEOUT_MS,
    })
    return parseJSPluginBatchUpdateResponse(res.data)
  }

  /** `POST /jsplugins/storage/cleanup` — drop persisted data no installed plugin owns. */
  async cleanupOrphanStorage(): Promise<string> {
    const res = await this.client.post<unknown>(`${apiPrefix}/jsplugins/storage/cleanup`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return typeof data.message === 'string' ? data.message : ''
  }

  // ── Plugin manager settings (auto-update / keep-alive) ────────────────────

  async getPluginAutoUpdate(): Promise<boolean> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/plugin-auto-update`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return data.enabled === true
  }

  async setPluginAutoUpdate(enabled: boolean): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/plugin-auto-update`, { enabled })
  }

  async getPluginKeepAlive(): Promise<string[]> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/plugin-keep-alive`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return Array.isArray(data.plugins) ? data.plugins.map(String) : []
  }

  async setPluginKeepAlive(plugins: string[]): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/plugin-keep-alive`, { plugins })
  }

  /** `GET /settings/github-proxy` — the same value ProxySettingsPage edits. */
  async getGithubProxy(): Promise<string> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/github-proxy`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return typeof data.proxy === 'string' ? data.proxy : ''
  }

  async refreshRegistry(params: RegistryRefreshParams = {}): Promise<RegistryRefreshResponse> {
    const body: Record<string, unknown> = {
      page: params.page ?? 1,
      page_size: params.pageSize ?? 20,
    }
    if (params.allSources) body.all_sources = true
    else if (params.registryUrl) {
      body.registry_url = params.registryUrl
      // "All" mode ignores the token — each source uses the one stored with it.
      if (params.token) body.token = params.token
    }
    if (params.search) body.search = params.search
    if (params.force) body.force = true
    if (params.githubProxy) body.github_proxy = params.githubProxy
    const res = await this.client.post<unknown>(`${params.serverBaseUrl ?? ''}${apiPrefix}/jsplugins/registry/refresh`, body, {
      receiveTimeoutMs: 60_000,
      assertCurrent: params.assertCurrent,
    })
    return parseRegistryRefreshResponse(res.data)
  }

  async installFromRegistry(params: InstallFromRegistryParams): Promise<RegistryInstallResult> {
    const path = `${apiPrefix}/jsplugins/registry/install`
    const start = Date.now()
    const requestId = `plugin-${start.toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
    const captureSession = captureAuthSession()
    const server = appConfig.baseUrl
    const basePath = appConfig.basePath
    const assertCurrent = () => {
      captureSession()
      if (server !== appConfig.baseUrl || basePath !== appConfig.basePath) {
        const error = new Error('Installation server changed')
        error.name = 'AbortError'
        throw error
      }
    }
    const options = { assertCurrent }
    const body: Record<string, unknown> = { download_url: params.downloadUrl }
    if (params.sourceUrl) body.source_url = params.sourceUrl
    if (params.overwrite) body.overwrite = true
    if (params.githubProxy) body.github_proxy = params.githubProxy
    if (params.token) body.token = params.token
    const submit = () => this.client.post<{ job_id?: string }>(`${path}-async`, { ...body, request_id: requestId }, options)
    let accepted
    try {
      accepted = await submit()
    } catch (error) {
      assertCurrent()
      if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
        const response = await this.client.post<unknown>(path, body, { ...options, receiveTimeoutMs: INSTALL_TIMEOUT_MS })
        assertCurrent()
        return parseJSPluginUploadResponse(response.data)
      }
      if (!canRetryInstallRequest(error)) throw error
      await new Promise<void>(resolve => setTimeout(resolve, INSTALL_POLL_MS))
      try {
        accepted = await submit()
      } catch (retryError) {
        if (!canRetryInstallRequest(retryError)) throw retryError
        // Both submission responses may have been lost. The job ID is known.
      }
    }
    if (accepted && (accepted.status !== 202 || accepted.data?.job_id !== requestId)) {
      throw new ApiError(502, i18n.t('jsplugin.installInvalidResponse'))
    }

    let lastStage: RegistryInstallStage | undefined
    while (true) {
      let progress
      try {
        const response = await this.client.get<{
          state?: string
          status?: number
          message?: string
          body?: unknown
          activation_error?: string
        }>(`${path}/progress`, { ...options, query: { job_id: requestId } })
        progress = response.data
      } catch (error) {
        if (!canRetryInstallRequest(error)) throw error
      }
      assertCurrent()

      if (progress !== undefined) {
        const stage = progress?.state
        if (stage === 'done' || stage === 'failed' || stage === 'conflict') {
          if (stage !== 'conflict' && progress.body) {
            const result = parseJSPluginUploadResponse(progress.body)
            return progress.activation_error ? { ...result, activationError: progress.activation_error } : result
          }
          throw new ApiError(progress.status ?? 500, progress.message || i18n.t('jsplugin.installInvalidResponse'))
        }
        if (stage !== 'queued' && stage !== 'downloading' && stage !== 'installing' && stage !== 'activating') {
          throw new ApiError(502, i18n.t('jsplugin.installInvalidResponse'))
        }
        if (stage !== lastStage) {
          params.onProgress?.(stage)
          lastStage = stage
        }
      }
      if (Date.now() - start >= INSTALL_TIMEOUT_MS) {
        throw new ApiError(504, i18n.t('jsplugin.installProgressTimeout'))
      }
      await new Promise<void>(resolve => setTimeout(resolve, INSTALL_POLL_MS))
    }
  }

  /**
   * GET an arbitrary (possibly external) icon URL as **text**, for `<svg content>`.
   *
   * Store entries carry their own icon URLs — GitHub raw links in the common case,
   * which the native SVG element cannot fetch (no `GenericResourceFetcher` on this
   * host). Same trick as `getStaticText`, but for URLs that are not under our API
   * prefix.
   */
  async getRemoteText(url: string): Promise<string> {
    const origin = (address: string) => address.match(/^https?:\/\/[^/?#]+/i)?.[0].toLowerCase()
    const external = origin(url) !== undefined && origin(url) !== origin(appConfig.resolvedBaseUrl)
    const res = await this.client.get<string>(url, { parseJson: false, skipInterceptor: external })
    return typeof res.data === 'string' ? res.data : ''
  }

  /** `POST /jsplugins/upload` — upload a plugin ZIP file (multipart). */
  /**
   * Absolute upload URL, with the token in the query string.
   *
   * Both parts are load-bearing, and neither was there: this returned the bare
   * path `/api/v1/jsplugins/upload`, which the *native* uploader cannot resolve at
   * all (it is a raw multipart POST through OkHttp / URLSession, not our
   * `HttpClient`) and which the Web host resolved against the page origin — right
   * only in embedded mode. And since that POST bypasses `HttpClient`, no
   * interceptor attaches the bearer token, so the endpoint (`@Security
   * BearerAuth`) answered 401 every time. `access_token` is the documented query
   * fallback the auth middleware accepts, and the same trick `openLogs` uses.
   */
  getUploadUrl(): string {
    const token = getCachedAccessToken()
    const base = `${appConfig.resolvedBaseUrl}${apiPrefix}/jsplugins/upload`
    return token ? `${base}?access_token=${encodeURIComponent(token)}` : base
  }

  // ── Plugin registries (source management) ──────────────────────────────

  async getPluginRegistries(): Promise<PluginRegistryConfig[]> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/plugin-registries`)
    const data = (res.data ?? {}) as Record<string, unknown>
    const registries = Array.isArray(data.registries) ? data.registries : []
    return registries.map((r: unknown) => {
      const item = r as Record<string, unknown>
      return {
        url: String(item.url ?? ''),
        name: item.name as string | undefined,
        token: item.token as string | undefined,
        enabled: item.enabled !== false,
      }
    })
  }

  async updatePluginRegistries(registries: PluginRegistryConfig[]): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/plugin-registries`, {
      registries: registries.map((r) => ({
        url: r.url,
        name: r.name ?? '',
        token: r.token ?? '',
        enabled: r.enabled !== false,
      })),
    })
  }
}
