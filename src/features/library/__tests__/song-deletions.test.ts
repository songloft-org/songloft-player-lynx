import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { expect, test, vi } from 'vitest'
import { commitSongDeletion, setDeleting, trackPlaylistDeletes } from '../data/song-deletions.js'

test('a confirmed delete shifts cached offsets without replaying 101 pages', async () => {
  const client = new QueryClient()
  const queryKey = ['playlist', 'songs', 7, {}]
  const queryFn = vi.fn()
  const pages = Array.from({ length: 101 }, (_, page) => ({
    total: 10100,
    songs: Array.from({ length: 100 }, (_, i) => ({ id: page * 100 + i })),
  }))
  const pageParams = pages.map((_, i) => ({ offset: i * 100, limit: 100 }))
  client.setQueryData(queryKey, { pages, pageParams })
  const observer = new QueryObserver(client, { queryKey, queryFn, staleTime: Infinity })
  const unsubscribe = observer.subscribe(() => {})
  try {
    const load = trackPlaylistDeletes()
    setDeleting(5000, true)
    await commitSongDeletion(client, 5000)
    setDeleting(5000, false)
    expect(load.ids.has(5000)).toBe(true)
    load.release()
    const data = client.getQueryData<{ pages: typeof pages; pageParams: typeof pageParams }>(queryKey)!
    expect(data.pages[50].songs[0].id).toBe(5001)
    expect(data.pages[0].total).toBe(10099)
    expect(data.pageParams[100].offset).toBe(9999)
    expect(queryFn).not.toHaveBeenCalled()
  } finally {
    unsubscribe()
    client.clear()
  }
})
