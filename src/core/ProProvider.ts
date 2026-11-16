import { computed, defineComponent, ref, type PropType, type Ref, unref } from 'vue'
import { useProProvider } from './provider'
import type { ProProviderConfig } from './types'

/**
 * App- or page-scoped overrides: custom valueTypes, locale, theme tokens, persistence settings.
 * The equivalent of `<ProConfigProvider>` in Ant Design ProComponents.
 *
 * ```vue
 * <ProProvider :value="{ locale: enUS, valueTypeMap: { rate: myRateImpl } }">
 *   <ProTable :columns="columns" :request="request" />
 * </ProProvider>
 * ```
 */
export const ProProvider = defineComponent({
  name: 'ProProvider',
  props: {
    value: { type: Object as PropType<ProProviderConfig>, default: () => ({}) },
  },
  setup(props, { slots }) {
    const config: Ref<ProProviderConfig> = computed(() => props.value)
    useProProvider(config)
    return () => slots.default?.()
  },
})

/** Imperative equivalent of `ProProvider`, for apps that configure once at bootstrap. */
export function configProElement(options: ProProviderConfig): Ref<ProProviderConfig> {
  const holder = ref(unref(options))
  useProProvider(holder)
  return holder
}
