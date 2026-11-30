import { useTranslation } from 'react-i18next'
import { SortableRoot, SortableItem, SortableItemArea } from '@lynx-js/lynx-ui-sortable'

import type { JSPlugin } from '../../../models/jsplugin.js'
import { orderedNavigationKeys, pluginNavigationKey } from '../../../shared/nav/navigation-order.js'
import type { TabConfig } from '../data/tab-config.js'
import {
  maxVisibleNavTabs,
  navigationTabCount,
  reorderNavigation,
  type NavigationSettings,
} from '../data/navigation-settings.js'
import { SwitchRow } from '../../settings/widgets/SwitchRow.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { DragHandle } from '../../../shared/ui/DragHandle.js'
import { toast } from '../../../shared/ui/toast-store.js'
import './PluginNavigationSettings.css'

export function saveNavigation(settings: NavigationSettings, next: TabConfig): void {
  void settings
    .save(next)
    .catch((error) => toast.error(error instanceof Error ? error.message : String(error)))
}

function PluginNavigationToggle({
  plugin,
  settings,
  busy,
}: {
  plugin: JSPlugin
  settings: NavigationSettings
  busy: boolean
}) {
  const { t } = useTranslation()
  if (!plugin.entryPath) return null
  const { config } = settings
  const checked = config?.pluginTabs.some((tab) => tab.entryPath === plugin.entryPath) ?? false
  const atLimit = config
    ? navigationTabCount(config, settings.plugins) >= maxVisibleNavTabs(config)
    : false
  const disabled = !settings.ready || busy || !plugin.isActive || (!checked && atLimit)
  return (
    <SwitchRow
      title={plugin.displayName}
      subtitle={t(
        !plugin.isActive ? 'jsplugin.navigationDisabledHint' : 'jsplugin.showInNavigationHint',
      )}
      checked={checked}
      disabled={disabled}
      testId={`plugin-navigation-${plugin.id}`}
      onChange={(enabled) => {
        if (disabled || !config) return
        const pluginTabs = enabled
          ? [
              ...config.pluginTabs,
              {
                pluginId: plugin.id,
                entryPath: plugin.entryPath!,
                name: plugin.displayName,
                icon: plugin.icon,
              },
            ]
          : config.pluginTabs.filter((tab) => tab.entryPath !== plugin.entryPath)
        saveNavigation(settings, { ...config, pluginTabs })
      }}
    />
  )
}

export function NavigationReadState({ settings }: { settings: NavigationSettings }) {
  const { t } = useTranslation()
  if (!settings.error && !settings.loading) return null
  return (
    <view className='tab-config__section' data-testid='navigation-read-state'>
      <text className='tab-config__state-text'>
        {t(settings.error ? 'jsplugin.navigationLoadError' : 'common.loading')}
      </text>
      {settings.error ? (
        <view
          bindtap={settings.retry}
          data-testid='navigation-retry'
          accessibility-element={true}
          accessibility-traits='button'
          accessibility-label={t('common.retry')}
        >
          <text className='tab-config__limit-hint'>{t('common.retry')}</text>
        </view>
      ) : null}
    </view>
  )
}

export function NavigationOrder({
  settings,
  busy,
}: {
  settings: NavigationSettings
  busy: boolean
}) {
  const { t } = useTranslation()
  const { config, plugins } = settings
  const byKey = new Map(
    plugins.filter((plugin) => plugin.entryPath).map((plugin) => [pluginNavigationKey(plugin.entryPath!), plugin]),
  )
  const keys = config ? orderedNavigationKeys(config) : []
  const configured = new Set(keys)
  const sortable = keys.filter((key) => key === 'home' || key === 'library' || byKey.get(key)?.isActive)
  const disabled = !settings.ready || busy
  const atLimit = config && navigationTabCount(config, plugins) >= maxVisibleNavTabs(config)

  return (
    <view className='tab-config__section' data-testid='plugin-navigation-order'>
      <text className='tab-config__section-title'>{t('jsplugin.navigationOrder')}</text>
      <text className='tab-config__limit-hint'>{t('jsplugin.navigationStartHint')}</text>
      <NavigationReadState settings={settings} />
      {config ? (
        <SortableRoot<string>
          key={JSON.stringify(sortable)}
          data={sortable.map((key) => ({ getSortingKey: () => key, dataItem: key }))}
          enableSorting={!disabled}
          onSortEnd={(sorted) => {
            if (!disabled) saveNavigation(settings, reorderNavigation(config, sorted.map((item) => item.dataItem)))
          }}
        >
          {({ dataItem: key }) => {
            const plugin = byKey.get(key)
            const home = key === 'home'
            return (
              <SortableItem key={key} sortingKey={key} as='DraggableRoot' className='tab-config__order-row' disabled={disabled}>
                <view className='tab-config__order-control'>
                  {plugin ? <PluginNavigationToggle plugin={plugin} settings={settings} busy={busy} /> : (
                    <SwitchRow
                      title={t(home ? 'nav.home' : 'nav.library')}
                      icon={home ? 'home' : 'library'}
                      checked={home ? config.showHome : config.showLibrary}
                      disabled={disabled || (!home && !config.showLibrary && atLimit === true)}
                      testId={home ? 'tab-toggle-home' : 'tab-toggle-library'}
                      onChange={(visible) => {
                        saveNavigation(settings, home ? { ...config, showHome: visible } : { ...config, showLibrary: visible })
                      }}
                    />
                  )}
                </view>
                <SortableItemArea>
                  <DragHandle className='tab-config__order-handle' disabled={disabled} testId={`tab-order-handle-${plugin?.entryPath ?? key}`}>
                    <Icon name='menu' size={18} color={ICON_COLORS.content2} />
                  </DragHandle>
                </SortableItemArea>
              </SortableItem>
            )
          }}
        </SortableRoot>
      ) : null}
      {[...byKey].map(([key, plugin]) => !configured.has(key) || !plugin.isActive
        ? <PluginNavigationToggle key={key} plugin={plugin} settings={settings} busy={busy} />
        : null)}
    </view>
  )
}

export function NavigationSummary({ settings }: { settings: NavigationSettings }) {
  const { t } = useTranslation()
  const { config } = settings
  if (!config) return null
  const count = navigationTabCount(config, settings.plugins)
  const max = maxVisibleNavTabs(config)
  return (
    <view className='tab-config__section' data-testid='navigation-summary'>
      <text className='tab-config__count'>
        {`${count}/${max}`}
      </text>
      <text className='tab-config__limit-hint'>{t('jsplugin.tabFixedHint')}</text>
      <text className='tab-config__limit-hint'>{t('jsplugin.tabCollapseHint')}</text>
      {count >= max ? (
        <text className='tab-config__limit-hint'>
          {t('jsplugin.tabLimitReached', { max })}
        </text>
      ) : null}
    </view>
  )
}
