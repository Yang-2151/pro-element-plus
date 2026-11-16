import { defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { ElCol, ElRow } from 'element-plus'
import type { ProColumns } from '../core/types'
import type { Path } from '../utils/path'
import { FormScope } from './FormScope'
import { renderSchemaColumns } from './schema'
import { registerStructuralField } from './structuralRegistry'
import { useProFormContext } from './useFormContext'

/**
 * Fields under one heading — `valueType: 'group'`. With `type: 'object'` the same columns nest
 * under `name`, which is how a group becomes an object in the model.
 */
export const ProFormGroup = defineComponent({
  name: 'ProFormGroup',
  props: {
    /** Heading text; a group without one renders only its fields. */
    title: { type: String, default: undefined },
    /** Group path, required for `type: 'object'`. */
    name: { type: [String, Number, Array] as PropType<Path>, default: undefined },
    /** Columns rendered inside the group. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** `group` keeps the flat paths, `object` nests every child under `name`. */
    type: { type: String as PropType<'group' | 'object'>, default: 'group' },
    /** `ElCol` props for the group wrapper in grid mode. */
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Props for the inner grid row, grid mode only. */
    rowProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Nesting depth, maintained by the schema renderer. */
    depth: { type: Number, default: 1 },
  },
  setup(props, { slots }) {
    const context = useProFormContext()
    const content = (): VNodeChild[] => {
      const fields = renderSchemaColumns(props.columns, { type: 'form', model: () => context.value?.model ?? {} })
      const children = slots.default?.() ?? []
      const nodes = [...children, ...fields]
      if (!context.value?.grid.value) return nodes
      return [h(ElRow, { class: 'pro-form-group__row', ...context.value?.rowProps.value, ...props.rowProps }, { default: () => nodes })]
    }

    const body = () =>
      h('div', { class: ['pro-form-group', `pro-form-group--depth${props.depth}`] }, [
        props.title ? h('div', { class: 'pro-form-group__title' }, props.title) : null,
        props.type === 'object' && props.name != null ? h(FormScope, { prefix: props.name }, { default: content }) : content(),
      ])

    return () => {
      if (context.value?.grid.value) return h(ElCol, { span: 24, ...props.colProps }, { default: () => [body()] })
      return body()
    }
  },
})

registerStructuralField('group', ProFormGroup)

export type ProFormGroupInstance = InstanceType<typeof ProFormGroup>
