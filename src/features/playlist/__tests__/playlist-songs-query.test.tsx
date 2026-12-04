import type { ReactNode } from '@lynx-js/react'
import { act, renderHook, waitFor } from '@lynx-js/react/testing-library'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, test, vi } from 'vitest'

const getPlaylistSongs = vi.hoisted(() => vi.fn())
vi.mock('../api/index.js', () => ({ getPlaylistApi: () => ({ getPlaylistSongs }) }))

const { usePlaylistSongsInfiniteQuery } = await import('../data/playlist-query.js')

function setupPlaylist(total: number, allowDirectSeek = false) {
  getPlaylistSongs.mockClear()
  getPlaylistSongs.mockImplementation(async (_id, _filters, { offset, limit }) => ({
    total,
    songs: Array.from({ length: Math.min(limit, total - offset) }, (_, index) => ({ id: offset + index + 1 })),
  }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result, unmount } = renderHook(
    () => usePlaylistSongsInfiniteQuery(12, { keyword: 'QA' }, allowDirectSeek), { wrapper },
  )
  const requestedPages = () => getPlaylistSongs.mock.calls.map(call => call[2])
  const loadedIds = () => result.current.query.data?.pages.flatMap(page => page.songs.map(song => song.id))
  const cleanup = () => { unmount(); client.clear() }
  return { result, requestedPages, loadedIds, cleanup }
}

test('a seek batches the gap, preserves song order during refetch, and keeps ordinary paging small', async () => {
  const { result, requestedPages, loadedIds, cleanup } = setupPlaylist(2200)
  try {
    await waitFor(() => expect(loadedIds()).toHaveLength(20))
    await act(async () => { await result.current.query.fetchNextPage() })
    await act(async () => { await result.current.fetchThroughIndex(1800) })
    await act(async () => { await result.current.fetchThroughIndex(1800) })
    const firstPages = [{ offset: 0, limit: 20 }, { offset: 20, limit: 100 },
      { offset: 120, limit: 1000 }, { offset: 1120, limit: 701 }]
    expect(requestedPages()).toEqual(firstPages)
    await waitFor(() => expect(loadedIds()).toHaveLength(1821))
    expect(loadedIds()).toEqual(Array.from({ length: 1821 }, (_, index) => index + 1))
    await act(async () => { await result.current.query.refetch() })
    expect(requestedPages().slice(4)).toEqual(firstPages)
    await act(async () => { await result.current.query.fetchNextPage() })
    expect(requestedPages().at(-1)).toEqual({ offset: 1821, limit: 100 })
  } finally {
    cleanup()
  }
})

test('a distant seek loads one page around the target and can then page in either direction', async () => {
  const { result, requestedPages, loadedIds, cleanup } = setupPlaylist(10_000, true)
  try {
    await waitFor(() => expect(loadedIds()).toHaveLength(20))
    const data = result.current.query.data!
    Object.defineProperty(data.pages, 'at', { value: undefined })
    Object.defineProperty(data.pageParams, 'at', { value: undefined })
    await act(async () => { await result.current.fetchThroughIndex(7000) })
    await waitFor(() => expect(result.current.offset).toBe(6950))
    expect(requestedPages()).toEqual([{ offset: 0, limit: 20 }, { offset: 6950, limit: 100 }])
    expect(loadedIds()).toContain(7001)
    await act(async () => { await result.current.query.fetchPreviousPage() })
    await waitFor(() => expect(result.current.offset).toBe(6850))
    await act(async () => { await result.current.query.fetchNextPage() })
    await waitFor(() => expect(loadedIds()).toHaveLength(300))
    expect(loadedIds()).toEqual(Array.from({ length: 300 }, (_, index) => 6851 + index))
    expect(requestedPages().slice(-2)).toEqual([{ offset: 6850, limit: 100 }, { offset: 7050, limit: 100 }])
    await act(async () => { await result.current.fetchThroughIndex(9999, () => false) })
    expect(result.current.offset).toBe(6850)
    await act(async () => { await result.current.fetchThroughIndex(9999) })
    await waitFor(() => expect(result.current.offset).toBe(9900))
    expect(requestedPages().at(-1)).toEqual({ offset: 9900, limit: 100 })
    expect(loadedIds()?.at(-1)).toBe(10_000)
    await act(async () => { await result.current.fetchThroughIndex(0) })
    await waitFor(() => expect(result.current.offset).toBe(0))
    expect(loadedIds()?.[0]).toBe(1)
  } finally {
    cleanup()
  }
})
