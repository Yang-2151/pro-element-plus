import { nanoid } from './uuid'

export * from './path'
export * from './format'
export * from './install'
export { nanoid }

export function isNil(value: unknown): value is null | undefined {
  return value === null || value === undefined
}

export function omit<T extends Record<string, any>, K extends keyof T>(object: T, keys: readonly K[]): Omit<T, K> {
  const result = { ...object }
  for (const key of keys) delete result[key]
  return result as Omit<T, K>
}

export function pick<T extends Record<string, any>, K extends keyof T>(object: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>
  for (const key of keys) {
    if (key in object) result[key] = object[key]
  }
  return result
}

/** Element Plus treats `undefined` as "reset to default"; ProComponents does the same for filters. */
export function omitUndefined<T extends Record<string, any>>(object: T): Partial<T> {
  const result: Record<string, any> = {}
  for (const key of Object.keys(object)) {
    if (object[key] !== undefined) result[key] = object[key]
  }
  return result as Partial<T>
}

export function pruneEmpty<T extends Record<string, any>>(object: T): Partial<T> {
  const result: Record<string, any> = {}
  for (const key of Object.keys(object)) {
    const value = object[key]
    if (isNil(value) || value === '') continue
    if (Array.isArray(value) && value.length === 0) continue
    result[key] = value
  }
  return result as Partial<T>
}

export function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return []
  return Array.isArray(value) ? value : [value]
}

export function unique<T>(list: T[]): T[] {
  return Array.from(new Set(list))
}

export function classNames(...args: Array<string | false | null | undefined | Record<string, boolean>>): string {
  const names: string[] = []
  for (const arg of args) {
    if (!arg) continue
    if (typeof arg === 'string') names.push(arg)
    else {
      for (const key of Object.keys(arg)) {
        if (arg[key]) names.push(key)
      }
    }
  }
  return names.join(' ')
}

export function bems(namespace: string) {
  return {
    /** `pro-table` / `pro-table--small` / `pro-table__toolbar` */
    b: (block?: string) => (block ? `${namespace}__${block}` : namespace),
    e: (element: string) => `${namespace}__${element}`,
    m: (modifier: string) => `${namespace}--${modifier}`,
    is: (state: string, value = true) => (value ? `${namespace}--${state}` : ''),
  }
}

export function debounce<T extends (...args: any[]) => void>(fn: T, wait = 200) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const wrapped = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
  wrapped.cancel = () => timer && clearTimeout(timer)
  wrapped.flush = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    fn(...args)
  }
  return wrapped
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function shallowEqual(a: Record<string, any> | undefined, b: Record<string, any> | undefined): boolean {
  if (a === b) return true
  if (!a || !b) return false
  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)
  if (aKeys.length !== bKeys.length) return false
  return aKeys.every((key) => Object.is(a[key], b[key]))
}

export function isFunction(value: unknown): value is (...args: any[]) => any {
  return typeof value === 'function'
}

export function isObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Deep clone that keeps Date / RegExp / File untouched; used for form initial values. */
export function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => clone(item)) as unknown as T
  if (value instanceof Date) return new Date(value.getTime()) as unknown as T
  if (isObject(value)) {
    const result: Record<string, any> = {}
    for (const key of Object.keys(value)) result[key] = clone((value as Record<string, any>)[key])
    return result as T
  }
  return value
}

export { nanoid as uniqueId }
