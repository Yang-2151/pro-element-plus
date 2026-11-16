import { describe, expect, it } from 'vitest'
import {
  filterMenuForRender,
  findMenuItem,
  getBreadcrumb,
  getMenuKey,
  getMenuName,
  getMatchMenuKeys,
  getMatchMenus,
  getOpenKeys,
  isPathMatch,
  joinPath,
  normalizePath,
  resolveMenuPaths,
} from '@src/layout/utils/menu'
import type { MenuDataItem } from '@src/layout/types'

const tree: MenuDataItem[] = [
  { path: '/welcome', name: 'welcome' },
  {
    path: '/list',
    name: 'list',
    children: [
      { path: 'articles', name: 'articles', children: [{ path: 'edit', name: 'editArticle' }] },
      { path: 'owners', name: 'owners' },
      { path: 'secret', name: 'secret', hideInMenu: true },
    ],
  },
  { path: '/account', name: 'account', flatMenu: true, children: [{ path: 'settings', name: 'settings' }] },
]

const resolved = resolveMenuPaths(tree)

describe('path helpers', () => {
  it('normalises and joins paths', () => {
    expect(normalizePath('/list/articles/')).toBe('/list/articles')
    expect(normalizePath('list')).toBe('/list')
    expect(joinPath('/list', 'articles')).toBe('/list/articles')
    expect(joinPath('/list', '/other')).toBe('/other')
    expect(joinPath('/list', 'https://example.com')).toBe('https://example.com')
  })

  it('matches exact, prefix and templated paths', () => {
    expect(isPathMatch('/list', '/list/articles/edit')).toBe(true)
    expect(isPathMatch('/list', '/list')).toBe(true)
    expect(isPathMatch('/list', '/listing')).toBe(false)
    expect(isPathMatch('/user/:id', '/user/42')).toBe(true)
    expect(isPathMatch('/user/:id/edit', '/user/42/edit')).toBe(true)
    expect(isPathMatch('/user/:id', '/user/42/edit/extra')).toBe(false)
  })

  it('fills absolute paths and keys without touching the input', () => {
    const articles = resolved[1].children?.[0]
    expect(articles?.path).toBe('/list/articles')
    expect(articles?.children?.[0].path).toBe('/list/articles/edit')
    expect(articles?.children?.[0].key).toBe('/list/articles/edit')
    expect(tree[1].children?.[0].path).toBe('articles')
  })
})

describe('matchMenus', () => {
  it('returns the root-to-leaf trail of the deepest match', () => {
    const menus = getMatchMenus(resolved, '/list/articles/edit')
    expect(menus.map(getMenuKey)).toEqual(['/list', '/list/articles', '/list/articles/edit'])
    expect(getMatchMenuKeys(resolved, '/list/articles/edit')).toEqual([
      '/list',
      '/list/articles',
      '/list/articles/edit',
    ])
  })

  it('prefers a concrete path over a param template of the same length', () => {
    const data = resolveMenuPaths([
      { path: '/user', name: 'user', children: [{ path: ':id', name: 'detail' }, { path: 'me', name: 'me' }] },
    ])
    expect(getMatchMenus(data, '/user/me').map((item) => item.name)).toEqual(['user', 'me'])
    expect(getMatchMenus(data, '/user/9527').map((item) => item.name)).toEqual(['user', 'detail'])
    // a templated node is a route: it never claims a deeper path, the plain parent still does
    expect(getMatchMenus(data, '/user/9527/edit').map((item) => item.name)).toEqual(['user'])
  })

  it('returns an empty trail when nothing matches', () => {
    expect(getMatchMenus(resolved, '/nowhere')).toEqual([])
  })

  it('derives the keys that have to be opened', () => {
    expect(getOpenKeys(resolved, '/list/articles/edit')).toEqual(['/list', '/list/articles'])
    expect(findMenuItem(resolved, '/list/owners')?.name).toBe('owners')
  })

  it('builds a breadcrumb from the trail', () => {
    const items = getBreadcrumb(getMatchMenus(resolved, '/list/articles'), { locale: false })
    expect(items.map((item) => item.title)).toEqual(['list', 'articles'])
    expect(items[1].path).toBe('/list/articles')
  })
})

describe('menu names and filtering', () => {
  const messages = { menu: { articles: '文章列表' } }

  it('translates through menu.<name> and falls back to the raw name', () => {
    const item = { path: '/list/articles', name: 'articles' }
    expect(getMenuName(item, { locale: true, messages })).toBe('文章列表')
    expect(getMenuName(item, { locale: false, messages })).toBe('articles')
    expect(getMenuName({ path: '/x', name: 'owners' }, { locale: true, messages })).toBe('owners')
    expect(getMenuName({ path: '/x', name: 'settings', locale: false }, { locale: true, messages })).toBe('settings')
  })

  it('drops hidden nodes and hoists flatMenu children', () => {
    const rendered = filterMenuForRender(resolved, {})
    const list = rendered.find((item) => item.path === '/list')
    expect(list?.children?.map((child) => child.name)).toEqual(['articles', 'owners'])
    // `/account` is flat: its children take its place.
    expect(rendered.map((item) => item.name)).toEqual(['welcome', 'list', 'settings'])
  })

  it('keeps the tree when flatMenu is ignored or requested globally', () => {
    const kept = filterMenuForRender(resolved, { ignoreFlatMenu: true })
    expect(kept.map((item) => item.name)).toEqual(['welcome', 'list', 'account'])
    const flatAll = filterMenuForRender(resolved, { flatMenu: true })
    expect(flatAll.every((item) => !item.children?.length)).toBe(true)
  })
})
