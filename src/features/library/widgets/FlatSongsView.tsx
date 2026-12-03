import { memo, useCallback, useEffect, useMemo, useRef, useState } from '@lynx-js/react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Input } from '@lynx-js/lynx-ui-input'

import { AppCheckbox } from '../../../shared/ui/AppCheckbox.js'
import { useScrollNotifier } from '../../../shared/nav/scroll-visibility.js'
import type { Song } from '../../../models/song.js'
import {
  ALL_MUSIC_TYPE,
  MUSIC_EXCLUDE_PLAYLIST_LABELS,
  MUSIC_EXCLUDE_PLAYLIST_LABELS_WITH_HIDDEN,
  getSongsApi,
  type SongsFilters,
} from '../api/index.js'
import { flattenSongs } from '../data/pagination.js'
import { useDebounce } from '../data/use-debounce.js'
import { useSongsInfiniteQuery } from '../data/songs-query.js'
import { librarySortFilters, type LibrarySortId, type SortOrder } from '../domain/library-sort.js'
import { usePlayerStore } from '../../player/store/index.js'
import { indexedSongCacheAvailable } from '../../player/data/indexed-song-cache.js'
import { useCacheBatchSubmission } from '../../player/widgets/use-cache-batch.js'
import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { songRowOverlays } from '../../../shared/ui/song-row-overlays.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { SongListRow } from './SongListRow.js'
import { VirtualList } from './VirtualList.js'
import { LibraryToolbar } from './LibraryToolbar.js'
import { LibraryStateMessage } from './LibraryStateMessage.js'

const DEBOUNCE_MS = 350
const songItemKey = (song: Song) => String(song.id)

const SelectableSongRow = memo(function SelectableSongRow({ song, index, selectMode, selected, onTap }: {
  song: Song
  index: number
  selectMode: boolean
  selected: boolean
  onTap: (song: Song, index: number) => void
}) {
  return (
    <view className={selected ? 'library__select-row library__select-row--selected' : 'library__select-row'}>
      {selectMode ? (
        <view className='library__select-box' bindtap={() => onTap(song, index)}>
          <AppCheckbox checked={selected} />
        </view>
      ) : null}
      <view className='library__select-row-content'>
        <SongListRow song={song} index={index} onTap={onTap} selectionMode={selectMode} isSelected={selected} />
      </view>
    </view>
  )
})

export interface FlatSongsViewProps {
  /** Song source filter; the all-music view sends `local,remote`. */
  type?: 'local,remote' | 'local' | 'remote' | 'radio'
  /** Sort choice, lifted to the page so it persists + survives view switches. */
  sortId: LibrarySortId
  /** Current sort direction. */
  sortOrder: SortOrder
  onSortChange: (id: LibrarySortId, order: SortOrder) => void
  /** Wide viewport flag, passed from LibraryPage (above the provider boundary). */
  isWide: boolean
  /** Include songs belonging to hidden playlists. */
  showHidden?: boolean
}

/**
 * The flat, infinitely-scrolling song list — one of the three content kinds in
 * the 14-view library (the `songs` group: all/local/remote/radio). The sort
 * choice is owned by the page (persisted to prefs, kept across view switches);
 * this view only reports changes upward.
 */
export function FlatSongsView({
  type = ALL_MUSIC_TYPE, sortId, sortOrder, onSortChange, isWide, showHidden = false,
}: FlatSongsViewProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const cacheBatch = useCacheBatchSubmission()
  const canCacheBatch = indexedSongCacheAvailable() && type !== 'radio'
  const canBatchRadioMode = type === 'radio'
  const { onScroll: onScrollEdge } = useScrollNotifier()
  const [searchText, setSearchText] = useState('')
  const [dismissedSearch, setDismissedSearch] = useState<string | null>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [selectingAll, setSelectingAll] = useState(false)
  const selectionRequest = useRef(0)

  const debouncedSearch = useDebounce(searchText, DEBOUNCE_MS)
  const nameExcludePlaylistLabels = type === ALL_MUSIC_TYPE
    ? (showHidden ? MUSIC_EXCLUDE_PLAYLIST_LABELS_WITH_HIDDEN : MUSIC_EXCLUDE_PLAYLIST_LABELS)
    : (showHidden ? 'none' : undefined)

  // Autocomplete: fetch names matching prefix for suggestions
  const [namesCache, setNamesCache] = useState<string[]>([])
  const [namesFetchedFor, setNamesFetchedFor] = useState<string | null>(null)

  const filters = useMemo<SongsFilters>(() => {
    const f: SongsFilters = { ...librarySortFilters(sortId, sortOrder) }
    if (type) f.type = type
    if (type === ALL_MUSIC_TYPE) {
      f.excludePlaylistLabels = showHidden
        ? MUSIC_EXCLUDE_PLAYLIST_LABELS_WITH_HIDDEN
        : MUSIC_EXCLUDE_PLAYLIST_LABELS
    } else if (showHidden) {
      f.excludePlaylistLabels = 'none'
    }
    if (debouncedSearch.trim()) f.keyword = debouncedSearch.trim()
    return f
  }, [sortId, sortOrder, debouncedSearch, type, showHidden])

  const selectionContext = useRef({ filters, searchText, selectMode })
  selectionContext.current = { filters, searchText, selectMode }
  useEffect(() => () => { selectionRequest.current++ }, [])

  // Clear multi-select when the visible song list changes (search / sort /
  // source view / visibility). Otherwise selected IDs from the previous result set linger
  // and get added to playlists even though they are no longer visible.
  useEffect(() => {
    setSelected(new Set())
    selectionRequest.current++
    setSelectingAll(false)
  }, [searchText, sortId, sortOrder, type, showHidden])

  const query = useSongsInfiniteQuery(filters)
  // A snapshot from session start went stale as soon as a song was added or
  // removed: suggestions offered deleted songs and missed new ones. Refresh
  // whenever the song list itself changes (writes invalidate that query).
  if (searchText.length >= 2 && namesFetchedFor !== `${query.dataUpdatedAt}:${type}`) {
    setNamesFetchedFor(`${query.dataUpdatedAt}:${type}`)
    void getSongsApi().getSongNames('title', {
      type,
      excludePlaylistLabels: nameExcludePlaylistLabels,
    }).then(setNamesCache).catch(() => {})
  }
  const activeSuggestions = searchText !== dismissedSearch && searchText.length >= 2
    ? namesCache.filter(n => n.toLowerCase().includes(searchText.toLowerCase())).slice(0, 5)
    : []

  const songs = useMemo(() => flattenSongs(query.data?.pages), [query.data?.pages])
  const total = query.data?.pages[0]?.total ?? 0

  /**
   * Queue the rest of the list in the background after playback starts — the
   * visible pages alone would truncate the queue (songloft-player-lynx#9).
   * Call synchronously right after the play call; see the store action's doc
   * for why the snapshot timing matters.
   */
  const fillRemainingQueue = () => {
    if (total <= songs.length) return
    usePlayerStore.getState().loadRemainingSongsForCurrentPlaylist({
      loadedCount: songs.length,
      total,
      fetch: (offset, limit) =>
        getSongsApi().getSongs(filters, { limit, offset }).then((res) => res.songs),
    })
  }

  const onEndReached = () => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage({ cancelRefetch: false })
    }
  }

  const onTapSong = (song: Song, index: number) => {
    if (selectMode) {
      if (selectingAll) return
      selectionRequest.current++
      setSelected(prev => {
        const next = new Set(prev)
        if (next.has(song.id)) next.delete(song.id)
        else next.add(song.id)
        return next
      })
    } else {
      void usePlayerStore.getState().playPlaylist(songs, index)
      fillRemainingQueue()
    }
  }

  // Keep existing rows memoized on page append, while their actions see the
  // current queue, filters and selection mode rather than the first page.
  const songTap = useRef(onTapSong)
  songTap.current = onTapSong
  const handleSongTap = useCallback((song: Song, index: number) => songTap.current(song, index), [])
  const renderSong = useCallback((song: Song, index: number) => (
    <SelectableSongRow song={song} index={index} onTap={handleSongTap}
      selectMode={selectMode} selected={selectMode && selected.has(song.id)} />
  ), [handleSongTap, selectMode, selected])

  const playAll = () => {
    if (songs.length === 0) return
    void usePlayerStore.getState().playAll(songs)
    fillRemainingQueue()
  }

  const enterSelectMode = () => {
    setSelectMode(true)
    setSelected(new Set())
  }

  const exitSelectMode = () => {
    selectionRequest.current++
    setSelectingAll(false)
    setSelectMode(false)
    setSelected(new Set())
  }

  /*
   * The per-song context menu is not listed — `SongListRow` mounts it only while
   * open and registers its own layer (including its two sub-views). Neither is
   * the add-to-playlist sheet: it lives in the root route and arms its own layer
   * when it opens, which is after this one — so back peels the sheet first and
   * the selection survives it.
   */
  useBackHandler(selectMode, () => {
    exitSelectMode()
    return true
  })

  /*
   * The selection goes to the same sheet a single row opens (covers, playlist
   * type, "new playlist", paging) rather than the bare name list this view used
   * to inline. `onAdded` is what makes cancelling non-destructive: only a
   * successful add drops the selection.
   */
  const addSelectedToPlaylist = () => {
    const songIds = Array.from(selected)
    if (songIds.length === 0) return
    songRowOverlays.openAddToPlaylist({ songIds, onAdded: exitSelectMode })
  }

  const allSelected = total > 0 && selected.size >= total
  const toggleSelectAll = async () => {
    if (selectingAll || total === 0 || searchText.trim() !== debouncedSearch.trim()) return
    if (allSelected) { selectionRequest.current++; setSelected(new Set()); return }
    const request = ++selectionRequest.current
    const current = () => request === selectionRequest.current
      && selectionContext.current.filters === filters
      && selectionContext.current.searchText === searchText
      && selectionContext.current.selectMode
    setSelectingAll(true)
    try {
      const { ids } = await getSongsApi().getSongIds(filters)
      if (current()) setSelected(new Set(ids))
    } catch (error) {
      if (current()) toast.error(error instanceof Error ? error.message : String(error))
    } finally {
      if (current()) setSelectingAll(false)
    }
  }

  const deleteSelected = () => {
    if (selectingAll || selected.size === 0) return
    const request = selectionRequest.current
    songRowOverlays.requestBatchDelete({
      songIds: Array.from(selected),
      mayHaveLocalFiles: type !== 'remote' && type !== 'radio'
        && (songs.some(song => selected.has(song.id) && song.type === 'local')
          || selected.size > songs.filter(song => selected.has(song.id)).length),
      onDeleted: () => { if (request === selectionRequest.current) exitSelectMode() },
    })
  }

  const batchRadioMode = () => {
    if (!canBatchRadioMode || selectingAll || selected.size === 0) return
    const request = selectionRequest.current
    songRowOverlays.requestBatchRadioMode({
      songIds: Array.from(selected),
      onUpdated: () => { if (request === selectionRequest.current) exitSelectMode() },
    })
  }

  const cacheSelected = () => {
    if (cacheBatch.busy || selectingAll) return
    const loaded = songs.filter(song => selected.has(song.id))
    if (loaded.length === selected.size) { cacheBatch.beginSongs(loaded); return }
    // Freeze IDs and filters before loading metadata for offscreen selections.
    const ids = new Set(selected)
    cacheBatch.beginSelection({ ids, filters })
  }

  // Build a column-header click handler for a given sort field.
  const columnSort = (id: LibrarySortId) => () => {
    if (id === sortId) {
      onSortChange(id, sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      onSortChange(id, id === 'title' || id === 'artist' || id === 'album' || id === 'duration' ? 'asc' : 'desc')
    }
  }

  // Dynamic search placeholder — tells the user what scope they're searching.
  const searchPlaceholder =
    type === 'local' ? t('library.searchLocalPlaceholder') :
    type === 'remote' ? t('library.searchRemotePlaceholder') :
    type === 'radio' ? t('library.searchRadioPlaceholder') :
    t('library.searchPlaceholder')

  return (
    <view className='library__songs-view'>
      <view className='library__search-bar'>
        <Input
          className='library__search-input'
          placeholder={searchPlaceholder}
          value={searchText}
          confirmType='search'
          onInput={(value) => {
            setSearchText(value)
            // A native input can echo the title after a suggestion fills it.
            setDismissedSearch(dismissed => dismissed === value ? dismissed : null)
          }}
          onConfirm={setDismissedSearch}
        />
      </view>
      {activeSuggestions.length > 0
        ? (
          <view className='library__suggestions'>
            {activeSuggestions.map(title => (
              <view
                key={title}
                className='library__suggestion-item'
                accessibility-element={true}
                accessibility-traits='button'
                accessibility-label={title}
                bindtap={() => {
                  setSearchText(title)
                  setDismissedSearch(title)
                }}
              >
                <text className='library__suggestion-text'>{title}</text>
              </view>
            ))}
          </view>
        )
        : null}

      <LibraryToolbar
        sortId={sortId}
        sortOrder={sortOrder}
        onSortChange={onSortChange}
        onPlayAll={playAll}
        onAdd={() => navigate({ to: '/library/add' })}
        selectMode={selectMode}
        onToggleSelect={selectMode ? exitSelectMode : enterSelectMode}
        hasSongs={songs.length > 0}
      />

      {/* Wide-screen column headers — click to sort.
         Layout mirrors the SongRow wide layout:
           [16px pad] [48px cover] [12px gap] [title flex:1] [artist 140] [album 160] [duration] [...] [16px pad] */}
      {isWide
        ? (
          <view className='library__column-headers'>
            <view className='library__column-header-cover-spacer' />
            <view
              className={`library__column-header library__column-header--title${sortId === 'title' ? ' library__column-header--active' : ''}`}
              bindtap={columnSort('title')}
            >
              <text className='library__column-header-text'>{t('library.columnTitle')}</text>
              {sortId === 'title'
                ? <view className='library__column-header-arrow'><Icon name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={ICON_COLORS.primary} /></view>
                : null}
            </view>
            <view
              className={`library__column-header library__column-header--artist${sortId === 'artist' ? ' library__column-header--active' : ''}`}
              bindtap={columnSort('artist')}
            >
              <text className='library__column-header-text'>{t('library.columnArtist')}</text>
              {sortId === 'artist'
                ? <view className='library__column-header-arrow'><Icon name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={ICON_COLORS.primary} /></view>
                : null}
            </view>
            <view
              className={`library__column-header library__column-header--album${sortId === 'album' ? ' library__column-header--active' : ''}`}
              bindtap={columnSort('album')}
            >
              <text className='library__column-header-text'>{t('library.columnAlbum')}</text>
              {sortId === 'album'
                ? <view className='library__column-header-arrow'><Icon name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={ICON_COLORS.primary} /></view>
                : null}
            </view>
            <view
              className={`library__column-header library__column-header--duration${sortId === 'duration' ? ' library__column-header--active' : ''}`}
              bindtap={columnSort('duration')}
            >
              <text className='library__column-header-text'>{t('library.columnDuration')}</text>
              {sortId === 'duration'
                ? <view className='library__column-header-arrow'><Icon name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={10} color={ICON_COLORS.primary} /></view>
                : null}
            </view>
          </view>
        )
        : null}

      {query.isLoading
        ? <LibraryStateMessage text={t('library.loadingSongs')} />
        : query.isError && songs.length === 0
          ? <LibraryStateMessage text={t('library.songsError')} tone='error' />
          : songs.length === 0
            ? (
              <LibraryStateMessage
                text={debouncedSearch ? t('library.noSearchResults') : t('library.noSongs')}
                subtext={debouncedSearch ? undefined : t('library.noSongsSubtitle')}
                actionLabel={debouncedSearch ? undefined : t('library.addSongs')}
                onAction={debouncedSearch ? undefined : () => navigate({ to: '/library/add' })}
              />
            )
            : (
              <VirtualList<Song>
                className='library__list'
                estimatedItemHeight={64}
                lowerThreshold={768}
                items={songs}
                itemKey={songItemKey}
                onScroll={onScrollEdge}
                renderItem={renderSong}
                onEndReached={onEndReached}
                footer={
                  <view className='library__nav-inset'>
                    {query.isFetchingNextPage ? (
                      <view className='library__footer'>
                        <text className='library__footer-text'>{t('common.loadingMore')}</text>
                      </view>
                    ) : null}
                  </view>
                }
              />
            )}

      {selectMode
        ? (
          <view className='library__select-toolbar'>
            <text className='library__select-toolbar-count'>
              {t('library.selectedCount', { count: selected.size })}
            </text>
            <view
              className={selectingAll || total === 0 ? 'library__select-toolbar-btn library__select-toolbar-btn--disabled' : 'library__select-toolbar-btn'}
              bindtap={() => { void toggleSelectAll() }}
              accessibility-element={true}
              accessibility-traits='button'
              accessibility-label={t(allSelected ? 'library.deselectAll' : 'library.selectAll')}
              data-testid='library-select-all'
            >
              <text className='library__select-toolbar-btn-text'>{selectingAll ? t('common.loading') : t(allSelected ? 'library.deselectAll' : 'library.selectAll')}</text>
            </view>
            <view
              className={selectingAll || selected.size === 0 ? 'library__select-toolbar-btn library__select-toolbar-btn--danger library__select-toolbar-btn--disabled' : 'library__select-toolbar-btn library__select-toolbar-btn--danger'}
              bindtap={deleteSelected}
              accessibility-element={true}
              accessibility-traits='button'
              accessibility-label={t('library.deleteSelected')}
              data-testid='library-select-delete'
            >
              <text className='library__select-toolbar-btn-text'>{t('library.deleteSelected')}</text>
            </view>
            <view
              className={selectingAll || selected.size === 0 ? 'library__select-toolbar-btn library__select-toolbar-btn--disabled' : 'library__select-toolbar-btn'}
              bindtap={() => { if (!selectingAll) addSelectedToPlaylist() }}
              data-testid='library-select-add-to-playlist'
            >
              <text className='library__select-toolbar-btn-text'>{t('library.addToPlaylist')}</text>
            </view>
            {canBatchRadioMode
              ? (
                <view
                  className={selectingAll || selected.size === 0 ? 'library__select-toolbar-btn library__select-toolbar-btn--disabled' : 'library__select-toolbar-btn'}
                  bindtap={batchRadioMode}
                  data-testid='library-select-radio-mode'
                >
                  <text className='library__select-toolbar-btn-text'>{t('library.batchRadioMode')}</text>
                </view>
              )
              : null}
            {canCacheBatch && <view
              className={cacheBatch.busy || selectingAll || selected.size === 0 ? 'library__select-toolbar-btn library__select-toolbar-btn--disabled' : 'library__select-toolbar-btn'}
              bindtap={() => { if (selected.size > 0) cacheSelected() }}
              data-testid='library-select-cache'>
              <text className='library__select-toolbar-btn-text'>{cacheBatch.busy ? t('common.loading') : t('player.cacheToDevice')}</text>
            </view>}
          </view>
        )
        : null}
      {cacheBatch.confirmation}
    </view>
  )
}
