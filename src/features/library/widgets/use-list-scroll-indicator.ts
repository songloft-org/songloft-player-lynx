import { runOnMainThread, useEffect, useMainThreadRef, useMemo, useRef } from '@lynx-js/react'
import type { LayoutChangeEvent, MainThread, ScrollEvent } from '@lynx-js/types'

export function listScrollThumb(scrollTop: number, viewport: number, content: number) {
  if (!Number.isFinite(scrollTop) || !Number.isFinite(viewport) || !Number.isFinite(content)
    || viewport <= 0 || content <= viewport) return null
  const visible = Math.max(0.05, viewport / content)
  const progress = Math.max(0, Math.min(1, scrollTop / (content - viewport)))
  return { size: visible * 100, top: (1 - visible) * progress * 100 }
}

/** Android's list containers do not draw the built-in thumb. Keep this indicator passive. */
export function useListScrollIndicator() {
  const thumb = useMainThreadRef<MainThread.Element>(null)
  const height = useRef(0)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const paint = useMemo(() => runOnMainThread((geometry: { size: number, top: number } | null) => {
    'main thread'
    const element = thumb.current
    if (!element) return
    if (geometry) {
      element.setStyleProperties({
        height: `${geometry.size}%`, top: `${geometry.top}%`, opacity: '0.55',
      })
    } else {
      element.setStyleProperty('opacity', '0')
    }
  }), [])

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  const onLayout = (event: LayoutChangeEvent) => { height.current = event.detail.height }
  const onScroll = (event: ScrollEvent) => {
    const details = event.detail as ScrollEvent['detail'] & { listHeight?: number }
    const viewport = details.listHeight || height.current
    const geometry = listScrollThumb(details.scrollTop, viewport, details.scrollHeight)
    clearTimeout(hideTimer.current)
    void paint(geometry)
    if (geometry) hideTimer.current = setTimeout(() => { void paint(null) }, 650)
  }

  return { thumb, onLayout, onScroll }
}
