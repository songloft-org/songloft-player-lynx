import { expect, test } from 'vitest'

import { listScrollThumb } from '../widgets/use-list-scroll-indicator.js'

test('shows a position thumb only on lists with measurable overflow', () => {
  expect(listScrollThumb(0, 600, 500)).toBeNull()
  expect(listScrollThumb(0, 0, 500)).toBeNull()
  expect(listScrollThumb(0, 300, 1_000)).toEqual({ size: 30, top: 0 })
  expect(listScrollThumb(350, 300, 1_000)).toEqual({ size: 30, top: 35 })
})

test('clamps a long list thumb within the track during edge bounce', () => {
  expect(listScrollThumb(-10, 300, 10_000)).toEqual({ size: 5, top: 0 })
  expect(listScrollThumb(11_000, 300, 10_000)).toEqual({ size: 5, top: 95 })
})
