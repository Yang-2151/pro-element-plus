import { computed, defineComponent, h, onBeforeUnmount, watch, type PropType, type VNodeChild } from 'vue'
import { ElCol, ElFormItem } from 'element-plus'
import type { ProSchema, ProSchemaFormItemProps, ProValueType } from '../core/types'
import { isFunction } from '../utils'
import type { Path } from '../utils/path'
import { useLocale } from '../locale'
import { buildRules, labelForMessage, resolveTitle } from './helpers'
import { toPropString, useProFormContext } from './useFormContext'
import type { ProFormFieldRegistryEntry } from './types'

/**
 * Escape hatch: an `ElFormItem` wired into the surrounding form (path, rules, payload) whose body is
 * whatever you put in the default slot. The slot receives `value` / `onChange`, so a custom control
 * participates in `getFieldsValue`, validation and `dateFormatter` like any generated field.
 */
export const ProFormItem = defineComponent({
  name: 'ProFormItem',
  props: {
    /** Path written by the slot content. */
    name: { type: [String, Number, Array] as PropType<Path>, default: undefined },
    /** Label of the item. */
    label: { type: String, default: undefined },
    /** `valueType` used for payload transforms; omit to pass the raw slot value through. */
    valueType: { type: [String, Array] as PropType<ProValueType>, default: undefined },
    /** Validation rules. */
    rules: { type: [Array, Object] as PropType<ProSchemaFormItemProps['rules']>, default: undefined },
    /** Extra `ElFormItem` props, function form receives the model. */
    formItemProps: { type: [Object, Function] as PropType<ProSchema['formItemProps']>, default: undefined },
    /** `ElCol` props in grid mode. */
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Keep the value out of the payloads while still rendering it. */
    ignore: { type: Boolean, default: false },
    /** Seed the model when the path is still empty. */
    initialValue: { type: null as unknown as PropType<any>, default: undefined },
  },
  emits: ['change'],
  setup(props, { slots, emit, attrs }) {
    const t = useLocale()
    const context = useProFormContext()
    const path = computed(() => context.value?.resolvePath(props.name) ?? [])
    const propString = computed(() => toPropString(path.value))

    const formItemProps = computed<Record<string, any>>(() => {
      const source = isFunction(props.formItemProps)
        ? (props.formItemProps as (form: Record<string, any>, config: any) => Record<string, any>)(context.value?.model ?? {}, { type: 'form', record: context.value?.model ?? {} })
        : ((props.formItemProps ?? {}) as Record<string, any>)
      return source
    })

    const rules = computed(() =>
      buildRules({
        rules: props.rules ?? formItemProps.value.rules,
        required: formItemProps.value.required,
        label: labelForMessage({ text: props.label }, props.name),
        isSelectLike: false,
        t: (path2, params) => t.value(path2, params),
      }),
    )

    function onChange(next: any) {
      if (props.name == null) return
      context.value?.setFieldValue(props.name, next)
      context.value?.onValuesChange(props.name, next, { [propString.value]: next })
      emit('change', next)
    }

    const entry: ProFormFieldRegistryEntry | undefined =
      props.name == null
        ? undefined
        : {
            path,
            valueType: computed(() => String(props.valueType ?? 'text')),
            schema: computed<ProSchema | undefined>(() => undefined),
            ignore: computed(() => props.ignore),
          }
    let unregister: (() => void) | undefined
    watch(
      () => context.value,
      (target) => {
        unregister?.()
        if (entry && target) unregister = target.registerField(entry)
      },
      { immediate: true },
    )
    onBeforeUnmount(() => unregister?.())

    watch(
      () => props.initialValue,
      (value) => {
        if (props.name == null || value === undefined) return
        context.value?.ensureInitialValue(props.name, value)
      },
      { immediate: true, flush: 'sync' },
    )

    return () => {
      const item = h(
        ElFormItem,
        {
          ...(attrs as Record<string, any>),
          ...formItemProps.value,
          prop: propString.value || undefined,
          label: resolveTitle(props.label, {}).text,
          rules: rules.value as any,
          class: ['pro-form-item', (attrs as Record<string, any>).class, formItemProps.value.class].filter(Boolean).join(' '),
        },
        {
          ...slots,
          default: () =>
            [
              slots.default?.({
                value: props.name == null ? undefined : context.value?.getFieldValue(props.name),
                onChange,
                form: context.value?.model,
                formInstance: context.value?.getForm(),
              }) ?? null,
            ] as VNodeChild[],
        },
      )
      if (context.value?.grid.value) return h(ElCol, { ...context.value.colProps.value, ...props.colProps }, { default: () => [item] })
      return item
    }
  },
})

export type ProFormItemInstance = InstanceType<typeof ProFormItem>
