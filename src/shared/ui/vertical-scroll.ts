import { getPlatformTarget } from '../../native/platform-target.js'

// Keep iOS on the SDK's vertical scrolling API and leave indicator visibility
// at its native default, as before the library indicator rollout (#37).
export function verticalScrollProps(showIndicator = true) {
  if (getPlatformTarget() === 'ios') {
    return { 'scroll-orientation': 'vertical', 'enable-scroll': true } as const
  }
  return { 'scroll-y': true, 'scroll-bar-enable': showIndicator ? true : undefined }
}
