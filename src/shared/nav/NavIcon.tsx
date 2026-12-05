import { Icon, activeAccentIconColor, ICON_COLORS } from '../ui/Icon.js'
import type { IconName } from '../ui/icons.js'

export function NavIcon({ name, active, stableTint = false }: {
  name: IconName
  active: boolean
  stableTint?: boolean
}) {
  // Match the plugin glyph box set by --nav-icon-size.
  if (!stableTint) {
    return <Icon name={name} size={24} color={active ? activeAccentIconColor() : ICON_COLORS.contentMuted} scale={false} />
  }

  // Android Lynx asynchronously replaces a software drawable on SVG content
  // changes. Keep both tints mounted so tab transitions only toggle opacity.
  return (
    <view style={{ position: 'relative' }}>
      <view style={{ opacity: active ? 0 : 1 }}>
        <Icon name={name} size={24} color={ICON_COLORS.contentMuted} scale={false} />
      </view>
      <view style={{ position: 'absolute', top: 0, left: 0, opacity: active ? 1 : 0 }}>
        <Icon name={name} size={24} color={activeAccentIconColor()} scale={false} testId={`icon-${name}-selected`} />
      </view>
    </view>
  )
}
