import { useMemo, useState } from '@lynx-js/react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import type { FolderInfo } from '../../../models/folder.js'
import type { Song } from '../../../models/song.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { usePlayerStore } from '../../player/store/index.js'
import { playAllWithBackgroundFill } from '../../player/data/play-all.js'
import { cacheSongsToDevice } from '../../player/domain/song-cache-actions.js'
import { getSongsApi } from '../api/index.js'
import { useFoldersQuery } from '../data/folder-query.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { SongListRow } from '../widgets/SongListRow.js'
import { VirtualList } from '../widgets/VirtualList.js'
import { FolderCard } from '../widgets/FolderCard.js'
import { MediaListItem } from '../../../shared/ui/MediaListItem.js'
import { performRouteBack } from '../../../core/navigation/route-back-action.js'
import './FolderContentPage.css'

export function FolderContentPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const search = useSearch({ strict: false }) as { path?: string }

  const folderPath = search.path ?? ''
  const folderName = folderPath.split('/').filter(Boolean).pop() ?? ''

  const query = useFoldersQuery(folderPath)
  const data = query.data
  const folders = data?.folders ?? []
  const songs = data?.songs ?? []

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const onTapSubfolder = (folder: FolderInfo) => {
    navigate({
      to: '/library/folders',
      search: { path: folder.path },
    })
  }

  const playPathPrefix = async (pathPrefix: string) => {
    try {
      const started = await playAllWithBackgroundFill(
        (offset, limit) => getSongsApi().getSongs({ pathPrefix }, { limit, offset }),
      )
      if (!started) toast.show(t('playlist.emptyPlaylist'))
    } catch {
      toast.error(t('playlist.playFailed'))
    }
  }

  const cacheFolder = async (pathPrefix: string) => {
    try {
      // 分页拉全量，避免目录页首屏截断导致漏缓存。
      const all: Song[] = []
      let offset = 0
      const limit = 500
      for (;;) {
        const res = await getSongsApi().getSongs({ pathPrefix }, { limit, offset })
        all.push(...res.songs)
        offset += res.songs.length
        if (res.songs.length < limit || offset >= res.total) break
      }
      if (all.length === 0) {
        toast.show(t('playlist.emptyPlaylist'))
        return
      }
      const result = await cacheSongsToDevice(all)
      if (result.failed > 0) toast.error(t('cache.folderFailed', { count: result.failed }))
      else if (result.skipped > 0) toast.show(t('cache.folderSkipped', { cached: result.cached, skipped: result.skipped }))
      else toast.show(t('cache.folderDone', { count: result.cached }))
    } catch {
      toast.error(t('cache.folderFailed', { count: 1 }))
    }
  }

  const onCacheAllFolder = (folder: FolderInfo) => {
    const pathPrefix = data?.musicPath
      ? `${data.musicPath}/${folder.path}/`
      : `${folder.path}/`
    return cacheFolder(pathPrefix)
  }

  const onCacheAll = () => {
    const pathPrefix = data?.musicPath
      ? `${data.musicPath}/${folderPath}/`
      : `${folderPath}/`
    return cacheFolder(pathPrefix)
  }

  const onPlayAllFolder = (folder: FolderInfo) => {
    const pathPrefix = data?.musicPath
      ? `${data.musicPath}/${folder.path}/`
      : `${folder.path}/`
    return playPathPrefix(pathPrefix)
  }

  const playAll = () => {
    const pathPrefix = data?.musicPath
      ? `${data.musicPath}/${folderPath}/`
      : `${folderPath}/`
    return playPathPrefix(pathPrefix)
  }

  const onTapSong = (_song: Song, index: number) => {
    void usePlayerStore.getState().playPlaylist(songs, index)
    // The folder endpoint carries the true total; when it exceeds the songs
    // returned, fetch the remainder by the same `path_prefix` filter `playAll`
    // uses so the queue is not truncated (songloft-player-lynx#9).
    const totalSongs = data?.totalSongs ?? 0
    if (totalSongs > songs.length) {
      const pathPrefix = data?.musicPath
        ? `${data.musicPath}/${folderPath}/`
        : `${folderPath}/`
      usePlayerStore.getState().loadRemainingSongsForCurrentPlaylist({
        loadedCount: songs.length,
        total: totalSongs,
        fetch: (offset, limit) =>
          getSongsApi().getSongs({ pathPrefix }, { limit, offset }).then((res) => res.songs),
      })
    }
  }

  const allItems = useMemo(() => {
    const items: Array<{ kind: 'folder'; folder: FolderInfo } | { kind: 'song'; song: Song; index: number }> = []
    for (const folder of folders) {
      items.push({ kind: 'folder', folder })
    }
    for (let i = 0; i < songs.length; i++) {
      items.push({ kind: 'song', song: songs[i]!, index: i })
    }
    return items
  }, [folders, songs])

  const header = (
    <view className='folder-content__header'>
      <view className='folder-content__topbar'>
        <view
          className='category-songs__back'
          bindtap={() => performRouteBack()}
          accessibility-element={true}
          accessibility-label={t('common.back')}
        >
          <Icon name='chevron-down' size={22} color={ICON_COLORS.content} />
        </view>
        <text className='folder-content__title'>{folderName}</text>
        <view className='folder-content__topbar-right'>
          <view
            className='category-songs__icon-btn'
            bindtap={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            accessibility-element={true}
            accessibility-label={viewMode === 'grid' ? t('playlist.switchToListView') : t('playlist.switchToGridView')}
          >
            <Icon name={viewMode === 'grid' ? 'list' : 'grid'} size={20} color={ICON_COLORS.content2} />
          </view>
          {(songs.length > 0 || folders.length > 0)
            ? (
              <view className='category-songs__header-actions'>
                <view className='category-songs__play-all' bindtap={() => { void playAll() }}>
                  <text className='category-songs__play-all-text'>{t('playlist.playAll')}</text>
                </view>
                <view className='category-songs__play-all' bindtap={() => { void onCacheAll() }}>
                  <text className='category-songs__play-all-text'>{t('cache.folderAction')}</text>
                </view>
              </view>
            )
            : null}
        </view>
      </view>
    </view>
  )

  const folderSection = folders.length > 0
    ? (
      <view className='folder-content__folders'>
        <view className={viewMode === 'list' ? 'library__facet-list' : 'library__grid'}>
          {folders.map((folder: FolderInfo) =>
            viewMode === 'list'
              ? (
                <MediaListItem
                  key={folder.path}
                  name={folder.name || t('common.unknown')}
                  subtitle={t(
                    folder.songCount === 1 ? 'common.songCountOne' : 'common.songCountOther',
                    { count: folder.songCount },
                  )}
                  onTap={() => onTapSubfolder(folder)}
                  onPlayAll={() => { void onPlayAllFolder(folder) }}
                />
              )
              : (
                <FolderCard
                  key={folder.path}
                  folder={folder}
                  onPlayAll={onPlayAllFolder}
                  onTap={onTapSubfolder}
                />
              ))}
        </view>
      </view>
    )
    : null

  const songSection = songs.length > 0
    ? (
      // VirtualList must own the page scroll: `<list>` nested inside a
      // scroll-view collapses to zero height (no definite parent size), which
      // hid all song rows. The folder grid rides along as the list header.
      <VirtualList<Song>
        scrollIndicator
        className='category-songs__list'
        items={songs}
        itemKey={(song) => String(song.id)}
        renderItem={(song, index) => (
          <SongListRow song={song} index={index} onTap={onTapSong} />
        )}
        header={folders.length > 0
          ? (
            <view>
              {folderSection}
              <view className='folder-content__divider' />
            </view>
          )
          : undefined}
        footer={<view className='category-songs__nav-inset' />}
      />
    )
    : null

  return (
    <view className='folder-content'>
      {header}
      <view className='folder-content__body'>
        {query.isLoading
          ? <FolderState text={t('library.loadingFolders')} />
          : query.isError
            ? <FolderState text={t('library.foldersError')} tone='error' />
            : folders.length === 0 && songs.length === 0
              ? <FolderState text={t('library.noFolders')} />
              : (
                <scroll-view className='folder-content__scroll' scroll-y>
                  {folderSection}
                  {/* Folder-only pages keep the plain scroller; the tail inset
                      keeps the last rows clear of the mini player + tab bar. */}
                  <view className='category-songs__nav-inset' />
                </scroll-view>
              )}
      </view>
    </view>
  )
}

function FolderState({ text, tone }: { text: string; tone?: 'error' }) {
  return (
    <view className='category-songs__state'>
      <text
        className={tone === 'error'
          ? 'category-songs__state-text category-songs__state-text--error'
          : 'category-songs__state-text'}
      >
        {text}
      </text>
    </view>
  )
}
