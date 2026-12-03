/**
 * Pure A→B segment-loop logic. Kept out of the store so the re-arm rule (which
 * stops a 250ms progress tick from issuing dozens of seeks) stays unit-testable.
 *
 * Times are milliseconds, matching the rest of the player domain.
 */

export interface AbLoop {
  aMs: number
  bMs: number
}

/** A segment shorter than this is not useful and would cause seek thrashing. */
export const AB_LOOP_MIN_LENGTH_MS = 500

/**
 * Build a loop from two user-set points. The B point is clamped to the track
 * duration and A is clamped so at least {@link AB_LOOP_MIN_LENGTH_MS} remains.
 * Returns `undefined` for invalid input rather than throwing — the caller just
 * treats that as "no loop set".
 */
export function createAbLoop(
  aMs: number,
  bMs: number,
  durationMs: number,
): AbLoop | undefined {
  if (![aMs, bMs, durationMs].every((v) => Number.isFinite(v))) return undefined
  if (durationMs <= 0) return undefined
  const a = Math.max(0, Math.min(Math.round(aMs), durationMs - AB_LOOP_MIN_LENGTH_MS))
  const b = Math.max(a + AB_LOOP_MIN_LENGTH_MS, Math.min(Math.round(bMs), durationMs))
  if (b > durationMs) return undefined
  return { aMs: a, bMs: b }
}

/**
 * Where a progress tick sits inside the loop, in `[0, 1]`. Used by the UI to
 * show the segment on the seek bar.
 */
export function abLoopProgress(loop: AbLoop, positionMs: number): number {
  const length = loop.bMs - loop.aMs
  if (length <= 0) return 0
  return Math.max(0, Math.min(1, (positionMs - loop.aMs) / length))
}

/**
 * Decide whether this progress tick must jump back to A.
 *
 * The `armed` flag matters: progress arrives every 250ms (and up to 500ms on
 * iOS), so without it every tick past B would fire another seek. We re-arm only
 * once playback has travelled back into the first quarter of the segment; that
 * also covers a seek issued while the engine swallowed the first attempt.
 */
export function abLoopTick(
  loop: AbLoop,
  positionMs: number,
  armed: boolean,
): { restart: boolean; armed: boolean } {
  const rearmAt = loop.aMs + (loop.bMs - loop.aMs) * 0.25
  if (positionMs < rearmAt) return { restart: false, armed: true }
  if (armed && positionMs >= loop.bMs) return { restart: true, armed: false }
  return { restart: false, armed }
}

/** Human-readable point label (`m:ss`) shared by the sheet and the menu. */
export function formatAbPoint(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/** A loop belongs to one track only; changing tracks must drop it. */
export function abLoopShouldClearOnSongChange(
  previousSongId: number | undefined,
  currentSongId: number | undefined,
): boolean {
  return previousSongId !== currentSongId
}
