import {
  computed,
  getCurrentInstance,
  getCurrentScope,
  inject,
  onBeforeUnmount,
  onScopeDispose,
  provide,
  ref,
  shallowReactive,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'
import { isFunction, shallowEqual } from '../utils'
import type { ProRequest, ProRequestInfo, ProRequestPageInfo, ProRequestResult } from '../core/types'

const PRO_REQUEST_CACHE_KEY = Symbol('pro-request-cache') as unknown as string

interface CacheEntry {
  data: Record<string, any>[]
  total?: number
}

export type ProRequestCache = Map<string, CacheEntry>

/**
 * Request cache shared down the tree, so a `select` column and the table body hitting the same
 * endpoint only fire once. Keyed by the params, so changing `params` is the invalidation story.
 */
export function provideRequestCache(): ProRequestCache {
  const existing = inject<ProRequestCache | undefined>(PRO_REQUEST_CACHE_KEY, undefined)
  if (existing) return existing
  const cache: ProRequestCache = shallowReactive(new Map())
  provide(PRO_REQUEST_CACHE_KEY, cache)
  return cache
}

export function useRequestCache(): ProRequestCache {
  return inject<ProRequestCache | undefined>(PRO_REQUEST_CACHE_KEY, undefined) ?? new Map()
}

export interface UseProRequestOptions {
  /** Extra params; a deep change re-fires the request. */
  params?: Ref<Record<string, any>> | Record<string, any>
  manual?: boolean
  /** Always hit the network. ProTable uses this; field option loaders do not. */
  noCache?: boolean
  /** Debounce the params watcher, in ms. */
  debounce?: number
  onSuccess?: (result: ProRequestResult<any>) => void
  onError?: (error: unknown) => void
}

export interface ProRequestState<T> {
  loading: Ref<boolean>
  data: Ref<T[]>
  total: Ref<number>
  error: Ref<unknown>
  isEmpty: ComputedRef<boolean>
  run: (override?: Record<string, any>) => Promise<ProRequestResult<T>>
  refresh: (override?: Record<string, any>) => Promise<ProRequestResult<T>>
  cancel: () => void
}

/**
 * Normalises whatever `request` returns into `{ data, success, total }`, tracks loading/error, and
 * drops out-of-order responses so a slow earlier request can never overwrite a newer one.
 */
export function useProRequest<T extends Record<string, any> = Record<string, any>>(
  request: ProRequest<T> | undefined | Ref<ProRequest<T> | undefined>,
  options: UseProRequestOptions = {},
): ProRequestState<T> {
  const loading = ref(false)
  const data = ref([]) as Ref<T[]>
  const total = ref(0)
  const error = ref<unknown>(undefined)
  const cache = useRequestCache()
  let controller: AbortController | undefined
  let seq = 0

  const resolvedRequest = computed(() => (isRefLike(request) ? request.value : request))

  function cacheKey(params: Record<string, any>): string {
    return JSON.stringify(params, (_key, value) => (isFunction(value) ? `[fn:${value.name}]` : value))
  }

  async function run(override: Record<string, any> = {}, force = false): Promise<ProRequestResult<T>> {
    const fn = resolvedRequest.value
    if (!fn) return { data: data.value, success: true, total: total.value }

    const mergedParams = { ...(unrefParams(options.params) ?? {}), ...override }
    const key = cacheKey(mergedParams)

    if (!options.noCache && !force) {
      const cached = cache.get(key)
      if (cached) {
        data.value = cached.data as T[]
        total.value = cached.total ?? cached.data.length
        return { data: cached.data as T[], success: true, total: cached.total }
      }
    }

    controller?.abort()
    controller = new AbortController()
    const ticket = ++seq
    loading.value = true
    error.value = undefined
    try {
      const result = await fn(mergedParams as any, {} as ProRequestInfo['sort'], {}, controller.signal)
      if (ticket !== seq) return { data: [], success: false }
      const normalised = normalizeResult<T>(result)
      data.value = normalised.data
      total.value = normalised.total ?? normalised.data.length
      if (!options.noCache) cache.set(key, { data: normalised.data, total: normalised.total })
      if (normalised.success === false) options.onError?.(new Error(normalised.message ?? 'request failed'))
      else options.onSuccess?.(normalised)
      return normalised
    } catch (caught) {
      if (ticket !== seq) return { data: [], success: false }
      if ((caught as Error)?.name === 'AbortError') return { data: [], success: false }
      error.value = caught
      options.onError?.(caught)
      return { data: [], success: false, message: String((caught as Error)?.message ?? caught) }
    } finally {
      if (ticket === seq) {
        loading.value = false
        controller = undefined
      }
    }
  }

  function cancel() {
    seq++
    controller?.abort()
    controller = undefined
    loading.value = false
  }

  if (!options.manual && options.params) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = watch(
      () => unrefParams(options.params),
      (next, prev) => {
        if (shallowEqual(next as Record<string, any>, prev as Record<string, any>)) return
        if (timer) clearTimeout(timer)
        if (options.debounce) timer = setTimeout(() => void run(), options.debounce)
        else void run()
      },
      { deep: true },
    )
    dispose(stop)
  }

  return {
    loading,
    data,
    total,
    error,
    isEmpty: computed(() => !loading.value && data.value.length === 0),
    run: (override) => run(override),
    refresh: (override) => run(override, true),
    cancel,
  }
}

export function normalizeResult<T>(result: ProRequestResult<T> | T[] | undefined): ProRequestResult<T> {
  if (!result) return { data: [], success: false }
  if (Array.isArray(result)) return { data: result, success: true, total: result.length }
  return {
    data: Array.isArray(result.data) ? result.data : [],
    success: result.success !== false,
    total: result.total,
    message: result.message,
  }
}

function isRefLike(value: unknown): value is Ref {
  return !!value && typeof value === 'object' && '__v_isRef' in (value as object)
}

export function unrefParams(params: UseProRequestOptions['params']): Record<string, any> | undefined {
  if (!params) return undefined
  return isRefLike(params) ? (params.value as Record<string, any>) : (params as Record<string, any>)
}

/** Safe in and out of a component setup scope. */
function dispose(stop: () => void) {
  if (getCurrentScope()) {
    onScopeDispose(stop)
    return
  }
  const instance = getCurrentInstance()
  if (instance) onBeforeUnmount(stop)
}

export type { ProRequestPageInfo }
