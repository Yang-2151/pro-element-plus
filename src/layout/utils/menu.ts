import { getValue } from '../../utils/path'
import type { BreadcrumbItem, MenuDataItem, ProMenuConfig } from '../types'

/**
 * Menu helpers. ProComponents derives everything the shell shows — selection, breadcrumbs, the
 * page title — from `path` matching, and so do we: no vue-router dependency, just a string.
 */

/** Strip query/hash, guarantee a leading slash and drop the trailing one. */
export function normalizePath(path?: string): string {
  if (!path) return '/'
  const clean = String(path).split('?')[0].split('#')[0]
  if (!clean || clean === '/') return '/'
  const withSlash = clean.startsWith('/') ? clean : `/${clean}`
  const collapsed = withSlash.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
  return collapsed || '/'
}

/** `/welcome` + `dashboard` → `/welcome/dashboard`; absolute paths and URLs win. */
export function joinPath(parent: string | undefined, child: string | undefined): string {
  if (!child) return parent ? normalizePath(parent) : '/'
  if (/^[a-z][\w+\-.]*:\/\//i.test(child)) return child
  if (child.startsWith('/')) return normalizePath(child)
  if (!parent || parent === '/') return normalizePath(child)
  return normalizePath(`${normalizePath(parent)}/${child}`)
}

export function getMenuChildren(item: MenuDataItem | undefined | null): MenuDataItem[] {
  if (!item) return []
  const children = item.children ?? item.routes ?? []
  return Array.isArray(children) ? (children.filter(Boolean) as MenuDataItem[]) : []
}

/** `key` first, then the resolved path — the identity `ElMenu` indexes on. */
export function getMenuKey(item: MenuDataItem): string {
  return String(item.key ?? item.path ?? item.name ?? '')
}

/**
 * Depth-first copy of the tree with absolute paths and keys filled in, so matching, rendering and
 * `menu-click` payloads all speak the same coordinates. The input is never mutated.
 */
export function resolveMenuPaths(data: MenuDataItem[] | undefined, parentPath = ''): MenuDataItem[] {
  return (data ?? [])
    .filter((item) => !!item)
    .map((item) => {
      const path = item.path ? joinPath(parentPath, item.path) : normalizePath(parentPath)
      const resolved: MenuDataItem = {
        ...item,
        originPath: item.originPath ?? item.path,
        path,
        key: item.key ?? path,
      }
      const children = getMenuChildren(item)
      if (children.length) resolved.children = resolveMenuPaths(children, path)
      else delete resolved.children
      delete resolved.routes
      return resolved
    })
}

function pathToRegExp(pattern: string): RegExp {
  const source = pattern
    .split('/')
    .map((segment) => {
      if (!segment) return segment
      if (segment === '*') return '.*'
      if (segment.startsWith(':')) return '[^/]+'
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('/')
  // A templated node is a route, so it matches exactly — `/user/:id` must not light up for
  // `/user/1/edit`, which is a node of its own. Plain paths keep the prefix rule above.
  return new RegExp(`^${source}$`)
}

/** Exact, `:param`/`*` template, or prefix (`/list` matches `/list/articles/edit`). */
export function isPathMatch(pattern: string | undefined, path: string): boolean {
  if (!pattern) return false
  const p = normalizePath(pattern)
  const c = normalizePath(path)
  if (p === '/') return true
  if (p === c) return true
  if (p.includes(':') || p.includes('*')) return pathToRegExp(p).test(c)
  return c.startsWith(`${p}/`)
}

/**
 * Router-style specificity: every static segment outranks a `:param`/`*` one, so `/user/me` wins
 * over `/user/:id` no matter how the two are authored.
 */
export function getPathSpecificity(pattern: string): number {
  return normalizePath(pattern)
    .split('/')
    .filter(Boolean)
    .reduce((score, segment) => score + (segment.startsWith(':') || segment === '*' ? 1 : 2), 0)
}

/**
 * Ancestor chain of the deepest item matching `path` — ProComponents' `matchMenus`.
 * More specific paths beat shallower ones, which is what makes nesting work without a router.
 */
export function getMatchMenus(data: MenuDataItem[], path: string): MenuDataItem[] {
  if (!data.length) return []
  let best: MenuDataItem[] = []
  let bestScore = -1

  const visit = (list: MenuDataItem[], parents: MenuDataItem[]) => {
    for (const item of list) {
      const chain = [...parents, item]
      if (isPathMatch(item.path, path)) {
        const score = getPathSpecificity(item.path ?? '') * 1000 + normalizePath(item.path).length
        if (score > bestScore) {
          bestScore = score
          best = chain
        }
      }
      const children = getMenuChildren(item)
      if (children.length) visit(children, chain)
    }
  }

  visit(data, [])
  return best
}

export function getMatchMenuKeys(data: MenuDataItem[], path: string): string[] {
  return getMatchMenus(data, path).map(getMenuKey).filter(Boolean)
}

/** Every key in the tree, depth first — used by `menu.defaultOpenAll` and key lookups. */
export function collectMenuKeys(data: MenuDataItem[]): string[] {
  const keys: string[] = []
  const visit = (list: MenuDataItem[]) => {
    for (const item of list) {
      const key = getMenuKey(item)
      if (key) keys.push(key)
      visit(getMenuChildren(item))
    }
  }
  visit(data)
  return keys
}

/** Keys of every node that owns children, i.e. what has to be opened to reveal `key`. */
export function getOpenKeys(data: MenuDataItem[], key: string): string[] {
  const chain = findMenuChain(data, key)
  return chain.slice(0, -1).map(getMenuKey).filter(Boolean)
}

export function findMenuChain(data: MenuDataItem[], key: string, parents: MenuDataItem[] = []): MenuDataItem[] {
  for (const item of data) {
    const chain = [...parents, item]
    if (getMenuKey(item) === key) return chain
    const nested = findMenuChain(getMenuChildren(item), key, chain)
    if (nested.length) return nested
  }
  return []
}

export function findMenuItem(data: MenuDataItem[], key: string): MenuDataItem | undefined {
  const chain = findMenuChain(data, key)
  return chain[chain.length - 1]
}

/**
 * Name lookup through `menu.<key>`, exactly like ProComponents: an item named `dashboard` reads
 * `menu.dashboard`, and an app that ships no such key simply sees the raw `name` back.
 */
export function getMenuName(
  item: MenuDataItem,
  options: { locale?: boolean; messages?: Record<string, any> } = {},
): string {
  const { locale = true, messages } = options
  if (locale && item.locale !== false && messages) {
    const key = typeof item.locale === 'string' ? item.locale : (item.name ?? item.path)
    if (key) {
      const found = getValue<unknown>(messages, ['menu', key])
      if (typeof found === 'string' && found) return found
    }
  }
  return String(item.name ?? item.path ?? '')
}

/** Root → leaf trail for `ElBreadcrumb`; hidden nodes still appear because the trail is factual. */
export function getBreadcrumb(
  matchMenus: MenuDataItem[],
  options: { locale?: boolean; messages?: Record<string, any> } = {},
): BreadcrumbItem[] {
  return matchMenus
    .filter((item) => !item.hideInBreadcrumb)
    .map((item) => ({ title: getMenuName(item, options), path: item.path, href: item.href }))
}

/**
 * What actually renders: `hideInMenu` pruned, `flatMenu` subtrees hoisted, `hideChildrenInMenu`
 * emptied. Structure is otherwise preserved so `type: 'group'` keeps its headings.
 */
export function filterMenuForRender(
  data: MenuDataItem[],
  config: Pick<ProMenuConfig, 'flatMenu' | 'ignoreFlatMenu'> = {},
): MenuDataItem[] {
  const walk = (list: MenuDataItem[]): MenuDataItem[] => {
    const out: MenuDataItem[] = []
    for (const item of list) {
      if (item.hideInMenu) continue
      const children = item.hideChildrenInMenu ? [] : getMenuChildren(item)
      const flat = !config.ignoreFlatMenu && (config.flatMenu === true || item.flatMenu === true)
      if (flat && children.length) {
        out.push(...walk(children))
        continue
      }
      const copy: MenuDataItem = { ...item }
      const rendered = walk(children)
      if (rendered.length) copy.children = rendered
      else delete copy.children
      out.push(copy)
    }
    return out
  }
  return walk(data)
}

/** Top-level items only — the horizontal strip of the `mix` layout. */
export function getRootMenu(data: MenuDataItem[]): MenuDataItem[] {
  return data.map((item) => ({ ...item, children: undefined }))
}
