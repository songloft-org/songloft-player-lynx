import '../../../shims/router-env.js'
import '@testing-library/jest-dom'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import { act, fireEvent, getQueriesForElement, render } from '@lynx-js/react/testing-library'

const { changeLangSpy, changeThemeSpy, navigateSpy } = vi.hoisted(() => ({
  changeLangSpy: vi.fn(async () => 'en' as const),
  changeThemeSpy: vi.fn(async () => 'dark' as const),
  navigateSpy: vi.fn(),
}))

vi.mock('react-i18next', async () =>
  (await import('../../../__tests__/_render-mocks.js')).mockReactI18next(),
)
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigateSpy }))

vi.mock('../../../i18n/index.js', () => ({
  APP_LANGUAGE_OPTIONS: ['system', 'en', 'zh'],
  PREF_LANGUAGE: 'app_language',
  coerceAppLanguage: (raw: unknown) => (raw === 'en' || raw === 'zh' ? raw : 'system'),
  changeAppLanguage: changeLangSpy,
}))
vi.mock('../../../shared/theme/font-scale-model.js', () => ({
  FONT_SCALE_OPTIONS: ['small', 'default', 'large', 'xlarge'],
  PREF_FONT_SCALE: 'font_scale',
  coerceFontScale: (raw: unknown) =>
    raw === 'small' || raw === 'large' || raw === 'xlarge' ? raw : 'default',
  getFontScale: () => 'default',
  // `Icon` reads this to damp glyph sizes; the page renders icons, so the mock
  // must carry it or every Icon render in this file throws (AGENTS §5.3: a mock
  // keeps the real module's export surface).
  getFontScaleNumber: () => 1,
  changeFontScale: vi.fn(async () => 'default'),
}))
vi.mock('../../../shared/theme/material-model.js', () => ({
  MATERIAL_VARIANT_OPTIONS: ['ultra-thin', 'thin', 'regular', 'thick'],
  PREF_MATERIAL: 'glass_material',
  coerceMaterialVariant: (raw: unknown) =>
    raw === 'ultra-thin' || raw === 'thin' || raw === 'regular' || raw === 'thick' ? raw : 'regular',
  getMaterialVariant: () => 'regular',
  changeMaterialVariant: vi.fn(async () => 'regular'),
}))
vi.mock('../../../shared/theme/theme-model.js', () => ({
  APP_THEME_OPTIONS: ['system', 'light', 'dark'],
  PREF_THEME: 'app_theme',
  coerceAppTheme: (raw: unknown) => (raw === 'light' || raw === 'dark' ? raw : 'system'),
  getAppTheme: () => 'dark',
  subscribeAppTheme: () => () => {},
  // Not used by this page, but ThemeProvider sits in the transitive import graph
  // and reads it — omitting it makes the whole module mock throw.
  resolveTheme: (app: string) => (app === 'system' ? 'dark' : app),
  changeAppTheme: changeThemeSpy,
}))

// The appearance page also hosts the theme-pack card (the former
// `/settings/theme-packs` page). It fetches on mount, so both halves stand in
// for inert stubs — the card's own behaviour is covered by
// `theme-packs-section.test.tsx`.
vi.mock('../../../shared/theme/theme-pack-model.js', () => ({
  activateThemePack: vi.fn(async () => {}),
  applyActiveThemePack: vi.fn(async () => {}),
  clearActiveThemePack: vi.fn(async () => {}),
  getActiveThemePack: () => null,
  subscribeActiveThemePack: () => () => {},
}))
vi.mock('../api/index.js', () => ({
  getThemePacksApi: () => ({
    list: vi.fn(async () => []),
    deletePack: vi.fn(async () => {}),
    refreshCatalog: vi.fn(async () => []),
    installFromCatalog: vi.fn(async () => {}),
  }),
}))

const { AppearancePage } = await import('../pages/AppearancePage.js')
const { applySystemAppearance, getSystemAppearance } = await import('../../../native/system-appearance.js')

afterEach(() => vi.clearAllMocks())

async function renderPage() {
  render(<AppearancePage />)
  await act(async () => { await Promise.resolve() })
  return getQueriesForElement(elementTree.root!)
}

test('renders the theme picker, material segmented, font slider, and language rows', async () => {
  const { queryByTestId, queryAllByTestId } = await renderPage()

  // Theme = iOS preview tiles (one per option).
  for (const id of ['theme-system', 'theme-light', 'theme-dark']) {
    expect(queryByTestId(id), id).toBeInTheDocument()
  }
  const firstSection = elementTree.root!.querySelector('.settings-section')
  expect(firstSection).toContainElement(queryByTestId('theme-system'))
  // Material = iOS segmented control; font scale = A—A slider.
  expect(queryByTestId('material')).toBeInTheDocument()
  expect(queryByTestId('fontscale')).toBeInTheDocument()
  // Language stays the iOS checkmark list.
  for (const id of ['language-system', 'language-en', 'language-zh']) {
    expect(queryByTestId(id), id).toBeInTheDocument()
  }

  // Selected language and built-in palette each expose a check icon.
  expect(queryAllByTestId('icon-check')).toHaveLength(2)
})

test('sizes the material indicator to one segment using a percentage width', async () => {
  const { getByTestId } = await renderPage()
  const track = getByTestId('material').querySelector('.segmented__indicator-track')
  const thumb = track?.querySelector<HTMLElement>('.segmented__indicator')
  expect(thumb?.style.width).toBe('25%')
  expect(thumb?.style.transform).toBe('translateX(200%)')
})

test('keeps the segmented thumb and options in a local stacking context', () => {
  const css = readFileSync(resolve(__dirname, '../widgets/SegmentedControl.css'), 'utf8')
  const control = /\.segmented\s*\{([^}]+)\}/.exec(css)?.[1]
  expect(control).toMatch(/position:\s*relative\s*;/)
  expect(control).toMatch(/z-index:\s*0\s*;/)
})

test('hosts the theme-pack card with its catalog entry row', async () => {
  const { queryByTestId } = await renderPage()

  expect(queryByTestId('theme-packs-catalog-open')).toBeInTheDocument()
})

test('tapping the store entry routes to the catalog page when no pane callback is given', async () => {
  const { queryByTestId } = await renderPage()

  await act(async () => { fireEvent.tap(queryByTestId('theme-packs-catalog-open')!) })

  // Standalone route (single-column): the store is a page, so the entry falls
  // back to routing. In the wide pane, `onOpenCatalog` swaps the pane instead.
  expect(navigateSpy).toHaveBeenCalledWith({ to: '/settings/theme-catalog' })
})

test('selecting a theme applies + persists it via changeAppTheme', async () => {
  const { queryByTestId } = await renderPage()

  await act(async () => { fireEvent.tap(queryByTestId('theme-light')!) })

  expect(changeThemeSpy).toHaveBeenCalledWith('light')
})

test('selecting a language applies + persists it via changeAppLanguage', async () => {
  const { queryByTestId } = await renderPage()

  await act(async () => { fireEvent.tap(queryByTestId('language-zh')!) })

  expect(changeLangSpy).toHaveBeenCalledWith('zh')
})

test('system appearance locks the matching switches on and restores the app choices live', async () => {
  const original = getSystemAppearance()
  const { getByTestId } = await renderPage()
  const reduceRow = getByTestId('reduce-transparency')
  const contrastRow = getByTestId('increase-contrast')
  const control = (row: Element) => row.querySelector('.app-switch')!
  try {
    await act(async () => { fireEvent.tap(control(contrastRow)) })
    expect(control(contrastRow)).toHaveClass('ui-checked')
    await act(async () => {
      applySystemAppearance({ ...original, reduceTransparency: true, increaseContrast: true })
    })
    for (const row of [reduceRow, contrastRow]) {
      expect(row).toHaveTextContent('Enabled by the system')
      expect(control(row)).toHaveClass('ui-checked', 'ui-disabled')
      await act(async () => { fireEvent.tap(control(row)) })
    }
    await act(async () => {
      applySystemAppearance({ ...original, reduceTransparency: false, increaseContrast: false })
    })
    expect(control(reduceRow)).not.toHaveClass('ui-checked')
    expect(control(contrastRow)).toHaveClass('ui-checked')
    expect(control(contrastRow)).not.toHaveClass('ui-disabled')
  } finally {
    await act(async () => { applySystemAppearance(original) })
    const { changeIncreaseContrast } = await import('../../../shared/theme/increase-contrast-model.js')
    await act(async () => { await changeIncreaseContrast(false) })
  }
})
