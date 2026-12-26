import { verticalScrollProps } from '../../../shared/ui/vertical-scroll.js'
import { memo, useMemo, useRef, type ReactNode } from '@lynx-js/react'
import type { NodesRef, ScrollEvent } from '@lynx-js/types'
import { getPlatformTarget } from '../../../native/platform-target.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { useListScrollIndicator } from './use-list-scroll-indicator.js'
import './VirtualList.css'

/**
 * Thin wrapper over the native Lynx `<list>` element (virtualized scrolling +
 * `bindscrolltolower` load-more). Extracted as its own component for two
 * reasons:
 *
 *  1. it centralizes the `<list>` guardrails (resolved height via CSS, stable
 *     `item-key`, `lower-threshold`), and
 *  2. `<list>`/`<list-item>` virtualize their children, so the ReactLynx Vitest
 *     testing-library env does not mount item content into the queryable tree.
 *     Render tests therefore mock THIS module with a plain-`<view>` stand-in
 *     (see `src/__tests__/_render-mocks.tsx` → `mockVirtualList`), exercising the
 *     row/page logic while the real `<list>` ships in build/dev/on-device.
 */
export interface VirtualListProps<T> {
  items: readonly T[]
  /** Stable, unique key per item (used for both `key` and `item-key`). */
  itemKey: (item: T, index: number) => string
  renderItem: (item: T, index: number) => ReactNode
  /** Fired when the list scrolls near the bottom (load-more). */
  onEndReached?: () => void
  /** Fired near the top when an earlier page can be prepended. */
  onStartReached?: () => void
  /** Fired on every scroll; used to feed the cross-layer scroll-edge signal. */
  onScroll?: (event: ScrollEvent) => void
  /** Optional trailing element (e.g. a "loading more…" footer). */
  footer?: ReactNode
  /** Scrolls with the rows, so large-font page chrome cannot consume their viewport. */
  header?: ReactNode
  className?: string
  id?: string
  /** Placeholder estimate only; rendered rows can still grow with font size. */
  estimatedItemHeight?: number
  /** Distance (px) from the end that triggers `onEndReached`. */
  lowerThreshold?: number
  /** Show a passive position indicator for long vertical lists. */
  scrollIndicator?: boolean
  /** Native list offset restored once after the saved rows are laid out. */
  initialOffset?: number
  testId?: string
}

function VirtualListImpl<T>({
  items,
  itemKey,
  renderItem,
  onEndReached,
  onStartReached,
  onScroll,
  footer,
  header,
  className,
  id,
  estimatedItemHeight,
  lowerThreshold = 200,
  scrollIndicator = false,
  initialOffset = 0,
  testId,
}: VirtualListProps<T>) {
  const drawIndicator = scrollIndicator && getPlatformTarget() === 'android'
  const indicator = useListScrollIndicator()
  const listRef = useRef<NodesRef>(null)
  const offsetToRestore = useRef(initialOffset)
  const restoreOffset = () => {
    if (!items.length || !listRef.current || offsetToRestore.current <= 0) return
    const offset = offsetToRestore.current
    offsetToRestore.current = 0
    listRef.current.invoke({ method: 'scrollBy', params: { offset } }).exec()
  }
  // Scrollbar/hint updates must not rebuild every loaded song and its effects.
  // Data, row callbacks and size changes still invalidate the row tree.
  const rows = useMemo(
    () =>
      items.map((item, index) => {
        const key = itemKey(item, index)
        return (
          <list-item
            id={id ? `${id}-item-${key}` : undefined}
            key={key}
            item-key={key}
            estimated-main-axis-size-px={estimatedItemHeight}
            className='library__list-item'
          >
            {renderItem(item, index)}
          </list-item>
        )
      }),
    [items, itemKey, renderItem, id, estimatedItemHeight],
  )

  // Web observes a single threshold row. A fast jump can pass that row when
  // prefetching more than one viewport ahead; keep the actual end observable.
  // This event is provided by web-elements, not the native list contract.
  const web = isWebPlatform()
  const webEdges = web ? { bindscrolltoloweredge: onEndReached, bindscrolltoupperedge: onStartReached } : {}

  const handleScroll = drawIndicator ? (event: ScrollEvent) => {
    indicator.onScroll(event)
    onScroll?.(event)
  } : onScroll

  const list = (
    <list
      {...webEdges}
      ref={listRef}
      id={id}
      data-testid={testId}
      className={className}
      {...verticalScrollProps(scrollIndicator && !drawIndicator)}
      lower-threshold={lowerThreshold}
      scroll-event-throttle={handleScroll && !web ? 16 : undefined}
      lower-threshold-item-count={
        web
          ? Math.max(1, Math.ceil(lowerThreshold / (estimatedItemHeight || 64)))
          : undefined
      }
      bindscrolltolower={onEndReached}
      upper-threshold={onStartReached ? lowerThreshold : undefined}
      upper-threshold-item-count={web && onStartReached
        ? Math.max(1, Math.ceil(lowerThreshold / (estimatedItemHeight || 64)))
        : undefined}
      bindscrolltoupper={onStartReached}
      bindscroll={handleScroll}
      bindlayoutcomplete={initialOffset > 0 ? restoreOffset : undefined}
    >
      {header ? (
        <list-item
          key='__header__'
          item-key='__header__'
          className='library__list-item'
        >
          {header}
        </list-item>
      ) : null}
      {rows}
      {footer ? (
        <list-item
          key='__footer__'
          item-key='__footer__'
          recyclable={false}
          className='library__list-item'
        >
          {footer}
        </list-item>
      ) : null}
    </list>
  )
  return drawIndicator ? (
    <view className='virtual-list__frame' bindlayoutchange={indicator.onLayout}>
      {list}
      <view className='virtual-list__indicator' accessibility-element={false}>
        <view className='virtual-list__thumb' main-thread:ref={indicator.thumb} />
      </view>
    </view>
  ) : list
}

export const VirtualList = memo(VirtualListImpl) as typeof VirtualListImpl
