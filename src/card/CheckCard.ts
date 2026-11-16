import { computed, defineComponent, h, onBeforeUnmount, ref, type CSSProperties, type PropType, type VNodeChild } from 'vue'
import { ElSkeleton } from 'element-plus'
import { bems, classNames, nanoid, toArray } from '../utils'
import { createCheckCardGroupContext, useCheckCardGroup } from './context'
import { resolveNode } from './ProCard'
import type { ProCardExtra, ProCardTitle, ProCheckCardOption } from './types'

const css = bems('pro-check-card')

function renderMaybe(value: unknown): VNodeChild {
  if (value == null) return null
  if (typeof value === 'object' || Array.isArray(value)) return value as VNodeChild
  return String(value)
}

/**
 * `CheckCard` — a selectable card. Standalone it keeps its own `checked` flag; inside a
 * `CheckCardGroup` the group owns the value and the card only reports clicks.
 */
export const CheckCard = defineComponent({
  name: 'CheckCard',
  props: {
    /** Value reported to the group; falls back to the card's position in the group. */
    value: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** Controlled selection, works with `v-model:checked`. */
    checked: { type: Boolean, default: undefined },
    /** Alias of `checked` for plain `v-model`. */
    modelValue: { type: Boolean, default: undefined },
    /** Selection cannot change. */
    disabled: { type: Boolean, default: false },
    /** Skeleton instead of the body. */
    loading: { type: Boolean, default: false },
    /** Outer border, on by default. */
    bordered: { type: Boolean, default: true },
    /** Cover image url or node, rendered above the header. */
    cover: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Replaces the generated avatar/title header. */
    header: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Avatar url or node at the left of the header. */
    avatar: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Card heading. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Secondary line under the title. */
    description: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Node pinned to the right of the header. */
    extra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Body content, an alternative to the default slot. */
    content: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Border and corner-tick colour while selected. */
    checkedColor: { type: String, default: undefined },
    /** Click callback, also reachable as `@click`. */
    onClick: { type: Function as PropType<(e: MouseEvent) => void>, default: undefined },
    /** Selection callback, also reachable as `@change`. */
    onChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
    /** `'card'` draws a box, `'pure'` only colours the border. */
    type: { type: String as PropType<'card' | 'pure'>, default: undefined },
    /** Density preset. */
    size: { type: String as PropType<'small' | 'default' | 'large'>, default: undefined },
    /** Tracks this card takes on the group's 24-column grid. */
    colSpan: { type: Number, default: undefined },
  },
  emits: ['update:checked', 'update:modelValue', 'change', 'click'],
  setup(props, { slots, emit }) {
    const id = nanoid()
    const group = useCheckCardGroup()
    if (group) {
      group.register(id)
      onBeforeUnmount(() => group.unregister(id))
    }
    const inner = ref(props.checked ?? props.modelValue ?? false)

    /** Selected when the group says so, else from the bound / internal flag. */
    const isChecked = computed(() => (group ? group.isChecked(id, props.value) : (props.checked ?? props.modelValue ?? inner.value)))
    const effectiveType = computed(() => props.type ?? group?.type.value ?? 'card')
    const effectiveSize = computed(() => props.size ?? group?.size.value ?? 'default')
    const effectiveBordered = computed(() => props.bordered && (group ? group.bordered.value : true))
    const isDisabled = computed(() => props.disabled || group?.disabled.value === true)

    function toggle(e: MouseEvent) {
      if (isDisabled.value) return
      /** `emit('click')` reaches the declared `onClick` prop as well, so it is not called twice. */
      emit('click', e)
      if (group) {
        group.toggle(id, props.value)
        return
      }
      const next = !isChecked.value
      if (props.checked === undefined && props.modelValue === undefined) inner.value = next
      emit('update:checked', next)
      emit('update:modelValue', next)
      emit('change', next)
    }

    const rootStyle = computed<CSSProperties>(() => {
      const style: Record<string, string | number> = {}
      if (props.checkedColor) style['--pro-check-card-checked-color'] = props.checkedColor
      const span = props.colSpan ?? group?.colSpan.value
      if (span != null) style.gridColumn = `span ${Math.max(0, Math.min(24, Math.round(span)))}`
      return style as CSSProperties
    })

    function renderCover(): VNodeChild {
      const node = slots.cover ? slots.cover() : resolveNode(props.cover)
      if (!node) return null
      return h('div', { class: css.e('cover') }, [typeof props.cover === 'string' ? h('img', { src: props.cover, alt: '' }) : node])
    }

    function renderAvatar(): VNodeChild {
      const node = slots.avatar ? slots.avatar() : resolveNode(props.avatar)
      if (!node) return null
      return h('div', { class: css.e('avatar') }, [typeof props.avatar === 'string' ? h('img', { src: props.avatar, alt: '' }) : node])
    }

    function renderHeader(): VNodeChild {
      const custom = slots.header ? slots.header() : resolveNode(props.header)
      if (custom) return h('div', { class: css.e('header') }, [custom])
      const title = slots.title ? slots.title() : renderMaybe(props.title)
      const description = slots.description ? slots.description() : renderMaybe(props.description)
      const extra = slots.extra ? slots.extra() : renderMaybe(props.extra)
      if (!title && !description && !extra && !props.avatar) return null
      return h('div', { class: css.e('header') }, [
        renderAvatar(),
        h('div', { class: css.e('detail') }, [
          title ? h('div', { class: css.e('title') }, [title]) : null,
          description ? h('div', { class: css.e('description') }, [description]) : null,
        ]),
        extra ? h('div', { class: css.e('extra') }, [extra]) : null,
      ])
    }

    function renderBody(): VNodeChild {
      if (props.loading) return h(ElSkeleton, { animated: true, loading: true, rows: 2, count: 1 })
      const content = slots.content ? slots.content() : renderMaybe(props.content)
      const children = slots.default?.()
      if (!content && !children?.length) return null
      return h('div', { class: css.e('body') }, [content, children])
    }

    return () =>
      h(
        'div',
        {
          class: classNames(
            css.b(),
            css.m(effectiveType.value),
            css.m(effectiveSize.value),
            effectiveBordered.value && css.is('bordered'),
            isChecked.value && css.is('checked'),
            isDisabled.value && css.is('disabled'),
            props.loading && css.is('loading'),
          ),
          style: rootStyle.value,
          role: 'checkbox',
          'aria-checked': String(isChecked.value),
          'aria-disabled': String(isDisabled.value),
          tabindex: isDisabled.value ? -1 : 0,
          onClick: toggle,
          onKeydown: (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            toggle(e as unknown as MouseEvent)
          },
        },
        [renderCover(), renderHeader(), renderBody(), slots.footer ? h('div', { class: css.e('footer') }, [slots.footer()]) : null, isChecked.value ? h('span', { class: css.e('tick') }) : null],
      )
  },
})

/**
 * `CheckCardGroup` — owns the selection of its children. `multiple` turns the value into an array,
 * `onlyOne` pins it to exactly one entry that can never be cleared, and `options` renders the cards
 * from data instead of hand-writing them.
 */
export const CheckCardGroup = defineComponent({
  name: 'CheckCardGroup',
  props: {
    /** Several cards may be selected; the value becomes an array. */
    multiple: { type: Boolean, default: false },
    /** Exactly one card stays selected — clicking it again does not clear the value. */
    onlyOne: { type: Boolean, default: false },
    /** Controlled selection, pairs with `v-model` / `v-model:value`. */
    value: { type: [Array, String, Number] as PropType<string | number | Array<string | number>>, default: undefined },
    /** Alias of `value` for plain `v-model`. */
    modelValue: { type: [Array, String, Number] as PropType<string | number | Array<string | number>>, default: undefined },
    /** Initial selection while uncontrolled. */
    defaultValue: { type: [Array, String, Number] as PropType<string | number | Array<string | number> | undefined>, default: undefined },
    /** Render the cards from data instead of using the default slot. */
    options: { type: Array as PropType<ProCheckCardOption[]>, default: undefined },
    /** `'card'` draws boxes, `'pure'` only colours borders. */
    type: { type: String as PropType<'card' | 'pure'>, default: 'card' },
    /** Density handed to every child card. */
    size: { type: String as PropType<'small' | 'default' | 'large'>, default: 'default' },
    /** Border handed to every child card. */
    bordered: { type: Boolean, default: true },
    /** Every child card is inert. */
    disabled: { type: Boolean, default: false },
    /** Tracks each child card takes on the group grid. */
    colSpan: { type: Number, default: undefined },
    /** Gap between cards, in px. */
    gap: { type: [Number, String, Array] as PropType<number | string | Array<number | string> | undefined>, default: 12 },
    /** Selection callback, also reachable as `@change`. */
    onChange: { type: Function as PropType<(value: any) => void>, default: undefined },
  },
  emits: ['update:value', 'update:modelValue', 'change'],
  setup(props, { slots, emit }) {
    const inner = ref<any>(props.multiple ? toArray(props.defaultValue) : (props.defaultValue ?? undefined))
    /** Array value in true multi-select; a single key for radio and `onlyOne` modes. */
    const current = computed(() => {
      const raw = props.value ?? props.modelValue ?? inner.value
      return props.multiple && !props.onlyOne ? toArray(raw) : raw
    })
    const isMultiple = computed(() => props.multiple && !props.onlyOne)

    function sameKey(a: unknown, b: unknown) {
      return String(a) === String(b)
    }

    /** Key of a child: its own `value`, else the position it registered at. */
    function keyOf(id: string, value: unknown) {
      if (value != null) return value
      const index = group.children.value.indexOf(id)
      return index < 0 ? undefined : index
    }

    const group = createCheckCardGroupContext({
      multiple: isMultiple,
      onlyOne: computed(() => props.onlyOne),
      type: computed(() => props.type),
      size: computed(() => props.size),
      bordered: computed(() => props.bordered),
      disabled: computed(() => props.disabled),
      colSpan: computed(() => props.colSpan),
      isChecked: (id, value) => {
        const key = keyOf(id, value)
        if (key === undefined) return false
        if (isMultiple.value) return toArray(current.value).some((item) => sameKey(item, key))
        return current.value != null && sameKey(current.value, key)
      },
      toggle: (id, value) => {
        const key = keyOf(id, value)
        if (key === undefined) return
        const selected = isMultiple.value ? toArray(current.value).some((item) => sameKey(item, key)) : sameKey(current.value, key)
        let next: any
        if (props.onlyOne) {
          if (selected) return
          next = props.multiple ? [key] : key
        } else if (isMultiple.value) {
          const list = toArray(current.value).slice()
          const index = list.findIndex((item) => sameKey(item, key))
          if (index >= 0) list.splice(index, 1)
          else list.push(key)
          next = list
        } else {
          next = selected ? undefined : key
        }
        if (props.value === undefined && props.modelValue === undefined) inner.value = next
        emit('update:value', next)
        emit('update:modelValue', next)
        emit('change', next)
      },
    })

    function renderOptions(): VNodeChild {
      return (props.options ?? []).map((option) =>
        h(CheckCard, {
          key: String(option.value),
          value: option.value,
          title: option.title,
          description: option.description,
          avatar: option.avatar,
          cover: option.cover,
          extra: option.extra,
          content: option.content,
          disabled: option.disabled,
          loading: option.loading,
          colSpan: props.colSpan,
        }),
      )
    }

    const gapStyle = computed<CSSProperties>(() => {
      const gap = props.gap
      if (Array.isArray(gap)) return { columnGap: `${gap[0]}px`, rowGap: `${gap[1] ?? gap[0]}px` }
      if (typeof gap === 'number') return { columnGap: `${gap}px`, rowGap: `${gap}px` }
      return { gap: String(gap) }
    })

    return () =>
      h('div', {
        class: classNames('pro-check-card-group', `pro-check-card-group--${props.type}`, props.disabled && 'is-disabled'),
        style: { display: 'grid', gridTemplateColumns: 'repeat(24, minmax(0, 1fr))', ...gapStyle.value },
        role: 'group',
      }, [props.options?.length ? renderOptions() : slots.default?.()])
  },
})
