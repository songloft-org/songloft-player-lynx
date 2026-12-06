/**
 * Test stub for `@lynx-js/motion`.
 *
 * The real package's dist uses import attributes (`with { runtime: 'shared' }`)
 * that Node's ESM loader rejects. Keep the current value available in tests
 * without starting native playback.
 */
export interface StubAnimationControls {
  stop: () => void
}

export function animate(
  _target: unknown,
  _keyframes: unknown,
  _options?: unknown,
): StubAnimationControls {
  'main thread'
  const controls = { stop: () => {} }
  return controls
}

export function createMotionValue(initial: number) {
  'main thread'
  let value = initial
  return {
    get: () => value,
    getVelocity: () => 0,
    jump: (next: number) => { value = next },
    stop: () => {},
  }
}
