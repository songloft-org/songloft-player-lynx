import { createContext } from '@lynx-js/react'

/** Renderers report initial load failures to the shell that launched the tab. */
export const StartupPluginFailure = createContext<(entryPath: string) => void>(() => {})
