import { useEffect, useState } from '@lynx-js/react'

import { getPlatformTarget } from '../../native/platform-target.js'
import { isWebPlatform } from '../../native/web-platform.js'
import { getMaterialVariant, subscribeMaterialVariant, type MaterialVariant } from '../theme/material-model.js'
import { resolveMaterialTokens } from '../theme/material-tokens.js'
import { useSurfaceAppearance } from '../theme/surface-appearance.js'

// Opacity alone barely changes a capsule over a solid surface of the same
// color. The translucent Web tint gains a little more color at each thickness.
const WEB_CAPSULE_TINT: Record<MaterialVariant, Record<'light' | 'dark', string>> = {
  'ultra-thin': { light: '255, 255, 255', dark: '23, 23, 27' },
  thin: { light: '239, 241, 245', dark: '39, 41, 46' },
  regular: { light: '226, 230, 237', dark: '52, 55, 63' },
  thick: { light: '219, 222, 228', dark: '57, 59, 68' },
}

// Keep the selected thickness visible when the backdrop cannot show through.
const WEB_CAPSULE_SOLID_TINT: typeof WEB_CAPSULE_TINT = {
  'ultra-thin': { light: '255, 255, 255', dark: '22, 22, 25' },
  thin: { light: '247, 248, 250', dark: '29, 29, 32' },
  regular: { light: '239, 241, 244', dark: '36, 36, 40' },
  thick: { light: '230, 233, 238', dark: '45, 46, 51' },
}

/** Tint sits above the captured bitmap. Write resolved paint directly so the
 * native leaf consumes live thickness and accessibility values without relying
 * on inherited runtime variables. Share the root's policy and token resolver. */
export function useCapsuleMaterialStyle() {
  const surface = useSurfaceAppearance()
  const [variant, setVariant] = useState(getMaterialVariant)
  useEffect(() => {
    const update = () => setVariant(getMaterialVariant())
    const unsubscribe = subscribeMaterialVariant(update)
    update()
    return unsubscribe
  }, [])
  const tokens = resolveMaterialTokens({
    variant,
    theme: surface.theme,
    nativeGlass: surface.liquidGlass,
    increaseContrast: surface.increaseContrast,
    opaque: surface.opaque,
  })
  // Match Flutter's capsule fill, including its .7 tint factor for a lens.
  // On Web, Thick uses the full tint so it reads distinctly from Regular.
  // Modal/menu fills have their own readability constraints and must not
  // inherit this lighter optical material.
  const optical = surface.androidGlass || surface.webGlass || surface.harmonyGlass
  const softenTint = optical && !(surface.webGlass && variant === 'thick')
  const referenceAlpha = (surface.theme === 'light' ? 0.72 : 0.68) * (softenTint ? 0.7 : 1)
  const fill = tokens['--material-fill']
  const alphaIndex = fill.lastIndexOf(',')
  const alpha = Number(fill.slice(alphaIndex + 1, -1))
  const protectedTint = surface.opaque || surface.increaseContrast
  const webPalette = protectedTint ? WEB_CAPSULE_SOLID_TINT : WEB_CAPSULE_TINT
  const web = isWebPlatform()
  const tint = web ? webPalette[variant][surface.theme] : fill.slice('rgba('.length, alphaIndex)
  const opacity = protectedTint || surface.liquidGlass
    ? alpha
    : Number(((alpha * referenceAlpha) / 0.85).toFixed(3))
  return {
    backgroundColor: `rgba(${tint}, ${opacity})`,
    backgroundImage: 'none',
    boxShadow: !web && getPlatformTarget() === 'android'
      ? `inset 0 1px 0 ${tokens['--material-highlight']}, var(--material-rim-sides), inset 0 -1px 0 var(--separator)`
      : `inset 0 2px 4px ${tokens['--material-highlight']}, var(--material-rim-sides), inset 0 -2px 5px var(--material-ramp-bottom)`,
  }
}
