import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import type { ProNormalizedOption, ProSchema, ProValueEnum } from './types'
import { normalizeValueEnum } from './valueEnum'
import { useRequestCache } from './useRequest'
import { isFunction } from '../utils'

export interface UseFieldOptionsResult {
  options: ComputedRef<ProNormalizedOption[]>
  loading: Ref<boolean>
  /** Force a network re-read, bypassing the shared request cache. */
  reload: () => Promise<void>
}

function keyOf(request: unknown, params: Record<string, any> | undefined): string {
  const fn = isFunction(request) ? (request as any).__proKey ?? ((request as any).name || 'anon') : String(request)
  return `${fn}:${JSON.stringify(params ?? {})}`
}

/**
 * Option source resolution for select-like valueTypes: static `valueEnum` or async `request`.
 * `request`/`params` are reactive, so a dependent option list refreshes itself.
 */
export function useFieldOptions(
  source: () => ProSchema | undefined,
  enabled: () => boolean = () => true,
): UseFieldOptionsResult {
  const cache = useRequestCache()
  const asyncOptions = ref<ProNormalizedOption[]>([])
  const loading = ref(false)

  const schema = computed(source)
  const staticOptions = computed(() => normalizeValueEnum(schema.value?.valueEnum as ProValueEnum | (() => ProValueEnum) | undefined))
  const hasStatic = computed(() => staticOptions.value.length > 0)

  async function load(force = false) {
    const entity = schema.value
    if (!entity?.request || hasStatic.value || !enabled()) return
    const params = entity.params ?? {}
    const key = keyOf(entity.request, params)
    if (!force) {
      const hit = cache.get(key)
      if (hit) {
        asyncOptions.value = normalizeValueEnum(hit.data as any)
        return
      }
    }
    loading.value = true
    try {
      const result = await entity.request({ ...params } as any, {}, {})
      const rows = Array.isArray(result) ? result : (result?.data ?? [])
      cache.set(key, { data: rows as Record<string, any>[], total: Array.isArray(result) ? rows.length : result?.total })
      asyncOptions.value = normalizeValueEnum(rows as any)
    } catch {
      asyncOptions.value = []
    } finally {
      loading.value = false
    }
  }

  watch(
    () => [schema.value?.request, schema.value?.params, hasStatic.value, enabled()] as const,
    () => {
      if (!hasStatic.value && schema.value?.request && enabled()) void load()
    },
    { deep: true, immediate: true },
  )

  return {
    options: computed(() => (hasStatic.value ? staticOptions.value : asyncOptions.value)),
    loading,
    reload: () => load(true),
  }
}
