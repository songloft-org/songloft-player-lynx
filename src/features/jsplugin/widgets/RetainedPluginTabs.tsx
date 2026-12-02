import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from '@lynx-js/react'
import { appConfig } from '../../../core/config/app-config.js'
import { desktopConfig } from '../../../desktop/client.js'
import { DesktopHtmlPluginFrame } from '../../../desktop/HtmlPluginFrame.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import type { ContentLocation } from '../../../shared/nav/shell-navigation.js'
import { usePluginsQuery } from '../data/jsplugin-query.js'
import { subscribePluginFrameRelease } from '../domain/plugin-frame-release.js'
import { HtmlPluginFrame } from './HtmlPluginFrame.js'
import { LynxPluginFrame } from './LynxPluginFrame.js'
import './RetainedPluginTabs.css'

const ManagedTabs = createContext(false)
/** Whether the shell owns the frame for the current route. */
export const useRetainedPluginTabs = () => useContext(ManagedTabs)

interface RetainedTabsProps {
  location: ContentLocation
  children: ReactNode
  pluginTabs: ReadonlyArray<{ entryPath: string }> | undefined
  playerOpen?: boolean
  onHtmlTabsChange?: (hasTabs: boolean) => void
}

export function RetainedPluginTabs(props: RetainedTabsProps) {
  if (isWebPlatform()) return props.children
  const server = JSON.stringify([appConfig.baseUrl, appConfig.resolvedBaseUrl, appConfig.basePath])
  return <NativePluginTabs key={server} {...props} />
}

function NativePluginTabs({ children, location, pluginTabs, playerOpen, onHtmlTabsChange }: RetainedTabsProps) {
  const { data, isPending } = usePluginsQuery()
  const match = /^\/plugin\/([^/]+)$/.exec(location.pathname)
  const entry = match ? decodeURIComponent(match[1]!) : ''
  const isTabEntry = location.search?.tab === true
  const desktop = desktopConfig()
  const eligible = (data?.plugins ?? []).flatMap((plugin) => {
    const path = plugin.entryPath
    if (!plugin.isActive || !path) return []
    const mobileHtml = !desktop && plugin.renderEngine !== 'lynx'
    if (playerOpen && !mobileHtml) return []
    if (mobileHtml && !pluginTabs?.some(tab => tab.entryPath === path)) return []
    const key = JSON.stringify([plugin.id, path, plugin.renderEngine, plugin.version, plugin.updatedAt])
    return [{ path, key, mobileHtml, plugin }]
  })
  const current = eligible.find(item => item.path === entry && (!item.mobileHtml || isTabEntry))
  const currentKey = current?.key
  const currentPath = current?.path
  const [visits, setVisits] = useState<Array<{ path: string; key: string; tab: boolean }>>([])
  const eligibleKeys = JSON.stringify(eligible.map(item => item.key))
  const hasHtmlTabs = eligible.some(item => item.mobileHtml && visits.some(visit => visit.key === item.key))
  useEffect(() => {
    onHtmlTabsChange?.(hasHtmlTabs)
    return () => onHtmlTabsChange?.(false)
  }, [hasHtmlTabs, onHtmlTabsChange])

  // Forget removed or replaced instances, including while their tab is hidden.
  useEffect(() => {
    setVisits(previous => {
      const next = previous.filter(visit => eligible.some(item => item.key === visit.key))
      return next.length === previous.length ? previous : next
    })
  }, [eligibleKeys])
  useEffect(() => subscribePluginFrameRelease(path => {
    setVisits(previous => path ? previous.filter(visit => visit.path !== path) : [])
  }), [])
  useEffect(() => {
    if (!currentKey || !currentPath) return
    setVisits(previous => {
      if (previous.some(visit => visit.key === currentKey && visit.tab === isTabEntry)) return previous
      return [...previous.filter(visit => visit.path !== currentPath),
        { path: currentPath, key: currentKey, tab: isTabEntry }]
    })
  }, [currentKey, currentPath, isTabEntry])

  // A configured tab may be opened from the restored navigation snapshot before
  // the plugin query resolves. Avoid briefly creating a second routed WebView.
  const pendingTab = isPending && isTabEntry && pluginTabs?.some(tab => tab.entryPath === entry)
  return (
    <ManagedTabs.Provider value={Boolean(current || pendingTab)}>
      {children}
      {visits.map(visit => {
        const item = eligible.find(candidate => candidate.key === visit.key)
        if (!item) return null
        const active = currentKey === item.key
        const frameProps = { entryPath: item.path, isTabEntry: visit.tab, active }
        return (
          <view
            key={item.key}
            className="plugin-tab-retained"
            style={{ display: active ? 'flex' : 'none' }}
            data-testid={`retained-plugin-${item.path}`}
          >
            {item.mobileHtml ? <HtmlPluginFrame {...frameProps} />
              : item.plugin.renderEngine === 'lynx' ? <LynxPluginFrame {...frameProps} />
              : <DesktopHtmlPluginFrame {...frameProps} />}
          </view>
        )
      })}
    </ManagedTabs.Provider>
  )
}
