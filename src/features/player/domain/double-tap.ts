/**
 * Two taps inside this window count as a double tap. 320ms is the usual
 * platform threshold; kept in one place so the UI wiring and the tests agree.
 */
export const DOUBLE_TAP_WINDOW_MS = 320

/**
 * Pure double-tap detector. `lastTapMs` is `null` (or 0) before any tap.
 * A clock that went backwards (e.g. a test resetting Date.now) never matches.
 */
export function isDoubleTap(nowMs: number, lastTapMs: number | null | undefined): boolean {
  if (lastTapMs == null || lastTapMs <= 0) return false
  const delta = nowMs - lastTapMs
  return delta >= 0 && delta <= DOUBLE_TAP_WINDOW_MS
}
