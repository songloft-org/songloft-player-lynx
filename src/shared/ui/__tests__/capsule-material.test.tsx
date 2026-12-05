import { readFileSync } from 'node:fs'
import path from 'node:path'
import { act, render } from '@lynx-js/react/testing-library'
import { afterEach, expect, test, vi } from 'vitest'

import { createMemoryStorage } from '../../../core/storage/index.js'
import { changeReduceTransparency } from '../../theme/reduce-transparency-model.js'
import { changeMaterialVariant, MATERIAL_VARIANT_OPTIONS } from '../../theme/material-model.js'
import { changeIncreaseContrast } from '../../theme/increase-contrast-model.js'
import { changeAppTheme } from '../../theme/theme-model.js'
import { ThemeProvider } from '../../theme/ThemeProvider.js'
import { BackdropBlur } from '../BackdropBlur.js'
import { useCapsuleMaterialStyle } from '../capsule-material.js'

const capabilities = vi.hoisted(() => ({
  blur: true,
  liquidGlass: false,
  androidCapture: true,
  androidGlass: false,
  webGlass: false,
}))
const isWebPlatform = vi.hoisted(() => vi.fn(() => false))
vi.mock('../../../native/backdrop-capabilities.js', () => ({
  BACKDROP_CAPTURE_TARGET: 'songloft-backdrop',
  getBackdropCapabilities: () => capabilities,
}))
vi.mock('../../../native/platform-target.js', () => ({ getPlatformTarget: () => 'android' }))
vi.mock('../../../native/web-platform.js', () => ({ isWebPlatform }))

const read = (file: string) => readFileSync(path.resolve(__dirname, '../../../', file), 'utf8')
const css = read('shared/ui/BackdropBlur.css').replace(/\/\*[\s\S]*?\*\//g, '')
const rule = (source: string, name: string) => {
  const body = new RegExp(`\\.${name}\\s*\\{([^{}]*)\\}`).exec(source)?.[1]
  expect(body, `missing .${name}`).toBeDefined()
  return body!
}
const storage = createMemoryStorage()
afterEach(async () => {
  capabilities.blur = true
  capabilities.androidGlass = false
  capabilities.webGlass = false
  isWebPlatform.mockReturnValue(false)
  await changeAppTheme('system', storage)
  await changeReduceTransparency(false, storage)
  await changeIncreaseContrast(false, storage)
  await changeMaterialVariant('regular', storage)
})

function Material() {
  const style = useCapsuleMaterialStyle()
  return <view className="ui-capsule-material" style={style} />
}

test('Android captures a complete page base, preventing sharp alpha bleed-through on Home', () => {
  const shell = read('shared/layouts/ShellLayout.tsx')
  expect(shell).toMatch(/<view className='shell__body' id='songloft-backdrop' flatten=\{false\}/)
  const body = rule(read('shared/layouts/ShellLayout.css'), 'shell__body')
  expect(body).toMatch(/background-color:\s*var\(--system-background\)/)
})

test.each([
  ['shared/layouts/ShellLayout.tsx', 'shared/layouts/ShellLayout.css', 'shell__bottombar', 'nav-indicator'],
  [
    'features/player/widgets/MiniPlayer.tsx',
    'features/player/widgets/MiniPlayer.css',
    'mini-player',
    'mini-player__progress',
  ],
])('%s composites blur, material and controls in that order', (tsx, stylesheet, panel, content) => {
  const source = read(tsx)
  const blur = source.indexOf("<BackdropBlur className='ui-backdrop-blur--pill' />")
  const tint = source.indexOf("<view className='ui-capsule-material'")
  const foreground = source.indexOf(content === 'nav-indicator' ? '{renderBottomBarItems()}' : `className='${content}'`)
  expect(blur).toBeGreaterThan(source.indexOf(`className='${panel}`))
  expect(tint).toBeGreaterThan(blur)
  expect(foreground).toBeGreaterThan(tint)
  expect(source.slice(tint, foreground)).toMatch(/flatten=\{false\} accessibility-element=\{false\}/)
  expect(source.slice(tint, foreground)).toContain('style={capsuleMaterialStyle}')
  expect(source).toContain('const capsuleMaterialStyle = useCapsuleMaterialStyle()')
  const outer = rule(read(stylesheet), panel)
  expect(outer).toMatch(/background-color:\s*transparent/)
  expect(outer).not.toMatch(/background-image:/)
  expect(outer).not.toMatch(/\bborder(?:-top|-bottom)?:/)
  const material = rule(css, 'ui-capsule-material')
  const blurStyle = rule(css, 'ui-backdrop-blur--pill')
  expect(material).toMatch(/z-index:\s*-1/)
  expect(blurStyle).toMatch(/z-index:\s*-2/)
  for (const layer of [material, blurStyle]) {
    expect(layer).toMatch(/border-radius:\s*var\(--radius-pill\)/)
  }
  expect(material).toMatch(/background-color:\s*var\(--material-fill\)/)
  expect(material).not.toContain('var(--separator)')
  expect(material).toMatch(/inset 0 -2px 5px var\(--material-ramp-bottom\)/)
  expect(material).toMatch(/pointer-events:\s*none/)
  expect(material).not.toMatch(/transition:|animation:/)
})

test('reducing transparency removes only blur and preserves the opaque capsule material', async () => {
  const r = render(
    <ThemeProvider>
      <BackdropBlur className="ui-backdrop-blur--pill" />
      <Material />
      <text>Navigation</text>
    </ThemeProvider>,
  )
  expect(r.container.querySelector('blur-view')).not.toBeNull()
  await act(async () => {
    await changeReduceTransparency(true, storage)
  })
  expect(r.container.querySelector('blur-view')).toBeNull()
  expect(r.container.querySelector('.ui-capsule-material')).not.toBeNull()
  const root = r.container.firstElementChild as unknown as { style: Record<string, string> }
  expect(root.style['--material-fill']).toMatch(/, 1\)$/)
  expect(r.container.textContent).toContain('Navigation')
  const material = r.container.querySelector('.ui-capsule-material') as unknown as { style: Record<string, string> }
  expect(material.style.backgroundColor).toBe('rgb(255, 255, 255)')
})

test('the capsule updates its concrete paint when thickness and contrast change', async () => {
  const r = render(<Material />)
  const fill = () =>
    (r.container.firstElementChild as unknown as { style: Record<string, string> }).style.backgroundColor
  await act(async () => {
    await changeMaterialVariant('ultra-thin', storage)
  })
  const thin = fill()
  await act(async () => {
    await changeMaterialVariant('thick', storage)
  })
  expect(fill()).not.toBe(thin)
  expect(fill()).toMatch(/, 0\.779\)$/)
  await act(async () => {
    await changeMaterialVariant('ultra-thin', storage)
  })
  await act(async () => {
    await changeIncreaseContrast(true, storage)
  })
  expect(fill()).toMatch(/, 0\.92\)$/)
})

test('narrow and scrolled mini-player do not repaint the material on its shell', () => {
  const css = read('features/player/widgets/MiniPlayer.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const narrow = /\.shell--narrow \.mini-player\s*\{([^{}]*)\}/.exec(css)![1]!
  expect(narrow).toMatch(/background-color:\s*transparent/)
  const scrolled = /\.shell--narrow\.shell--scrolled \.mini-player\s*\{([^{}]*)\}/.exec(css)![1]!
  expect(scrolled).not.toContain('inset')
  const press = /\.mini-player:active \.mini-player__row\s*\{([^{}]*)\}/.exec(css)![1]!
  expect(press).toContain('opacity: var(--press-opacity)')
  expect(css).not.toMatch(/\.mini-player:active\s*\{/)
})

test('the wide mini-player keeps its material in its own stacking context', () => {
  const stylesheet = read('features/player/widgets/MiniPlayer.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const wide = /\.shell--wide \.mini-player\s*\{([^{}]*)\}/.exec(stylesheet)?.[1]
  expect(rule(stylesheet, 'mini-player')).toMatch(/position:\s*relative/)
  expect(wide).toMatch(/z-index:\s*0\s*;/)
})

test('regular capsule has a single Flutter-reference tint and no independent moving wash', () => {
  const r = render(<Material />)
  const style = (r.container.firstElementChild as unknown as { style: Record<string, string> }).style
  expect(style.backgroundColor).toBe('rgba(255, 255, 255, 0.72)')
  expect(style.backgroundImage).toBe('none')
  expect(style.boxShadow).toContain('inset 0 -1px 0 var(--separator)')
  for (const file of ['shared/layouts/ShellLayout.tsx', 'features/player/widgets/MiniPlayer.tsx']) {
    expect(read(file)).not.toContain('glass-sheen-breathe')
  }
})

test('the Android lens uses Flutter shader tint strength and contrast still overrides it', async () => {
  capabilities.androidGlass = true
  const r = render(<Material />)
  const fill = () =>
    (r.container.firstElementChild as unknown as { style: Record<string, string> }).style.backgroundColor
  expect(fill()).toBe('rgba(255, 255, 255, 0.504)')
  await act(async () => {
    await changeIncreaseContrast(true, storage)
  })
  expect(fill()).toBe('rgba(255, 255, 255, 0.92)')
})

test.each(['light', 'dark'] as const)('Web capsule thickness is visible on a solid %s page', async (theme) => {
  capabilities.webGlass = true
  isWebPlatform.mockReturnValue(true)
  await changeAppTheme(theme, storage)
  const r = render(<Material />)
  expect((r.container.firstElementChild as unknown as HTMLElement).style.boxShadow)
    .toContain('inset 0 -2px 5px var(--material-ramp-bottom)')
  const fill = () =>
    (r.container.firstElementChild as unknown as { style: Record<string, string> }).style.backgroundColor
  const backdrop = theme === 'light' ? 255 : 0
  const shades: number[] = []
  for (const variant of MATERIAL_VARIANT_OPTIONS) {
    await act(async () => { await changeMaterialVariant(variant, storage) })
    const [red, , , alpha] = fill().slice('rgba('.length, -1).split(',').map(Number)
    expect(alpha).toBeLessThan(1)
    shades.push(Math.abs(red - backdrop) * alpha)
  }
  for (let index = 1; index < shades.length; index++) {
    expect(shades[index]! - shades[index - 1]!).toBeGreaterThan(6)
  }
})

test.each([
  ['Reduce Transparency', false, 'rgb('],
  ['Increase Contrast', true, 'rgba('],
  ['missing backdrop support', false, 'rgb('],
] as const)('Web capsule keeps distinct tints with %s', async (mode, keepsBlur, colorPrefix) => {
  capabilities.webGlass = true
  capabilities.blur = mode !== 'missing backdrop support'
  isWebPlatform.mockReturnValue(true)
  await changeReduceTransparency(mode === 'Reduce Transparency', storage)
  await changeIncreaseContrast(mode === 'Increase Contrast', storage)
  const r = render(<view><BackdropBlur className="ui-backdrop-blur--pill" /><Material /></view>)
  expect(Boolean(r.container.querySelector('blur-view'))).toBe(keepsBlur)
  expect(r.container.querySelector('.ui-backdrop-blur--optical')).toBeNull()
  const capsule = r.container.querySelector('.ui-capsule-material') as unknown as { style: Record<string, string> }
  const shades = new Set<string>()
  for (const variant of MATERIAL_VARIANT_OPTIONS) {
    await act(async () => { await changeMaterialVariant(variant, storage) })
    const fill = capsule.style.backgroundColor
    expect(fill.startsWith(colorPrefix)).toBe(true)
    if (keepsBlur) expect(fill).toMatch(/, 0\.92\)$/)
    shades.add(fill)
  }
  expect(shades.size).toBe(MATERIAL_VARIANT_OPTIONS.length)
})
