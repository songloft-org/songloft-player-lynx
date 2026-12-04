import { useCallback, useEffect, useRef, useState } from '@lynx-js/react'
import type { Song } from '../../../models/song.js'
import type { ScrollEvent } from '@lynx-js/types'
import { VirtualList, type VirtualListProps } from '../../library/widgets/VirtualList.js'
import { VerticalSlider } from '../../../shared/ui/VerticalSlider.js'
import { songTitleInitial } from '../domain/song-title-initial.js'
import { firstVisibleRowByBounds, firstVisibleSongIndex, normalizeVisibleCells, playlistIndexFromRatio, type RowBounds } from '../domain/playlist-scroll.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { useBreakpoint } from '../../../shared/responsive/useBreakpoint.js'
import './PlaylistSongList.css'

interface Props<T> extends VirtualListProps<T> {
  locateTarget?: { index: number }
  onLocateApplied?: () => void
  onLoadThrough?: (index: number, isCurrent: () => boolean) => Promise<unknown> | void
  firstOffset?: number
  total: number
  loadingMore: boolean
  hasMore: boolean
  loadFailed: boolean
  enabled: boolean
}

let listCounter = 0
export function PlaylistSongList<T extends Song>({ total, loadingMore, hasMore,
  loadFailed, enabled, locateTarget, onLocateApplied, onLoadThrough, firstOffset = 0, ...listProps }: Props<T>) {
  const songs = listProps.items
  const endOffset = firstOffset + songs.length
  const [listId] = useState(() => `playlist-song-list-${++listCounter}`)
  const { height, onLayoutChange } = useBreakpoint(0, '.playlist-song-list')
  const { height: navInset, onLayoutChange: onInsetLayout } = useBreakpoint(0, '.playlist-song-list__nav-inset')
  const [currentIndex, setCurrentIndex] = useState(firstOffset)
  const [scrollRequest, setScrollRequest] = useState<{ index: number; preview?: boolean } | null>(null)
  const requestedIndex = scrollRequest?.index ?? null
  const [showLabel, setShowLabel] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const alive = useRef(true)
  const scrollRevision = useRef(0)
  const readSerial = useRef(0)
  const appliedRead = useRef(0)
  const webReading = useRef(false)
  const webReadAgain = useRef(false)
  const latestRead = useRef<() => void>(() => {})
  const latestRequest = useRef(0)
  const isWeb = useRef(isWebPlatform())
  const loadCursor = useRef(-1)
  const previousOffset = useRef(firstOffset)
  const prependAnchor = useRef<number | undefined>(undefined)
  const dragging = useRef(false)
  const lastDragIndex = useRef<number | undefined>(undefined)
  const previewRowHeight = useRef(64)
  const queuedSeek = useRef<{ index: number; cancel: () => void } | undefined>(undefined)
  const latestScroll = useRef<(event: ScrollEvent) => void>(() => {})
  const onScroll = useCallback((event: ScrollEvent) => latestScroll.current(event), [])
  const loadNext = useRef(listProps.onEndReached)
  loadNext.current = listProps.onEndReached
  const onEndReached = useCallback(() => {
    if (!dragging.current) loadNext.current?.()
  }, [])
  const loadPrevious = useRef<() => void>(() => {})
  loadPrevious.current = () => {
    if (dragging.current || requestedIndex !== null || loadingMore) return
    prependAnchor.current = currentIndex
    listProps.onStartReached?.()
  }
  const onStartReached = useCallback(() => loadPrevious.current(), [])

  const cancelQueuedSeek = () => {
    queuedSeek.current?.cancel()
    queuedSeek.current = undefined
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      latestRequest.current++
      cancelQueuedSeek()
      clearTimeout(hideTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!locateTarget) return
    cancelQueuedSeek()
    lastDragIndex.current = undefined
    latestRequest.current++
    setScrollRequest(locateTarget)
    onLocateApplied?.()
  }, [locateTarget, onLocateApplied])

  const showHint = () => {
    setShowLabel(true)
    clearTimeout(hideTimer.current)
    if (!dragging.current) hideTimer.current = setTimeout(() => { if (alive.current) setShowLabel(false) }, 1500)
  }

  const scrollTo = (index: number, request: number, preview = false) => {
    const local = index - firstOffset
    const song = songs[local]
    if (!alive.current || latestRequest.current !== request || typeof lynx === 'undefined' || !song) return
    // Web Core looks up a child's offsetTop for indexed jumps. During the
    // gesture use an absolute preview offset, then locate the real row on release.
    const params = preview && isWeb.current && !listProps.header
      ? { offset: local * previewRowHeight.current, smooth: false }
      : { position: local + (listProps.header ? 1 : 0), itemKey: String(song.id), alignTo: 'top', smooth: false }
    lynx.createSelectorQuery().select(`#${listId}`).invoke({
      method: 'scrollToPosition',
      params,
      success: preview ? undefined : () => {
        if (alive.current && latestRequest.current === request) showHint()
      },
    }).exec()
    // Invoking the method does not prove that newly appended rows have been
    // laid out. Keep the destination until visible rows confirm it on any host.
  }

  useEffect(() => {
    const previous = previousOffset.current
    previousOffset.current = firstOffset
    if (previous === firstOffset) return
    const anchor = prependAnchor.current
    prependAnchor.current = undefined
    if (requestedIndex === null && firstOffset < previous && anchor !== undefined &&
      anchor >= firstOffset && anchor < endOffset) {
      latestRequest.current++
      setScrollRequest({ index: anchor })
    }
  }, [firstOffset, endOffset, requestedIndex])

  useEffect(() => {
    if (requestedIndex === null || scrollRequest?.preview) return
    if (requestedIndex >= firstOffset && requestedIndex < endOffset) {
      scrollTo(requestedIndex, latestRequest.current)
      return
    }
    if (loadingMore) return
    const canLoad = requestedIndex < firstOffset ? !!onLoadThrough : hasMore && !loadFailed
    if (!canLoad || loadCursor.current === endOffset) { setScrollRequest(null); return }
    loadCursor.current = endOffset
    const request = latestRequest.current
    const isCurrent = () => alive.current && latestRequest.current === request
    if (onLoadThrough) {
      void Promise.resolve(onLoadThrough(requestedIndex, isCurrent)).catch(() => {
        if (isCurrent()) setScrollRequest(null)
      })
    } else listProps.onEndReached?.()
  }, [scrollRequest, songs, firstOffset, endOffset, loadingMore, hasMore, loadFailed])

  useEffect(() => {
    if (requestedIndex === null || requestedIndex < firstOffset || requestedIndex >= endOffset || scrollRequest?.preview) return
    // Both native and Web can receive data before committing the new list-items.
    // Retry until visible rows confirm the destination, with a finite fallback.
    let attempts = 0
    const request = latestRequest.current
    const timer = setInterval(() => {
      if (latestRequest.current !== request) return
      if (++attempts > 25) { setScrollRequest(null); return }
      scrollTo(requestedIndex, request)
    }, 200)
    return () => clearInterval(timer)
  }, [scrollRequest, songs, firstOffset, endOffset])

  const applySeek = (target: number, preview = false) => {
    if (requestedIndex === target && !!scrollRequest?.preview === preview) return
    const request = ++latestRequest.current
    loadCursor.current = -1
    // Submit the preview from the input frame. React can update the thumb
    // and hint independently while the host moves the already-loaded list.
    if (preview) scrollTo(target, request, true)
    setScrollRequest({ index: target, preview })
    if (!preview) showHint()
  }
  const seek = (ratio: number) => {
    const index = playlistIndexFromRatio(1 - ratio, total)
    if (!dragging.current) { applySeek(index); return }
    lastDragIndex.current = index
    if (queuedSeek.current) {
      queuedSeek.current.index = index
      return
    }
    const apply = () => {
      const pending = queuedSeek.current
      queuedSeek.current = undefined
      if (pending) applySeek(pending.index, true)
    }
    if (typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function') {
      const frame = requestAnimationFrame(apply)
      queuedSeek.current = { index, cancel: () => cancelAnimationFrame(frame) }
    } else {
      const timer = setTimeout(apply, 16)
      queuedSeek.current = { index, cancel: () => clearTimeout(timer) }
    }
  }
  const endDrag = () => {
    dragging.current = false
    const target = lastDragIndex.current
    lastDragIndex.current = undefined
    cancelQueuedSeek()
    if (target !== undefined) applySeek(target)
    else showHint()
  }
  const readPosition = (event: ScrollEvent) => {
    scrollRevision.current++
    listProps.onScroll?.(event)
    if (isWeb.current && dragging.current) return
    // SongRow uses 48px covers with 8px top/bottom padding. This immediate
    // estimate also covers hosts whose optional visible-cell invoke has no
    // payload; the actual visible-cell result below refines it when available.
    const offset = Number(event.detail.scrollTop)
    if (Number.isFinite(offset) && songs.length > 0) {
      const rowHeight = isWeb.current ? previewRowHeight.current : 64
      setCurrentIndex(firstOffset + Math.min(songs.length - 1, Math.max(0, Math.floor(offset / rowHeight))))
    }
    if (enabled || requestedIndex !== null) readVisiblePosition()
  }
  latestScroll.current = readPosition
  const readVisiblePosition = () => {
    // Web updates the displayed position from scroll events while the thumb is
    // held. Let the viewport settle before asking the browser for row geometry.
    if (isWeb.current && dragging.current) return
    if (isWeb.current && webReading.current) { webReadAgain.current = true; return }
    const observedScroll = scrollRevision.current
    const serial = ++readSerial.current
    // Web coalesces pending reads and always revisits the latest position.
    if (typeof lynx === 'undefined') return
    const request = latestRequest.current
    const valid = () => alive.current && request === latestRequest.current && observedScroll === scrollRevision.current && serial > appliedRead.current
    if (isWeb.current) {
      webReading.current = true
      const apply = (index: number | undefined, targetVisible: boolean) => {
        if (!valid()) return
        appliedRead.current = serial
        if (index !== undefined) setCurrentIndex(firstOffset + index)
        if (targetVisible) setScrollRequest(null)
      }
      const bounds = (selector: string): Promise<RowBounds | undefined> => new Promise(resolve => {
        if (!valid()) { resolve(undefined); return }
        lynx.createSelectorQuery().select(selector).invoke({ method: 'boundingClientRect',
          success: (res: unknown) => resolve(valid() ? res as RowBounds : undefined),
          fail: () => resolve(undefined),
        }).exec()
      })
      void (async () => {
        try {
          const start = listProps.header ? 1 : 0
          const target = requestedIndex === null || scrollRequest?.preview || requestedIndex < firstOffset || requestedIndex >= endOffset
            ? -1 : requestedIndex - firstOffset + start
          const visible = await new Promise<{ index?: number; rowHeight?: number; targetVisible: boolean } | undefined>(resolve => {
            lynx.createSelectorQuery().select(`#${listId}`).invoke({
              method: 'songloftVisibleRows',
              params: { start, count: songs.length, target },
              success: resolve,
              fail: () => resolve(undefined),
            }).exec()
          })
          if (!valid()) return
          if (visible) {
            if (visible.rowHeight && visible.rowHeight > 0) previewRowHeight.current = visible.rowHeight
            apply(visible.index, visible.targetVisible)
            return
          }
          // A previously cached Web Core can still use the original geometry calls.
          const viewport = await bounds(`#${listId}`)
          if (!viewport) return
          const rowBounds = (index: number) => bounds(`#${listId}-item-${songs[index]?.id}`)
          const index = await firstVisibleRowByBounds(songs.length, viewport, rowBounds)
          if (index === undefined || !valid()) return
          const targetBounds = target >= start ? await rowBounds(target - start) : undefined
          apply(index, !!targetBounds && targetBounds.bottom > viewport.top && targetBounds.top < viewport.bottom)
        } finally {
          webReading.current = false
          if (webReadAgain.current && alive.current) {
            webReadAgain.current = false
            latestRead.current()
          }
        }
      })()
      return
    }
    let payload: unknown
    const top = 0
    const apply = () => {
      if (payload === undefined || top === undefined) return
      if (!alive.current || request !== latestRequest.current || observedScroll !== scrollRevision.current || serial <= appliedRead.current) return
      const cells = normalizeVisibleCells(payload, top)
      const index = firstVisibleSongIndex(cells, songs.map(song => song.id))
      if (index !== undefined) {
        appliedRead.current = serial
        setCurrentIndex(firstOffset + index)
        if (requestedIndex !== null && !scrollRequest?.preview && cells.some(cell =>
          cell.itemKey === String(songs[requestedIndex - firstOffset]?.id) && Number(cell.bottom) > 0 && Number(cell.top) < (height || 400))) {
          setScrollRequest(null)
        }
      }
    }
    lynx.createSelectorQuery().select(`#${listId}`).invoke({ method: 'getVisibleCells',
      success: (res: unknown) => {
        payload = res ?? []
        apply()
      },
    }).exec()
  }
  latestRead.current = readVisiblePosition
  useEffect(() => {
    if (!showLabel) return
    // Web can finish replacing offscreen placeholders after its last scroll
    // event. Confirm the settled rows while the user can see the hint.
    const timer = setInterval(readVisiblePosition, 200)
    return () => clearInterval(timer)
  }, [showLabel, songs, firstOffset, requestedIndex])
  const hintIndex = scrollRequest && (scrollRequest.preview || scrollRequest.index < firstOffset || scrollRequest.index >= endOffset)
    ? scrollRequest.index : currentIndex
  const song = songs[hintIndex - firstOffset]
  const ratio = total > 1 ? currentIndex / (total - 1) : 0
  const thumbRatio = total > 1 ? (requestedIndex ?? currentIndex) / (total - 1) : 0
  const showScrollbar = enabled && total > 20
  const hintTop = Math.max(0, Math.min(ratio * (height || 400), (height || 400) - (navInset || 100) - 64))
  return <view id={`${listId}-host`} className='playlist-song-list' bindlayoutchange={onLayoutChange}>
    <view id={`${listId}-inset`} className='playlist-song-list__nav-inset'
      flatten={false} bindlayoutchange={onInsetLayout} />
    <VirtualList<T> {...listProps} id={listId} onScroll={onScroll} onEndReached={listProps.onEndReached ? onEndReached : undefined}
      onStartReached={listProps.onStartReached ? onStartReached : undefined}
      estimatedItemHeight={64}
      className={`${listProps.className ?? ''}${showScrollbar ? ' playlist-song-list__rows--scrollbar' : ''}`} />
    {showScrollbar ? <>
      <VerticalSlider value={1 - thumbRatio} onChange={seek} testId='playlist-scrollbar'
        onDragStart={() => { dragging.current = true; lastDragIndex.current = undefined; showHint() }}
        onDragEnd={endDrag}
        className='playlist-song-list__scrollbar' trackClassName='playlist-song-list__track'
        thumbClassName='playlist-song-list__thumb' indicatorClassName='playlist-song-list__indicator' />
      {showLabel ? <view className='playlist-song-list__hint' style={{ top: `${hintTop}px` }}>
        {song ? <text className='playlist-song-list__hint-title'>{`${songTitleInitial(song.title)} · ${song.title}`}</text> : null}
        <text className='playlist-song-list__hint-count'>{`${hintIndex + 1} / ${total}`}</text>
      </view> : null}
    </> : null}
  </view>
}
