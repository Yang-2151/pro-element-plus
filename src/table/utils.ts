import type { ProColumns, ProSchema } from '../core/types'
import { getValueTypeSpec, resolveValueType } from '../core/registry'
import { getValue, setValue, type Path } from '../utils/path'
import { isFunction, isObject, pruneEmpty } from '../utils'
import { columnPath, valueTypeKeyOf } from '../form/helpers'
import { searchColumnsOf } from '../form/schema'
import { DATE_VALUE_TYPES, pathToString } from '../form/formatValue'
import type { ProTableFilter, ProTableSort, ProTableSorterInfo, ProTableRowKey, ProTableRowKeyProp } from './types'

/** Slot / storage / `column-key` identity of a column, the ProComponents `key || dataIndex` rule. */
export function columnKeyOf(column: ProSchema, index = 0): string {
  if (column.key != null) return pathToString(column.key)
  if (column.dataIndex != null) return pathToString(column.dataIndex)
  if (valueTypeKeyOf(column.valueType) === 'option') return 'option'
  return String(index)
}

/** The `ElTableColumn` `prop` — only plain field paths, never the generated columns. */
export function columnPropOf(column: ProSchema): string | undefined {
  if (column.dataIndex == null) return undefined
  if (Array.isArray(column.dataIndex)) return column.dataIndex.join('.')
  return String(column.dataIndex)
}

/** Row identity: `rowKey` field / function, then `id`, then the index. */
export function rowKeyOf(rowKey: ProTableRowKeyProp | undefined, record: Record<string, any>, index: number): ProTableRowKey {
  if (isFunction(rowKey)) return (rowKey as (r: Record<string, any>, i: number) => ProTableRowKey)(record, index)
  if (typeof rowKey === 'string') {
    const value = getValue(record, rowKey as Path)
    if (value !== undefined && value !== null) return value as ProTableRowKey
  }
  const id = record.id
  return id === undefined || id === null ? index : (id as ProTableRowKey)
}

/** `key` used inside the row map / form model: `.` and other path separators are escaped. */
export function sanitizeRowKey(key: ProTableRowKey): string {
  return String(key).replace(/[^A-Za-z0-9_$]/g, '_')
}

/** Every leaf column, in render order, depth-first. */
export function flattenColumns(columns: ProColumns | undefined, depth = 0): Array<{ column: ProSchema; depth: number; index: number }> {
  const out: Array<{ column: ProSchema; depth: number; index: number }> = []
  const walk = (list: ProColumns | undefined, level: number) => {
    ;(list ?? []).forEach((column, index) => {
      if (!column) return
      out.push({ column, depth: level, index })
      if (column.children?.length) walk(column.children, level + 1)
    })
  }
  walk(columns, depth)
  return out
}

/** Columns the generated search form can actually drive: `searchColumnsOf` minus the non-filterable specs. */
export function searchableColumnsOf(columns: ProColumns | undefined): ProSchema[] {
  return searchColumnsOf(columns).filter((column) => {
    const spec = getValueTypeSpec(resolveValueType(column.valueType).key)
    return spec?.filterable !== false
  })
}

/**
 * `search.transform` semantics: an object result replaces the field entirely (the `{ startTime, endTime }`
 * idiom), anything else stays under the same key.
 */
export function applySearchTransform(columns: ProSchema[], values: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...values }
  for (const column of columns) {
    const search = column.search
    if (!search || typeof search !== 'object' || !search.transform) continue
    const path = columnPath(column)
    if (path == null) continue
    const raw = getValue(out, path)
    const result = search.transform(raw, pathToString(path), column)
    const name = pathToString(path)
    if (isObject(result) && !Array.isArray(result)) {
      if (name in out) delete out[name]
      for (const [key, value] of Object.entries(result as Record<string, any>)) out[key] = value
    } else {
      setValue(out, path, result)
    }
  }
  return out
}

/** `search.defaultValue` folded into the filter's initial values (explicit ones win). */
export function searchInitialValues(columns: ProSchema[], initialValues: Record<string, any> = {}): Record<string, any> {
  const out: Record<string, any> = { ...initialValues }
  for (const column of columns) {
    const search = column.search
    const fallback = search && typeof search === 'object' ? search.defaultValue : undefined
    const path = columnPath(column)
    if (path == null) continue
    if (getValue(out, path) === undefined && fallback !== undefined) setValue(out, path, fallback)
  }
  return out
}

export function isDateValueType(column: ProSchema): boolean {
  return DATE_VALUE_TYPES.has(valueTypeKeyOf(column.valueType))
}

function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  const left = String(a)
  const right = String(b)
  const leftNumber = Number(left)
  const rightNumber = Number(right)
  if (!Number.isNaN(leftNumber) && !Number.isNaN(rightNumber) && left.trim() !== '' && right.trim() !== '') return leftNumber - rightNumber
  return left.localeCompare(right)
}

/** `sort = { key: 'asc' | 'desc' }` applied in memory, first matching column wins. */
export function sortRowsInMemory(rows: Record<string, any>[], sort: ProTableSort, columns: ProSchema[]): Record<string, any>[] {
  const entries = Object.entries(sort)
  if (entries.length === 0) return rows
  const resolved = entries
    .map(([key, order]) => {
      const found = flattenColumns(columns).find((item, index) => columnKeyOf(item.column, index) === key)
      return found ? { column: found.column, order } : undefined
    })
    .filter((item): item is { column: ProSchema; order: 'asc' | 'desc' } => !!item && item.column.sorter !== undefined && item.column.sorter !== false)
  if (resolved.length === 0) return rows
  return [...rows].sort((a, b) => {
    for (const { column, order } of resolved) {
      const comparator = column.sorter
      const result = isFunction(comparator)
        ? (comparator as (x: Record<string, any>, y: Record<string, any>) => number)(a, b)
        : compareValues(getValue(a, columnPath(column) ?? column.dataIndex ?? column.key ?? ''), getValue(b, columnPath(column) ?? column.dataIndex ?? column.key ?? ''))
      if (result !== 0) return order === 'desc' ? -result : result
    }
    return 0
  })
}

const containsValue = (cell: unknown, value: unknown): boolean => {
  if (Array.isArray(cell)) return cell.some((item) => String(item) === String(value))
  if (cell == null) return false
  return String(cell) === String(value)
}

/** `{ key: [values] }` applied in memory, through the column's own `onFilter` when it has one. */
export function filterRowsInMemory(rows: Record<string, any>[], filter: ProTableFilter, columns: ProSchema[]): Record<string, any>[] {
  const active = Object.entries(filter).filter(([, values]) => Array.isArray(values) && values.length > 0)
  if (active.length === 0) return rows
  const resolved = active
    .map(([key, values]) => {
      const found = flattenColumns(columns).find((item, index) => columnKeyOf(item.column, index) === key)
      return found ? { column: found.column, values } : undefined
    })
    .filter((item): item is { column: ProSchema; values: Array<string | number | boolean> } => !!item)
  if (resolved.length === 0) return rows
  return rows.filter((row) =>
    resolved.every(({ column, values }) => {
      const path = columnPath(column) ?? column.dataIndex ?? ''
      return values.some((value) =>
        isFunction(column.onFilter) ? (column.onFilter as (v: any, r: Record<string, any>) => boolean)(value, row) : containsValue(getValue(row, path), value),
      )
    }),
  )
}

/** Element Plus `sort-change` → the ProComponents `{ field: 'asc' | 'desc' }` payload. */
export function toSortPayload(sorter: ProTableSorterInfo | ProTableSorterInfo[], columns: ProSchema[]): ProTableSort {
  const list = Array.isArray(sorter) ? sorter : [sorter]
  const out: ProTableSort = {}
  for (const item of list) {
    if (!item || !item.order) continue
    const raw = item.column?.columnKey ?? item.column?.property ?? item.prop
    if (raw == null) continue
    const found = flattenColumns(columns).find((entry, index) => columnKeyOf(entry.column, index) === String(raw) || columnPropOf(entry.column) === String(raw))
    const key = found ? columnKeyOf(found.column, found.index) : String(raw)
    out[key] = item.order === 'ascending' ? 'asc' : 'desc'
  }
  return out
}

/** `pageSizeOptions` and `pageSizeSizes` are the same thing under two names. */
export function pageSizeOptionsOf(pagination: Record<string, any> | undefined): number[] {
  return pagination?.pageSizeOptions ?? pagination?.pageSizeSizes ?? [10, 20, 50, 100]
}

/** Drop `undefined` / empty values from a payload before it reaches `request`. */
export function cleanParams(params: Record<string, any>): Record<string, any> {
  return pruneEmpty(params) as Record<string, any>
}

/** `filters: true` derives the menu from `valueEnum`, the ProComponents shortcut. */
export function filtersOf(column: ProSchema, options: Array<{ value: unknown; label: string }>): Array<{ text: string; value: string | number | boolean }> | undefined {
  if (Array.isArray(column.filters)) return column.filters.map((item) => ({ text: String(item.text), value: item.value }))
  if (column.filters === true) return options.map((option) => ({ text: option.label, value: option.value as string | number | boolean }))
  return undefined
}
