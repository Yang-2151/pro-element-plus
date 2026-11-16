import { getValueTypeSpec, resolveValueType } from '../core/registry'
import type { DateFormatterLike, ProSchema } from '../core/types'
import { formatDate, formatDateTime, formatTime, toDayjs, type DateFormatterType } from '../utils/format'
import type { Path } from '../utils/path'
import type { ProFormFieldRegistryEntry } from './types'

/** `valueType`s whose payloads go through `dateFormatter`. */
export const DATE_VALUE_TYPES = new Set<string>([
  'date',
  'dateTime',
  'dateWeek',
  'dateMonth',
  'dateQuarter',
  'dateYear',
  'dateTimeRange',
  'dateRange',
  'dateWeekRange',
  'dateMonthRange',
  'dateQuarterRange',
  'dateYearRange',
  'time',
  'timeRange',
  'fromNow',
])

const RANGE_DATE_TYPES = new Set<string>([
  'dateRange',
  'dateTimeRange',
  'dateWeekRange',
  'dateMonthRange',
  'dateQuarterRange',
  'dateYearRange',
  'timeRange',
])

type DateFormatter = (value: any, type: string) => any

/**
 * Normalise every spelling of the formatter contract: `'string' | 'number'` (the `dateFormatter`
 * prop), `'date' | 'datetime' | 'time'` (the `DateFormatterLike` the instance API declares) or a
 * function.
 */
export function normalizeDateFormatter(formatter?: ProFormDateFormatterInput): DateFormatter | undefined {
  if (formatter == null) return undefined
  if (typeof formatter === 'function') return formatter as DateFormatter
  if (formatter === 'number') return (value) => { const parsed = toDayjs(value); return parsed ? parsed.valueOf() : value }
  if (formatter === 'date') return (value) => formatDate(value)
  if (formatter === 'datetime') return (value) => formatDateTime(value)
  if (formatter === 'time') return (value) => formatTime(value)
  return (value) => formatDate(value)
}

export type ProFormDateFormatterInput = DateFormatterType | DateFormatterLike | ((value: any, type: string) => any)

function one(value: any, formatter: DateFormatter, type: string): any {
  if (value == null || value === '') return value
  if (value instanceof Date || typeof value === 'number' || typeof value === 'string') return formatter(value, type)
  return value
}

/** Apply `formatter` to a scalar or to both ends of a range value. */
export function formatDateValue(value: any, type: string, formatter: DateFormatter): any {
  if (Array.isArray(value)) return value.map((item) => one(item, formatter, type))
  return one(value, formatter, type)
}

/**
 * ProComponents' date-range search transform: the array stays under `name` and each end is also
 * published under `${name}Start` / `${name}End` so a `request` can filter on either shape.
 */
export function dateRangeTransform(value: any, name: string): Record<string, any> {
  if (!Array.isArray(value)) return { [name]: value }
  return { [name]: value, [`${name}Start`]: value[0], [`${name}End`]: value[1] }
}

export interface FormatValueOptions {
  /** `'string'` by default, exactly like `<ProForm dateFormatter="string">`. */
  dateFormatter?: ProFormDateFormatterInput
  /** Overrides the spec-level `transform` for this field. */
  transform?: (value: any, name: string, schema: ProSchema) => any
}

/**
 * The single field → payload conversion used by `getFieldFormatValue`, `QueryFilter` and
 * `LightFilter`: schema `transform` → `valueType` spec `transform` → date formatting.
 */
export function formatFieldValue(entry: ProFormFieldRegistryEntry, raw: any, options: FormatValueOptions = {}): any {
  const valueType = entry.valueType.value
  const schema = entry.schema.value
  const path = entry.path.value
  const name = toNameString(path)
  const formatter = normalizeDateFormatter(options.dateFormatter ?? 'string')

  let value = raw
  const transform = options.transform ?? (schema as { transform?: (value: any, name: string, schema: ProSchema) => any } | undefined)?.transform
  if (typeof transform === 'function') {
    value = transform(value, name, schema ?? {})
    return value
  }
  const spec = getValueTypeSpec(resolveValueType(valueType as any).key)
  if (spec?.transform) value = spec.transform(value, { name, schema: schema ?? ({} as ProSchema) })
  if (DATE_VALUE_TYPES.has(valueType) && formatter) value = formatDateValue(value, valueType, formatter)
  return value
}

/** Extra keys a field contributes besides its own path (date ranges publish `Start` / `End`). */
export function extraPathsFor(entry: ProFormFieldRegistryEntry, value: any): Array<{ path: Array<string | number>; value: any }> {
  const valueType = entry.valueType.value
  if (!RANGE_DATE_TYPES.has(valueType) || !Array.isArray(value)) return []
  const schema = entry.schema.value
  if (typeof (schema as { transform?: unknown } | undefined)?.transform === 'function') return []
  const path = entry.path.value
  const last = path[path.length - 1]
  return [
    { path: [...path.slice(0, -1), `${last}Start`], value: value[0] },
    { path: [...path.slice(0, -1), `${last}End`], value: value[1] },
  ]
}

export function toNameString(path: Array<string | number>): string {
  return path.join('.')
}

export function pathToString(path: Path | null | undefined): string {
  return Array.isArray(path) ? path.join('.') : String(path ?? '')
}
