/**
 * Route-level back policy: given a pathname, where does back go?
 *
 * This is the bottom of the back-key chain (below `back-stack`) **and** the
 * implementation behind every back arrow in the UI. Both call it, which is the
 * point: before this existed the 20-odd back targets lived one per page, and the
 * hardware key would have needed a second copy of all of them — two tables that
 * drift the moment someone adds a route.
 *
 * Being a pure function over a pathname makes the coverage gate real:
 * `__tests__/route-back.test.ts` walks the router's own leaf routes and asserts
 * none of them lands on {@link BackAction} `'fallback'`. A new route without an
 * entry here fails that test rather than silently exiting the app.
 *
 * Deliberately no `router.history.back()` anywhere: the memory history's first
 * entry is `/login`, *every* back arrow in this app pushes rather than pops, and
 * tab switches push too — so the history stack does not describe where the user
 * thinks they came from. `FullPlayerPage` documented this first; the policy here
 * generalises it.
 */

import { activeNavPath } from './shell-navigation.js'

/** Where a back press should go. `to` is a router path, never a history delta. */
export type BackAction =
  /**
   * Navigate. `librarySearch` is only meaningful when `to === '/library'`.
   * `search` carries an arbitrary source page's query params (e.g. a folder's
   * `?path=`) when returning the full-screen player to where it was opened.
   */
  | { kind: 'navigate'; to: string; librarySearch?: LibrarySearchLike; plugin?: PluginRouteLocation; search?: Record<string, unknown> }
  /** At a tab root: show "press again to exit", or exit if already armed. */
  | { kind: 'exit-prompt' }
  /**
   * No declared parent — a bug, not a state. The caller navigates to `to` (the
   * owning tab) so the user is never stranded and the app is never exited by
   * accident, and warns in dev. The gate exists to keep this unreachable.
   */
  | { kind: 'fallback'; to: string }

/**
 * Structurally typed so this module needs no import from `features/library`.
 * The caller narrows `view` to `LibraryViewKey` (it owns that type).
 */
export interface LibrarySearchLike {
  view?: string
}

export interface PluginRouteLocation {
  entryPath: string
  search: { tab?: boolean; from?: 'manager' | 'player' }
}

export function pluginRouteLocation(
  pathname: string,
  search: Record<string, unknown>,
): PluginRouteLocation | undefined {
  const entryPath = /^\/plugin\/([a-z][a-z0-9-]*)$/.exec(pathname)?.[1]
  if (!entryPath) return undefined
  return {
    entryPath,
    search: {
      ...(search.tab === true ? { tab: true } : {}),
      ...(search.from === 'manager' || search.from === 'player' ? { from: search.from } : {}),
    },
  }
}

export interface RouteBackContext {
  videoReturnPlugin?: PluginRouteLocation
  playerReturnPlugin?: PluginRouteLocation
  /**
   * The MV was opened from a song row in a list (not from the full-screen
   * player), so back should return to that list rather than to `/player`.
   */
  videoFromList?: boolean
  /** The cache-tasks page was opened from a content page (playlist/library). */
  cacheTasksFromContent?: boolean

  /**
   * Live tab roots — the three built-ins plus one per enabled plugin tab. Must
   * be the live list: a plugin tab's path is only known at runtime, and whether
   * `/plugin/foo` is a tab root decides between "exit prompt" and "go back".
   */
  navPaths: readonly string[]
  /**
   * Whether the current plugin page was entered **through its nav tab**
   * (`?tab=true`, set by the bar / rail / More sheet). A plugin configured as a
   * tab can still be *pushed* from the plugin grid or manager — there the page
   * has a topbar whose back arrow must return to the tab the user came from,
   * not offer to exit. `navPaths` alone cannot tell the two apart.
   */
  pluginTabEntry?: boolean
  /** Plugin opened from the installed list returns there after its internal history. */
  pluginManagerEntry?: boolean
  /** Plugin opened from the player's overflow menu returns to the player. */
  pluginPlayerEntry?: boolean
  /** Which tab the shell was last on, for the chrome-less pages that return to it. */
  lastShellLocation: string
  /**
   * The last real content page the shell rendered (pathname + search). For the
   * full-screen player this is where the user actually came from, so it wins over
   * the tab root when returning from `/player`.
   */
  lastContentLocation?: { pathname: string; search: Record<string, unknown> }
  /** The library's last sub-view, so returning to it does not reset the view. */
  lastLibrarySearch: LibrarySearchLike
}

/**
 * Sub-pages whose parent is not simply the section root.
 *
 * Values are lifted verbatim from what each page's own back arrow did before this
 * module existed, so behaviour is unchanged: `LicensesPage` (`backTo`),
 * `ServerEditPage`, `DuplicateCheckPage`, `PluginRegistryPage`.
 */
const EXPLICIT_PARENTS: Record<string, string> = {
  '/settings/personal-tokens': '/settings',
  '/device-cache': '/settings',
  '/settings/cache-tasks': '/settings',
  '/settings/licenses': '/settings/about',
  '/settings/servers/add': '/settings/servers',
  '/settings/duplicates': '/settings/library',
  '/settings/plugins/registry': '/settings/plugins',
  '/settings/plugins/registry/github': '/settings/plugins/registry',
  '/settings/theme-catalog': '/settings/appearance',
  '/player/lyrics/adjust': '/player',
  '/player/dlna': '/player',
  '/player/eq': '/player',
  '/player/video': '/player',
  '/demo-frame': '/',
}

/** Prefixes whose parent is the same for every child path under them. */
const EXPLICIT_PARENT_PREFIXES: Array<[prefix: string, parent: string]> = [
  ['/settings/servers/edit/', '/settings/servers'],
]

/** The 7 facet dimensions are also library view keys, so `/library?view=<field>`. */
const CATEGORY_PREFIX = '/library/category/'

/**
 * The declared parent of `pathname`, or `undefined` when it has none of its own
 * (i.e. it falls through to a section root / tab rule below).
 *
 * Split out of {@link resolveRouteBack} so the settings master–detail pane can
 * reuse *this* table instead of keeping a second one. The pane swaps sub-pages in
 * place, so it never asks "where does back navigate" — it asks "which sub-page is
 * the parent of this one", and that is the same answer. Two tables would drift the
 * moment someone adds a third-level settings page, which is exactly what
 * `AGENTS.md` §3.4 forbids.
 */
export function explicitParentOf(pathname: string): string | undefined {
  const explicit = EXPLICIT_PARENTS[pathname]
  if (explicit) return explicit

  for (const [prefix, parent] of EXPLICIT_PARENT_PREFIXES) {
    if (pathname.startsWith(prefix)) return parent
  }

  return undefined
}

export function resolveRouteBack(
  pathname: string,
  ctx: RouteBackContext,
): BackAction {
  if (pathname.startsWith('/plugin/') && ctx.pluginPlayerEntry) {
    return { kind: 'navigate', to: '/player' }
  }

  /*
   * A tab root is where back stops being navigation and starts being "leave".
   * Checked first so a plugin tab at `/plugin/foo` prompts to exit while the same
   * page reached from the plugin manager (not a tab) goes back.
   *
   * A plugin page is only a tab ROOT when it was entered through the tab
   * (`?tab=true` → ctx.pluginTabEntry). The same pathname pushed from the grid
   * or manager has a topbar with a back arrow, and that arrow must navigate to
   * the tab the user came from — without this, a tabbed plugin's pushed page
   * swallowed the arrow entirely (exit-prompt is a back-KEY concern there).
   */
  if (ctx.navPaths.includes(pathname)) {
    const isPushedPlugin = pathname.startsWith('/plugin/') && !ctx.pluginTabEntry
    if (!isPushedPlugin) return { kind: 'exit-prompt' }
  }

  // Not authenticated: there is nothing behind login.
  if (pathname === '/login') return { kind: 'exit-prompt' }

  if (pathname.startsWith('/plugin/') && ctx.pluginManagerEntry) {
    return { kind: 'navigate', to: '/settings/plugins' }
  }

  if (pathname === '/player/video' && ctx.videoReturnPlugin) {
    return { kind: 'navigate', to: '/plugin/$entryPath', plugin: ctx.videoReturnPlugin }
  }
  // A "watch MV" row action skips the full-screen player on the way in, so
  // back must skip it on the way out too — return to the list it came from.
  if (pathname === '/player/video' && ctx.videoFromList && ctx.lastContentLocation) {
    const src = ctx.lastContentLocation
    if (src.pathname && src.pathname !== '/' && !src.pathname.startsWith('/player/')) {
      const search = src.search && Object.keys(src.search).length ? src.search : undefined
      return { kind: 'navigate', to: src.pathname, ...(search ? { search } : {}) }
    }
  }
  // Cache tasks opened from a playlist/library page are a side trip, not a
  // settings section — return to where the user queued the downloads.
  if (pathname === '/settings/cache-tasks' && ctx.cacheTasksFromContent && ctx.lastContentLocation) {
    const src = ctx.lastContentLocation
    if (src.pathname && src.pathname !== '/' && !src.pathname.startsWith('/settings')) {
      const search = src.search && Object.keys(src.search).length ? src.search : undefined
      return { kind: 'navigate', to: src.pathname, ...(search ? { search } : {}) }
    }
  }

  const explicit = explicitParentOf(pathname)
  if (explicit) return { kind: 'navigate', to: explicit }

  // Drill-down into one facet dimension returns to that dimension's view, not to
  // whatever the library was showing before.
  if (pathname.startsWith(CATEGORY_PREFIX)) {
    const field = pathname.slice(CATEGORY_PREFIX.length)
    return { kind: 'navigate', to: '/library', librarySearch: { view: field } }
  }

  // Tag songs page returns to the tag view.
  if (pathname.startsWith('/library/tags/')) {
    return { kind: 'navigate', to: '/library', librarySearch: { view: 'tag' } }
  }

  // Folder browse page returns to the folder view.
  if (pathname === '/library/folders') {
    return { kind: 'navigate', to: '/library', librarySearch: { view: 'folder' } }
  }

  // "Add songs" resets the library to its last view, as before.
  if (pathname === '/library/add') {
    return { kind: 'navigate', to: '/library', librarySearch: ctx.lastLibrarySearch }
  }

  // Editing a playlist returns to that playlist's detail page — NOT to the shell
  // tab like every other `/playlists/…` path below. Must be matched before the
  // prefix rule, or the edit form's back arrow would kick the user out of the
  // playlist entirely.
  const editMatch = /^\/playlists\/(\d+)\/edit$/.exec(pathname)
  if (editMatch) {
    return { kind: 'navigate', to: `/playlists/${editMatch[1]}` }
  }

  // Every remaining settings sub-page returns to the settings root — the
  // `SubPageShell` default before this module existed.
  if (pathname.startsWith('/settings/')) {
    return { kind: 'navigate', to: '/settings' }
  }

  // The full-screen player returns to the exact content page it was opened from
  // (a playlist detail, a folder browse, a category) when we know it. The shell
  // recorded that page because /player itself is chrome-less and never renders it.
  // Falling back to the tab root keeps cold starts / notification-bar entries sane.
  if (pathname === '/player') {
    return toPlayerSource(ctx)
  }

  // Playlist detail and a plugin page that is not a tab return to *the tab the
  // user thinks they are in*, which history cannot tell us — the shell records it.
  if (
    pathname.startsWith('/playlists/')
    || pathname.startsWith('/plugin/')
  ) {
    return toLastShell(ctx)
  }

  return { kind: 'fallback', to: fallbackTab(pathname, ctx.navPaths) }
}

/** Return to the recorded shell tab, restoring the library's sub-view. */
function toLastShell(ctx: RouteBackContext): BackAction {
  if (ctx.lastShellLocation === '/library') {
    return { kind: 'navigate', to: '/library', librarySearch: ctx.lastLibrarySearch }
  }
  return { kind: 'navigate', to: ctx.lastShellLocation }
}

/**
 * Where closing the full-screen player goes.
 *
 * Prefer the exact page the player was opened from — a playlist, a folder, a
 * category — so the user lands back where they actually were. That page is the
 * shell's last rendered content location, because /player renders no shell.
 *
 * Only accept a "real" content page: a tab root still goes through
 * {@link toLastShell} so the library's restored sub-view is preserved, and
 * chrome-less / auth routes are ignored as impossible sources.
 */
function toPlayerSource(ctx: RouteBackContext): BackAction {
  const src = ctx.lastContentLocation
  const plugin = ctx.playerReturnPlugin ?? (src && pluginRouteLocation(src.pathname, src.search))
  if (plugin) return { kind: 'navigate', to: '/plugin/$entryPath', plugin }

  if (src && src.pathname && src.pathname !== '/player' && src.pathname !== '/login'
      && !src.pathname.startsWith('/player/')
      // Tab roots go through toLastShell so the library's sub-view is restored
      // via the type-checked librarySearch path (not a raw search object).
      && src.pathname !== '/' && src.pathname !== '/library') {
    const search = src.search && Object.keys(src.search).length ? src.search : undefined
    return { kind: 'navigate', to: src.pathname, ...(search ? { search } : {}) }
  }
  return toLastShell(ctx)
}

/**
 * Owning tab for an undeclared route — reuses the nav bar's ownership rule so an
 * unrecognised path lands on the tab that is lit for it (including
 * `/playlists*` → Library) instead of always dumping the user on Home.
 */
function fallbackTab(pathname: string, navPaths: readonly string[]): string {
  return activeNavPath(pathname, navPaths) ?? '/'
}
