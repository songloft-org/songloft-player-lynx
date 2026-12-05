import { memo, useRef, useState, useSyncExternalStore } from '@lynx-js/react'
import type { ScrollEvent } from '@lynx-js/types'
import { useTranslation } from 'react-i18next'

import type { Song } from '../../../models/song.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { BREAKPOINTS, useBreakpoint } from '../../../shared/responsive/useBreakpoint.js'
import { getFontScaleNumber, subscribeFontScale } from '../../../shared/theme/font-scale-model.js'
import {
  cancelQueuePlaylistRetry,
  captureQueueSaveScope,
  saveQueuePlaylist,
  queuePlaylistSaveStore,
} from '../data/queue-playlist-save.js'
import { usePlayerStore } from '../store/index.js'
import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { ModalMaterial } from '../../../shared/ui/ModalMaterial.js'
import { ModalScrim } from '../../../shared/ui/ModalScrim.js'
import { PromptDialog } from '../../../shared/ui/PromptDialog.js'
import { ScrollingText } from '../../../shared/ui/ScrollingText.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { usePresence } from '../../../shared/ui/usePresence.js'
import '../../../shared/ui/overlay-motion.css'
import './SheetShell.css'

export function PlaylistDrawer() {
  const { t } = useTranslation()
  const show = usePlayerStore((s) => s.showPlaylistDrawer)
  const playlist = usePlayerStore((s) => s.playlist)
  const currentIndex = usePlayerStore((s) => s.currentIndex)
  const queueLoading = usePlayerStore((s) => !!(s.queueFilling || s.queueHydrating))
  const fontScale = useSyncExternalStore(subscribeFontScale, getFontScaleNumber)
  const { width, height, onLayoutChange } = useBreakpoint(0, '.drawer__root--queue')
  const sidePanel = width >= BREAKPOINTS.desktop && height >= 480
  const [sorting, setSorting] = useState(false)
  const hydrating = usePlayerStore((s) => !!s.queueHydrating)
  const incomplete = usePlayerStore((s) => !!s.queueLoadIncomplete)
  const [saveQueue, setSaveQueue] = useState<{
    songs: readonly Song[]
    isCurrent: () => boolean
    partial: boolean
  } | null>(null)
  const saving = useSyncExternalStore(queuePlaylistSaveStore.subscribe, () => queuePlaylistSaveStore.getState().saving)
  const retry = useSyncExternalStore(queuePlaylistSaveStore.subscribe, () => queuePlaylistSaveStore.getState().draft !== null)

  const close = () => {
    setSorting(false)
    setSaveQueue(null)
    usePlayerStore.getState().closePlaylistDrawer()
  }

  useBackHandler(show, () => {
    if (sorting && !hydrating) setSorting(false)
    else close()
    return true
  })

  async function save(name?: string) {
    const result = await saveQueuePlaylist(name !== undefined && saveQueue
      ? { name, songs: saveQueue.songs, isCurrent: saveQueue.isCurrent }
      : undefined)
    if (result?.status === 'saved') {
      toast.success(result.skipped
        ? t('addToPlaylist.createdWithSkip', { name: result.name, added: result.added, skipped: result.skipped })
        : t('player.queueSaved', { name: result.name }))
    } else if (result) {
      toast.error(t(result.status === 'retry' ? 'player.queueSaveRetry' : 'addToPlaylist.createFailed'))
    }
  }

  const openSave = () => {
    if (saving) return
    if (retry) { void save(); return }
    const state = usePlayerStore.getState()
    if (state.queueFilling || state.queueHydrating) {
      toast.error(t('player.queueStillLoading'))
      return
    }
    const queue = state.playlist
    if (queue.some((song) => song.type === 'radio') && queue.some((song) => song.type !== 'radio')) {
      toast.error(t('player.queueSaveMixed'))
      return
    }
    if (!queue.some((song) => song.id > 0)) {
      toast.error(t('player.queueSaveUnavailable'))
      return
    }
    setSaveQueue({ songs: queue, isCurrent: captureQueueSaveScope(), partial: !!state.queueLoadIncomplete })
  }

  const { mounted, leaving } = usePresence(show)
  // Keep measuring the overlay while closed so it opens in the right layout.
  if (!mounted) {
    return <view className='drawer__root drawer__root--queue drawer__root--idle' bindlayoutchange={onLayoutChange} />
  }

  const saveLabel = saving ? 'common.loading'
    : retry ? 'player.queueRetrySave'
    : queueLoading ? 'player.queueStillLoading'
    : incomplete ? 'player.queueSaveLoaded' : 'player.queueSave'

  const leaveClass = leaving ? ' overlay--leave-fade' : ''
  const panelMotion = sidePanel
    ? (leaving ? 'overlay--leave-scale' : 'overlay--enter-scale')
    : (leaving ? 'overlay--leave-up' : 'overlay--enter-up')

  return (
    <view className='drawer__root drawer__root--queue' data-testid='playlist-drawer' bindlayoutchange={onLayoutChange}>
      {/* Light page dim; the content panel owns its local material. */}

      <ModalScrim className={`drawer__backdrop${leaveClass}`} bindtap={close} />
      <view className={`drawer__panel drawer__panel--queue ${panelMotion}${sidePanel ? ' drawer__panel--queue-side' : ''}`}
        style={sidePanel ? {
          width: `${Math.min(460, Math.max(360, width * 0.36))}px`,
          maxHeight: `${height - 32}px`,
        } : undefined}
        flatten={false} catchtap={() => {}}>
        <ModalMaterial shape={sidePanel ? 'dialog' : 'sheet'} captureTarget='songloft-player-content' />
        {!sidePanel && (
          <view className='drawer__handle-wrap'>
            <view className='drawer__handle' />
          </view>
        )}
        <view className='drawer__header'>
          <text className='drawer__title'>{t('player.upNext')}</text>
          <text className='drawer__count'>
            {t(
              playlist.length === 1 ? 'common.songCountOne' : 'common.songCountOther',
              { count: playlist.length },
            )}
          </text>
        </view>
        {(playlist.length > 0 || retry) && (
          <view className='drawer__actions'>
            <view className='drawer__action' bindtap={openSave} data-testid='queue-save'>
              <text className='drawer__action-label'>
                {t(saveLabel)}
              </text>
            </view>
            {retry && !saving && (
              <view className='drawer__action' bindtap={cancelQueuePlaylistRetry} data-testid='queue-cancel-retry'>
                <text className='drawer__action-label'>{t('player.queueCancelRetry')}</text>
              </view>
            )}
            {playlist.length > 1 && !hydrating && (
              <view className='drawer__action' bindtap={() => setSorting(!sorting)} data-testid='queue-sort'>
                <text className='drawer__action-label'>{t(sorting ? 'playlist.doneSorting' : 'player.queueReorder')}</text>
              </view>
            )}
          </view>
        )}
        <QueueRows key={fontScale} playlist={playlist} currentIndex={currentIndex} fontScale={fontScale}
          sorting={sorting && !hydrating} fitContent={sidePanel} />
      </view>
      <PromptDialog
        show={show && saveQueue !== null}
        title={t(saveQueue?.partial ? 'player.queueSaveLoaded' : 'player.queueSave')}
        label={t('addToPlaylist.nameLabel')}
        confirmLabel={t('addToPlaylist.create')}
        onConfirm={(name) => {
          if (saveQueue) void save(name)
          setSaveQueue(null)
        }}
        onCancel={() => setSaveQueue(null)}
        testId='queue-save-dialog'
        panelClassName='queue-save-dialog'
        confirmTestId='queue-save-confirm'
      />
    </view>
  )
}

/**
 * Native <list> defers native layout, but mapping the whole queue still mounts
 * every React row and its marquee effects (songloft-org/songloft#525). Keep the
 * JS child set bounded too. The scroller contains only a viewport plus overscan;
 * two spacers preserve the full queue's scroll range on native and Web.
 */
const queueWindowStep = 4

function queueWindowAnchor(index: number): number {
  return Math.max(0, Math.floor(index / queueWindowStep) * queueWindowStep)
}

function QueueRows({ playlist, currentIndex, fontScale, sorting, fitContent }: {
  playlist: readonly Song[]
  currentIndex: number
  fontScale: number
  sorting: boolean
  fitContent: boolean
}) {
  const { t } = useTranslation()
  // 12px padding on each side of a >=44px control/two-line metadata block.
  // The same height sizes rows and offsets; large type expands both together.
  const rowHeight = 24 + 44 * Math.max(1, fontScale)
  const initialIndex = useRef(Math.max(0, Math.min(currentIndex, playlist.length - 1))).current
  const initialLength = useRef(playlist.length).current
  const [windowAnchor, setWindowAnchor] = useState(() => queueWindowAnchor(initialIndex))
  const { height, onLayoutChange } = useBreakpoint(0, '.drawer__list--queue')
  const viewport = height || 600
  // Android defers this attribute until offset + viewport <= content height.
  // Clamp the tail on mount, then refine once the actual viewport is measured.
  // Snapshot queue length so deletion cannot reset a user's browsing position.
  const initialOffset = Math.max(0, Math.min(initialIndex * rowHeight, initialLength * rowHeight - viewport))
  const visibleCount = Math.ceil(viewport / rowHeight) + 1
  const first = Math.min(windowAnchor, Math.max(0, playlist.length - visibleCount))
  // Browser wheel input can move the compositor several viewports ahead of the
  // worker that renders rows. Keep that space available in both directions.
  const overscan = isWebPlatform() ? 48 : 12
  const start = Math.max(0, first - overscan)
  // Cover the viewport even when it reaches the end of the current step.
  const end = Math.min(playlist.length, first + visibleCount + queueWindowStep - 1 + overscan)

  const onScroll = (event: ScrollEvent) => {
    const offset = event.detail.scrollTop
    if (Number.isFinite(offset)) setWindowAnchor(queueWindowAnchor(Math.floor(offset / rowHeight)))
  }

  return (
    <scroll-view
      id='player-queue-list'
      className={`drawer__list drawer__list--queue${fitContent ? ' drawer__list--fit-content' : ''}`}
      style={fitContent ? { height: `${playlist.length * rowHeight}px` } : undefined}
      scroll-orientation='vertical'
      initial-scroll-offset={initialOffset}
      bindlayoutchange={onLayoutChange}
      bindscroll={onScroll}
    >
      <view className='drawer__window'>
        <view className='drawer__spacer' style={{ height: `${start * rowHeight}px` }} />
        {playlist.slice(start, end).map((song, offset) => {
          const index = start + offset
          return <QueueRow key={`${song.type}:${song.id}:${index}`}
            song={song} index={index} height={rowHeight} active={index === currentIndex} sorting={sorting}
            moveUp={index > 0 ? t('player.queueMoveUp') : undefined}
            moveDown={index < playlist.length - 1 ? t('player.queueMoveDown') : undefined} />
        })}
        <view className='drawer__spacer' style={{ height: `${(playlist.length - end) * rowHeight}px` }} />
      </view>
    </scroll-view>
  )
}

const QueueRow = memo(function QueueRow({ song, index, height, active, sorting, moveUp, moveDown }: {
  song: Song
  index: number
  height: number
  active: boolean
  sorting: boolean
  moveUp?: string
  moveDown?: string
}) {
  return (
    <view
      style={{ height: `${height}px` }}
      className={active ? 'drawer__row drawer__row--active' : 'drawer__row'}
    >
      <view
        className='drawer__row-meta'
        bindtap={sorting ? undefined : () => {
          void usePlayerStore.getState().playQueueIndex(index)
          usePlayerStore.getState().closePlaylistDrawer()
        }}
      >
        <ScrollingText textClassName='drawer__row-title' text={song.title} />
        {song.artist ? <text className='drawer__row-artist'>{song.artist}</text> : null}
      </view>
      {sorting ? (
        <view className='drawer__row-order'>
          {moveUp && (
            <view className='drawer__row-remove' accessibility-element={true} accessibility-label={moveUp}
              data-testid={`queue-up-${index}`}
              catchtap={() => usePlayerStore.getState().reorderPlaylist(index, index - 1)}>
              <text className='drawer__row-remove-glyph'>↑</text>
            </view>
          )}
          {moveDown && (
            <view className='drawer__row-remove' accessibility-element={true} accessibility-label={moveDown}
              data-testid={`queue-down-${index}`}
              catchtap={() => usePlayerStore.getState().reorderPlaylist(index, index + 2)}>
              <text className='drawer__row-remove-glyph'>↓</text>
            </view>
          )}
        </view>
      ) : <view
        className='drawer__row-remove'
        catchtap={() => usePlayerStore.getState().removeFromPlaylist(index)}
      >
        <text className='drawer__row-remove-glyph'>✕</text>
      </view>}
    </view>
  )
})
