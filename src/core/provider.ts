import { computed, inject, isRef, provide, ref, watchEffect, type ComputedRef, type Ref } from 'vue'
import type { ProPersistenceType, ProProviderConfig, ProRenderFieldPropsType, ProThemeTokens } from './types'
import { zhCN } from '../locale/zh-CN'

export interface ProPersistenceAdapter {
  get: <T = unknown>(key: string, fallback?: T) => T | undefined
  set: (key: string, value: unknown) => void
  remove: (key: string) => void
}

export interface ResolvedProContext {
  valueTypeMap: Record<string, ProRenderFieldPropsType>
  locale: Record<string, any>
  theme: ProThemeTokens
  persistence: ProPersistenceType
  storagePrefix: string
  /** Namespace for generated class names, `pro` by default. */
  prefix: string
  onLayoutChange?: (layout: Record<string, any>) => void
}

const PRO_PROVIDER_KEY = Symbol('pro-provider') as unknown as string

const memoryStore = new Map<string, string>()

function safeStorage(type: ProPersistenceType): Storage | undefined {
  if (type !== 'localStorage' && type !== 'sessionStorage') return undefined
  try {
    const store = globalThis[type]
    if (!store) return undefined
    const probe = '__pro_element_probe__'
    store.setItem(probe, probe)
    store.removeItem(probe)
    return store
  } catch {
    return undefined
  }
}

export function createPersistence(type: ProPersistenceType = 'localStorage', prefix = 'pro-element'): ProPersistenceAdapter {
  return {
    get<T>(key: string, fallback?: T): T | undefined {
      const fullKey = `${prefix}:${key}`
      try {
        if (type === 'memory') {
          const raw = memoryStore.get(fullKey)
          return raw === undefined ? fallback : (JSON.parse(raw) as T)
        }
        const storage = safeStorage(type)
        if (!storage) return fallback
        const raw = storage.getItem(fullKey)
        return raw === null ? fallback : (JSON.parse(raw) as T)
      } catch {
        return fallback
      }
    },
    set(key: string, value: unknown) {
      const fullKey = `${prefix}:${key}`
      try {
        if (type === 'none') return
        if (type === 'memory') {
          if (value === undefined) memoryStore.delete(fullKey)
          else memoryStore.set(fullKey, JSON.stringify(value))
          return
        }
        const storage = safeStorage(type)
        if (!storage) return
        if (value === undefined) storage.removeItem(fullKey)
        else storage.setItem(fullKey, JSON.stringify(value))
      } catch {
        /* quota / private mode — persistence is best-effort by design */
      }
    },
    remove(key: string) {
      this.set(key, undefined)
    },
  }
}

const THEME_TO_CSS_VAR: Record<keyof ProThemeTokens, string | undefined> = {
  colorPrimary: '--pro-color-primary',
  borderRadius: '--pro-radius',
  headerBg: '--pro-color-header-bg',
  borderColor: '--pro-color-border',
  textColor: '--pro-color-text',
  // `prefix` namespaces class names instead of styling them.
  prefix: undefined,
}

/**
 * Theme tokens are applied globally on `:root` rather than per-subtree: a nested `ProProvider`
 * overrides the outer one, and unmounting does not restore the previous value. Use plain CSS
 * variables for page-scoped theming.
 */
function applyThemeTokens(theme: ResolvedProContext['theme']) {
  if (typeof document === 'undefined') return
  const style = document.documentElement.style
  for (const key of Object.keys(theme) as Array<keyof ProThemeTokens>) {
    const variable = THEME_TO_CSS_VAR[key]
    const value = theme[key]
    if (!variable || value === undefined) continue
    style.setProperty(variable, value)
  }
}

function resolveContext(config: ProProviderConfig | undefined, parent?: ResolvedProContext): ResolvedProContext {
  const theme = { ...(parent?.theme ?? {}), ...(config?.theme ?? {}) }
  const locale = { ...(parent?.locale ?? zhCN), ...(config?.locale ?? {}) }
  const valueTypeMap = { ...(parent?.valueTypeMap ?? {}), ...(config?.valueTypeMap ?? {}) }
  const settings = config?.settings ?? {}
  return {
    valueTypeMap,
    locale,
    theme,
    persistence: (settings.persistentStorage ?? parent?.persistence ?? 'localStorage') as ProPersistenceType,
    storagePrefix: settings.storagePrefix ?? parent?.storagePrefix ?? 'pro-element',
    prefix: theme.prefix ?? parent?.prefix ?? 'pro',
    onLayoutChange: config?.onLayoutChange ?? parent?.onLayoutChange,
  }
}

export function useProProvider(config: ProProviderConfig | Ref<ProProviderConfig> = {}) {
  const source: Ref<ProProviderConfig> = isRef(config) ? (config as Ref<ProProviderConfig>) : ref(config) as Ref<ProProviderConfig>
  const parent = inject<ComputedRef<ResolvedProContext> | undefined>(PRO_PROVIDER_KEY, undefined)
  const context = computed<ResolvedProContext>(() => {
    const own = source.value ?? {}
    if (parent?.value) {
      return {
        ...resolveContext(own, parent.value),
        valueTypeMap: { ...parent.value.valueTypeMap, ...(own.valueTypeMap ?? {}) },
        locale: { ...parent.value.locale, ...(own.locale ?? {}) },
      }
    }
    return resolveContext(own)
  })
  provide(PRO_PROVIDER_KEY, context)
  watchEffect(() => applyThemeTokens(context.value.theme))
  return context
}

export function useProContext(): ComputedRef<ResolvedProContext> {
  const parent = inject<ComputedRef<ResolvedProContext> | undefined>(PRO_PROVIDER_KEY, undefined)
  if (parent) return parent
  return computed(() => resolveContext({ locale: zhCN }))
}

export function usePersistence(): ProPersistenceAdapter {
  const context = useProContext()
  return createPersistence(context.value.persistence, context.value.storagePrefix)
}

export function usePrefixCls(block?: string): ComputedRef<string> {
  const context = useProContext()
  return computed(() => (block ? `${context.value.prefix}-${block}` : `${context.value.prefix}`))
}

export { PRO_PROVIDER_KEY }
