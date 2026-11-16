import { computed, inject, onBeforeUnmount, provide, ref, type ComputedRef, type CSSProperties, type Ref } from 'vue'
import { nanoid } from '../utils'
import type { ProCardColSpan, ProCardSplit, ProCardDirection, ProCardResponsiveSpan } from './types'

/** Total tracks of the nested layout grid — the same 24-column canvas ProComponents uses. */
export const PRO_CARD_MAX_SPAN = 24

/** Breakpoint order + min-widths, aligned with Element Plus's grid thresholds. */
export const PRO_CARD_BREAKPOINTS: Array<{ name: keyof ProCardResponsiveSpan; minWidth: number }> = [
  { name: 'xs', minWidth: 0 },
  { name: 'sm', minWidth: 576 },
  { name: 'md', minWidth: 768 },
  { name: 'lg', minWidth: 992 },
  { name: 'xl', minWidth: 1200 },
  { name: 'xxl', minWidth: 1920 },
]

export function isResponsiveSpan(value: ProCardColSpan | undefined): value is ProCardResponsiveSpan {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function clampSpan(value: number | undefined | null): number {
  if (value == null || Number.isNaN(Number(value))) return PRO_CARD_MAX_SPAN
  return Math.max(0, Math.min(PRO_CARD_MAX_SPAN, Math.round(Number(value))))
}

/** A single number for JS layout maths (row-start detection); responsive objects fall back to `lg`. */
export function resolveSpan(colSpan: ProCardColSpan | undefined): number {
  if (colSpan == null) return PRO_CARD_MAX_SPAN
  if (typeof colSpan === 'number') return clampSpan(colSpan)
  const order: Array<keyof ProCardResponsiveSpan> = ['lg', 'md', 'sm', 'xl', 'xxl', 'xs']
  for (const key of order) {
    if (typeof colSpan[key] === 'number') return clampSpan(colSpan[key])
  }
  return PRO_CARD_MAX_SPAN
}

/**
 * Mobile-first cascade: every breakpoint gets a value, inherited from the nearest explicitly defined
 * one below it (`24` when nothing is defined yet), so the CSS media rules never need to reason about
 * missing vars.
 */
export function cascadeSpans(span: ProCardResponsiveSpan): Record<keyof ProCardResponsiveSpan, number> {
  const result = {} as Record<keyof ProCardResponsiveSpan, number>
  let cursor = PRO_CARD_MAX_SPAN
  for (const { name } of PRO_CARD_BREAKPOINTS) {
    if (typeof span[name] === 'number') cursor = clampSpan(span[name])
    result[name] = cursor
  }
  return result
}

/**
 * Inline style for a card inside a group. Numbers write `grid-column: span N` directly; responsive
 * objects only write custom properties, which `style/index.scss` reads inside its media queries.
 */
export function spanStyle(colSpan: ProCardColSpan | undefined): CSSProperties {
  if (colSpan == null) return { gridColumn: `span ${PRO_CARD_MAX_SPAN}` }
  if (!isResponsiveSpan(colSpan)) {
    return { gridColumn: `span ${clampSpan(colSpan) || PRO_CARD_MAX_SPAN}` }
  }
  const spans = cascadeSpans(colSpan)
  const vars: Record<string, string> = {
    '--pro-card-span': String(spans.xs),
  }
  for (const { name } of PRO_CARD_BREAKPOINTS) {
    if (name === 'xs') continue
    vars[`--pro-card-span-${name}`] = String(spans[name])
    vars[`--pro-card-display-${name}`] = spans[name] === 0 ? 'none' : 'flex'
  }
  vars['--pro-card-span-xs'] = String(spans.xs)
  vars['--pro-card-display-xs'] = spans.xs === 0 ? 'none' : 'flex'
  return vars as CSSProperties
}

/* ------------------------------------------------------------------ child registration -------- */

export interface ProCardChildHandle {
  id: string
  /** Getter, not a ref: `ref()` would unwrap a nested `ComputedRef` and break the reactive link. */
  span: () => number
}

export interface ProCardGroupContext {
  /** Layout direction the parent imposes on its direct child cards. */
  direction: ComputedRef<'row' | 'column'>
  /** `[horizontal, vertical]` gap between child cards. */
  gutter: ComputedRef<[number, number]>
  /** Divider the parent draws between child cards. */
  split: ComputedRef<ProCardSplit>
  /** Whether child cards wrap onto new rows. */
  wrap: ComputedRef<boolean>
  /** The parent has `tabs`, so only the active child card renders. */
  tabbing: ComputedRef<boolean>
  /** Index of the tab panel that renders. */
  activeIndex: ComputedRef<number>
  /** Width for children that do not declare `colSpan`; `StatisticCard`'s `columns` drives this. */
  defaultSpan: ComputedRef<ProCardColSpan | undefined>
  /** Registered direct children, in mount order. */
  children: Ref<ProCardChildHandle[]>
  /** Idempotent registration, called from the child's setup. */
  register: (handle: ProCardChildHandle) => void
  unregister: (id: string) => void
}

const PRO_CARD_GROUP_KEY = Symbol('pro-card-group') as unknown as string
const PRO_CARD_SELECT_KEY = Symbol('pro-card-select') as unknown as string

export function createProCardGroupContext(input: {
  direction: ComputedRef<'row' | 'column'>
  gutter: ComputedRef<[number, number]>
  split: ComputedRef<ProCardSplit>
  wrap: ComputedRef<boolean>
  tabbing: ComputedRef<boolean>
  activeIndex: ComputedRef<number>
  defaultSpan?: ComputedRef<ProCardColSpan | undefined>
}): ProCardGroupContext {
  const children = ref<ProCardChildHandle[]>([])
  const context: ProCardGroupContext = {
    direction: input.direction,
    gutter: input.gutter,
    split: input.split,
    wrap: input.wrap,
    tabbing: input.tabbing,
    activeIndex: input.activeIndex,
    defaultSpan: input.defaultSpan ?? computed(() => undefined),
    children,
    register(handle) {
      if (children.value.some((child) => child.id === handle.id)) return
      children.value.push(handle)
    },
    unregister(id) {
      const index = children.value.findIndex((child) => child.id === id)
      if (index >= 0) children.value.splice(index, 1)
    },
  }
  provide(PRO_CARD_GROUP_KEY, context)
  return context
}

export function useProCardGroup(): ProCardGroupContext | undefined {
  return inject<ProCardGroupContext | undefined>(PRO_CARD_GROUP_KEY, undefined)
}

/** Registers the current component as a direct child card and exposes its position in the group. */
export function useProCardChild(colSpan: ComputedRef<ProCardColSpan | undefined>) {
  const group = useProCardGroup()
  const id = nanoid()
  /** `undefined` keeps the parent's default, which is how `columns` splits a row evenly. */
  const effectiveColSpan = computed<ProCardColSpan | undefined>(() => colSpan.value ?? group?.defaultSpan.value ?? PRO_CARD_MAX_SPAN)
  const span = computed(() => resolveSpan(effectiveColSpan.value))
  if (group) {
    /** A getter keeps the entry reactive: `ref()` would unwrap a nested `ComputedRef` to a number. */
    group.register({ id, span: () => span.value })
    onBeforeUnmount(() => group.unregister(id))
  }
  const index = computed(() => (group ? group.children.value.findIndex((child) => child.id === id) : -1))
  /** First card of its own row — the one place a `split` divider must not be drawn. */
  const rowStart = computed(() => {
    if (!group || index.value <= 0) return index.value === 0
    if (!group.wrap.value || group.direction.value !== 'row') return false
    let before = 0
    for (let i = 0; i < index.value; i++) before += group.children.value[i]?.span() ?? 0
    return before % PRO_CARD_MAX_SPAN === 0
  })
  return { id, group, index, span, rowStart, effectiveColSpan }
}

/* ------------------------------------------------------------------ selectable cards -------- */

export interface ProCardSelectContext {
  /** Cards are clickable options. */
  selectable: ComputedRef<boolean>
  /** More than one card can stay selected. */
  multiple: ComputedRef<boolean>
  /** Registered child ids, in mount order — the fallback value of a card without `value`. */
  children: Ref<string[]>
  register: (id: string) => void
  unregister: (id: string) => void
  /** `true` when the card is part of the group value. */
  isChecked: (id: string, value: unknown) => boolean
  toggle: (id: string, value: unknown) => void
}

export function createProCardSelectContext(input: {
  selectable: ComputedRef<boolean>
  multiple: ComputedRef<boolean>
  isChecked: (id: string, value: unknown) => boolean
  toggle: (id: string, value: unknown) => void
}): ProCardSelectContext {
  const children = ref<string[]>([])
  const context: ProCardSelectContext = {
    selectable: input.selectable,
    multiple: input.multiple,
    children,
    register(id) {
      if (!children.value.includes(id)) children.value.push(id)
    },
    unregister(id) {
      const index = children.value.indexOf(id)
      if (index >= 0) children.value.splice(index, 1)
    },
    isChecked: input.isChecked,
    toggle: input.toggle,
  }
  provide(PRO_CARD_SELECT_KEY, context)
  return context
}

export function useProCardSelect(): ProCardSelectContext | undefined {
  return inject<ProCardSelectContext | undefined>(PRO_CARD_SELECT_KEY, undefined)
}

/* ------------------------------------------------------------------ check cards ------------- */

export interface CheckCardGroupContext {
  /** Several cards may be selected at once. */
  multiple: ComputedRef<boolean>
  /** Exactly one card is always selected: clicking the active one does nothing. */
  onlyOne: ComputedRef<boolean>
  /** `'card'` draws boxes, `'pure'` only colours the border. */
  type: ComputedRef<'card' | 'pure'>
  size: ComputedRef<'small' | 'default' | 'large'>
  bordered: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  /** Tracks handed to children that declare no `colSpan`. */
  colSpan: ComputedRef<number | undefined>
  children: Ref<string[]>
  register: (id: string) => void
  unregister: (id: string) => void
  isChecked: (id: string, value: unknown) => boolean
  toggle: (id: string, value: unknown) => void
}

const PRO_CHECK_CARD_GROUP_KEY = Symbol('pro-check-card-group') as unknown as string

export function createCheckCardGroupContext(input: {
  multiple: ComputedRef<boolean>
  onlyOne: ComputedRef<boolean>
  type: ComputedRef<'card' | 'pure'>
  size: ComputedRef<'small' | 'default' | 'large'>
  bordered: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  colSpan?: ComputedRef<number | undefined>
  isChecked: (id: string, value: unknown) => boolean
  toggle: (id: string, value: unknown) => void
}): CheckCardGroupContext {
  const children = ref<string[]>([])
  const context: CheckCardGroupContext = {
    multiple: input.multiple,
    onlyOne: input.onlyOne,
    type: input.type,
    size: input.size,
    bordered: input.bordered,
    disabled: input.disabled,
    colSpan: input.colSpan ?? computed(() => undefined),
    children,
    register(id) {
      if (!children.value.includes(id)) children.value.push(id)
    },
    unregister(id) {
      const index = children.value.indexOf(id)
      if (index >= 0) children.value.splice(index, 1)
    },
    isChecked: input.isChecked,
    toggle: input.toggle,
  }
  provide(PRO_CHECK_CARD_GROUP_KEY, context)
  return context
}

export function useCheckCardGroup(): CheckCardGroupContext | undefined {
  return inject<CheckCardGroupContext | undefined>(PRO_CHECK_CARD_GROUP_KEY, undefined)
}

/** `'inherit'` keeps whatever the parent card declared; `row` is the default for a fresh group. */
export function resolveDirection(
  direction: ProCardDirection,
  parent: ComputedRef<'row' | 'column'> | 'row' | 'column' | undefined,
): 'row' | 'column' {
  const inherited = typeof parent === 'string' ? parent : (parent?.value ?? 'row')
  if (direction === 'inherit') return inherited
  return direction
}
