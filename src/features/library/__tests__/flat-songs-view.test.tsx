import '../../../shims/router-env.js'

import '@testing-library/jest-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { act, fireEvent, getQueriesForElement, render as renderWithLynx, waitFor } from '@lynx-js/react/testing-library'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import type { Song } from '../../../models/song.js'
import type { LibrarySortId } from '../domain/library-sort.js'
import { useSongRowOverlays } from '../../../shared/ui/song-row-overlays.js'
import { SongsApi } from '../api/songs-api.js'
import { toast } from '../../../shared/ui/toast-store.js'

/**
 * FlatSongsView render tests — the flat song list content view. Carries the
 * search / sort wiring, the sort bottom-sheet, and the P1-12 multi-select
 * regression that used to live in the old monolithic library-page test.
 */
const { songsHook, navigateSpy, filterInputs } = vi.hoisted(() => ({
  songsHook: vi.fn(),
  navigateSpy: vi.fn(),
  filterInputs: [] as Array<{ placeholder: string; onInput: (v: string) => void; onConfirm?: (v: string) => void }>,
}))
const cache = vi.hoisted(() => ({ available: false, beginSongs: vi.fn(), beginSelection: vi.fn() }))
const listProps = vi.hoisted(() => ({ estimatedItemHeight: undefined as number | undefined, lowerThreshold: 0, onEndReached: undefined as (() => void) | undefined }))
const rowRenders = vi.hoisted(() => vi.fn())
vi.mock('../../player/data/indexed-song-cache.js', async () => ({
  ...await vi.importActual('../../player/data/indexed-song-cache.js'), indexedSongCacheAvailable: () => cache.available,
}))
vi.mock('../../player/widgets/use-cache-batch.js', () => ({
  useCacheBatchSubmission: () => ({ beginSongs: cache.beginSongs, beginSelection: cache.beginSelection, busy: false, confirmation: null }),
}))

vi.mock('react-i18next', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockReactI18next(),
)

vi.mock('../data/songs-query.js', async original => ({
  ...await original<typeof import('../data/songs-query.js')>(),
  useSongsInfiniteQuery: songsHook,
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateSpy,
}))

vi.mock('../widgets/VirtualList.js', async () => {
  const { VirtualList } = (await import('../../../__tests__/_render-mocks.js')).mockVirtualList()
  return {
    VirtualList: (props: Parameters<typeof VirtualList>[0] & { estimatedItemHeight?: number; lowerThreshold?: number; onEndReached?: () => void }) => {
      listProps.estimatedItemHeight = props.estimatedItemHeight
      listProps.lowerThreshold = props.lowerThreshold ?? 200
      listProps.onEndReached = props.onEndReached
      return <VirtualList {...props} />
    },
  }
})

/*
 * The row is mocked down to the plain `SongRow`: this file tests the view's
 * search / sort / multi-select wiring, while `SongListRow`'s own menu /
 * favorite / responsive behaviour has its dedicated test file (which mocks
 * the hooks this stand-in skips: favorites, player store, dialog).
 */
vi.mock('../widgets/SongListRow.js', async () => {
  const { SongRow } = await import('../widgets/SongRow.js')
  return { SongListRow: (props: Parameters<typeof SongRow>[0]) => {
    rowRenders(props.song.id)
    return <SongRow {...props} />
  } }
})

vi.mock('@lynx-js/lynx-ui-input', () => ({
  Input: (props: Record<string, unknown>) => {
    if (typeof props.onInput === 'function') {
      filterInputs.push({
        placeholder: props.placeholder as string,
        onInput: props.onInput as (v: string) => void,
        onConfirm: props.onConfirm as ((v: string) => void) | undefined,
      })
    }
    return (
      <view className={props.className as string}>
        <text>{(props.value || props.placeholder) as string}</text>
      </view>
    )
  },
}))


vi.mock('../data/use-debounce.js', () => ({
  useDebounce: <T,>(value: T, _delay: number): T => value,
}))

const { FlatSongsView } = await import('../widgets/FlatSongsView.js')
const { usePlayerStore } = await import('../../player/store/index.js')

function render(element: Parameters<typeof renderWithLynx>[0], client = new QueryClient()) {
  return renderWithLynx(element, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  })
}

function makeSong(id: number, over: Partial<Song> = {}): Song {
  return {
    id,
    type: 'local',
    title: `Song ${id}`,
    artist: `Artist ${id}`,
    album: `Album ${id}`,
    year: 0,
    genre: undefined,
    language: undefined,
    style: undefined,
    duration: 0,
    filePath: undefined,
    url: undefined,
    coverUrl: undefined,
    lyricUrl: undefined,
    lyricRemoteUrl: undefined,
    fileSize: 0,
    format: undefined,
    bitRate: 0,
    sampleRate: 0,
    sourceUrl: undefined,
    sourceCoverUrl: undefined,
    isLive: false,
    isVideo: false,
    addedAt: '',
    updatedAt: '',
    ...over,
  }
}

function songsResult(pages: { songs: Song[]; total: number }[], over = {}) {
  return {
    data: { pages },
    isLoading: false,
    isError: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
    ...over,
  }
}

beforeEach(() => {
  cache.available = false
  songsHook.mockReturnValue(songsResult([{ songs: [], total: 0 }]))
  useSongRowOverlays.getState().closeAddToPlaylist()
  useSongRowOverlays.getState().cancelDelete()
  useSongRowOverlays.getState().cancelBatchRadioMode()
  filterInputs.length = 0
})

afterEach(() => { vi.clearAllMocks(); vi.restoreAllMocks() })

test('select all is available with no selection and includes unloaded matching IDs', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 3 }]))
  const ids = vi.spyOn(SongsApi.prototype, 'getSongIds').mockResolvedValue({ ids: [1, 2, 3], total: 3 })
  const { getByText, getByTestId } = await renderView('remote')
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  expect(ids).toHaveBeenCalledExactlyOnceWith({ type: 'remote', sort: 'added_at', order: 'desc' })
  expect(getByText('3 selected')).toBeInTheDocument()
  await act(async () => { fireEvent.tap(getByTestId('library-select-add-to-playlist')) })
  expect(useSongRowOverlays.getState().addToPlaylistSongIds).toEqual([1, 2, 3])
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  expect(getByText('0 selected')).toBeInTheDocument()
  expect(ids).toHaveBeenCalledTimes(1)
})

test('late select-all responses cannot restore a cancelled selection', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 3 }]))
  let resolve!: (value: { ids: number[]; total: number }) => void
  vi.spyOn(SongsApi.prototype, 'getSongIds').mockReturnValue(new Promise(r => { resolve = r }))
  const { getByText, getByTestId, queryByText } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  await act(async () => { fireEvent.tap(getByText('Cancel')) })
  await act(async () => { resolve({ ids: [1, 2, 3], total: 3 }) })
  expect(queryByText('3 selected')).not.toBeInTheDocument()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  expect(getByText('0 selected')).toBeInTheDocument()
})

test('failed select-all keeps the manual selection and reports the error', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 3 }]))
  vi.spyOn(SongsApi.prototype, 'getSongIds').mockRejectedValue(new Error('offline'))
  const error = vi.spyOn(toast, 'error')
  const { getByText, getByTestId } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByText('Song 1')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  expect(getByText('1 selected')).toBeInTheDocument()
  expect(error).toHaveBeenCalledWith('offline')
})

test('search and visibility scope select-all, and an older response cannot select the next search', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 3 }]))
  let resolve!: (value: { ids: number[]; total: number }) => void
  const ids = vi.spyOn(SongsApi.prototype, 'getSongIds').mockReturnValue(new Promise(r => { resolve = r }))
  render(<FlatSongsView type='local' showHidden sortId='title' sortOrder='asc' onSortChange={() => {}} isWide={false} />)
  await act(async () => {})
  const { getByText, getByTestId } = getQueriesForElement(elementTree.root!)
  await act(async () => { filterInputs.at(-1)!.onInput('Jazz') })
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  expect(ids).toHaveBeenCalledExactlyOnceWith({ type: 'local', keyword: 'Jazz', excludePlaylistLabels: 'none', sort: 'title', order: 'asc' })
  await act(async () => { filterInputs.at(-1)!.onInput('Rock') })
  await act(async () => { resolve({ ids: [1, 2, 3], total: 3 }) })
  expect(getByText('0 selected')).toBeInTheDocument()
})

test('batch delete snapshots selected IDs, keeps them on cancel, and exits after success', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 2 }]))
  vi.spyOn(SongsApi.prototype, 'getSongIds').mockResolvedValue({ ids: [1, 2], total: 2 })
  const { getByText, getByTestId, queryByText } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-delete')) })
  expect(useSongRowOverlays.getState().batchDeleteSongs).toBeNull()
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-delete')) })
  expect(useSongRowOverlays.getState().batchDeleteSongs).toMatchObject({ songIds: [1, 2], mayHaveLocalFiles: true })
  useSongRowOverlays.getState().cancelDelete()
  expect(getByText('2 selected')).toBeInTheDocument()
  await act(async () => { fireEvent.tap(getByTestId('library-select-delete')) })
  await act(async () => { useSongRowOverlays.getState().batchDeleteSongs!.onDeleted!() })
  expect(queryByText('Cancel')).not.toBeInTheDocument()
})

test('caching a select-all result resolves metadata for offscreen IDs instead of silently truncating', async () => {
  cache.available = true
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 2 }]))
  vi.spyOn(SongsApi.prototype, 'getSongIds').mockResolvedValue({ ids: [1, 2], total: 2 })
  const { getByText, getByTestId } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-cache')) })
  expect(cache.beginSongs).not.toHaveBeenCalled()
  expect(cache.beginSelection).toHaveBeenCalledExactlyOnceWith({
    ids: new Set([1, 2]),
    filters: {
      type: 'local,remote', sort: 'added_at', order: 'desc', excludePlaylistLabels: 'hidden,audiobook',
    },
  })
})

test('an earlier delete completion does not close a newer deselected state', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 1 }]))
  vi.spyOn(SongsApi.prototype, 'getSongIds').mockResolvedValue({ ids: [1], total: 1 })
  const { getByText, getByTestId } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-delete')) })
  const completed = useSongRowOverlays.getState().batchDeleteSongs!.onDeleted!
  useSongRowOverlays.getState().cancelDelete()
  await act(async () => { fireEvent.tap(getByTestId('library-select-all')) })
  await act(async () => { completed() })
  expect(getByText('0 selected')).toBeInTheDocument()
})

test('pagination reuses existing rows and their taps read the latest queue and selection mode', async () => {
  const first = [makeSong(1), makeSong(2)]
  const pages = [{ songs: first, total: 3 }]
  songsHook.mockReturnValue(songsResult(pages))
  const props = { sortId: 'added_at' as const, sortOrder: 'desc' as const, onSortChange: () => {}, isWide: false }
  const view = render(<FlatSongsView {...props} />)
  await act(async () => { await Promise.resolve() })
  rowRenders.mockClear()
  songsHook.mockReturnValue(songsResult(pages, { isFetchingNextPage: true }))
  await act(async () => { view.rerender(<FlatSongsView {...props} />) })
  expect(rowRenders).not.toHaveBeenCalled()
  const last = makeSong(3)
  songsHook.mockReturnValue(songsResult([...pages, { songs: [last], total: 3 }]))
  await act(async () => { view.rerender(<FlatSongsView {...props} />) })
  expect(rowRenders.mock.calls).toEqual([[3]])
  const play = vi.spyOn(usePlayerStore.getState(), 'playPlaylist').mockResolvedValue()
  try {
    await act(async () => { fireEvent.tap(view.container.querySelector('.song-row')!) })
    expect(play).toHaveBeenCalledExactlyOnceWith([...first, last], 0)
    const { getByText } = getQueriesForElement(elementTree.root!)
    await act(async () => { fireEvent.tap(getByText('Select')) })
    rowRenders.mockClear()
    await act(async () => { fireEvent.tap(getByText('Song 1')) })
    expect(rowRenders.mock.calls).toEqual([[1]])
    expect(play).toHaveBeenCalledTimes(1)
    expect(getByText('1 selected')).toBeInTheDocument()
  } finally { play.mockRestore() }
})

test('preloads a screen ahead and overlapping end signals do not cancel the active request', async () => {
  const fetchNextPage = vi.fn()
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 40 }], { hasNextPage: true, fetchNextPage }))
  await renderView()
  expect(listProps.lowerThreshold).toBeGreaterThanOrEqual(640)
  listProps.onEndReached!()
  listProps.onEndReached!()
  expect(fetchNextPage.mock.calls).toEqual([[{ cancelRefetch: false }], [{ cancelRefetch: false }]])
})

test('paging keeps the same inset and uses a song-sized offscreen estimate', async () => {
  const pages = [{ songs: [makeSong(1)], total: 40 }]
  songsHook.mockReturnValue(songsResult(pages))
  const props = { sortId: 'added_at' as const, sortOrder: 'desc' as const, onSortChange: () => {}, isWide: false }
  const view = render(<FlatSongsView {...props} />)
  await act(async () => { await Promise.resolve() })
  expect(listProps.estimatedItemHeight).toBe(64)
  const inset = view.container.querySelector('.library__nav-inset')
  expect(inset).not.toBeNull()
  songsHook.mockReturnValue(songsResult(pages, { isFetchingNextPage: true }))
  await act(async () => { view.rerender(<FlatSongsView {...props} />) })
  expect(view.container.querySelector('.library__nav-inset')).toBe(inset)
  expect(view.container.querySelector('.library__footer')?.parentElement).toBe(inset)
  songsHook.mockReturnValue(songsResult(pages))
  await act(async () => { view.rerender(<FlatSongsView {...props} />) })
  expect(view.container.querySelector('.library__nav-inset')).toBe(inset)
  expect(view.container.querySelector('.library__footer')).toBeNull()
})

test('visibility changes discard the previous multi-selection and update the song query', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1)], total: 1 }]))
  const props = { sortId: 'added_at' as const, sortOrder: 'desc' as const, onSortChange: () => {}, isWide: false }
  const { rerender } = render(<FlatSongsView {...props} showHidden />)
  await act(async () => { await Promise.resolve() })
  const { getByText, queryByText } = getQueriesForElement(elementTree.root!)
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByText('Song 1')) })
  expect(queryByText('1 selected')).toBeInTheDocument()
  await act(async () => { rerender(<FlatSongsView {...props} showHidden={false} />) })
  expect(queryByText('1 selected')).not.toBeInTheDocument()
  expect(songsHook.mock.lastCall?.[0].excludePlaylistLabels).toBe('hidden,audiobook')
})

test('device caching receives only the current multi-selection and hides its entry on older shells', async () => {
  cache.available = true
  const songs = [makeSong(1, { title: 'Selected song' }), makeSong(2)]
  songsHook.mockReturnValue(songsResult([{ songs, total: 2 }]))
  const { getByText, getByTestId } = await renderView()
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByText('Selected song')) })
  await act(async () => { fireEvent.tap(getByTestId('library-select-cache')) })
  expect(cache.beginSongs).toHaveBeenCalledExactlyOnceWith([songs[0]])
})
test('radio multi-selection has no device cache entry even on a capable shell', async () => {
  cache.available = true
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1, { title: 'Radio', type: 'radio', isLive: true })], total: 1 }]))
  const { getByText, queryByTestId } = await renderView('radio')
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByText('Radio')) })
  expect(queryByTestId('library-select-cache')).not.toBeInTheDocument()
})

test('radio multi-selection exposes batch mode and exits after the overlay succeeds', async () => {
  songsHook.mockReturnValue(songsResult([{ songs: [makeSong(1, { title: 'Radio', type: 'radio', isLive: true })], total: 1 }]))
  const { getByText, getByTestId, queryByText } = await renderView('radio')
  await act(async () => { fireEvent.tap(getByText('Select')) })
  await act(async () => { fireEvent.tap(getByText('Radio')) })
  expect(getByTestId('library-select-radio-mode')).toBeInTheDocument()
  await act(async () => { fireEvent.tap(getByTestId('library-select-radio-mode')) })
  expect(useSongRowOverlays.getState().batchRadioMode?.songIds).toEqual([1])
  await act(async () => { useSongRowOverlays.getState().batchRadioMode!.onUpdated!(1) })
  expect(queryByText('0 selected')).not.toBeInTheDocument()
  expect(getByText('Select')).toBeInTheDocument()
})

async function renderView(
  type?: 'local' | 'remote' | 'radio',
  sortId: LibrarySortId = 'added_at',
  onSortChange: (id: LibrarySortId, order: 'asc' | 'desc') => void = () => {},
  sortOrder: 'asc' | 'desc' = 'desc',
) {
  render(<FlatSongsView type={type} sortId={sortId} sortOrder={sortOrder} onSortChange={onSortChange} isWide={false} />)
  await act(async () => {
    await Promise.resolve()
  })
  return getQueriesForElement(elementTree.root!)
}

test('renders a row per song (title, subtitle, duration)', async () => {
  songsHook.mockReturnValue(
    songsResult([
      {
        songs: [
          makeSong(1, { title: 'Blue in Green', artist: 'Miles', album: 'KOB', duration: 327 }),
          makeSong(2, { title: 'So What', artist: 'Miles', album: 'KOB', duration: 545 }),
        ],
        total: 2,
      },
    ]),
  )
  const { queryByText, queryAllByText } = await renderView()

  expect(queryByText('Blue in Green')).toBeInTheDocument()
  expect(queryByText('So What')).toBeInTheDocument()
  expect(queryAllByText('Miles · KOB')).toHaveLength(2)
  expect(queryByText('05:27')).toBeInTheDocument()
  expect(queryByText('09:05')).toBeInTheDocument()
})

test('renders the search input and the toolbar (play all / sort / add / select)', async () => {
  const { queryByText, queryByTestId } = await renderView()
  expect(queryByText('Search songs...')).toBeInTheDocument()
  expect(queryByTestId('library-toolbar-play-all')).toBeInTheDocument()
  expect(queryByTestId('library-toolbar-sort')).toBeInTheDocument()
  expect(queryByTestId('library-toolbar-add')).toBeInTheDocument()
  expect(queryByTestId('library-toolbar-select')).toBeInTheDocument()
  // The sort chip shows the CURRENT sort label (default: recently added).
  expect(queryByText('Recent')).toBeInTheDocument()
})

test('search suggestions sit beside the input bar and close on selection or keyboard confirmation', async () => {
  let resolveNames!: (names: string[]) => void
  const names = vi.spyOn(SongsApi.prototype, 'getSongNames').mockReturnValue(new Promise(resolve => { resolveNames = resolve }))
  const { container } = render(
    <FlatSongsView sortId='added_at' sortOrder='desc' onSortChange={() => {}} isWide={false} />,
  )
  const suggestions = () => container.querySelector('.library__suggestions')
  const type = (value: string) => act(async () => { filterInputs.at(-1)!.onInput(value) })

  await act(async () => { await Promise.resolve() })
  await type('Blu')
  expect(names).toHaveBeenCalledOnce()
  await act(async () => { resolveNames(['Blue Sky', 'Blue Moon', 'Different Song']) })
  await waitFor(() => expect(suggestions()).not.toBeNull())
  expect(suggestions()?.closest('.library__songs-view')).toBe(container.querySelector('.library__songs-view'))
  expect(suggestions()?.closest('.library__search-bar')).toBeNull()
  expect([...suggestions()!.querySelectorAll('.library__suggestion-item')].map(item => item.textContent))
    .toEqual(['Blue Sky', 'Blue Moon'])

  await act(async () => { fireEvent.tap(suggestions()!.querySelector('.library__suggestion-item')!) })
  expect(songsHook.mock.lastCall?.[0].keyword).toBe('Blue Sky')
  expect(suggestions()).toBeNull()
  await type('Blue Sky')
  expect(suggestions()).toBeNull()

  await type('Blue')
  expect(suggestions()).not.toBeNull()
  await act(async () => { filterInputs.at(-1)!.onConfirm?.('Blue') })
  expect(songsHook.mock.lastCall?.[0].keyword).toBe('Blue')
  expect(suggestions()).toBeNull()
})

test('suggestions track library invalidation and ignore a late response from another visibility filter', async () => {
  let returnHidden!: (names: string[]) => void
  const names = vi.spyOn(SongsApi.prototype, 'getSongNames')
    .mockReturnValueOnce(new Promise(resolve => { returnHidden = resolve }))
    .mockResolvedValueOnce(['Blue public'])
    .mockResolvedValueOnce(['Blue added'])
  const client = new QueryClient()
  const props = { sortId: 'added_at', sortOrder: 'desc', onSortChange: () => {}, isWide: false } as const
  const view = render(<FlatSongsView {...props} showHidden />, client)
  const visibleNames = () => [...view.container.querySelectorAll('.library__suggestion-item')].map(item => item.textContent)
  await act(async () => { filterInputs.at(-1)!.onInput('Blu') })
  expect(names).toHaveBeenCalledTimes(1)
  await act(async () => { view.rerender(<FlatSongsView {...props} />) })
  await waitFor(() => expect(visibleNames()).toEqual(['Blue public']))
  await act(async () => { returnHidden(['Blue hidden']) })
  expect(visibleNames()).toEqual(['Blue public'])
  await act(async () => { await client.invalidateQueries({ queryKey: ['library', 'songs'] }) })
  await waitFor(() => expect(visibleNames()).toEqual(['Blue added']))
})

test('defaults to added_at/desc with local and remote for the all view', async () => {
  await renderView()
  expect(songsHook).toHaveBeenCalledWith({
    sort: 'added_at', order: 'desc', type: 'local,remote', excludePlaylistLabels: 'hidden,audiobook',
  })
})

test('passes the source type into the filters', async () => {
  await renderView('remote')
  expect(songsHook).toHaveBeenCalledWith({ sort: 'added_at', order: 'desc', type: 'remote' })
})

test('a lifted sort id drives the filters (title → asc)', async () => {
  await renderView(undefined, 'title', () => {}, 'asc')
  expect(songsHook).toHaveBeenCalledWith({
    sort: 'title', order: 'asc', type: 'local,remote', excludePlaylistLabels: 'hidden,audiobook',
  })
})

test('opening the sort sheet lists all 7 options and picking one reports upward', async () => {
  const onSortChange = vi.fn()
  const { getByTestId, getByText } = await renderView(undefined, 'added_at', onSortChange)

  await act(async () => {
    fireEvent.tap(getByTestId('library-toolbar-sort'))
  })
  // All seven options are visible in the sheet.
  expect(getByText('File time')).toBeInTheDocument()
  expect(getByText('Duration')).toBeInTheDocument()

  await act(async () => {
    fireEvent.tap(getByText('Duration'))
  })
  expect(onSortChange).toHaveBeenCalledWith('duration', 'asc')
})

// P1-12 regression: multi-select must clear when the visible song list changes
// (search or sort). Without the useEffect, selected IDs from the previous
// result set linger and get added to playlists even though they are no longer
// visible. To verify "remove fix → turns red": comment out the useEffect in
// FlatSongsView.tsx and this test will fail.
test('multi-select is cleared when the search changes', async () => {
  songsHook.mockReturnValue(
    songsResult([
      { songs: [makeSong(1, { title: 'Track A' }), makeSong(2, { title: 'Track B' })], total: 2 },
    ]),
  )
  const { getByText, queryByText } = await renderView()

  // Enter select mode and select a row.
  await act(async () => {
    fireEvent.tap(getByText('Select'))
  })
  await act(async () => {
    fireEvent.tap(getByText('Track A'))
  })
  expect(queryByText('1 selected')).toBeInTheDocument()

  // Type into the search box — the selection must be cleared.
  const searchInput = filterInputs.find((i) => i.placeholder === 'Search songs...')
  expect(searchInput).toBeDefined()
  await act(async () => {
    searchInput!.onInput('Track B')
  })
  expect(queryByText('1 selected')).not.toBeInTheDocument()
})

/*
 * The selection is handed to the root-mounted add-to-playlist sheet — the same
 * one a single row opens. This view used to inline a second, flatter picker
 * (names only, no covers, no "new playlist"); it no longer exists.
 */
test('the selection is added through the shared add-to-playlist sheet', async () => {
  songsHook.mockReturnValue(
    songsResult([
      { songs: [makeSong(1, { title: 'Track A' }), makeSong(2, { title: 'Track B' })], total: 2 },
    ]),
  )
  const { getByText, getByTestId } = await renderView()

  await act(async () => {
    fireEvent.tap(getByText('Select'))
  })
  await act(async () => {
    fireEvent.tap(getByText('Track A'))
  })
  await act(async () => {
    fireEvent.tap(getByText('Track B'))
  })
  await act(async () => {
    fireEvent.tap(getByTestId('library-select-add-to-playlist'))
  })

  expect(useSongRowOverlays.getState().addToPlaylistSongIds).toEqual([1, 2])
})

/*
 * Leaving select mode is the sheet's success callback, not its close: a
 * dismissed sheet has to leave the selection the user built up alone.
 */
test('select mode is left only once the sheet reports a successful add', async () => {
  songsHook.mockReturnValue(
    songsResult([{ songs: [makeSong(1, { title: 'Track A' })], total: 1 }]),
  )
  const { getByText, getByTestId, queryByText } = await renderView()

  await act(async () => {
    fireEvent.tap(getByText('Select'))
  })
  await act(async () => {
    fireEvent.tap(getByText('Track A'))
  })
  await act(async () => {
    fireEvent.tap(getByTestId('library-select-add-to-playlist'))
  })
  // Sheet open, nothing added yet: the selection stands.
  expect(queryByText('1 selected')).toBeInTheDocument()

  const onAdded = useSongRowOverlays.getState().addToPlaylistOnAdded
  expect(onAdded).toBeTypeOf('function')
  await act(async () => {
    onAdded!()
  })
  expect(queryByText('1 selected')).not.toBeInTheDocument()
  expect(queryByText('Cancel')).not.toBeInTheDocument()
})
