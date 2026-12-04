import { useInfiniteQuery, useQuery } from '@tanstack/react-query'

import { defaultPageSize, songContinuationPageSize } from '../../../core/config/constants.js'
import {
  ALL_MUSIC_TYPE,
  MUSIC_EXCLUDE_PLAYLIST_LABELS,
  getSongsApi,
  type SongsFilters,
} from '../api/index.js'
import {
  facetsNextPageParam,
  songsNextPageParam,
} from './pagination.js'

/**
 * TanStack Query integration for the library feature — this is roadmap R11's
 * `useInfiniteQuery` landing in a real feature (batch 4 also mounts the
 * `QueryClientProvider` for the first time; see `src/App.tsx`).
 *
 * Both flows page by `offset`/`limit`: `initialPageParam` is `0`, `queryFn`
 * fetches the page at that offset, and `getNextPageParam` (the pure helpers in
 * `./pagination`) advances to the accumulated count while it is below `total`,
 * returning `undefined` at the end so `hasNextPage` flips false. The `queryKey`
 * embeds the active filters so changing a filter starts a fresh cache entry.
 */

/** Stable query-key factory (filters/field participate in cache identity). */
export const libraryQueryKeys = {
  songs: (filters: SongsFilters) => ['library', 'songs', filters] as const,
  songNames: (filters: Pick<SongsFilters, 'type' | 'excludePlaylistLabels'>) =>
    ['library', 'songs', 'names', filters] as const,
  facets: (field: string, keyword: string) =>
    ['library', 'facets', field, keyword] as const,
  /**
   * Library totals. Deliberately under the same `['library']` prefix as the
   * lists: the scan-completion effect (batch 19) invalidates `['library',
   * 'stats']` along with songs/facets, so finishing an import refreshes the
   * home stats too.
   */
  stats: () => ['library', 'stats'] as const,
}

/** Song writes and completed scans invalidate names along with the song list. */
export function useSongNamesQuery(
  filters: Pick<SongsFilters, 'type' | 'excludePlaylistLabels'>,
  enabled: boolean,
) {
  return useQuery({
    queryKey: libraryQueryKeys.songNames(filters),
    queryFn: () => getSongsApi().getSongNames('title', filters),
    enabled,
  })
}

/** Infinite songs list for the given filters (flat "songs" view). */
export function useSongsInfiniteQuery(filters: SongsFilters) {
  return useInfiniteQuery({
    queryKey: libraryQueryKeys.songs(filters),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getSongsApi().getSongs(filters, {
        limit: pageParam === 0 ? defaultPageSize : songContinuationPageSize,
        offset: pageParam,
      }),
    getNextPageParam: songsNextPageParam,
  })
}

/** Infinite facet grid for a single dimension (`genre` / `artist` / `album`…).
 * `field === ''` means "no facet view is selected" — the query stays disabled
 * rather than firing a guaranteed-400 request at `/songs/facets?field=`. */
export function useFacetsInfiniteQuery(field: string, keyword = '') {
  return useInfiniteQuery({
    queryKey: libraryQueryKeys.facets(field, keyword),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getSongsApi().getFacets(field, {
        keyword: keyword || undefined,
        type: ALL_MUSIC_TYPE,
        excludePlaylistLabels: MUSIC_EXCLUDE_PLAYLIST_LABELS,
        limit: defaultPageSize,
        offset: pageParam,
      }),
    getNextPageParam: facetsNextPageParam,
    enabled: field !== '',
  })
}
