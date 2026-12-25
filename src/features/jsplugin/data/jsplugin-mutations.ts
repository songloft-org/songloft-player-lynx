import { useMutation, useQueryClient } from '@tanstack/react-query'

import { getJSPluginApi, type GithubProxyParams, type InstallFromRegistryParams } from '../api/index.js'
import type { JSPluginListResponse } from '../../../models/jsplugin.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { endPluginPlayback } from '../../player/store/plugin-audio-effects.js'
import { unregisterStartupTask } from '../../player/store/plugin-startup-tasks.js'
import { endPluginNotificationLyric } from '../../player/store/plugin-notification-lyric.js'
import { pluginQueryKeys } from './jsplugin-query.js'

/*
 * Toggling, deleting, or installing a plugin can change which plugin tabs the
 * nav bar may show (a tab renders only while its plugin is installed AND
 * enabled — see `filterActivePluginTabs`), so every one of these mutations
 * invalidates the shell-nav query alongside the plugin list. Without it the
 * bar kept a disabled plugin's tab and icon until its 60s staleTime lapsed
 * or a restart.
 */
const tabConfigKeys = ['settings', 'tab-config'] as const
/*
 * Same story as tab-config for the home plugin grid: install/uninstall changes
 * which entry_paths are valid, so the cached order must refetch — the backend
 *'s `handleDelete` prunes the entry, and a fresh GET picks up the change.
 */
const pluginOrderKeys = ['settings', 'plugin-order'] as const

export function useTogglePluginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, enable }: { id: number; enable: boolean }) =>
      enable ? getJSPluginApi().enablePlugin(id) : getJSPluginApi().disablePlugin(id),
    onMutate: async ({ id, enable }) => {
      const key = pluginQueryKeys.list()
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<JSPluginListResponse>(key)?.plugins.find(plugin => plugin.id === id)
      if (!previous) return
      const updated = queryClient.setQueryData<JSPluginListResponse>(key, data => data && ({
        ...data,
        plugins: data.plugins.map(plugin => plugin.id === id
          ? { ...plugin, status: enable ? 'active' : 'inactive', isActive: enable, isError: false }
          : plugin),
      }))
      return { previous, optimistic: updated?.plugins.find(plugin => plugin.id === id) }
    },
    onError: (_error, _vars, context) => {
      if (context?.optimistic) {
        queryClient.setQueryData<JSPluginListResponse>(pluginQueryKeys.list(), data => data && ({
          ...data,
          plugins: data.plugins.map(plugin => plugin === context.optimistic ? context.previous : plugin),
        }))
      }
      toast.error(_error instanceof Error ? _error.message : String(_error))
    },
    onSuccess: (plugin, { enable }) => {
      if (!enable) {
        endPluginPlayback(plugin.entryPath)
        if (plugin.entryPath) unregisterStartupTask(plugin.entryPath)
        void endPluginNotificationLyric(plugin.entryPath)
      }
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.list() })
      void queryClient.invalidateQueries({ queryKey: tabConfigKeys })
      toast.success(enable ? '插件已启用' : '插件已停用')
    },
  })
}

export function useDeletePluginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, keepData }: { id: number; keepData?: boolean }) =>
      getJSPluginApi().deletePlugin(id, keepData === true),
    onSuccess: (_, { id }) => {
      const plugins = queryClient.getQueryData<JSPluginListResponse>(pluginQueryKeys.list())
      const removed = plugins?.plugins.find((plugin) => plugin.id === id)
      if (removed) {
        endPluginPlayback(removed.entryPath)
        if (removed.entryPath) unregisterStartupTask(removed.entryPath)
        void endPluginNotificationLyric(removed.entryPath)
      }
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.list() })
      void queryClient.invalidateQueries({ queryKey: tabConfigKeys })
      void queryClient.invalidateQueries({ queryKey: pluginOrderKeys })
    },
  })
}

export function useUpdateAllPluginsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: GithubProxyParams & { force?: boolean } = {}) =>
      getJSPluginApi().updateAllPlugins(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.list() })
      void queryClient.invalidateQueries({ queryKey: tabConfigKeys })
    },
  })
}

export function useUpdatePluginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...params }: { id: number } & GithubProxyParams & { force?: boolean }) =>
      getJSPluginApi().updatePlugin(id, params),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.list() })
      void queryClient.invalidateQueries({ queryKey: tabConfigKeys })
    },
  })
}

export function useSetPluginKeepAliveMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (plugins: string[]) => getJSPluginApi().setPluginKeepAlive(plugins),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.keepAlive() })
    },
  })
}

export function useSetPluginAutoUpdateMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => getJSPluginApi().setPluginAutoUpdate(enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.autoUpdate() })
    },
  })
}

export function useInstallFromRegistryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: InstallFromRegistryParams) =>
      getJSPluginApi().installFromRegistry(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pluginQueryKeys.list() })
      // Installing (or replacing) a plugin can bring a configured tab back.
      void queryClient.invalidateQueries({ queryKey: tabConfigKeys })
    },
  })
}
