import { computed, ref, watch, type ComputedRef } from 'vue'
import { createPersistence, useProContext } from '../core/provider'
import type { ProPersistenceType, ProColumns, ProSchema } from '../core/types'
import { isFunction } from '../utils'
import { resolveTitle } from '../form/helpers'
import { columnKeyOf } from './utils'
import type { ProTableColumnState, ProTableColumnsState, ProTableColumnsStateConfig } from './types'

/** The starting point of every panel: visible, unfixed, un-ordered. */
export function defaultColumnsState(columns: ProColumns | undefined): ProTableColumnsState {
  const out: ProTableColumnsState = {}
  const walk = (list: ProColumns | undefined) => {
    ;(list ?? []).forEach((column, index) => {
      if (!column) return
      const key = columnKeyOf(column, index)
      if (out[key] === undefined) {
        const fixed = column.fixed === true || column.fixed === 'left' ? 'left' : column.fixed === 'right' ? 'right' : false
        out[key] = { show: true, fixed, order: undefined, disable: column.disable === true }
      }
      walk(column.children)
    })
  }
  walk(columns)
  return out
}

function mergeState(base: ProTableColumnsState, ...overrides: Array<ProTableColumnsState | undefined>): ProTableColumnsState {
  const out: ProTableColumnsState = {}
  for (const key of Object.keys(base)) out[key] = { ...base[key] }
  for (const override of overrides) {
    for (const [key, value] of Object.entries(override ?? {})) out[key] = { ...(out[key] ?? {}), ...value }
  }
  return out
}

export interface ColumnsStateStore {
  /** Everything the panels edit: defaults merged with persistence, `defaultValue`, `value`. */
  state: ComputedRef<ProTableColumnsState>
  /** Merge one column's flags in; `undefined` values are dropped so `show` can be reset. */
  patch: (key: string, value: ProTableColumnState) => void
  /** Replace the whole bag. */
  setState: (next: ProTableColumnsState) => void
  /** Back to `defaultValue` + persistence cleared. */
  reset: () => void
  /** The storage adapter, exposed for the panel's 重置. */
  persistence: { get: <T = unknown>(key: string, fallback?: T) => T | undefined; set: (key: string, value: unknown) => void; remove: (key: string) => void }
  storageKey: ComputedRef<string | undefined>
}

/**
 * `columnsState` in one place: controlled `value` > session state > storage > `defaultValue` > the
 * generated defaults. Writes go through `onChange` and — when `persistenceKey` is set — the storage
 * adapter chosen by `persistenceType` / the provider.
 */
export function useColumnsState(
  config: () => ProTableColumnsStateConfig | undefined,
  columns: () => ProColumns | undefined,
): ColumnsStateStore {
  const context = useProContext()
  const defaults = computed(() => defaultColumnsState(columns()))

  const typeOf = (): ProPersistenceType => config()?.persistenceType ?? context.value.persistence
  const keyOf = (): string | undefined => {
    const cfg = config()
    if (!cfg?.persistenceKey) return undefined
    return cfg.databases ? `${cfg.persistenceKey}.${cfg.databases}` : cfg.persistenceKey
  }
  const storageKey = computed(() => keyOf())

  // One adapter per type: `createPersistence` is cheap but keeps no state of its own.
  const adapters = new Map<ProPersistenceType, ReturnType<typeof createPersistence>>()
  function adapter(): ReturnType<typeof createPersistence> {
    const type = typeOf()
    let found = adapters.get(type)
    if (!found) {
      found = createPersistence(type, context.value.storagePrefix)
      adapters.set(type, found)
    }
    return found
  }

  const storageSnapshot = storageKey.value ? adapter().get<ProTableColumnsState>(storageKey.value) : undefined
  const session = ref<ProTableColumnsState>(
    mergeState(defaults.value, storageSnapshot, config()?.defaultValue),
  )

  const state = computed<ProTableColumnsState>(() => {
    const controlled = config()?.value
    // A controlled bag still rides on top of the defaults so untouched columns keep `show: true`.
    return controlled ? mergeState(session.value, controlled) : session.value
  })

  function commit(next: ProTableColumnsState) {
    session.value = next
    const key = storageKey.value
    if (key && config()?.value === undefined) adapter().set(key, next)
    config()?.onChange?.(next)
  }

  function patch(key: string, value: ProTableColumnState) {
    commit({ ...state.value, [key]: { ...state.value[key], ...value } })
  }

  function setState(next: ProTableColumnsState) {
    commit(next)
  }

  function reset() {
    const fresh = mergeState(defaults.value, config()?.defaultValue)
    session.value = fresh
    const key = storageKey.value
    if (key) adapter().remove(key)
    config()?.onChange?.(fresh)
  }

  // New columns appearing later (conditional schemas) must not lose their defaults.
  watch(defaults, (next) => {
    const missing = Object.keys(next).filter((key) => session.value[key] === undefined)
    if (missing.length === 0) return
    session.value = mergeState(next, session.value)
  })

  return { state, patch, setState, reset, persistence: adapter(), storageKey }
}

/**
 * `columnsState` applied to the schema: hidden columns dropped, `fixed` overridden, `order`
 * re-arranging siblings (ordered ones move to the end, ascending).
 */
export function applyColumnsState(
  columns: ProColumns | undefined,
  state: ProTableColumnsState,
  extra: { rows?: Record<string, any>[]; page?: { current?: number; pageSize?: number; total?: number } } = {},
): ProColumns {
  const walk = (list: ProColumns | undefined): ProColumns => {
    const out: ProSchema[] = []
    ;(list ?? []).forEach((column, index) => {
      if (!column) return
      const key = columnKeyOf(column, index)
      const entry = state[key]
      if (entry?.show === false) return
      const hidden = isFunction(column.hideInTable)
        ? Boolean((column.hideInTable as (config: { rows: Record<string, any>[]; page?: { current?: number; pageSize?: number; total?: number } }) => boolean)({ rows: extra.rows ?? [], page: extra.page }))
        : column.hideInTable === true
      if (hidden) return
      const next: ProSchema = { ...column }
      if (entry && entry.fixed !== undefined) next.fixed = entry.fixed === false ? undefined : entry.fixed
      const children = column.children?.length ? walk(column.children) : undefined
      if (children) next.children = children
      out.push(next)
    })
    return sortWithOrder(out, state)
  }
  return walk(columns)
}

/** Ordered columns are pulled to the end and sorted by `order`, the ProComponents behaviour. */
function sortWithOrder(columns: ProSchema[], state: ProTableColumnsState): ProSchema[] {
  const keyed = columns.map((column, index) => ({ column, index, order: state[columnKeyOf(column, index)]?.order }))
  const unordered = keyed.filter((item) => item.order === undefined).map((item) => item.column)
  const ordered = keyed
    .filter((item) => item.order !== undefined)
    .sort((a, b) => (a.order as number) - (b.order as number) || a.index - b.index)
    .map((item) => item.column)
  return [...unordered, ...ordered]
}

/** Every leaf key + title, flattened for the column panel. */
export interface ColumnSettingItem {
  key: string
  title: string
  level: number
  show: boolean
  fixed?: 'left' | 'right' | false
  disable?: boolean
  index: number
  order?: number
}

export function settingItemsOf(columns: ProColumns | undefined, state: ProTableColumnsState): ColumnSettingItem[] {
  const out: ColumnSettingItem[] = []
  let cursor = 0
  const walk = (list: ProColumns | undefined, level: number) => {
    ;(list ?? []).forEach((column, index) => {
      if (!column) return
      const key = columnKeyOf(column, index)
      const entry = state[key]
      const title = resolveTitle(column.title, column).text ?? resolveTitle(column.label, column).text ?? key
      out.push({
        key,
        title,
        level,
        show: entry ? entry.show !== false : true,
        fixed: entry?.fixed,
        disable: entry?.disable === true || column.disable === true,
        index: cursor++,
        order: entry?.order,
      })
      walk(column.children, level + 1)
    })
  }
  walk(columns, 0)
  return out
}

/**
 * Re-number a moved row: the panel only ever needs "one earlier / one later", which we translate
 * into a dense ascending `order` bag so the merge in `applyColumnsState` reproduces the panel order.
 */
export function moveOrder(state: ProTableColumnsState, items: ColumnSettingItem[], key: string, delta: -1 | 1): ProTableColumnsState {
  const sorted = [...items].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
  const position = sorted.findIndex((item) => item.key === key)
  const target = position + delta
  if (position < 0 || target < 0 || target >= sorted.length) return state
  const list = [...sorted]
  const [moved] = list.splice(position, 1)
  list.splice(target, 0, moved)
  const out: ProTableColumnsState = { ...state }
  list.forEach((item, index) => {
    out[item.key] = { ...out[item.key], order: index }
  })
  return out
}
