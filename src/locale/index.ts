import { computed, type ComputedRef } from 'vue'
import { getValue } from '../utils/path'
import { useProContext } from '../core/provider'
import { zhCN } from './zh-CN'

export { zhCN }
export { enUS } from './en-US'
export type { ProLocale } from './zh-CN'

function interpolate(template: string, params?: Record<string, any>): string {
  if (!params) return template
  return template.replace(/\{(\w+)}/g, (_, key) => String(params[key] ?? `{${key}}`))
}

/**
 * Locale lookup with a hard fallback to `zhCN`, so a partially overridden locale never renders
 * an empty label.
 */
export function useLocale(): ComputedRef<(path: string, params?: Record<string, any>) => string> {
  const context = useProContext()
  return computed(() => (path: string, params?: Record<string, any>) => {
    const fromContext = getValue<string>(context.value.locale, path)
    const fromDefault = getValue<string>(zhCN, path)
    const text = fromContext ?? fromDefault ?? path
    return typeof text === 'string' ? interpolate(text, params) : text
  })
}

export function translate(
  locale: Record<string, any>,
  path: string,
  params?: Record<string, any>,
): string {
  const text = getValue<string>(locale, path) ?? getValue<string>(zhCN, path) ?? path
  return typeof text === 'string' ? interpolate(text, params) : String(text)
}
