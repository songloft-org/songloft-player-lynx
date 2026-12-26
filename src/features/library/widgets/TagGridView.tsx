import { verticalScrollProps } from '../../../shared/ui/vertical-scroll.js'
import { useState } from '@lynx-js/react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Input } from '@lynx-js/lynx-ui-input'

import type { SongTag } from '../../../models/song-tag.js'
import { useScrollNotifier } from '../../../shared/nav/scroll-visibility.js'
import { useScrollMemory } from '../../../shared/nav/scroll-memory.js'
import { useDebounce } from '../data/use-debounce.js'
import { flattenTags, useTagListInfiniteQuery } from '../data/song-tags-query.js'
import {
  ALL_MUSIC_TYPE,
  MUSIC_EXCLUDE_PLAYLIST_LABELS,
  getSongsApi,
} from '../api/index.js'
import { playAllWithBackgroundFill } from '../../player/data/play-all.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { MediaListItem } from '../../../shared/ui/MediaListItem.js'
import { GridSpacers } from '../../../shared/ui/GridSpacers.js'
import { buildCoverUrl } from '../../../core/network/url-helper.js'
import { TagCard } from './TagCard.js'
import { LibraryStateMessage } from './LibraryStateMessage.js'
import { TagRenameDialog } from './TagRenameDialog.js'
import { TagDeleteDialog } from './TagDeleteDialog.js'
import './TagGridView.css'

const DEBOUNCE_MS = 350

export interface TagGridViewProps {
  viewMode?: 'grid' | 'list'
}

export function TagGridView({ viewMode = 'grid' }: TagGridViewProps) {
  const navigate = useNavigate()
  const { onScroll: onScrollEdge } = useScrollNotifier()
  const { initialOffset, onScroll: onScrollMemory } = useScrollMemory('tags')
  const { t } = useTranslation()
  const [searchText, setSearchText] = useState('')
  const keyword = useDebounce(searchText, DEBOUNCE_MS).trim()

  const query = useTagListInfiniteQuery(keyword)
  const tags = flattenTags(query.data?.pages)

  const [renameTag, setRenameTag] = useState<SongTag | null>(null)
  const [deleteTag, setDeleteTag] = useState<SongTag | null>(null)

  const onPlayAll = async (tag: SongTag) => {
    try {
      const started = await playAllWithBackgroundFill(
        (offset, limit) => getSongsApi().getSongs({
          type: ALL_MUSIC_TYPE,
          excludePlaylistLabels: MUSIC_EXCLUDE_PLAYLIST_LABELS,
          tagId: tag.id,
        }, { limit, offset }),
        { type: 'tag' as const, key: String(tag.id) },
      )
      if (!started) toast.show(t('playlist.emptyPlaylist'))
    } catch {
      toast.error(t('playlist.playFailed'))
    }
  }

  const navigateToTag = (tag: SongTag) => {
    navigate({
      to: '/library/tags/$tagId',
      params: { tagId: String(tag.id) },
      search: { name: tag.name, cover: tag.coverUrl || undefined, view: tag.playlistCount > 0 ? 'playlists' : 'songs' },
    })
  }

  return (
    <view className='library__facets'>
      <view className='library__search-bar'>
        <Input
          className='library__search-input'
          placeholder={t('songTag.searchPlaceholder')}
          value={searchText}
          onInput={(value: string) => setSearchText(value)}
        />
      </view>

      {query.isLoading
        ? <LibraryStateMessage text={t('common.loading')} />
        : query.isError && tags.length === 0
          ? <LibraryStateMessage text={t('library.categoriesError')} tone='error' />
          : tags.length === 0
            ? <LibraryStateMessage text={keyword ? t('library.noCategoryMatch') : t('songTag.noTags')} />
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
                  {tags.map((tag: SongTag) =>
                    viewMode === 'list'
                      ? (
                        <MediaListItem
                          key={`tag:${tag.id}`}
                          name={tag.name}
                          subtitle={t(
                            tag.songCount === 1 ? 'common.songCountOne' : 'common.songCountOther',
                            { count: tag.songCount },
                          ) + (tag.playlistCount > 0 ? ` · ${t('songTag.playlistCount', { count: tag.playlistCount })}` : '')}
                          coverUrl={tag.coverUrl ? buildCoverUrl(tag.coverUrl) : undefined}
                          onTap={() => navigateToTag(tag)}
                          onPlayAll={() => { void onPlayAll(tag) }}
                          onMore={() => setRenameTag(tag)}
                        />
                      )
                      : (
                        <TagCard
                          key={`tag:${tag.id}`}
                          tag={tag}
                          onTap={navigateToTag}
                          onPlayAll={onPlayAll}
                        />
                      ))}
                  {viewMode === 'list' ? null : <GridSpacers />}
                </view>
                              <view className='library__nav-inset' />
</scroll-view>
            )}

      {renameTag
        ? (
          <TagRenameDialog
            tag={renameTag}
            onClose={() => setRenameTag(null)}
            onDelete={() => { setDeleteTag(renameTag); setRenameTag(null) }}
          />
        )
        : null}

      {deleteTag
        ? <TagDeleteDialog tag={deleteTag} onClose={() => setDeleteTag(null)} />
        : null}
    </view>
  )
}
