import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import type { ProColumns, ProFormInstance } from '../core/types'
import { getValue, type Path } from '../utils/path'
import { useLocale } from '../locale'
import { renderSchemaColumns } from './schema'
import { registerStructuralField } from './structuralRegistry'
import { useProFormContext } from './useFormContext'

/** The value bag handed to the default slot: `{ depName: value }`. */
export type ProFormDependencyValues = Record<string, any>

/**
 * Re-renders its content when one of `dependencies` changes. The slot receives the dependency
 * values plus the live form instance, which is the escape hatch for conditional fields.
 */
export const ProFormDependency = defineComponent({
  name: 'ProFormDependency',
  props: {
    /** Paths watched by this field, e.g. `['type', 'a.b']`. */
    dependencies: { type: Array as PropType<Array<string | number | Array<string | number>>>, default: () => [] },
    /** Schema rendered inside the dependency — what `valueType: 'dependency'` passes. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** Render function alternative to the default slot. */
    render: { type: Function as PropType<(values: ProFormDependencyValues, form: ProFormInstance | undefined) => VNodeChild>, default: undefined },
    /** Hold `columns` back until every dependency has a value. */
    waitAll: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const t = useLocale()
    const context = useProFormContext()

    const values = computed<ProFormDependencyValues>(() => {
      const out: ProFormDependencyValues = {}
      const model = context.value?.model ?? {}
      for (const dependency of props.dependencies) {
        const path = context.value?.resolvePath(dependency as Path) ?? []
        const value = getValue(model, path)
        const leaf = path.length > 0 ? String(path[path.length - 1]) : String(dependency)
        out[leaf] = value
        out[path.join('.')] = value
      }
      return out
    })

    const satisfied = computed(() =>
      props.dependencies.every((dependency) => {
        const path = context.value?.resolvePath(dependency as Path) ?? []
        const value = getValue(context.value?.model ?? {}, path)
        return value != null && value !== ''
      }),
    )

    return () => {
      const form = context.value?.getForm()
      const slotContent = slots.default?.({ values: values.value, form, satisfied: satisfied.value })
      const renderContent = props.render ? props.render(values.value, form) : undefined
      let content: VNodeChild = slotContent ?? renderContent ?? null
      if (props.columns?.length) {
        content =
          props.waitAll && !satisfied.value
            ? h('div', { class: 'pro-form-dependency__empty' }, t.value('form.dependenciesEmpty'))
            : renderSchemaColumns(props.columns, { type: 'form', model: () => context.value?.model ?? {} })
      }
      return h('div', { class: 'pro-form-dependency' }, [content])
    }
  },
})

registerStructuralField('dependency', ProFormDependency)

export type ProFormDependencyInstance = InstanceType<typeof ProFormDependency>
