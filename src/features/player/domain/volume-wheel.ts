/** Volume change per mouse wheel notch, matching the keyboard shortcut step. */
export const VOLUME_WHEEL_STEP = 5

/** Next 0–100 volume for a wheel delta: scrolling up raises, down lowers. */
export function wheelVolumeTarget(current: number, deltaY: number): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return current
  const base = Number.isFinite(current) ? current : 0
  const step = deltaY > 0 ? -VOLUME_WHEEL_STEP : VOLUME_WHEEL_STEP
  return Math.min(100, Math.max(0, Math.round(base + step)))
}

/** Read the vertical wheel delta from a Lynx wheel event (top-level on PC). */
export function wheelDeltaY(event: unknown): number {
  const ev = event as { deltaY?: unknown } | null
  return Number(ev?.deltaY)
}
