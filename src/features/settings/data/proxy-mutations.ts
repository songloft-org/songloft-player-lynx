import { useMutation, useQueryClient } from '@tanstack/react-query'

import { appConfig } from '../../../core/config/app-config.js'
import { useAppSessionStore } from '../../../store/app-session.js'
import { pluginQueryKeys } from '../../jsplugin/data/jsplugin-query.js'
import { getSettingsApi } from '../api/index.js'
import type { ProxySettings } from '../domain/proxy-model.js'
import { proxyQueryKeys } from './proxy-query.js'

/**
 * TanStack Query mutation for saving the proxy settings form.
 */
export function useSaveProxySettingsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: ProxySettings) => {
      const session = useAppSessionStore.getState()
      const server = `${appConfig.resolvedBaseUrl}${appConfig.basePath}`
      return getSettingsApi().updateProxySettings(settings, {
        assertCurrent: () => {
          if (useAppSessionStore.getState() !== session ||
              `${appConfig.resolvedBaseUrl}${appConfig.basePath}` !== server) {
            throw new Error('session_changed')
          }
        },
      })
    },
    onSuccess: async () => {
      const queryKey = pluginQueryKeys.githubProxy()
      await queryClient.cancelQueries({ queryKey })
      void queryClient.invalidateQueries({ queryKey })
      void queryClient.invalidateQueries({ queryKey: proxyQueryKeys.all() })
    },
  })
}
