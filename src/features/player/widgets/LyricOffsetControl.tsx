import { useEffect, useState, useSyncExternalStore } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'

import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { ModalMaterial } from '../../../shared/ui/ModalMaterial.js'
import {
  LYRIC_OFFSET_QUICK_MS,
  LYRIC_OFFSET_STEP_MS,
  effectiveLyricOffset,
  formatLyricOffset,
  formatLyricOffsetBadge,
  lyricOffsetForScope,
  stepLyricOffset,
  type LyricOffsetScope,
} from '../domain/lyric-offset.js'
import { queueSongKey } from '../domain/queue.js'
import { useLyricStore } from '../store/lyric-store.js'
import { useLyricOffsetStore } from '../store/lyric-offset-store.js'
import { usePlayerStore } from '../store/player-store.js'
import './LyricOffsetControl.css'

const SCOPES: readonly LyricOffsetScope[] = ['global', 'playlist', 'song']

/**
 * Lyric timing offset entry + panel on the full player.
 *
 * Closed by default: a small floating round button sits at the right of the
 * title/artist block (the block itself stays centred), badged with the
 * effective offset when one applies. Tapping it expands a compact panel
 * between the title block and the progress bar — scope segmented control
 * (all / this playlist / this song) on the first row with reset and close
 * aligned to it, advance/delay chips on the second. Every change applies
 * immediately by re-syncing the lyric store at the current position, so
 * the phone lyrics, notification lyric and floating lyric move together.
 */
export function LyricOffsetControl() {
  const { t } = useTranslation()
  const song = usePlayerStore((s) => s.currentSong)
  const playlistId = usePlayerStore((s) => s.sourcePlaylistId)
  // Subscribed, not the zustand hook: the render-test environment cannot
  // run zustand hooks (existing stores are mocked there), and this is the
  // same external-store pattern PlaybackPage uses for mini-player controls.
  const offsets = useSyncExternalStore(
    useLyricOffsetStore.subscribe,
    () => useLyricOffsetStore.getState().offsets,
  )
  const setOffset = useLyricOffsetStore.getState().setOffset
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<LyricOffsetScope>('global')

  useEffect(() => {
    void useLyricOffsetStore.getState().load()
  }, [])

  if (!song) return null

  const songKey = queueSongKey(song)
  const effectiveMs = effectiveLyricOffset(offsets, { songKey, playlistId })
  // The playlist scope only exists when the queue came from a playlist;
  // fall back to global for display instead of stranding the panel on a
  // scope that cannot be written.
  const activeScope: LyricOffsetScope =
    scope === 'playlist' && playlistId == null ? 'global' : scope
  const scopeKey =
    activeScope === 'playlist'
      ? String(playlistId)
      : activeScope === 'song'
        ? songKey
        : null
  const scopeMs = lyricOffsetForScope(offsets, activeScope, scopeKey)

  const apply = (ms: number) => {
    setOffset(activeScope, scopeKey, ms)
    // Immediate effect: re-pick the current line at the live position
    // instead of waiting for the next progress tick.
    useLyricStore.getState().syncPosition(usePlayerStore.getState().currentTime)
  }

  const scopeLabel = (value: LyricOffsetScope): string =>
    value === 'global'
      ? t('lyricOffset.scopeGlobal')
      : value === 'playlist'
        ? t('lyricOffset.scopePlaylist')
        : t('lyricOffset.scopeSong')

  return (
    <>
      <view
        className='lyric-offset__fab'
        data-testid='lyric-offset-fab'
        accessibility-element={true}
        accessibility-label={t('lyricOffset.title')}
        bindtap={() => setOpen((value) => !value)}
      >
        <view className='lyric-offset__fab-face'>
          <Icon name='timer' size={16} color={ICON_COLORS.primary} />
        </view>
        {effectiveMs !== 0
          ? (
            <view className='lyric-offset__badge' data-testid='lyric-offset-badge'>
              <text className='lyric-offset__badge-text'>
                {formatLyricOffsetBadge(effectiveMs)}
              </text>
            </view>
          )
          : null}
      </view>

      {open
        ? (
          <view className='lyric-offset__panel' data-testid='lyric-offset-panel' flatten={false}>
            <ModalMaterial shape='dialog' captureTarget='songloft-player-content' />
            <view className='lyric-offset__row lyric-offset__row--scope'>
              <view className='lyric-offset__segmented'>
                {SCOPES.map((value) => {
                  const disabled = value === 'playlist' && playlistId == null
                  const selected = value === activeScope
                  return (
                    <view
                      key={value}
                      className={'lyric-offset__segment'
                        + (selected ? ' lyric-offset__segment--selected' : '')
                        + (disabled ? ' lyric-offset__segment--disabled' : '')}
                      data-testid={`lyric-offset-scope-${value}`}
                      bindtap={disabled ? undefined : () => setScope(value)}
                    >
                      <text
                        className={'lyric-offset__segment-text'
                          + (selected ? ' lyric-offset__segment-text--selected' : '')}
                      >
                        {scopeLabel(value)}
                      </text>
                    </view>
                  )
                })}
              </view>
              <view className='lyric-offset__spacer' />
              <view
                className='lyric-offset__reset'
                data-testid='lyric-offset-reset'
                bindtap={scopeMs === 0 ? undefined : () => apply(0)}
              >
                <text
                  className={'lyric-offset__reset-text'
                    + (scopeMs !== 0 ? ' lyric-offset__reset-text--active' : '')}
                >
                  {t('lyricOffset.reset')}
                </text>
              </view>
              <view
                className='lyric-offset__close'
                data-testid='lyric-offset-close'
                accessibility-element={true}
                accessibility-label={t('lyricOffset.close')}
                bindtap={() => setOpen(false)}
              >
                <view className='lyric-offset__close-face'>
                  <Icon name='x' size={13} color={ICON_COLORS.content} />
                </view>
              </view>
            </view>
            <view className='lyric-offset__row lyric-offset__row--chips'>
              <view
                className='lyric-offset__chip'
                data-testid='lyric-offset-advance-quick'
                bindtap={() => apply(stepLyricOffset(scopeMs, -LYRIC_OFFSET_QUICK_MS))}
              >
                <view className='lyric-offset__chip-face'><text className='lyric-offset__chip-text'>
                  {`${t('lyricOffset.advance')} 0.5`}
                </text></view>
              </view>
              <view
                className='lyric-offset__chip'
                data-testid='lyric-offset-advance-step'
                bindtap={() => apply(stepLyricOffset(scopeMs, -LYRIC_OFFSET_STEP_MS))}
              >
                <view className='lyric-offset__chip-face'><text className='lyric-offset__chip-text'>−0.1</text></view>
              </view>
              <text className='lyric-offset__value' data-testid='lyric-offset-value'>
                {formatLyricOffset(scopeMs)}
              </text>
              <view
                className='lyric-offset__chip'
                data-testid='lyric-offset-delay-step'
                bindtap={() => apply(stepLyricOffset(scopeMs, LYRIC_OFFSET_STEP_MS))}
              >
                <view className='lyric-offset__chip-face'><text className='lyric-offset__chip-text'>+0.1</text></view>
              </view>
              <view
                className='lyric-offset__chip'
                data-testid='lyric-offset-delay-quick'
                bindtap={() => apply(stepLyricOffset(scopeMs, LYRIC_OFFSET_QUICK_MS))}
              >
                <view className='lyric-offset__chip-face'><text className='lyric-offset__chip-text'>
                  {`${t('lyricOffset.delay')} 0.5`}
                </text></view>
              </view>
            </view>
          </view>
        )
        : null}
    </>
  )
}
