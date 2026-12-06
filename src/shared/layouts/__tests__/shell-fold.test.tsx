import '../../../shims/router-env.js'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, fireEvent, getQueriesForElement, render, waitFor } from '@lynx-js/react/testing-library'

import type { PluginTabEntry } from '../../../features/jsplugin/data/tab-config.js'
import { getPlatformTarget } from '../../../native/platform-target.js'

/**
 * The shell's narrow-bar fold: with at most five destinations the bar shows
 * every tab; past that it keeps the first four plus a "More" slot that opens
 * the overflow sheet. `useBreakpoint` reports width 0 here (no layout events),
 * so the shell always renders the narrow branch in this env — exactly the
 * branch the fold lives on.
 */

// The tab-config query — mocked to a static shape the tests vary per case.
const shellTabs: { data?: { showHome?: boolean, showLibrary: boolean, pluginTabs: PluginTabEntry[], navigationOrder?: string[] } } = {}
let pathname = '/'
let search: { launch?: true } = {}
vi.mock('../../../native/platform-target.js', () => ({ getPlatformTarget: vi.fn(() => 'web') }))
const checkNavigationEntry = vi.fn(async () => true)
vi.mock('../../../features/jsplugin/api/index.js', () => ({
  getJSPluginApi: () => ({ checkNavigationEntry }),
}))
vi.mock('../../../features/jsplugin/index.js', () => ({
  useShellNavTabs: () => shellTabs,
  PluginTabIcon: ({ tab }: { tab: PluginTabEntry }) => tab.name,
}))

// No song loaded → no mini player; the player barrel pulls native leaves.
vi.mock('../../../features/player/widgets/MiniPlayer.js', () => ({
  MiniPlayer: () => null,
}))

// The shell reads the store for the `shell--with-mini` inset tier; the real
// store pulls native audio leaves, so serve the selector a song-less state.
vi.mock('../../../features/player/store/index.js', () => ({
  usePlayerStore: (selector: (s: { currentSong: null }) => unknown) =>
    selector({ currentSong: null }),
}))

vi.mock('react-i18next', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockReactI18next(),
)

vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => undefined,
  useMatches: ({ select }: { select: (matches: unknown[]) => unknown }) =>
    select([{ pathname, search }]),
  Navigate: (options: unknown) => {
    navigate(options)
    return null
  },
  Outlet: () => <view data-testid='shell-outlet' />,
  useNavigate: () => navigate,
}))

const navigate = vi.fn()

const { ShellLayout } = await import('../ShellLayout.js')
const { clearBackHandlersForTests, dispatchBack } = await import('../../nav/back-stack.js')

function tab(entryPath: string, name = entryPath): PluginTabEntry {
  return { pluginId: 1, entryPath, name }
}

function renderShell() {
  const result = render(<QueryClientProvider client={new QueryClient()}><ShellLayout /></QueryClientProvider>)
  return getQueriesForElement(result.container as unknown as HTMLElement)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getPlatformTarget).mockReturnValue('web')
  clearBackHandlersForTests()
  shellTabs.data = undefined
  pathname = '/'
  search = {}
  checkNavigationEntry.mockResolvedValue(true)
})

describe('the narrow bar without overflow', () => {
  test('Android changes the visible glyph tint without replacing the mounted SVGs', async () => {
    vi.mocked(getPlatformTarget).mockReturnValue('android')
    const client = new QueryClient()
    const shell = () => <QueryClientProvider client={client}><ShellLayout /></QueryClientProvider>
    const screen = render(shell())
    const glyphs = (tab: string) => [...screen.getByTestId(`nav-item-${tab}`).querySelectorAll('svg')]
    const tabs = ['home', 'library', 'settings']
    const mounted = tabs.map(glyphs)
    const content = (icons: Element[]) => icons.map(icon => icon.getAttribute('content'))
    const originalMarkup = mounted.map(content)

    for (const [path, selectedTab] of [
      ['/library', 'library'],
      ['/settings', 'settings'],
      ['/', 'home'],
    ] as const) {
      pathname = path
      await act(async () => { screen.rerender(shell()) })
      const current = tabs.map(glyphs)
      expect(current.map(content)).toEqual(originalMarkup)
      current.forEach((icons, tabIndex) => {
        expect(icons).toHaveLength(2)
        icons.forEach((icon, index) => expect(icon).toBe(mounted[tabIndex]?.[index]))
        const opacity = icons.map(icon => (icon.parentElement as HTMLElement).style.opacity)
        expect(opacity).toEqual(tabs[tabIndex] === selectedTab ? ['0', '1'] : ['1', '0'])
      })
    }
  })

  test('three tabs (config loading): the classic bar, no More slot', () => {
    const q = renderShell()
    expect(q.getByTestId('nav-item-home')).toBeTruthy()
    expect(q.getByTestId('nav-item-home').querySelectorAll('svg')).toHaveLength(1)
    expect(q.getByTestId('nav-item-library')).toBeTruthy()
    expect(q.getByTestId('nav-item-settings')).toBeTruthy()
    expect(q.queryByTestId('nav-item-more')).toBeNull()
    expect(q.queryByTestId('more-tabs-sheet')).toBeNull()
  })

  test('exactly five tabs still fit without folding', () => {
    shellTabs.data = { showLibrary: true, pluginTabs: [tab('miot'), tab('weather')] }
    const q = renderShell()
    expect(q.getByTestId('nav-item-home')).toBeTruthy()
    expect(q.getByTestId('nav-item-library')).toBeTruthy()
    expect(q.getByTestId('nav-item-miot')).toBeTruthy()
    expect(q.getByTestId('nav-item-weather')).toBeTruthy()
    expect(q.getByTestId('nav-item-settings')).toBeTruthy()
    expect(q.queryByTestId('nav-item-more')).toBeNull()
  })

  test('showLibrary=false removes the library tab', () => {
    shellTabs.data = { showLibrary: false, pluginTabs: [] }
    const q = renderShell()
    expect(q.queryByTestId('nav-item-library')).toBeNull()
    expect(q.getByTestId('nav-item-settings')).toBeTruthy()
  })

  test('a hidden Home is absent from navigation and root opens the first visible tab', async () => {
    shellTabs.data = { showHome: false, showLibrary: false, pluginTabs: [tab('miot')] }
    pathname = '/settings'
    const q = renderShell()
    expect(q.queryByTestId('nav-item-home')).toBeNull()
    expect(q.getByTestId('nav-item-miot')).toBeTruthy()
    expect(navigate).not.toHaveBeenCalled()

    pathname = '/'
    renderShell()
    await waitFor(() => expect(navigate).toHaveBeenCalled())
    expect(navigate).toHaveBeenCalledWith({
      to: '/plugin/$entryPath',
      params: { entryPath: 'miot' },
      search: { tab: true, launch: true },
      replace: true,
    })
  })
})

test('launch opens a plugin ordered ahead of visible Home and Library', async () => {
  shellTabs.data = {
    showLibrary: true,
    pluginTabs: [tab('miot')],
    navigationOrder: ['plugin:miot', 'home', 'library'],
  }
  search = { launch: true }
  renderShell()
  await waitFor(() => expect(navigate).toHaveBeenCalledWith({
    to: '/plugin/$entryPath', params: { entryPath: 'miot' }, search: { tab: true, launch: true }, replace: true,
  }))
  navigate.mockClear()
  search = {}
  const q = renderShell()
  expect(q.getByTestId('nav-item-home')).toBeTruthy()
  expect(q.getByTestId('nav-item-library')).toBeTruthy()
  expect(navigate).not.toHaveBeenCalled()
})

test('a failed startup plugin falls back to the next configured destination', async () => {
  shellTabs.data = {
    showLibrary: true,
    pluginTabs: [tab('miot')],
    navigationOrder: ['plugin:miot', 'library', 'home'],
  }
  search = { launch: true }
  checkNavigationEntry.mockResolvedValue(false)
  renderShell()
  await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/library', replace: true }))
})

describe('the narrow bar with overflow folds into 4 + More', () => {
  beforeEach(() => {
    // Six destinations: home, library, three plugins, settings.
    shellTabs.data = { showLibrary: true, pluginTabs: [tab('miot'), tab('a'), tab('b')] }
  })

  test('the bar keeps the first four destinations and a More slot', () => {
    const q = renderShell()
    expect(q.getByTestId('nav-item-home')).toBeTruthy()
    expect(q.getByTestId('nav-item-library')).toBeTruthy()
    expect(q.getByTestId('nav-item-miot')).toBeTruthy()
    expect(q.getByTestId('nav-item-a')).toBeTruthy()
    // b and settings live in the sheet, not the bar.
    expect(q.queryByTestId('nav-item-b')).toBeNull()
    expect(q.queryByTestId('nav-item-settings')).toBeNull()
    expect(q.getByTestId('nav-item-more')).toBeTruthy()
  })

  test('tapping More opens the sheet with the overflowed tabs', () => {
    const q = renderShell()
    expect(q.queryByTestId('more-tabs-sheet')).toBeNull()
    fireEvent.tap(q.getByTestId('nav-item-more'), {})
    expect(q.getByTestId('more-tabs-sheet')).toBeTruthy()
    expect(q.getByTestId('more-tabs-item-b')).toBeTruthy()
    expect(q.getByTestId('more-tabs-item-settings')).toBeTruthy()
    expect(q.queryByTestId('more-tabs-item-miot')).toBeNull()
  })

  test('the sheet closes on a backdrop tap', () => {
    const q = renderShell()
    fireEvent.tap(q.getByTestId('nav-item-more'), {})
    fireEvent.tap(q.getByTestId('more-tabs-backdrop'), {})
    expect(q.queryByTestId('more-tabs-sheet')).toBeNull()
  })

  /*
   * Layering note (no assertion — pinned in native-module-contract instead):
   * the plugin iframe mounts INSIDE lynx-view's shadow root on Web, so the
   * sheet (z-index 100) simply out-z-indexes the frame (z-index 50); no hide/
   * show wiring lives in the shell anymore.
   */

  test('back closes the open sheet', async () => {
    const q = renderShell()
    fireEvent.tap(q.getByTestId('nav-item-more'), {})
    await act(async () => {
      expect(dispatchBack()).toBe(true)
    })
    expect(q.queryByTestId('more-tabs-sheet')).toBeNull()
  })

  test('selecting an overflowed tab navigates and closes the sheet', () => {
    const q = renderShell()
    fireEvent.tap(q.getByTestId('nav-item-more'), {})
    fireEvent.tap(q.getByTestId('more-tabs-item-b'), {})
    expect(navigate).toHaveBeenCalledWith({
      to: '/plugin/$entryPath',
      params: { entryPath: 'b' },
      search: { tab: true },
    })
    expect(q.queryByTestId('more-tabs-sheet')).toBeNull()
  })

  test('a bar tab still navigates directly', () => {
    const q = renderShell()
    fireEvent.tap(q.getByTestId('nav-item-miot'), {})
    expect(navigate).toHaveBeenCalledWith({
      to: '/plugin/$entryPath',
      params: { entryPath: 'miot' },
      search: { tab: true },
    })
  })
})
// Frame retention is exercised separately; these tests isolate shell chrome.
vi.mock('../../../features/jsplugin/widgets/RetainedPluginTabs.js', () => ({
  RetainedPluginTabs: ({ children }: { children: import('@lynx-js/react').ReactNode }) => children,
}))
