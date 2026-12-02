import '../../../shims/router-env.js'
import { useEffect, useState } from '@lynx-js/react'
import {
  act,
  fireEvent,
  getQueriesForElement,
  render,
} from '@lynx-js/react/testing-library'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { releaseAllPluginFrames, releasePluginFrame } from '../domain/plugin-frame-release.js'

const h = vi.hoisted(() => ({
  location: { pathname: '/plugin/bili', search: { tab: true } },
  pendingPath: '',
  web: false,
  plugins: [
    {
      id: 1,
      entryPath: 'bili',
      version: '1',
      isActive: true,
      renderEngine: 'lynx',
    },
  ],
  mounted: 0,
  tabs: [{ entryPath: 'bili' }],
  disposed: 0,
}))
vi.mock('@tanstack/react-router', () => ({
  useMatches: ({ select }: { select: (matches: unknown[]) => unknown }) => select([h.location]),
  useNavigate: () => vi.fn(),
  Outlet: () => (
    <view data-testid="routed-page">
      {h.location.pathname.startsWith('/plugin/') ? <PluginWebViewPage /> : null}
    </view>
  ),
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({ location: h.pendingPath ? { pathname: h.pendingPath, search: {} } : h.location }),
  useParams: () => ({ entryPath: h.location.pathname.split('/')[2] }),
  useSearch: () => h.location.search,
}))
vi.mock('react-i18next', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockReactI18next(),
)
vi.mock('../../../core/storage/index.js', () => ({
  getSongloftStorage: () => ({ secure: { get: async () => '' } }),
}))
vi.mock('../../../native/web-platform.js', () => ({
  isWebPlatform: () => h.web,
}))
vi.mock('../data/jsplugin-query.js', () => ({
  usePluginPlayerBar: () => false,
  usePluginsQuery: () => ({ data: { plugins: h.plugins } }),
}))
vi.mock('../index.js', () => ({
  useShellNavTabs: () => ({ data: { pluginTabs: h.tabs } }),
  PluginTabIcon: () => null,
}))
vi.mock('../../player/widgets/MiniPlayer.js', () => ({ MiniPlayer: () => null }))
vi.mock('../../player/widgets/PlaylistDrawer.js', () => ({ PlaylistDrawer: () => null }))
vi.mock('../../player/store/index.js', async (original) => {
  const { makePlayerStoreMock } = await import('../../../__tests__/_render-mocks.js')
  return makePlayerStoreMock(await original<typeof import('../../player/store/index.js')>(), {
    closePlaylistDrawer: vi.fn(),
  })
})
vi.mock('../widgets/LynxPluginFrame.js', () => ({
  LynxPluginFrame: function Frame({
    entryPath,
    active,
    isTabEntry,
  }: {
    entryPath: string
    active: boolean
    isTabEntry: boolean
  }) {
    const [query, setQuery] = useState('')
    useEffect(() => {
      h.mounted++
      return () => {
        h.disposed++
      }
    }, [])
    return (
      <view
        data-testid={`frame-${entryPath}`}
        data-active={String(active)}
        data-embed={String(isTabEntry)}
      >
        <text>{query}</text>
        <view
          data-testid="search"
          bindtap={() => setQuery('saved search and results')}
        >
          search
        </view>
      </view>
    )
  },
}))
const { RetainedPluginTabs } = await import('../widgets/RetainedPluginTabs.js')
const { PluginWebViewPage } = await import('../pages/PluginWebViewPage.js')
const { ShellLayout } = await import('../../../shared/layouts/ShellLayout.js')
let result: ReturnType<typeof render>
const queries = () => getQueriesForElement(result.container)
beforeEach(() => {
  vi.spyOn(lynx, 'createSelectorQuery').mockReturnValue({
    select: () => ({ invoke: () => ({ exec: () => {} }) }),
  } as unknown as ReturnType<typeof lynx.createSelectorQuery>)
  h.location = { pathname: '/plugin/bili', search: { tab: true } }
  h.web = false
  h.pendingPath = ''
  h.tabs = [{ entryPath: 'bili' }]
  h.mounted = 0
  h.disposed = 0
  h.plugins = [
    {
      id: 1,
      entryPath: 'bili',
      version: '1',
      isActive: true,
      renderEngine: 'lynx',
    },
  ]
})
afterEach(() => {
  result?.unmount()
  vi.restoreAllMocks()
})
function page() {
  return (
    <RetainedPluginTabs location={h.location} pluginTabs={h.tabs}>
      <view data-testid="outlet" />
      {h.plugins[0]?.renderEngine === 'webview' && h.location.pathname.startsWith('/plugin/')
        ? <PluginWebViewPage /> : null}
    </RetainedPluginTabs>
  )
}
async function go(pathname: string, tab = true) {
  await act(async () => {
    h.location = { pathname, search: { tab } }
    result.rerender(page())
  })
  // The shell mounts the visited frame, then the frame reads its initial URL.
  await act(async () => {
    await Promise.resolve()
  })
}
test('library round-trip retains the exact native frame and its search state', async () => {
  result = render(page())
  const original = queries().getByTestId('frame-bili')
  await act(async () => {
    fireEvent.tap(queries().getByTestId('search'))
  })
  await go('/library')
  expect(queries().getByTestId('frame-bili')).toBe(original)
  expect(queries().getByTestId('frame-bili').getAttribute('data-active')).toBe(
    'false',
  )
  expect(h.disposed).toBe(0)
  await go('/plugin/bili')
  expect(queries().getByTestId('frame-bili')).toBe(original)
  expect(original.textContent).toContain('saved search and results')
  expect(h.mounted).toBe(1)
})
test('plugin update or disable disposes the old frame', async () => {
  result = render(page())
  const original = queries().getByTestId('frame-bili')
  h.plugins = [{ ...h.plugins[0]!, version: '2' }]
  await go('/plugin/bili')
  expect(queries().getByTestId('frame-bili')).not.toBe(original)
  expect(h.disposed).toBe(1)
  h.plugins = []
  await go('/library')
  expect(queries().queryByTestId('frame-bili')).toBeNull()
  expect(h.disposed).toBe(2)
})
test('home grid round-trips retain one native frame and preserve pushed presentation', async () => {
  h.location.search.tab = false
  result = render(page())
  const original = queries().getByTestId('frame-bili')
  await act(async () => {
    fireEvent.tap(queries().getByTestId('search'))
  })
  for (let visit = 0; visit < 20; visit++) {
    await go('/')
    expect(original.getAttribute('data-active')).toBe('false')
    await act(async () => {
      h.location = { pathname: '/plugin/bili', search: { tab: false } }
      result.rerender(page())
    })
    expect(queries().getByTestId('frame-bili')).toBe(original)
    expect(original.textContent).toContain('saved search and results')
  }
  expect(h.mounted).toBe(1)
  expect(h.disposed).toBe(0)
})
test('home and tab entries share a frame; unrelated pages preserve its last presentation', async () => {
  h.location.search.tab = false
  result = render(page())
  const original = queries().getByTestId('frame-bili')
  expect(original.getAttribute('data-embed')).toBe('false')
  await go('/plugin/bili')
  expect(queries().getByTestId('frame-bili')).toBe(original)
  expect(original.getAttribute('data-embed')).toBe('true')
  await go('/')
  expect(original.getAttribute('data-embed')).toBe('true')
  expect(h.mounted).toBe(1)
})
test('Web keeps its existing rendering path', () => {
  h.web = true
  h.location.search.tab = true
  result = render(page())
  expect(queries().queryByTestId('outlet')).not.toBeNull()
  expect(queries().queryByTestId('frame-bili')).toBeNull()
})

test('a mobile HTML tab keeps its WebView across navigation, including a pushed visit to the same plugin', async () => {
  h.plugins[0]!.renderEngine = 'webview'
  h.location.search.tab = false
  result = render(page())
  const retained = () => queries().queryByTestId('retained-plugin-bili')
  expect(retained()).toBeNull()
  await go('/plugin/bili')
  const frame = queries().getByTestId('plugin-webview-frame')
  await go('/library')
  expect(queries().getByTestId('plugin-webview-frame')).toBe(frame)
  await go('/plugin/bili', false)
  expect(retained()?.style.display).toBe('none')
  expect(queries().getByTestId('plugin-webview-back')).toBeTruthy()
  const pushed = queries().getAllByTestId('plugin-webview-frame').find(node => node !== frame)
  expect(pushed).toBeTruthy()
  expect(pushed!.getAttribute('src')).not.toContain('embed')
  await go('/plugin/bili')
  expect(queries().queryByTestId('plugin-webview-back')).toBeNull()
  expect(retained()?.style.display).toBe('flex')
  expect(queries().getByTestId('plugin-webview-frame')).toBe(frame)
})

test('removed, released and updated HTML tabs are recreated on their next visit', async () => {
  h.plugins[0]!.renderEngine = 'webview'
  result = render(page())
  await go('/plugin/bili')
  let frame = queries().getByTestId('plugin-webview-frame')
  for (const release of [
    () => releasePluginFrame('bili'),
    () => releaseAllPluginFrames(),
    () => { h.tabs = [] },
    () => { h.plugins[0]!.version = '2' },
    () => { h.plugins[0]!.isActive = false },
  ]) {
    await go('/library')
    await act(async () => { release(); result.rerender(page()) })
    expect(queries().queryByTestId('plugin-webview-frame')).toBeNull()
    h.tabs = [{ entryPath: 'bili' }]
    h.plugins[0]!.isActive = true
    await go('/library')
    expect(queries().queryByTestId('plugin-webview-frame')).toBeNull()
    await go('/plugin/bili')
    const next = queries().getByTestId('plugin-webview-frame')
    expect(next).not.toBe(frame)
    frame = next
  }
})

test('the full-screen lyrics round-trip keeps the mobile HTML WebView and renders one routed page', async () => {
  h.plugins[0]!.renderEngine = 'webview'
  result = render(<ShellLayout />)
  await act(async () => { await Promise.resolve() })
  const frame = queries().getByTestId('plugin-webview-frame')
  const navigate = async (pathname: string, tab = false) => {
    // TanStack publishes the destination URL before Outlet commits its match.
    await act(async () => {
      h.pendingPath = pathname
      result.rerender(<ShellLayout />)
    })
    expect(queries().getAllByTestId('plugin-webview-frame')).toEqual([frame])
    await act(async () => {
      h.pendingPath = ''
      h.location = { pathname, search: { tab } }
      result.rerender(<ShellLayout />)
    })
    expect(queries().getAllByTestId('routed-page')).toHaveLength(1)
  }
  for (const pathname of ['/player', '/player/lyrics/adjust', '/player']) {
    await navigate(pathname)
    expect(queries().getByTestId('shell-root').style.display).toBe('none')
    expect(queries().getByTestId('shell-root').contains(queries().getByTestId('routed-page'))).toBe(false)
    expect(queries().getByTestId('plugin-webview-frame')).toBe(frame)
    expect(queries().getByTestId('retained-plugin-bili').style.display).toBe('none')
  }
  await navigate('/plugin/bili', true)
  expect(queries().getByTestId('retained-plugin-bili').style.display).toBe('flex')
  expect(queries().getByTestId('plugin-webview-frame')).toBe(frame)
  await navigate('/player')
  await act(async () => { releaseAllPluginFrames() })
  expect(queries().queryByTestId('shell-root')).toBeNull()
  expect(queries().getByTestId('routed-page')).toBeTruthy()
})
