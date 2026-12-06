import type { ReactNode } from '@lynx-js/react'
import type { ScrollEvent } from '@lynx-js/types'

import { getPlatformTarget } from '../../../native/platform-target.js'
import { VirtualList } from '../../library/widgets/VirtualList.js'

interface PluginResultsProps<T> {
  items: readonly T[]
  itemKey: (item: T) => string
  renderItem: (item: T) => ReactNode
  header?: ReactNode
  footer: ReactNode
  initialOffset: number
  onScroll: (event: ScrollEvent) => void
  onEndReached?: () => void
  testId: string
}

export function PluginResultsList<T>({ items, itemKey, renderItem, header, footer, initialOffset, onScroll, onEndReached, testId }: PluginResultsProps<T>) {
  const platform = getPlatformTarget()
  if (platform === 'android' || platform === 'ios' || platform === 'harmony') {
    return <VirtualList
      items={items}
      itemKey={itemKey}
      renderItem={renderItem}
      header={header}
      footer={footer}
      initialOffset={initialOffset}
      onScroll={onScroll}
      onEndReached={onEndReached}
      estimatedItemHeight={88}
      className='plugin-registry__scroll'
      testId={testId}
    />
  }

  return <scroll-view className='plugin-registry__scroll' scroll-y initial-scroll-offset={initialOffset}
    bindscroll={onScroll} lower-threshold={200} bindscrolltolower={onEndReached} data-testid={testId}>
    {header}
    {items.map(item => <view key={itemKey(item)}>{renderItem(item)}</view>)}
    {footer}
  </scroll-view>
}
