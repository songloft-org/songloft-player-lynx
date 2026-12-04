import { apiPrefix } from '../../../core/config/app-config.js'
import { ApiError, type HttpClient, type RequestOptions } from '../../../core/network/http-client.js'
import { coerceLogLevel, type LogLevel } from '../domain/log-level.js'
import type { ProxySettings } from '../domain/proxy-model.js'
import type { ReleaseChannel } from '../../../core/updater/release-resolver.js'
import { parseTabConfig, type TabConfig } from '../../jsplugin/data/tab-config.js'
import {
  parseUpgradeCheck,
  type UpgradeChannel,
  type UpgradeCheck,
} from '../domain/upgrade-model.js'

// The server can spend up to 12 seconds each on the configured mirror and GitHub.
const releaseCheckTimeoutMs = 26_000

/**
 * Settings backend API (Diagnostics slice only — batch 15). Mirrors the
 * Flutter `SettingsApi`'s log endpoints:
 * - `GET/PUT /api/v1/settings/log-level` — backend log verbosity.
 * - `GET /api/v1/logs/export` — sanitized backend log text.
 *
 * The Flutter version also zips these together with a native frontend log
 * file and hands the archive to the OS share sheet (`share_plus`). Lynx has no
 * native share module yet (same class of gap as native audio/storage), so this
 * port stops at fetching + displaying the backend log text — see PROGRESS for
 * the deferred zip/share/local-file-logger scope.
 */
export class SettingsApi {
  constructor(private readonly client: HttpClient) {}

  async getGithubDiscoveryToken({
    serverBaseUrl,
    assertCurrent,
  }: {
    serverBaseUrl?: string
    assertCurrent?: RequestOptions['assertCurrent']
  } = {}): Promise<string> {
    const res = await this.client.get<{ token: string }>(
      `${serverBaseUrl ?? ''}${apiPrefix}/settings/github-discovery-token`,
      { assertCurrent },
    )
    if (typeof res.data?.token !== 'string')
      throw new Error('Invalid GitHub token setting response')
    return res.data.token
  }

  async updateGithubDiscoveryToken(
    token: string,
    {
      serverBaseUrl,
      assertCurrent,
    }: {
      serverBaseUrl?: string
      assertCurrent?: RequestOptions['assertCurrent']
    } = {},
  ): Promise<string> {
    const res = await this.client.put<{ token: string }>(
      `${serverBaseUrl ?? ''}${apiPrefix}/settings/github-discovery-token`,
      { token: token.trim() },
      { assertCurrent },
    )
    if (typeof res.data?.token !== 'string')
      throw new Error('Invalid GitHub token setting response')
    return res.data.token
  }

  async getLogLevel(): Promise<LogLevel> {
    const res = await this.client.get<{ level?: string }>(`${apiPrefix}/settings/log-level`)
    return coerceLogLevel(res.data?.level)
  }

  async setLogLevel(level: LogLevel): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/log-level`, { level })
  }

  async getVersion(): Promise<string> {
    const res = await this.client.get<Record<string, unknown>>(`${apiPrefix}/version`)
    const data = res.data ?? {}
    return String(data.version ?? data.app_version ?? '')
  }

  async checkUpgrade(): Promise<UpgradeCheck> {
    const res = await this.client.get<unknown>(`${apiPrefix}/upgrade/check`, { receiveTimeoutMs: releaseCheckTimeoutMs })
    return parseUpgradeCheck(res.data)
  }

  async getWebUpdateManifest(channel: ReleaseChannel): Promise<unknown> {
    try {
      const res = await this.client.get<unknown>(`${apiPrefix}/upgrade/web-client?channel=${channel}`, {
        receiveTimeoutMs: releaseCheckTimeoutMs,
      })
      return res.data
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw new Error('release_unpublished')
      throw error
    }
  }

  async startUpgrade(channel: UpgradeChannel): Promise<void> {
    await this.client.post(`${apiPrefix}/upgrade/start`, {
      version_type: channel,
    })
  }

  async getUpgradeProgress(): Promise<Record<string, unknown>> {
    const res = await this.client.get<Record<string, unknown>>(`${apiPrefix}/upgrade/progress`)
    return res.data ?? {}
  }

  /** Raw (already backend-sanitized) log text; empty string if the body is empty. */
  async exportLogs(): Promise<string> {
    const res = await this.client.get<string>(`${apiPrefix}/logs/export`, {
      parseJson: false,
    })
    return typeof res.data === 'string' ? res.data : ''
  }

  async getTabConfig(options?: Pick<RequestOptions, 'assertCurrent'>): Promise<TabConfig> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/tab-config`, options)
    return parseTabConfig(res.data)
  }

  async updateTabConfig(
    config: TabConfig,
    {
      serverBaseUrl,
      assertCurrent,
    }: {
      serverBaseUrl?: string
      assertCurrent?: RequestOptions['assertCurrent']
    } = {},
  ): Promise<TabConfig> {
    const body = {
      show_home: config.showHome,
      show_library: config.showLibrary,
      ...(config.navigationOrder && { navigation_order: config.navigationOrder }),
      plugin_tabs: config.pluginTabs.map(t => ({
        plugin_id: t.pluginId,
        entry_path: t.entryPath,
        name: t.name,
        icon: t.icon ?? '',
      })),
    }
    // Pin the target before asynchronous token lookup can overlap a server switch.
    const res = await this.client.put<unknown>(
      `${serverBaseUrl ?? ''}${apiPrefix}/settings/tab-config`,
      body,
      { assertCurrent },
    )
    return parseTabConfig(res.data)
  }

  // ── Home plugin grid order (drag-drop) ────────────────────────────────

  /**
   * `GET /settings/plugin-order` — entry_paths in home-grid display order.
   *
   * Empty means "use the plugin list's natural order" (a fresh install).
   * Backend guarantees `order` is an array; the client parses defensively
   * anyway so a hand-edited config row can't crash the grid.
   */
  async getPluginOrder(): Promise<string[]> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/plugin-order`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return Array.isArray(data.order) ? data.order.map(String) : []
  }

  /**
   * `PUT /settings/plugin-order` — send the full ordered list. Backend prunes
   * orphans (uninstalled plugins) and returns the cleaned array. Disabled
   * plugins stay in place so their spot is preserved across enable/disable.
   */
  async updatePluginOrder(order: string[]): Promise<string[]> {
    const res = await this.client.put<unknown>(`${apiPrefix}/settings/plugin-order`, { order })
    const data = (res.data ?? {}) as Record<string, unknown>
    return Array.isArray(data.order) ? data.order.map(String) : []
  }

  // ── User preferences (cloud-synced) ────────────────────────────────────

  async getUserPreferences(options: { serverBaseUrl?: string; assertCurrent?: RequestOptions['assertCurrent'] } = {}): Promise<Record<string, unknown>> {
    const res = await this.client.get<unknown>(`${options.serverBaseUrl ?? ''}${apiPrefix}/settings/user-preferences`, { assertCurrent: options.assertCurrent })
    return (res.data ?? {}) as Record<string, unknown>
  }

  async updateUserPreferences(prefs: object, options: { serverBaseUrl?: string; assertCurrent?: RequestOptions['assertCurrent'] } = {}): Promise<void> {
    await this.client.put(`${options.serverBaseUrl ?? ''}${apiPrefix}/settings/user-preferences`, prefs, { assertCurrent: options.assertCurrent })
  }

  // ── Equalizer (cloud-synced) ───────────────────────────────────────────

  async getEqualizer(): Promise<Record<string, unknown>> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/equalizer`)
    return (res.data ?? {}) as Record<string, unknown>
  }

  async updateEqualizer(eq: Record<string, unknown>): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/equalizer`, eq)
  }

  // ── Volume normalize (cloud-synced; also read by miot plugin) ──────────

  async getVolumeNormalize(): Promise<boolean> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/volume-normalize`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return data.enabled === true
  }

  async updateVolumeNormalize(enabled: boolean): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/volume-normalize`, { enabled })
  }

  // ── Tag sync to file ────────────────────────────────────────────────────

  async getTagSyncToFile(): Promise<boolean> {
    const res = await this.client.get<unknown>(`${apiPrefix}/settings/tag-sync-to-file`)
    const data = (res.data ?? {}) as Record<string, unknown>
    return data.enabled === true
  }

  async updateTagSyncToFile(enabled: boolean): Promise<void> {
    await this.client.put(`${apiPrefix}/settings/tag-sync-to-file`, { enabled })
  }

  // ── Proxy settings (http / github / hls / private-network allowlist) ─────
  async getProxySettings(): Promise<ProxySettings> {
    const [http, github, hls, allow, pluginNetworkRestricted] = await Promise.all([
      this.client.get<{ proxy?: string }>(`${apiPrefix}/settings/http-proxy`),
      this.client.get<{ proxy?: string }>(`${apiPrefix}/settings/github-proxy`),
      this.client.get<{ enabled?: boolean }>(`${apiPrefix}/settings/hls-proxy`),
      this.client.get<{ allowlist?: string[] }>(`${apiPrefix}/settings/proxy-private-allowlist`),
      this.getPluginNetworkRestriction(),
    ])
    const allowlist = allow.data?.allowlist
    return {
      httpProxy: http.data?.proxy ?? '',
      githubProxy: github.data?.proxy ?? '',
      hlsEnabled: hls.data?.enabled ?? false,
      allowlist: Array.isArray(allowlist) ? allowlist : [],
      pluginNetworkRestricted,
    }
  }

  async getPluginNetworkRestriction(): Promise<boolean | undefined> {
    try {
      const res = await this.client.get<{ enabled: boolean }>(`${apiPrefix}/settings/plugin-network-restriction`)
      if (typeof res.data?.enabled !== 'boolean') throw new Error('Invalid plugin network restriction response')
      return res.data.enabled
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }

  async getGithubProxy(): Promise<string> {
    const res = await this.client.get<{ proxy?: string }>(`${apiPrefix}/settings/github-proxy`)
    return typeof res.data?.proxy === 'string' ? res.data.proxy : ''
  }

  async updateProxySettings(settings: ProxySettings, options?: Pick<RequestOptions, 'assertCurrent'>): Promise<void> {
    await Promise.all([
      this.client.put(`${apiPrefix}/settings/http-proxy`, {
        proxy: settings.httpProxy,
      }, options),
      this.client.put(`${apiPrefix}/settings/github-proxy`, {
        proxy: settings.githubProxy,
      }, options),
      this.client.put(`${apiPrefix}/settings/hls-proxy`, {
        enabled: settings.hlsEnabled,
      }, options),
      this.client.put(`${apiPrefix}/settings/proxy-private-allowlist`, {
        allowlist: settings.allowlist,
      }, options),
    ])
    // Apply the new allowlist before enabling the restriction.
    if (settings.pluginNetworkRestricted !== undefined) {
      await this.client.put(`${apiPrefix}/settings/plugin-network-restriction`, {
        enabled: settings.pluginNetworkRestricted,
      }, options)
    }
  }
}
