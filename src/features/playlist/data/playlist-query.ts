import { useCallback, useEffect, useRef, useState } from '@lynx-js/react'
import { hashKey, useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'

import { defaultPageSize, songContinuationPageSize } from '../../../core/config/constants.js'
import type { SongListResponse } from '../../../models/song.js'
import {
  getPlaylistApi,
  type PlaylistsFilters,
  type PlaylistSongsFilters,
} from '../api/index.js'
import { playlistsNextPageParam } from './pagination.js'

/**
 * TanStack Query integration for the playlist feature, following the batch-4
 * library pattern: infinite lists page by `offset`/`limit` with the pure
 * `getNextPageParam` helpers, and the single-playlist detail uses a plain
 * `useQuery`. Query keys embed the filters / id so cache identity is stable.
 */

export const playlistQueryKeys = {
  list: (filters: PlaylistsFilters) => ['playlist', 'list', filters] as const,
  detail: (id: number) => ['playlist', 'detail', id] as const,
  songs: (id: number, filters: PlaylistSongsFilters) =>
    ['playlist', 'songs', id, filters] as const,
  /**
   * Every song id in the playlist — the picker's exclusion set. Read from the
   * backend rather than from the loaded pages: the detail list is paged, so
   * its pages cannot answer "is this song already in the playlist?" for any
   * song the user has not scrolled to.
   */
  songIds: (id: number) => ['playlist', 'song-ids', id] as const,
}

/** Infinite playlist list for the given filters. */
export function usePlaylistsInfiniteQuery(filters: PlaylistsFilters = {}, enabled = true) {
  return useInfiniteQuery({
    queryKey: playlistQueryKeys.list(filters),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getPlaylistApi().getPlaylists(filters, {
        limit: defaultPageSize,
        offset: pageParam,
      }),
    getNextPageParam: playlistsNextPageParam,
    enabled,
  })
}

/** Single playlist detail (header metadata). */
export function usePlaylistQuery(id: number) {
  return useQuery({
    queryKey: playlistQueryKeys.detail(id),
    queryFn: () => getPlaylistApi().getPlaylist(id),
    enabled: id > 0,
  })
}

const maxPlaylistSeekPageSize = 1000
const directSeekMinGap = 400
type PlaylistSongsPage = { offset: number; limit: number }
type PlaylistSongsData = InfiniteData<SongListResponse, PlaylistSongsPage>

/** Infinite song list inside a playlist (reuses the songs page accounting). */
export function usePlaylistSongsInfiniteQuery(
  id: number,
  filters: PlaylistSongsFilters = {},
  allowDirectSeek = false,
) {
  const client = useQueryClient()
  const baseKey = playlistQueryKeys.songs(id, filters)
  const scope = hashKey(baseKey)
  const [seekWindow, setSeekWindow] = useState<{ scope: string; offset: number }>()
  const activeScope = useRef(scope)
  activeScope.current = scope
  const resetVersion = useRef(0)
  const anchor = seekWindow?.scope === scope ? seekWindow.offset : 0
  const seek = useRef<{ anchor: number; scope: string; index: number } | null>(null)
  const options = (start: number) => {
    const queryKey = start === 0 ? baseKey : [...baseKey, start] as const
    return {
      queryKey,
      initialPageParam: { offset: start, limit: start === 0 ? defaultPageSize : songContinuationPageSize },
      queryFn: ({ pageParam }: { pageParam: PlaylistSongsPage }) =>
        getPlaylistApi().getPlaylistSongs(id, filters, pageParam),
      getNextPageParam: (last: SongListResponse, pages: SongListResponse[], lastParam: PlaylistSongsPage) => {
        const offset = lastParam.offset + last.songs.length
        if (!last.songs.length || offset >= last.total) return undefined
        // Retain the cached page sizes on refresh while recomputing offsets.
        const previousLimit = client.getQueryData<PlaylistSongsData>(queryKey)?.pageParams[pages.length]?.limit
        const target = seek.current?.scope === scope && seek.current.anchor === start ? seek.current.index : undefined
        const limit = previousLimit ?? (target === undefined
          ? songContinuationPageSize
          : Math.min(maxPlaylistSeekPageSize, last.total - offset,
            Math.max(songContinuationPageSize, target - offset + 1 + defaultPageSize)))
        return { offset, limit }
      },
      getPreviousPageParam: (_: SongListResponse, _pages: SongListResponse[], first: PlaylistSongsPage) => {
        if (!first.offset) return undefined
        const offset = Math.max(0, first.offset - songContinuationPageSize)
        return { offset, limit: first.offset - offset }
      },
    }
  }
  const query = useInfiniteQuery<SongListResponse, Error, PlaylistSongsData,
    ReturnType<typeof options>['queryKey'], PlaylistSongsPage>({ ...options(anchor), enabled: id > 0 })
  const offset = query.data?.pageParams[0]?.offset ?? 0
  const resetSeekWindow = useCallback(() => {
    resetVersion.current++
    setSeekWindow(undefined)
  }, [])
  useEffect(() => {
    if (anchor && query.data?.pages[0]?.songs.length === 0) resetSeekWindow()
  }, [anchor, query.data, resetSeekWindow])
  const { fetchNextPage } = query
  async function fetchThroughIndex(index: number, isCurrent = () => true, direct = false): Promise<unknown> {
    const data = query.data
    const lastPageIndex = (data?.pages.length ?? 0) - 1
    const last = data?.pages[lastPageIndex]
    const lastOffset = data?.pageParams[lastPageIndex]?.offset ?? 0
    if (allowDirectSeek && last && (direct || index < offset || index >= lastOffset + last.songs.length + directSeekMinGap)) {
      const version = resetVersion.current
      const start = Math.max(direct && index >= defaultPageSize ? 1 : 0, Math.min(index - songContinuationPageSize / 2, last.total - songContinuationPageSize))
      const targetPage = await client.fetchInfiniteQuery(options(start))
      if (activeScope.current !== scope || version !== resetVersion.current || !isCurrent()) return
      if (!targetPage.pages[0]?.songs.length) throw new Error('Empty playlist seek page')
      setSeekWindow(start === 0 ? undefined : { scope, offset: start })
      return
    }
    const request = { scope, anchor, index }
    seek.current = request
    try {
      return await fetchNextPage({ cancelRefetch: false })
    } finally {
      if (seek.current === request) seek.current = null
    }
  }
  return { query, offset, fetchThroughIndex, resetSeekWindow }
}
