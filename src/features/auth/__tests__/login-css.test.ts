import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { expect, test } from 'vitest'

const CSS = readFileSync(
  resolve(process.cwd(), 'src/features/auth/pages/LoginPage.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

function ruleFor(selector: string): string {
  const escaped = selector.replace(/[.+*?^${}()|[\]\\]/g, '\\$&')
  const m = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(CSS)
  expect(m, `no rule for \`${selector}\``).not.toBeNull()
  return m![1]!
}

test('the brand and fallback share the same compact square slot', () => {
  const logo = ruleFor('.login__logo')
  expect(logo).toMatch(/width:\s*60px/)
  expect(logo).toMatch(/height:\s*60px/)
  expect(logo).toMatch(/border-radius:\s*var\(--radius-lg\)/)
  expect(ruleFor('.login__logo--fallback')).toMatch(/background-color:\s*var\(--tint-fill\)/)
})

test('the form fits narrow screens and uses the grouped theme surface', () => {
  const card = ruleFor('.login__card')
  expect(card).toMatch(/width:\s*100%/)
  expect(card).toMatch(/max-width:\s*var\(--login-card-width\)/)
  expect(card).toMatch(/background-color:\s*var\(--secondary-system-grouped-background\)/)
  expect(ruleFor('.login')).toMatch(/background-color:\s*var\(--system-grouped-background\)/)
})

test('the inputs are the Apple control height, filled and borderless', () => {
  const input = ruleFor('.login__input')
  expect(input).toMatch(/height:\s*var\(--control-height\)/)
  expect(input).toMatch(/background-color:\s*var\(--tertiary-system-fill\)/)
  expect(input).toMatch(/font-size:\s*var\(--font-body\)/)
  expect(input, 'no hairline on a filled field').not.toMatch(/border(?!-radius)/)
})

test('the typography + button took the Apple roles', () => {
  expect(ruleFor('.login__label')).toMatch(/font-size:\s*var\(--font-footnote\)/)
  expect(ruleFor('.login__toggle-title')).toMatch(/font-size:\s*var\(--font-subhead\)/)
  expect(ruleFor('.login__error')).toMatch(/font-size:\s*var\(--font-footnote\)/)
  expect(ruleFor('.login__error')).toMatch(/color:\s*var\(--system-red\)/)
  // The title stays at title1 (Apple onboarding form) — it must not drift.
  expect(ruleFor('.login__title')).toMatch(/font-size:\s*var\(--font-title1\)/)
  // Button: control height, body + semibold (the plan's ".btn base" values,
  // applied directly — .btn itself has no verified consumer yet).
  expect(ruleFor('.login__button')).toMatch(/height:\s*var\(--control-height\)/)
  const btnText = ruleFor('.login__button-text')
  expect(btnText).toMatch(/font-size:\s*var\(--font-body\)/)
  expect(btnText).toMatch(/font-weight:\s*var\(--weight-semibold\)/)
})

test('no Muse colour aliases survive in the login CSS', () => {
  const ALIAS = /var\(--(?:content|content-2|content-muted|paper|line|neutral-faint|primary|primary-content|primary-faint|danger)\)/
  expect(ALIAS.test(CSS), 'LoginPage.css still carries a Muse colour alias').toBe(false)
})

/*
 * Regression (songloft-org/songloft#536): on iOS the form could not scroll, so
 * the login button was unreachable on short viewports (landscape, or a portrait
 * screen with the keyboard up). A Lynx scroll-view sized by `flex: 1` alone is
 * content-sized and never scrolls — it needs an explicit bounded height, the
 * same rule every other scroll page in the app follows.
 */
test('the login scroll view has a bounded height', () => {
  expect(ruleFor('.login__scroll')).toMatch(/height:\s*100%/)
})
