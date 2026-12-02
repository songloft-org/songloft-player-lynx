import { useEffect, useState } from '@lynx-js/react'
import { appConfig } from '../../../core/config/app-config.js'
import { getSongloftStorage } from '../../../core/storage/index.js'
import { getAppTheme, resolveTheme } from '../../../shared/theme/theme-model.js'

async function getAccessToken(): Promise<string> {
  try {
    const storage = getSongloftStorage()
    return (await storage.secure.get('access_token')) ?? ''
  } catch {
    return ''
  }
}

/**
 * Build the plugin page URL. `embed` hides the plugin's own toolbar — right for
 * a chromeless tab entry, wrong for a pushed page, where the plugin keeps its
 * own header under our topbar (both Flutter pages make exactly this
 * distinction: tab_page embeds, webview_page does not).
 */
function buildPluginUrl(entryPath: string, theme: string, token: string, embed: boolean, nativeHost = false): string {
  const base = `${appConfig.baseUrl}${appConfig.basePath}`
  const params = [embed ? 'embed' : '', `theme=${theme}`]
  if (token) params.push(`access_token=${encodeURIComponent(token)}`)
  if (nativeHost) params.push('songloft_host=lynx')
  return `${base}/api/v1/jsplugin/${entryPath}/?${params.filter(Boolean).join('&')}`
}

/** Resolve once per document. Live appearance changes travel over its bridge. */
export function usePluginUrl(entryPath: string, embed: boolean, nativeHost = false): string {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let mounted = true
    void getAccessToken().then(token => {
      if (mounted) setSrc(buildPluginUrl(entryPath, resolveTheme(getAppTheme()), token, embed, nativeHost))
    })
    return () => { mounted = false }
  }, [entryPath, embed, nativeHost])
  return src
}
