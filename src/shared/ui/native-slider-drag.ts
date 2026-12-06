import { runOnBackground, runOnMainThread, useEffect, useMainThreadRef, useMemo, useRef } from '@lynx-js/react'
import type { MainThread } from '@lynx-js/types'
import { getPlatformTarget } from '../../native/platform-target.js'

interface Drag {
  point: number
  start: number
  length: number
  released: boolean
  lastPreviewAt: number
}

export function hasNativeSliderTouch(): boolean {
  const platform = getPlatformTarget()
  return platform === 'android' || platform === 'ios'
}

/** Paint touch feedback on the UI thread and send only sampled values to playback. */
export function useNativeSliderDrag({ enabled, vertical, value, onPreview, onFinish }: {
  enabled: boolean
  vertical: boolean
  value: number
  onPreview?: (value: number) => void
  onFinish: (value: number | null) => void
}) {
  const surface = useMainThreadRef<MainThread.Element>(null)
  const fill = useMainThreadRef<MainThread.Element>(null)
  const thumb = useMainThreadRef<MainThread.Element>(null)
  const drag = useMainThreadRef<Drag | null>(null)
  const controlled = useMainThreadRef(value)
  const initialValue = useRef(value).current
  const callbacks = useRef({ onPreview, onFinish })
  callbacks.current = { onPreview, onFinish }

  function preview(ratio: number) {
    'background only'
    callbacks.current.onPreview?.(ratio)
  }

  function finish(ratio: number | null) {
    'background only'
    callbacks.current.onFinish(ratio)
  }

  function paint(ratio: number) {
    'main thread'
    const percentage = `${ratio * 100}%`
    fill.current?.setStyleProperty(vertical ? 'height' : 'width', percentage)
    thumb.current?.setStyleProperty(vertical ? 'bottom' : 'left', percentage)
  }

  function update(current: Drag) {
    'main thread'
    if (current.length <= 0) return
    const offset = (current.point - current.start) / current.length
    const ratio = Math.max(0, Math.min(1, vertical ? 1 - offset : offset))
    paint(ratio)
    if (current.released) {
      drag.current = null
      void runOnBackground(finish)(ratio)
      return
    }
    const now = Date.now()
    if (now - current.lastPreviewAt >= 50) {
      current.lastPreviewAt = now
      void runOnBackground(preview)(ratio)
    }
  }

  function cancel() {
    'main thread'
    if (!drag.current) return
    drag.current = null
    paint(controlled.current)
    void runOnBackground(finish)(null)
  }

  function start(event: MainThread.TouchEvent) {
    'main thread'
    const point = vertical ? event.detail.y : event.detail.x
    const element = surface.current
    if (!Number.isFinite(point) || !element) return
    cancel()
    const current: Drag = { point, start: 0, length: 0, released: false, lastPreviewAt: 0 }
    drag.current = current
    void element.invoke('boundingClientRect', { androidEnableTransformProps: true }).then((result) => {
      if (drag.current !== current) return
      const bounds = result as { top: number, height: number, left: number, width: number } | undefined
      const startAt = vertical ? bounds?.top : bounds?.left
      const length = vertical ? bounds?.height : bounds?.width
      if (startAt == null || !Number.isFinite(startAt) || length == null || !Number.isFinite(length) || length <= 0) {
        cancel()
        return
      }
      current.start = startAt
      current.length = length
      update(current)
    }, () => {
      if (drag.current === current) cancel()
    })
  }

  function move(event: MainThread.TouchEvent) {
    'main thread'
    const current = drag.current
    const point = vertical ? event.detail.y : event.detail.x
    if (!current || current.released || !Number.isFinite(point)) return
    current.point = point
    update(current)
  }

  function end() {
    'main thread'
    const current = drag.current
    if (!current) return
    current.released = true
    update(current)
  }

  const sync = useMemo(() => runOnMainThread((ratio: number, dispose = false) => {
    'main thread'
    if (dispose) {
      drag.current = null
      return
    }
    controlled.current = ratio
    if (!drag.current) paint(ratio)
  }), [vertical])

  useEffect(() => { if (enabled) void sync(value) }, [enabled, sync, value])
  useEffect(() => () => { if (enabled) void sync(0, true) }, [enabled, sync])

  return {
    value: enabled ? initialValue : value,
    fill: enabled ? fill : undefined,
    thumb: enabled ? thumb : undefined,
    events: enabled ? {
      'main-thread:ref': surface,
      'main-thread:catchtouchstart': start,
      'main-thread:catchtouchmove': move,
      'main-thread:catchtouchend': end,
      'main-thread:catchtouchcancel': cancel,
    } : {},
  }
}
