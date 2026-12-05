import '@testing-library/jest-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { act, fireEvent, getQueriesForElement, render } from '@lynx-js/react/testing-library'

import type { Song } from '../../../models/song.js'

// Exercise the real queue window. Stub only the marquee's native animation and
// measurement leaves; counting these mounts catches the 30,000-effect storm.
vi.mock('react-i18next', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockReactI18next(),
)

// Retain a renderer for the pre-fix native list in the isolated negative check.
vi.mock('../../library/widgets/VirtualList.js', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockVirtualList(),
)
const titleMount = vi.fn()
vi.mock('../../../shared/ui/ScrollingText.js', () => ({
  ScrollingText: ({ text, textClassName }: { text: string, textClassName: string }) => {
    titleMount(text)
    return <view><text className={textClassName}>{text}</text></view>
  },
}))

function song(id: number): Song {
  return { id, type: 'local', title: `Song ${id}`, artist: `Artist ${id}` } as Song
}

function defaultState() {
  return {
    showPlaylistDrawer: true,
    playlist: [song(1), song(2), song(3)],
    currentIndex: 0,
  }
}

let state: ReturnType<typeof defaultState> & { queueHydrating?: boolean; queueLoadIncomplete?: boolean } = defaultState()

const playQueueIndex = vi.fn()
const removeFromPlaylist = vi.fn()
const closePlaylistDrawer = vi.fn()

vi.mock('../store/index.js', () => {
  function usePlayerStore<T>(selector?: (s: typeof state) => T) {
    return selector ? selector(state) : state
  }
  usePlayerStore.getState = () => ({
    ...state,
    playQueueIndex,
    removeFromPlaylist,
    closePlaylistDrawer,
  })
  return { usePlayerStore }
})

const saveApi = vi.hoisted(() => ({
  createPlaylist: vi.fn(async (_params: { name: string; requestId?: string }) => ({ id: 42, name: 'Saved queue' })),
  addSongsToPlaylist: vi.fn<(id: number, songs: number[]) => Promise<{ added: number }>>(),
  getPlaylistSongIds: vi.fn<() => Promise<number[]>>(),
}))
vi.mock('../../playlist/api/index.js', () => ({ getPlaylistApi: () => saveApi }))
vi.mock('../../../shared/ui/PromptDialog.js', () => ({
  PromptDialog: ({ show, onConfirm }: { show: boolean; onConfirm: (name: string) => void }) =>
    show ? <view bindtap={() => onConfirm('Saved queue')} data-testid='queue-confirm-fixture' /> : null,
}))

const { PlaylistDrawer } = await import('../widgets/PlaylistDrawer.js')
const { queuePlaylistSaveStore } = await import('../data/queue-playlist-save.js')

afterEach(() => {
  vi.clearAllMocks()
  state = defaultState()
  queuePlaylistSaveStore.setState({ draft: null, saving: false })
})

async function renderDrawer() {
  const result = render(<PlaylistDrawer />)
  await act(async () => {
    await Promise.resolve()
  })
  return { ...getQueriesForElement(elementTree.root!), ...result }
}

test('renders small queues in full', async () => {
  const { getByText, queryByTestId } = await renderDrawer()
  expect(queryByTestId('playlist-drawer')).toBeInTheDocument()
  expect(getByText('Song 1')).toBeInTheDocument()
  expect(getByText('Song 3')).toBeInTheDocument()
})

test('uses a content-sized side panel only when the queue viewport is wide and tall enough', async () => {
  const { getByTestId } = await renderDrawer()
  const root = getByTestId('playlist-drawer')
  const panel = root.querySelector<HTMLElement>('.drawer__panel--queue')!

  const resize = async (width: number, height: number) => {
    const event = root.ownerDocument.createEvent('CustomEvent')
    event.initCustomEvent('bindEvent:layoutchange', false, false, { width, height })
    await act(async () => {
      fireEvent(root, event)
    })
  }

  await resize(1200, 820)
  expect(panel).toHaveClass('drawer__panel--queue-side')
  expect(panel.style.width).toBe('432px')
  expect(panel.style.maxHeight).toBe('788px')
  expect(root.querySelector<HTMLElement>('#player-queue-list')?.style.height).toBe('204px')

  await resize(1200, 479)
  expect(panel).not.toHaveClass('drawer__panel--queue-side')
  await resize(899, 820)
  expect(panel).not.toHaveClass('drawer__panel--queue-side')
})

test('offers only the loaded tracks after a failed fill and hides reorder during hydration', async () => {
  state.queueHydrating = true
  const drawer = await renderDrawer()
  expect(drawer.queryByTestId('queue-sort')).not.toBeInTheDocument()
  expect(drawer.getByText('Queue is still loading')).toBeInTheDocument()

  state.queueHydrating = false
  state.queueLoadIncomplete = true
  await act(async () => { drawer.rerender(<PlaylistDrawer />) })
  const updated = getQueriesForElement(elementTree.root!)
  expect(updated.getByText('Save loaded tracks only')).toBeInTheDocument()
  expect(updated.getByTestId('queue-sort')).toBeInTheDocument()
})

test('retry survives switching drawers and resumes at the failed batch on the same playlist', async () => {
  state.playlist = Array.from({ length: 1_001 }, (_, index) => song(index + 1))
  const persisted = new Set<number>()
  let dropResponse = true
  saveApi.addSongsToPlaylist.mockImplementation(async (_, batch) => {
    const before = persisted.size
    batch.forEach(id => persisted.add(id))
    if (dropResponse && batch[0] === 501) {
      dropResponse = false
      throw new Error('response lost')
    }
    return { added: persisted.size - before }
  })
  saveApi.getPlaylistSongIds.mockImplementation(async () => [...persisted])
  const initial = await renderDrawer()
  await act(async () => { fireEvent.tap(initial.getByTestId('queue-save'), {}) })
  await act(async () => { fireEvent.tap(initial.getByTestId('queue-confirm-fixture'), {}) })
  expect(await getQueriesForElement(elementTree.root!).findByText('Retry saving playlist')).toBeInTheDocument()
  initial.unmount()

  const reopened = await renderDrawer()
  expect(reopened.getByText('Retry saving playlist')).toBeInTheDocument()
  await act(async () => { fireEvent.tap(reopened.getByTestId('queue-save'), {}) })
  expect(await getQueriesForElement(elementTree.root!).findByText('Save queue as playlist')).toBeInTheDocument()
  expect(saveApi.createPlaylist).toHaveBeenCalledOnce()
  expect(saveApi.addSongsToPlaylist.mock.calls.map(([id, batch]) => [id, batch[0], batch.length]))
    .toEqual([[42, 1, 500], [42, 501, 500], [42, 501, 500], [42, 1001, 1]])
  expect([...persisted]).toEqual(state.playlist.map(track => track.id))
})

test('retry after the create response is lost sends the same request ID', async () => {
  saveApi.createPlaylist.mockRejectedValueOnce(new Error('response lost'))
  saveApi.addSongsToPlaylist.mockResolvedValueOnce({ added: 3 })
  saveApi.getPlaylistSongIds.mockResolvedValueOnce([1, 2, 3])
  const initial = await renderDrawer()
  await act(async () => { fireEvent.tap(initial.getByTestId('queue-save'), {}) })
  await act(async () => { fireEvent.tap(initial.getByTestId('queue-confirm-fixture'), {}) })
  const retry = getQueriesForElement(elementTree.root!)
  expect(await retry.findByText('Retry saving playlist')).toBeInTheDocument()
  await act(async () => { fireEvent.tap(retry.getByTestId('queue-save'), {}) })
  expect(await getQueriesForElement(elementTree.root!).findByText('Save queue as playlist')).toBeInTheDocument()
  const requestIds = saveApi.createPlaylist.mock.calls.map(([params]) => params.requestId)
  expect(requestIds).toEqual([expect.any(String), requestIds[0]])
  expect(saveApi.addSongsToPlaylist).toHaveBeenCalledWith(42, [1, 2, 3], expect.anything())
})

test('30,000 songs mount only a window around the current song (songloft-org/songloft#525)', async () => {
  state = {
    showPlaylistDrawer: true,
    playlist: Array.from({ length: 30_000 }, (_, i) => song(i + 1)),
    currentIndex: 15_000,
  }
  const { getByText, queryByText } = await renderDrawer()
  expect(getByText('Song 15001')).toBeInTheDocument()
  expect(queryByText('Song 1')).not.toBeInTheDocument()
  expect(queryByText('Song 30000')).not.toBeInTheDocument()
  expect(titleMount.mock.calls.length).toBeGreaterThan(0)
  expect(titleMount.mock.calls.length).toBeLessThan(40)
})

function scrollTo(scrollTop: number) {
  const target = lynx.createSelectorQuery().select('.drawer__list')
  fireEvent.scroll(target as unknown as Element, { detail: { scrollTop } })
}

test('scrolling reaches distant rows and plays their original queue index', async () => {
  state = { ...state, playlist: Array.from({ length: 30_000 }, (_, i) => song(i + 1)) }
  const { getByText, queryByText } = await renderDrawer()
  titleMount.mockClear()
  await act(async () => scrollTo(20_000 * 68))
  expect(queryByText('Song 1')).not.toBeInTheDocument()
  expect(titleMount.mock.calls.length).toBeLessThan(40)
  fireEvent.tap(getByText('Song 20001').parentElement!, {})
  expect(playQueueIndex).toHaveBeenCalledWith(20_000)
  expect(closePlaylistDrawer).toHaveBeenCalledOnce()
})

test('small scroll steps reuse the queue window and existing rows, including across a window shift', async () => {
  state = { ...state, playlist: Array.from({ length: 1000 }, (_, i) => song(i + 1)), currentIndex: 100 }
  await renderDrawer()
  titleMount.mockClear()
  await act(async () => {
    scrollTo(101 * 68)
    scrollTo(103 * 68)
  })
  expect(titleMount).not.toHaveBeenCalled()
  await act(async () => scrollTo(104 * 68))
  expect(titleMount).toHaveBeenCalledTimes(4)
})

test('the last song remains reachable and scrolling back restores the first', async () => {
  state = { ...state, playlist: Array.from({ length: 30_000 }, (_, i) => song(i + 1)) }
  const { getByText, queryByText } = await renderDrawer()
  await act(async () => scrollTo(29_999 * 68))
  expect(getByText('Song 30000')).toBeInTheDocument()
  expect(queryByText('Song 1')).not.toBeInTheDocument()
  await act(async () => scrollTo(-10))
  expect(getByText('Song 1')).toBeInTheDocument()
  expect(queryByText('Song 30000')).not.toBeInTheDocument()
})

test('opening at the tail clamps the initial offset to a complete viewport', async () => {
  state = { ...state, playlist: Array.from({ length: 30_000 }, (_, i) => song(i + 1)), currentIndex: 29_999 }
  const { getByText } = await renderDrawer()
  const scroller = getByText('Song 30000').closest('scroll-view')!
  expect(Number(scroller.getAttribute('initial-scroll-offset'))).toBeLessThanOrEqual(30_000 * 68 - 600)
  expect(getByText('Song 29992')).toBeInTheDocument()
})

test('queue replacement and empty queues do not leave stale rows', async () => {
  state = { ...state, playlist: Array.from({ length: 30_000 }, (_, i) => song(i + 1)), currentIndex: 29_999 }
  const { rerender } = await renderDrawer()
  state = { ...state, playlist: [song(9)], currentIndex: 0 }
  await act(async () => rerender(<PlaylistDrawer />))
  expect(getQueriesForElement(elementTree.root!).getByText('Song 9')).toBeInTheDocument()
  state = { ...state, playlist: [], currentIndex: -1 }
  await act(async () => rerender(<PlaylistDrawer />))
  expect(getQueriesForElement(elementTree.root!).queryByText('Song 9')).not.toBeInTheDocument()
})

test('the current song row wears the active wash, siblings do not', async () => {
  state = { showPlaylistDrawer: true, playlist: [song(1), song(2), song(3)], currentIndex: 1 }
  const { getByText } = await renderDrawer()
  const active = getByText('Song 2').parentElement!.parentElement!.parentElement!
  expect(active.className).toContain('drawer__row--active')
  const sibling = getByText('Song 1').parentElement!.parentElement!.parentElement!
  expect(sibling.className).not.toContain('drawer__row--active')
})

test('drag handles are gone — the queue is no longer sortable in-drawer', async () => {
  const { queryByTestId } = await renderDrawer()
  expect(queryByTestId('drawer-drag-1')).not.toBeInTheDocument()
  expect(queryByTestId('drawer-drag-2')).not.toBeInTheDocument()
})

test('tapping a row plays that song and closes the drawer', async () => {
  const { getByText } = await renderDrawer()
  // The meta column carries the row's `bindtap`; the title text sits inside it.
  fireEvent.tap(getByText('Song 3').parentElement!, {})
  await act(async () => {
    await Promise.resolve()
  })
  expect(playQueueIndex).toHaveBeenCalledWith(2)
  expect(closePlaylistDrawer).toHaveBeenCalledTimes(1)
})

test('every row keeps its ✕ remove affordance', async () => {
  const { getAllByText } = await renderDrawer()
  expect(getAllByText('✕')).toHaveLength(3)
  // fireEvent.tap does not dispatch catchtap; removal also needs runtime checks.
  expect(removeFromPlaylist).not.toHaveBeenCalled()
})
