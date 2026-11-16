export type Path = string | number | Array<string | number>

function normalize(path: Path): (string | number)[] {
  if (Array.isArray(path)) return path.filter((p) => p !== '' && p != null)
  if (path == null) return []
  return String(path)
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .filter((p) => p !== '')
}

export function getValue<T = unknown>(target: unknown, path: Path, fallback?: T): T | undefined {
  const keys = normalize(path)
  if (keys.length === 0) return target as T
  let cursor: any = target
  for (const key of keys) {
    if (cursor == null || typeof cursor !== 'object') return fallback
    cursor = cursor[key]
  }
  return (cursor === undefined ? fallback : cursor) as T
}

export function setValue(target: Record<string, any>, path: Path, value: unknown): Record<string, any> {
  const keys = normalize(path)
  if (keys.length === 0) return target
  let cursor: any = target
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]
    const nextKey = keys[i + 1]
    if (cursor[key] == null || typeof cursor[key] !== 'object') {
      cursor[key] = typeof nextKey === 'number' || /^\d+$/.test(String(nextKey)) ? [] : {}
    }
    cursor = cursor[key]
  }
  cursor[keys[keys.length - 1]] = value
  return target
}

export function unsetValue(target: Record<string, any>, path: Path): void {
  const keys = normalize(path)
  if (keys.length === 0) return
  let cursor: any = target
  for (let i = 0; i < keys.length - 1; i++) {
    cursor = cursor?.[keys[i]]
    if (cursor == null) return
  }
  delete cursor[keys[keys.length - 1]]
}

export function pathKey(path: Path, separator = '_'): string {
  return normalize(path).join(separator)
}

export function isPath(value: unknown): value is Path {
  return typeof value === 'string' || typeof value === 'number' || Array.isArray(value)
}
