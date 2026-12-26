import { verticalScrollProps } from '../../../shared/ui/vertical-scroll.js'
import { useState } from '@lynx-js/react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Input } from '@lynx-js/lynx-ui-input'

import type { SongFacet } from '../../../models/song.js'
import { useScrollNotifier } from '../../../shared/nav/scroll-visibility.js'
import { useScrollMemory } from '../../../shared/nav/scroll-memory.js'
import { flattenFacets } from '../data/pagination.js'
import { useDebounce } from '../data/use-debounce.js'
import { useFacetsInfiniteQuery } from '../data/songs-query.js'
import type { LibraryViewKey } from '../domain/library-views.js'
import {
  ALL_MUSIC_TYPE,
  MUSIC_EXCLUDE_PLAYLIST_LABELS,
  getSongsApi,
} from '../api/index.js'
import { playAllWithBackgroundFill } from '../../player/data/play-all.js'
import { facetContext } from '../../player/domain/playback-context.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { MediaListItem } from '../../../shared/ui/MediaListItem.js'
import { GridSpacers } from '../../../shared/ui/GridSpacers.js'
import { buildCoverUrl } from '../../../core/network/url-helper.js'
import { FacetCard } from './FacetCard.js'
import { LibraryStateMessage } from './LibraryStateMessage.js'

const DEBOUNCE_MS = 350

export interface FacetGridViewProps {
  /** The facet dimension to aggregate (`artist` / `album` / `genre` / …). */
  field: LibraryViewKey
  viewMode?: 'grid' | 'list'
}

/**
 * The category grid — one of the three content kinds in the 14-view library
 * (the `facets` group). Shows every aggregated value of `field` as a card,
 * with a server-side search box (the `/songs/facets` endpoint takes `keyword`;
 * the pre-refactor view wired the param but never exposed it). Dimension
 * selection lives in the view switcher now, so this renders a single field.
 */
export function FacetGridView({ field, viewMode = 'grid' }: FacetGridViewProps) {
  const navigate = useNavigate()
  const { onScroll: onScrollEdge } = useScrollNotifier()
  const { initialOffset, onScroll: onScrollMemory } = useScrollMemory(`facet-${field}`)
  const { t } = useTranslation()
  const [searchText, setSearchText] = useState('')
  const keyword = useDebounce(searchText, DEBOUNCE_MS).trim()

  const query = useFacetsInfiniteQuery(field, keyword)

  const onPlayAll = async (facet: SongFacet) => {
    const filters: Record<string, string> = {
      type: ALL_MUSIC_TYPE,
      exclude_playlist_labels: MUSIC_EXCLUDE_PLAYLIST_LABELS,
      [field]: facet.value,
    }
    try {
      const started = await playAllWithBackgroundFill(
        (offset, limit) => getSongsApi().getSongs(filters, { limit, offset }),
        facetContext(field, facet.value),
      )
      if (!started) toast.show(t('playlist.emptyPlaylist'))
    } catch {
      toast.error(t('playlist.playFailed'))
    }
  }
  const facets = flattenFacets(query.data?.pages)

  // Dynamic search placeholder — scoped to the current facet dimension.
  const searchPlaceholder =
    field === 'artist' ? t('library.searchArtistPlaceholder') :
    field === 'album' ? t('library.searchAlbumPlaceholder') :
    field === 'genre' ? t('library.searchGenrePlaceholder') :
    field === 'year' || field === 'decade' ? t('library.searchYearPlaceholder') :
    t('library.categorySearchPlaceholder')

  return (
    <view className='library__facets'>
      <view className='library__search-bar'>
        <Input
          className='library__search-input'
          placeholder={searchPlaceholder}
          value={searchText}
          onInput={(value: string) => setSearchText(value)}
        />
      </view>

      {query.isLoading
        ? <LibraryStateMessage text={t('library.loadingCategories')} />
        : query.isError && facets.length === 0
          ? <LibraryStateMessage text={t('library.categoriesError')} tone='error' />
          : facets.length === 0
            ? (
              <LibraryStateMessage
                text={keyword ? t('library.noCategoryMatch') : t('library.noCategories')}
              />
            )
            : (
              <scroll-view
                className='library__grid-scroll'
                {...verticalScrollProps()}
                lower-threshold={200}
                initial-scroll-offset={initialOffset}
                bindscroll={(event) => { onScrollEdge(event); onScrollMemory(event) }}
                bindscrolltolower={() => {
                  if (query.hasNextPage && !query.isFetchingNextPage) {
                    void query.fetchNextPage()
                  }
                }}
              >
                <view className={viewMode === 'list' ? 'library__facet-list' : 'library__grid'}>
                  {facets.map((facet: SongFacet) =>
                    viewMode === 'list'
                      ? (
                        <MediaListItem
                          key={`${field}:${facet.value}`}
                          name={facet.value || t('common.unknown')}
                          subtitle={t(
                            facet.count === 1 ? 'common.songCountOne' : 'common.songCountOther',
                            { count: facet.count },
                          )}
                          coverUrl={facet.coverUrl ? buildCoverUrl(facet.coverUrl) : undefined}
                          onTap={() =>
                            navigate({
                              to: '/library/category/$field',
                              params: { field },
                              search: { value: facet.value, cover: facet.coverUrl },
                            })}
                          onPlayAll={() => { void onPlayAll(facet) }}
                        />
                      )
                      : (
                        <FacetCard
                          key={`${field}:${facet.value}`}
                          facet={facet}
                          onPlayAll={onPlayAll}
                          onTap={(f) =>
                            navigate({
                              to: '/library/category/$field',
                              params: { field },
                              search: { value: f.value, cover: f.coverUrl },
                            })}
                        />
                      ))}
                  {viewMode === 'list' ? null : <GridSpacers />}
                </view>
                              <view className='library__nav-inset' />
</scroll-view>
            )}
    </view>
  )
}
