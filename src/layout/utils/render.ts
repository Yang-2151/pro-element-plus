import { Fragment, h, isVNode, resolveDynamicComponent, type Component, type VNode, type VNodeChild } from 'vue'
import { isFunction } from '../../utils'
import type { ProLayoutIcon } from '../types'

/**
 * Render-prop plumbing. ProComponents passes ReactNodes through props (`extra`, `content`,
 * `footer`); in Vue those arrive as strings, VNodes or thunks, so every one of them goes through
 * these three normalisers before it hits `h()`.
 */

/** `false | null | undefined` means "render nothing", `true` is treated the same way. */
export function isEmptyNode(node: unknown): boolean {
  return node === undefined || node === null || node === false || node === true
}

/** A prop that may hold text, a VNode, a component or a zero-arg render function. */
export function normalizeNode(node: unknown): VNodeChild {
  if (isEmptyNode(node)) return null
  if (isFunction(node)) return normalizeNode((node as () => unknown)())
  if (isVNode(node)) return node as VNode
  if (Array.isArray(node)) return h(Fragment, null, node.map((item) => normalizeNode(item)))
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  // A raw component definition (`extra: [ElButton]`) still needs to be instantiated.
  if (typeof node === 'object' && node !== null) {
    const maybe = node as { name?: string; render?: unknown; setup?: unknown }
    if (maybe.render || maybe.setup || maybe.name) return h(node as Component, null)
  }
  return String(node)
}

/** `['a', () => h('b')]` → two children; nested arrays are flattened one level. */
export function normalizeNodes(list: unknown): VNodeChild[] {
  if (isEmptyNode(list)) return []
  const items = Array.isArray(list) ? list : [list]
  const out: VNodeChild[] = []
  for (const item of items) {
    const node = normalizeNode(item)
    if (isEmptyNode(node)) continue
    if (Array.isArray(node)) out.push(...(node as VNodeChild[]))
    else out.push(node)
  }
  return out
}

/**
 * Icons accept four shapes. A bare string is resolved as a *globally registered* component name
 * (that is how `<MenuDataItem icon="Search">` works in the playground and the docs, where
 * `@element-plus/icons-vue` is installed app-wide) and falls back to a literal glyph.
 */
export function renderIcon(icon: ProLayoutIcon | undefined, cls?: string): VNodeChild {
  if (!icon) return null
  const content = isFunction(icon)
    ? normalizeNode((icon as () => VNodeChild)())
    : isVNode(icon)
      ? (icon as VNode)
      : typeof icon === 'string'
        ? h(resolveDynamicComponent(icon) as any)
        : h(icon as any)
  return h('span', { class: ['pro-layout__menu-icon', cls] }, [content])
}

/** Slots in this library may be given as props *or* as slots; props win, like ProComponents. */
export function pickRender(
  propRender: unknown,
  slot: ((...args: any[]) => VNodeChild) | undefined,
  ...args: any[]
): VNodeChild | undefined {
  if (isFunction(propRender)) return (propRender as (...a: any[]) => VNodeChild)(...args)
  if (slot) return slot(...args)
  return undefined
}
