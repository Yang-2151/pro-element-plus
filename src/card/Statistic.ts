import { computed, defineComponent, h, type CSSProperties, type PropType, type VNodeChild } from 'vue'
import { ElSkeleton, ElStatistic } from 'element-plus'
import { formatDigit } from '../utils/format'
import { resolveNode } from './ProCard'
import type { ProStatistic, ProCardTitle } from './types'

function renderValue(value: unknown): VNodeChild {
  if (value == null || value === '') return null
  if (Array.isArray(value) || typeof value === 'object') return value as VNodeChild
  return String(value)
}

/** Thousands-separated number, or `-` for `undefined`/`null`, the ProComponents statistic default. */
export function formatStatisticValue(value: number | string | undefined, precision?: number, groupSeparator = true): string {
  if (value == null || value === '') return '-'
  const number = Number(value)
  if (Number.isNaN(number)) return String(value)
  return formatDigit(number, { precision, separator: groupSeparator })
}

/**
 * `Statistic` — the atomic number block of `StatisticCard`. Numeric values go through `ElStatistic`
 * so Element Plus keeps the digit animation; anything else (or a `formatter`) renders our own nodes.
 */
export const Statistic = defineComponent({
  name: 'Statistic',
  props: {
    /** Caption above the number. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** The number, or any value a `formatter` can turn into content. */
    value: { type: [Number, String] as PropType<number | string>, default: undefined },
    /** Fixed decimals, forwarded to `ElStatistic`. */
    precision: { type: Number, default: undefined },
    /** Full control over the value node; wins over the built-in formatting. */
    formatter: { type: Function as PropType<NonNullable<ProStatistic['formatter']>>, default: undefined },
    /** Text before the number, e.g. `¥`. */
    prefix: { type: String, default: undefined },
    /** Text after the number, e.g. `%`. */
    suffix: { type: String, default: undefined },
    /** Thousands separator, on by default. */
    groupSeparator: { type: Boolean, default: true },
    /** Skeleton row instead of the number. */
    loading: { type: Boolean, default: false },
    /** Style of the value line. */
    style: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Style of the value text itself. */
    valueStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Class of the value line. */
    className: { type: [String, Object, Array] as PropType<string | Array<string | Record<string, boolean>>>, default: undefined },
  },
  emits: [],
  setup(props, { slots }) {
    /** `ElStatistic` only fits when the value is numeric and the caller asked for fixed decimals —
     * otherwise its `precision = 0` default would silently round the number. */
    const useElementPlus = computed(
      () => !props.formatter && !slots.content && typeof props.value === 'number' && Number.isFinite(props.value) && props.precision != null,
    )

    function renderNumber(): VNodeChild {
      if (props.formatter) return renderValue(props.formatter(props.value))
      if (useElementPlus.value) {
        return h(
          ElStatistic,
          {
            value: props.value as number,
            precision: props.precision,
            groupSeparator: props.groupSeparator ? ',' : '',
            prefix: props.prefix,
            suffix: props.suffix,
            valueStyle: props.valueStyle,
            class: 'pro-statistic__number',
          },
        )
      }
      return h('div', { class: 'pro-statistic__content' }, [
        props.prefix ? h('span', { class: 'pro-statistic__prefix' }, props.prefix) : null,
        h('span', { class: 'pro-statistic__number', style: props.valueStyle }, formatStatisticValue(props.value, props.precision, props.groupSeparator)),
        props.suffix ? h('span', { class: 'pro-statistic__suffix' }, props.suffix) : null,
      ])
    }

    return () => {
      const title = slots.title ? slots.title() : resolveNode(props.title)
      return h('div', { class: ['pro-statistic', props.className], style: props.style }, [
        title ? h('div', { class: 'pro-statistic__title' }, [title]) : null,
        props.loading
          ? h(ElSkeleton, { animated: true, loading: true, rows: 1, count: 1 })
          : h('div', { class: 'pro-statistic__value' }, [slots.content ? slots.content({ value: props.value }) : renderNumber()]),
      ])
    }
  },
})
