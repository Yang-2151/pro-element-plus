import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { ElCol, ElFormItem } from 'element-plus'
import type { ProColumns, ProSchema, ProSchemaFormItemProps } from '../core/types'
import { isFunction } from '../utils'
import type { Path } from '../utils/path'
import { useLocale } from '../locale'
import { FormScope } from './FormScope'
import { ProFormField } from './ProFormField'
import { registerStructuralField } from './structuralRegistry'
import { buildRules, columnPath, labelForMessage, resolveTitle } from './helpers'
import { toPathArray, toPropString, useProFormContext } from './useFormContext'

/**
 * Several fields sharing one value — `valueType: 'formSet'`. `type: 'array'` stores the children as
 * `[a, b]` (the ProComponents `[start, end]` shape); `type: 'object'` keys them by their own path.
 */
export const ProFormFieldSet = defineComponent({
  name: 'ProFormFieldSet',
  props: {
    /** Path of the merged value. */
    name: { type: [String, Number, Array] as PropType<Path>, required: true },
    /** Label of the single `ElFormItem` wrapping the group. */
    label: { type: String, default: undefined },
    /** Child columns; each becomes a field writing into one slot of the merged value. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** `array` merges into `[v1, v2]`, `object` into `{ key: v }`. */
    type: { type: String as PropType<'array' | 'object'>, default: 'array' },
    /** Rules validated against the merged value. */
    rules: { type: [Array, Object] as PropType<ProSchemaFormItemProps['rules']>, default: undefined },
    /** `ElFormItem` props for the wrapper. */
    formItemProps: { type: [Object, Function] as PropType<ProSchema['formItemProps']>, default: undefined },
    /** `ElCol` props in grid mode. */
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Gap between the children, in pixels. */
    gap: { type: Number, default: 8 },
    /** Nesting depth, maintained by the schema renderer. */
    depth: { type: Number, default: 1 },
  },
  setup(props, { slots }) {
    const t = useLocale()
    const context = useProFormContext()
    const setPath = computed<Array<string | number>>(() => context.value?.resolvePath(props.name) ?? [])

    const formItemProps = computed<Record<string, any>>(() => {
      const source = isFunction(props.formItemProps)
        ? (props.formItemProps as (form: Record<string, any>, config: any) => Record<string, any>)(context.value?.model ?? {}, { type: 'form', record: context.value?.model ?? {} })
        : ((props.formItemProps ?? {}) as Record<string, any>)
      return { ...source, rules: props.rules ?? source.rules }
    })

    const rules = computed(() =>
      buildRules({
        rules: formItemProps.value.rules,
        required: formItemProps.value.required,
        label: labelForMessage({ text: props.label }, props.name),
        isSelectLike: false,
        t: (path, params) => t.value(path, params),
      }),
    )

    function children(): VNodeChild[] {
      const nodes: VNodeChild[] = []
      props.columns?.forEach((column, index) => {
        const childName = columnPath(column)
        const prefix = props.type === 'object' ? [...toPathArray(props.name), String(childName ?? index)] : [...toPathArray(props.name), index]
        nodes.push(h(FormScope, { key: `set-${index}`, prefix }, { default: () => [h(ProFormField, { schema: column })] }))
      })
      const passed = slots.default?.({ values: context.value?.getFieldValue(props.name) })
      if (passed) nodes.push(passed)
      return nodes
    }

    const body = () =>
      h(
        ElFormItem,
        {
          prop: toPropString(setPath.value) || undefined,
          label: resolveTitle(props.label, {}).text,
          rules: rules.value as any,
          class: ['pro-form-field-set', `pro-form-field-set--depth${props.depth}`, formItemProps.value.class],
        },
        {
          default: () => [h('div', { class: 'pro-form-field-set__inner', style: { gap: `${props.gap}px` } }, children())],
        },
      )

    return () => {
      if (context.value?.grid.value) return h(ElCol, { span: 24, ...props.colProps }, { default: () => [body()] })
      return body()
    }
  },
})

registerStructuralField('formSet', ProFormFieldSet)

export type ProFormFieldSetInstance = InstanceType<typeof ProFormFieldSet>
