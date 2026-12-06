import type { ReactNode } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'

import { buildSongThumbnailUrl } from '../../../core/network/url-helper.js'
import type { Song } from '../../../models/song.js'
import { readSystemInfo } from '../../../native/native-modules.js'
import { Icon, ICON_COLORS, activeAccentIconColor } from '../../../shared/ui/Icon.js'
import { ScrollingText } from '../../../shared/ui/ScrollingText.js'
import { formatDuration } from '../data/format.js'
import { SongMetadataLink } from './SongMetadataLink.js'
import './SongRow.css'

export interface SongRowProps {
  song: Song
  index: number
  showIndex?: boolean
  titleInitial?: string
  onTap?: (song: Song, index: number) => void
  onLongPress?: (song: Song) => void
  isFavorite?: boolean
  onToggleFavorite?: () => void
  isCurrentSong?: boolean
  /**
   * Multi-select: this row is one of the selected ones. The wash itself is painted
   * by the wrapper (it has to cover the checkbox column too), so all the row does
   * with this is step its own tertiary text up — see `SongRow.css`.
   */
  isSelected?: boolean
  /**
   * Wide viewport: renders artist and album as separate text columns
   * (instead of stacking them under the title in a subtitle line) so they
   * align with the column headers above the list.
   */
  isWide?: boolean
  metadataLinks?: boolean
  /**
   * Row-tail action area (wide-screen shortcut buttons, injected by
   * `SongListRow`). Rendered between the favorite heart and the more button.
   */
  trailing?: ReactNode
  /**
   * Extra info appended to the subtitle (artist · album) after another ` · `,
   * e.g. a play-history entry's played-at time — mirrors the Flutter
   * `SongTile.subtitleSuffix` ("Artist · 07-29 21:30"). Empty leaves the
   * subtitle as-is.
   */
  subtitleSuffix?: string
  /** Renders a trailing "more" button (overflow menu entry point). */
  onMore?: (song: Song) => void
  /**
   * `id` for that button, so the menu it opens can be anchored to it. The menu
   * itself renders outside every list (see `song-row-overlays.ts`), so the id is
   * how it addresses the button it belongs to.
   */
  moreAnchorId?: string
}

export function SongRow({ song, index, showIndex, titleInitial, onTap, onLongPress, isFavorite, onToggleFavorite, isCurrentSong, isSelected, isWide, metadataLinks, trailing, subtitleSuffix, onMore, moreAnchorId }: SongRowProps) {
  const { t } = useTranslation()
  const cover = song.coverUrl ? buildSongThumbnailUrl(song.coverUrl, song.updatedAt, 48, readSystemInfo()?.pixelRatio) : ''
  const subtitle = [song.artist, song.album, subtitleSuffix].filter(Boolean).join(' · ')
  const radioModeLabel = song.radioMode === 'hls'
    ? 'HLS'
    : song.radioMode === 'flv'
      ? 'HTTP-FLV'
      : song.radioMode === 'audio_only'
        ? t('library.radioModeAudioOnly')
        : t('library.radioModeAuto')

  return (
    <view className={`song-row${!isWide ? ' song-row--narrow' : ''}${isCurrentSong ? ' song-row--current' : ''}${isSelected ? ' song-row--selected' : ''}`} bindtap={() => onTap?.(song, index)} bindlongpress={() => onLongPress?.(song)}>
      {showIndex ? <view className='song-row__index'>
        {titleInitial ? <text className='song-row__initial'>{titleInitial}</text> : null}
        <text className={titleInitial ? 'song-row__number song-row__number--small' : 'song-row__number'}>{String(index + 1)}</text>
      </view> : null}
      {cover
        ? <image className='song-row__cover' mode='aspectFill' src={cover} />
        : <view className='song-row__cover song-row__cover--empty' />}
      <view className='song-row__content'>
        {isWide
          ? (
            /* Wide: title / artist / album as separate columns that align with
               the column headers above the list. */
            <>
              <view className='song-row__meta song-row__meta--wide'>
                <view className='song-row__title-row'>
                  <ScrollingText className='song-row__title-text' textClassName='song-row__title' text={song.title} />
                  {song.isVideo
                    ? <view className='song-row__video-badge'><Icon name='video' size={13} color={activeAccentIconColor()} /></view>
                    : null}
                  {song.type === 'radio'
                    ? <view className='song-row__radio-mode-badge'><text>{radioModeLabel}</text></view>
                    : null}
                </view>
              </view>
              <SongMetadataLink song={song} field='artist' className='song-row__col-artist' enabled={metadataLinks === true} />
              <SongMetadataLink song={song} field='album' className='song-row__col-album' enabled={metadataLinks === true} />
            </>
          )
          : (
            /* Narrow: stacked title + subtitle (artist · album). */
            <view className='song-row__meta'>
              <view className='song-row__title-row'>
                <ScrollingText className='song-row__title-text' textClassName='song-row__title' text={song.title} />
                {song.isVideo
                  ? <view className='song-row__video-badge'><Icon name='video' size={13} color={activeAccentIconColor()} /></view>
                  : null}
                {song.type === 'radio'
                  ? <view className='song-row__radio-mode-badge'><text>{radioModeLabel}</text></view>
                  : null}
              </view>
              <view className='song-row__subtitle-row'>
                {metadataLinks && song.type !== 'radio' && (song.artist?.trim() || song.album?.trim())
                  ? <view className='song-row__metadata'>
                      {song.artist?.trim()
                        ? <SongMetadataLink song={song} field='artist' className='song-row__metadata-value' />
                        : null}
                      {song.artist?.trim() && song.album?.trim() ? <text className='song-row__metadata-separator'> · </text> : null}
                      {song.album?.trim()
                        ? <SongMetadataLink song={song} field='album' className='song-row__metadata-value' />
                        : null}
                      {subtitleSuffix ? <text className='song-row__metadata-value'>{` · ${subtitleSuffix}`}</text> : null}
                    </view>
                  : subtitle ? <text className='song-row__subtitle'>{subtitle}</text> : null}
                <text className='song-row__duration'>{formatDuration(song.duration)}</text>
              </view>
            </view>
          )}
        {isWide ? <text className='song-row__duration'>{formatDuration(song.duration)}</text> : null}
        {onToggleFavorite != null
          ? <view
              className='song-row__fav'
              catchtap={() => onToggleFavorite()}
              accessibility-element={true}
              accessibility-label={isFavorite ? t('songMenu.unfavorite') : t('songMenu.favorite')}
              data-testid='song-row-fav'
            >
              <Icon
                name={isFavorite ? 'heart-filled' : 'heart'}
                size={18}
                color={isFavorite ? ICON_COLORS.danger : ICON_COLORS.contentMuted}
              />
            </view>
          : null}
        {trailing}
        {onMore != null
          ? (
            <view
              id={moreAnchorId}
              className='song-row__more'
              catchtap={() => onMore(song)}
              accessibility-element={true}
              accessibility-label={t('common.more')}
              data-testid='song-row-more'
            >
              <Icon name='more' size={18} color={ICON_COLORS.contentMuted} />
            </view>
          )
          : null}
      </view>
    </view>
  )
}
