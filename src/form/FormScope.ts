import { defineComponent, h, type PropType } from 'vue'
import type { Path } from '../utils/path'
import { createFormScope, provideProFormContext, toPathArray, useProFormContext } from './useFormContext'

/**
 * Narrows the form context for its subtree: every field inside writes to
 * `<parent prefix>.<prefix>`, which is how `ProFormList` rows, `object` groups and `formSet` items
 * keep their own injection scope without leaving the shared model.
 */
export const FormScope = defineComponent({
  name: 'ProFormScope',
  props: {
    /** Path segment(s) this scope contributes, relative to the enclosing scope. */
    prefix: { type: [String, Number, Array] as PropType<Path>, default: () => [] },
  },
  setup(props, { slots }) {
    const parent = useProFormContext()
    if (parent.value) provideProFormContext(createFormScope(parent.value, () => toPathArray(props.prefix)))
    return () => h('div', { class: 'pro-form-scope' }, [slots.default?.({ prefix: toPathArray(props.prefix) })])
  },
})

export type FormScopeInstance = InstanceType<typeof FormScope>
