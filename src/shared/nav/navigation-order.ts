export const pluginNavigationKey = (entryPath: string) => `plugin:${entryPath}`

export function orderedNavigationKeys(config: {
  navigationOrder?: readonly string[]
  pluginTabs: readonly { entryPath: string }[]
}): string[] {
  const defaults = ['home', 'library', ...config.pluginTabs.map((tab) => pluginNavigationKey(tab.entryPath))]
  const known = new Set(defaults)
  return [...new Set([...(config.navigationOrder ?? []), ...defaults])].filter((key) => known.has(key))
}
