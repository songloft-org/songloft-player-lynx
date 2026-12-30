import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from '@lynx-js/react'
import { createStore } from 'zustand/vanilla'
import type { Song, SongListResponse } from '../../../models/song.js'

export const deletingSongs = createStore<ReadonlySet<number>>(() => new Set<number>())

// A playlist load may span the entire DELETE request. Keep successful removals
// hidden for that load even after the visible queries have refreshed.
const loads = new Set<Set<number>>()

export function trackPlaylistDeletes() {
  const ids = new Set(deletingSongs.getState())
  loads.add(ids)
  return { ids, release: () => loads.delete(ids) }
}

export function setDeleting(id: number, pending: boolean, failed = false) {
  const ids = new Set(deletingSongs.getState())
  if (pending) ids.add(id)
  else ids.delete(id)
  for (const load of loads) {
    if (pending) load.add(id)
    else if (failed) load.delete(id)
  }
  deletingSongs.setState(ids, true)
}

export function visibleSongs(songs: Song[], hidden: ReadonlySet<number>) {
  return hidden.size ? songs.filter(song => !hidden.has(song.id)) : songs
}

export function useDeletingSongs() {
  return useSyncExternalStore(deletingSongs.subscribe, deletingSongs.getState)
}

type PageParam = number | { offset: number; limit: number }
type SongPages = InfiniteData<SongListResponse, PageParam>

// An infinite-query refetch walks every loaded page. For an idle list containing
// the row we already know the exact edit, including the shifted page offsets.
export async function commitSongDeletion(client: QueryClient, id: number) {
  const patched = new Set<string>()
  for (const query of client.getQueryCache().findAll({ type: 'active', fetchStatus: 'idle' })) {
    const [domain, kind, filter] = query.queryKey
    if ((domain !== 'library' && domain !== 'playlist') || kind !== 'songs' || filter === 'names') continue
    const data = query.state.data as SongPages | undefined
    if (!data?.pages || data.pages.length < 2) continue
    const index = data.pages.findIndex(page => page.songs.some(song => song.id === id))
    if (index < 0 || data.pages[index].songs.length === 1) continue
    client.setQueryData<SongPages>(query.queryKey, {
      pages: data.pages.map((page, i) => ({
        total: page.total - 1,
        songs: i === index ? page.songs.filter(song => song.id !== id) : page.songs,
      })),
      pageParams: data.pageParams.map((param, i) => {
        if (i <= index) return param
        return typeof param === 'number' ? param - 1 : { ...param, offset: param.offset - 1 }
      }),
    })
    patched.add(query.queryHash)
  }
  await Promise.all(['library', 'playlist'].map(domain => client.invalidateQueries({
    queryKey: [domain],
    predicate: query => !patched.has(query.queryHash),
  })))
}
