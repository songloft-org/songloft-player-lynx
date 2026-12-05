import { useParams, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { performRouteBack } from '../../../core/navigation/route-back-action.js'
import { openURL } from '../../../native/native-platform.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { usePluginsQuery } from '../data/jsplugin-query.js'
import { usePluginUrl } from '../data/plugin-url.js'
import { HtmlPluginFrame } from '../widgets/HtmlPluginFrame.js'
import { LynxPluginFrame } from '../widgets/LynxPluginFrame.js'
import { useRetainedPluginTabs } from '../widgets/RetainedPluginTabs.js'
import './PluginWebViewPage.css'

export function PluginWebViewPage() {
  const managed = useRetainedPluginTabs()
  const { entryPath = '' } = useParams({ strict: false }) as { entryPath?: string }
  const search = useSearch({ strict: false }) as { tab?: boolean }
  const isTabEntry = search.tab === true
  const { data } = usePluginsQuery()
  const plugin = data?.plugins.find(p => p.entryPath === entryPath)
  const topbar = isTabEntry ? null : (
    <PluginTopbar key={entryPath} entryPath={entryPath} title={plugin?.displayName || entryPath} />
  )
  if (managed) return topbar
  return (
    <view className='plugin-webview'>
      {topbar}
      {plugin?.renderEngine === 'lynx'
        ? <LynxPluginFrame
            entryPath={entryPath}
            isTabEntry={isTabEntry}
            webBundleRevision={plugin.zipHash || JSON.stringify([plugin.version, plugin.updatedAt])}
          />
        : <HtmlPluginFrame key={`${entryPath}:${isTabEntry}`} entryPath={entryPath} isTabEntry={isTabEntry} />}
    </view>
  )
}

function PluginTopbar({ entryPath, title }: { entryPath: string; title: string }) {
  const { t } = useTranslation()
  const browserUrl = usePluginUrl(entryPath, false)
  const openInBrowser = () => {
    if (browserUrl) openURL(browserUrl)
  }
  return (
    <view className='page-toolbar'>
      <view
        className='page-toolbar__button'
        bindtap={() => performRouteBack()}
        accessibility-element={true}
        accessibility-label={t('common.back')}
        data-testid='plugin-webview-back'
      >
        <Icon name='chevron-down' size={22} color={ICON_COLORS.content} />
      </view>
      <text className='page-toolbar__title' text-maxline='1' data-testid='plugin-webview-title'>{title}</text>
      <view
        className='page-toolbar__button'
        bindtap={openInBrowser}
        accessibility-element={true}
        accessibility-label={t('jsplugin.openInBrowser')}
        data-testid='plugin-webview-open'
      >
        <Icon name='open-external' size={20} color={ICON_COLORS.content} />
      </view>
    </view>
  )
}
