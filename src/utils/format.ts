import dayjs from 'dayjs'
import quarterOfYear from 'dayjs/plugin/quarterOfYear.js'
import weekOfYear from 'dayjs/plugin/weekOfYear.js'
import weekYear from 'dayjs/plugin/weekYear.js'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore.js'
import advancedFormat from 'dayjs/plugin/advancedFormat.js'
import customParseFormat from 'dayjs/plugin/customParseFormat.js'
import type { Path } from './path'
import { getValue } from './path'

dayjs.extend(quarterOfYear)
dayjs.extend(weekOfYear)
dayjs.extend(weekYear)
dayjs.extend(isSameOrBefore)
dayjs.extend(advancedFormat)
dayjs.extend(customParseFormat)

export { dayjs }

export type DateLike = string | number | Date | dayjs.Dayjs | null | undefined

export type DateFormatterType = 'string' | 'number' | ((value: DateLike, type: string) => string | number)

const DATE_FORMAT = 'YYYY-MM-DD'
const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'
const TIME_FORMAT = 'HH:mm:ss'

export function toDayjs(value: DateLike): dayjs.Dayjs | undefined {
  if (value == null || value === '') return undefined
  const instance = dayjs.isDayjs(value) ? value : dayjs(value as any)
  return instance.isValid() ? instance : undefined
}

export function formatDate(value: DateLike, format = DATE_FORMAT): string {
  const parsed = toDayjs(value)
  return parsed ? parsed.format(format) : ''
}

export function formatDateTime(value: DateLike): string {
  return formatDate(value, DATE_TIME_FORMAT)
}

export function formatTime(value: DateLike): string {
  return formatDate(value, TIME_FORMAT)
}

export function formatDateWeek(value: DateLike): string {
  const parsed = toDayjs(value)
  if (!parsed) return ''
  return `${parsed.format('YYYY-MM')} (${parsed.week()}周)`
}

export function formatDateMonth(value: DateLike): string {
  return formatDate(value, 'YYYY-MM')
}

export function formatDateQuarter(value: DateLike): string {
  const parsed = toDayjs(value)
  if (!parsed) return ''
  return `${parsed.format('YYYY')}-Q${parsed.quarter()}`
}

export function formatDateYear(value: DateLike): string {
  return formatDate(value, 'YYYY')
}

/** `fromNow` style relative time, e.g. "3 天前". */
export function formatFromNow(value: DateLike, locale?: Record<string, string>): string {
  const parsed = toDayjs(value)
  if (!parsed) return ''
  const diffSeconds = parsed.diff(dayjs(), 'second')
  const abs = Math.abs(diffSeconds)
  const units: Array<[number, string, string]> = [
    [60, 'second', '秒'],
    [3600, 'minute', '分钟'],
    [86400, 'hour', '小时'],
    [86400 * 30, 'day', '天'],
    [86400 * 365, 'month', '个月'],
    [Number.POSITIVE_INFINITY, 'year', '年'],
  ]
  const future = diffSeconds < 0
  const suffix = locale?.suffix ?? (future ? '后' : '前')
  const prefix = locale?.prefix ?? ''
  for (let i = 0; i < units.length; i++) {
    const [limit, key, zhUnit] = units[i]
    const divisor = i === 0 ? 1 : units[i - 1][0]
    if (abs < limit) {
      const amount = Math.round(abs / divisor)
      return `${prefix}${amount}${locale?.[key] ?? zhUnit}${suffix}`
    }
  }
  return parsed.format('YYYY-MM-DD HH:mm:ss')
}

/** Turn a value into the shape `request()` payloads expect. */
export function parseDateFormatter(formatter: DateFormatterType | undefined) {
  return (value: DateLike, type = 'date'): string | number => {
    if (formatter === 'number') {
      const parsed = toDayjs(value)
      return parsed ? parsed.valueOf() : ('' as string)
    }
    if (typeof formatter === 'function') return formatter(value, type)
    if (type === 'dateTime' || type === 'time') return formatDateTime(value)
    return formatDate(value)
  }
}

const MONEY_UNITS = ['', '万', '亿', '万亿']

/** ProComponents' `money` renderer: thousands separators + fixed decimals + prefix. */
export function formatMoney(value: unknown, options?: { precision?: number; symbol?: string; suffix?: string }): string {
  const number = Number(value)
  if (Number.isNaN(number)) return String(value ?? '')
  const precision = options?.precision ?? 2
  const fixed = number.toFixed(precision)
  const [integerPart, decimalPart] = fixed.split('.')
  const withSeparator = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const suffix = options?.suffix ?? '元'
  return `${options?.symbol ?? ''}${decimalPart ? `${withSeparator}.${decimalPart}` : withSeparator}${suffix ? ` ${suffix}` : ''}`
}

/** Compact number using 万/亿, matching ProComponents' `money` large-number mode. */
export function formatCompactMoney(value: unknown, precision = 2): string {
  const number = Math.abs(Number(value))
  if (Number.isNaN(number)) return String(value ?? '')
  const sign = Number(value) < 0 ? '-' : ''
  let index = 0
  let cursor = number
  while (cursor >= 10000 && index < MONEY_UNITS.length - 1) {
    cursor /= 10000
    index++
  }
  return `${sign}${cursor.toFixed(precision)}${MONEY_UNITS[index]}`
}

export function formatPercent(value: unknown, precision = 2): string {
  const number = Number(value)
  if (Number.isNaN(number)) return String(value ?? '')
  return `${(number * 100).toFixed(precision)}%`
}

export function formatDigit(value: unknown, options?: { precision?: number; separator?: boolean }): string {
  const number = Number(value)
  if (Number.isNaN(number)) return String(value ?? '')
  const precision = options?.precision
  const text = precision == null ? String(number) : number.toFixed(precision)
  if (options?.separator === false) return text
  const [integerPart, decimalPart] = text.split('.')
  const withSeparator = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return decimalPart ? `${withSeparator}.${decimalPart}` : withSeparator
}

/** Human readable duration, used by `second` / `minute` / `hour` valueTypes. */
export function formatDuration(seconds: unknown, unit: 'second' | 'minute' | 'hour' = 'second'): string {
  const total = Number(seconds) * (unit === 'hour' ? 3600 : unit === 'minute' ? 60 : 1)
  if (Number.isNaN(total)) return String(seconds ?? '')
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = Math.floor(total % 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

export function isEmptyText(value: unknown): boolean {
  return value == null || value === '' || (Array.isArray(value) && value.length === 0)
}

export function pickByPath(record: unknown, path: Path, index?: number): unknown {
  const value = getValue(record, path)
  return typeof value === 'function' ? value(record, index) : value
}
