import { computed, defineComponent, h, ref, type PropType } from 'vue'
import { toArray } from '../utils'
import { ProCardBase } from './ProCard'
import { createProCardSelectContext, useProCardGroup } from './context'
import type { ProCardAction, ProCardColSpan, ProCardExtra, ProCardSplit, ProCardTitle } from './types'

/**
 * `ProCard.Group` — a set of child cards that behave as radio/checkbox options. Children declare a
 * `value` to key the selection; without one their registration index is used, which is what
 * `options`-less templates rely on.
 */
export const ProCardGroup = defineComponent({
  name: 'ProCardGroup',
  props: {
    /** Group heading rendered by the wrapper card. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Secondary heading of the wrapper card. */
    subTitle: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Right-aligned node of the wrapper card header. */
    extra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Footer actions of the wrapper card. */
    actions: { type: Array as PropType<ProCardAction[]>, default: undefined },
    /** Wrapper card width on its own parent grid; `0` hides the group. */
    colSpan: { type: [Number, Object] as PropType<ProCardColSpan>, default: undefined },
    /** Wrapper card presentation; ProComponents uses `'inner'` for groups. */
    type: { type: String as PropType<'default' | 'inner'>, default: 'inner' },
    /** Draw an outer border around the wrapper card. */
    bordered: { type: Boolean, default: false },
    /** Axis the option cards flow on. */
    direction: { type: String as PropType<'row' | 'column' | 'inherit'>, default: 'row' },
    /** Wrap option cards onto new grid rows. */
    wrap: { type: Boolean, default: true },
    /** `[horizontal, vertical]` gap between option cards. */
    gutter: { type: [Number, Array] as PropType<number | [number, number]>, default: 12 },
    /** Draw dividers between option cards. */
    split: { type: [Boolean, String] as PropType<ProCardSplit>, default: false },
    /** Make the children selectable options. */
    selectable: { type: Boolean, default: true },
    /** Allow more than one selected card; the bound value is then an array. */
    multiple: { type: Boolean, default: false },
    /** Controlled selection, pairs with `v-model` / `v-model:value`; array when `multiple`. */
    value: { type: [Array, String, Number] as PropType<string | number | Array<string | number>>, default: undefined },
    /** Alias of `value` for plain `v-model`. */
    modelValue: { type: [Array, String, Number] as PropType<string | number | Array<string | number>>, default: undefined },
    /** Initial selection when neither `value` nor `modelValue` is bound. */
    defaultValue: { type: [Array, String, Number] as PropType<string | number | Array<string | number> | undefined>, default: undefined },
    /** Selection callback, also reachable as `@change`. */
    onChange: { type: Function as PropType<(value: any) => void>, default: undefined },
  },
  emits: ['update:value', 'update:modelValue', 'change'],
  setup(props, { slots, emit }) {
    const inner = ref<any>(props.multiple ? toArray(props.defaultValue) : (props.defaultValue ?? undefined))
    /** Current selection, controlled by `v-model` when bound. */
    const current = computed(() => {
      const raw = props.value ?? props.modelValue ?? inner.value
      return props.multiple ? toArray(raw) : raw
    })
    const multiple = computed(() => props.multiple)

    /** Key of a child: its own `value`, else the position it registered at. */
    function keyOf(id: string, value: unknown) {
      return value ?? group.children.value.indexOf(id) ?? 0
    }

    const group = createProCardSelectContext({
      selectable: computed(() => props.selectable),
      multiple,
      isChecked: (id, value) => {
        const key = keyOf(id, value)
        if (props.multiple) return toArray(current.value).some((item) => String(item) === String(key))
        return String(current.value) === String(key) && current.value != null
      },
      toggle: (id, value) => {
        const key = keyOf(id, value)
        let next: any
        if (props.multiple) {
          const list = toArray(current.value).slice()
          const index = list.findIndex((item) => String(item) === String(key))
          if (index >= 0) list.splice(index, 1)
          else list.push(key)
          next = list
        } else {
          next = String(current.value) === String(key) ? undefined : key
        }
        if (props.value === undefined && props.modelValue === undefined) inner.value = next
        emit('update:value', next)
        emit('update:modelValue', next)
        emit('change', next)
      },
    })

    return () =>
      h(
        ProCardBase,
        {
          type: props.type,
          title: props.title,
          subTitle: props.subTitle,
          extra: props.extra,
          actions: props.actions,
          colSpan: props.colSpan,
          bordered: props.bordered,
          direction: props.direction,
          wrap: props.wrap,
          gutter: props.gutter,
          split: props.split,
          class: 'pro-card-group',
        },
        slots,
      )
  },
})

/**
 * `ProCard.Divider` — a hairline between sibling cards. Vertical dividers eat one grid track, so
 * keep the surrounding `colSpan` values summing to 23 when you use one.
 */
export const ProCardDivider = defineComponent({
  name: 'ProCardDivider',
  props: {
    /** Orientation of the hairline. */
    type: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
    /** Inline style of the divider. */
    style: { type: Object as PropType<Record<string, string | number>>, default: undefined },
    /** Extra class names. */
    class: { type: [String, Object, Array] as PropType<string | Array<string | Record<string, boolean>>>, default: undefined },
  },
  setup(props) {
    /** A divider is a grid item of the surrounding card group, so it has to claim tracks itself. */
    const group = useProCardGroup()
    const placement = computed(() => {
      if (!group) return {}
      if (group.direction.value === 'column' || props.type === 'horizontal') return { gridColumn: '1 / -1' }
      return { gridColumn: 'span 1' }
    })
    return () =>
      h('div', {
        class: ['pro-card-divider', `pro-card-divider--${props.type}`, props.class],
        style: { ...placement.value, ...props.style },
        role: 'separator',
        'aria-orientation': props.type,
      })
  },
})
