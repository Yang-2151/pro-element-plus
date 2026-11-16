import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { bems, classNames } from '../utils'
import { ProCardBase, resolveNode } from './ProCard'
import { Statistic } from './Statistic'
import type { ProCardAction, ProCardColSpan, ProCardExtra, ProCardTitle, ProStatistic } from './types'

const css = bems('pro-statistic-card')

export type StatisticChartPlacement = 'left' | 'right' | 'top' | 'bottom'

/**
 * `StatisticCard` — a ProCard whose body is a headline number plus an optional chart. Child
 * `StatisticCard`s line up as a group; `columns` splits them into that many equal tracks of the
 * parent's 24-column grid.
 */
export const StatisticCard = defineComponent({
  name: 'StatisticCard',
  props: {
    /** `{ title, value, precision, formatter, prefix, suffix, groupSeparator, loading }` block rendered above the body. */
    statistic: { type: Object as PropType<ProStatistic>, default: undefined },
    /** Chart node; the `chart` slot is the Vue-native alternative. */
    chart: { type: [Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Where the chart sits relative to the number. */
    chartPlacement: { type: String as PropType<StatisticChartPlacement>, default: 'right' },
    /** Footer node pinned under the body. */
    footer: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Skeleton over the whole card. */
    loading: { type: Boolean, default: false },
    /** Footer action bar, forwarded to the underlying card. */
    actions: { type: Array as PropType<ProCardAction[]>, default: undefined },
    /** Outer border, on by default like ProComponents. */
    bordered: { type: Boolean, default: true },
    /** Density preset. */
    size: { type: String as PropType<'small' | 'default'>, default: 'default' },
    /** Split direct child statistic cards into this many equal columns. */
    columns: { type: Number, default: undefined },
    /** Card heading. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Secondary heading. */
    subTitle: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Tooltip after the title. */
    tooltip: { type: [String, Object] as PropType<string | Record<string, any>>, default: undefined },
    /** Header right-side node. */
    extra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Width on the parent grid; `0` hides the card. */
    colSpan: { type: [Number, Object] as PropType<ProCardColSpan>, default: undefined },
    /** Lift the shadow on hover. */
    hoverable: { type: Boolean, default: false },
    /** Transparent presentation. */
    ghost: { type: Boolean, default: false },
    /** `'inner'` for a nested, lighter card. */
    type: { type: String as PropType<'default' | 'inner'>, default: 'default' },
    /** Selectable card state, pairs with `v-model:checked`. */
    checked: { type: Boolean, default: undefined },
    /** Selection callback. */
    onCheckedChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
  },
  emits: ['update:checked', 'checked-change'],
  inheritAttrs: false,
  setup(props, { slots, emit, attrs }) {
    const hasChart = computed(() => !!(slots.chart || props.chart))
    /** Chart-first placements keep the DOM order equal to the visual order. */
    const chartFirst = computed(() => props.chartPlacement === 'left' || props.chartPlacement === 'top')

    const statisticNode = computed<VNodeChild>(() => {
      const config = props.statistic
      if (!config) return null
      return h(Statistic, {
        title: config.title,
        value: config.value,
        precision: config.precision,
        formatter: config.formatter,
        prefix: config.prefix,
        suffix: config.suffix,
        groupSeparator: config.groupSeparator ?? true,
        loading: config.loading ?? props.loading,
        style: config.style,
        class: config.className,
      })
    })

    function renderMain(): VNodeChild {
      const children = slots.default?.()
      if (!statisticNode.value && !children?.length && !slots.content) return null
      return h('div', { class: css.e('main') }, [
        slots.content ? slots.content() : statisticNode.value,
        children?.length ? h('div', { class: css.e('extra-content') }, [children]) : null,
      ])
    }

    function renderChart(): VNodeChild {
      if (!hasChart.value) return null
      return h('div', { class: css.e('chart') }, [slots.chart ? slots.chart() : resolveNode(props.chart)])
    }

    function renderBody(): VNodeChild {
      const main = renderMain()
      const chart = renderChart()
      const footer = slots.footer ? slots.footer() : resolveNode(props.footer)
      const axis: VNodeChild[] = []
      if (hasChart.value) {
        axis.push(chartFirst.value ? [chart, main] : [main, chart])
      } else if (main) {
        axis.push(main)
      }
      return h(
        'div',
        {
          class: classNames(css.e('wrapper'), hasChart.value && `${css.e('wrapper')}--chart-${props.chartPlacement}`),
        },
        [...axis, footer ? h('div', { class: css.e('footer') }, [footer]) : null],
      )
    }

    return () =>
      h(
        ProCardBase,
        {
          ...attrs,
          class: classNames('pro-statistic-card', props.bordered && 'is-bordered', props.loading && 'is-loading'),
          type: props.type,
          bordered: props.bordered,
          size: props.size,
          title: props.title,
          subTitle: props.subTitle,
          tooltip: props.tooltip as never,
          extra: props.extra,
          actions: props.actions,
          colSpan: props.colSpan,
          hoverable: props.hoverable,
          ghost: props.ghost,
          loading: props.loading ? 'Skeleton' : false,
          checked: props.checked,
          onCheckedChange: (value: boolean) => emit('checked-change', value),
          'onUpdate:checked': (value: boolean) => emit('update:checked', value),
          defaultSpan: props.columns ? Math.floor(24 / Math.max(1, props.columns)) : undefined,
        },
        { default: () => [renderBody()], cover: slots.cover, header: slots.header, tabsExtra: slots.tabsExtra },
      )
  },
})

/**
 * `StatisticCard.Group` — the `columns` layout helper on its own: an inner card that splits its child
 * statistic cards into `columns` equal tracks and draws ProCard dividers between them.
 */
export const StatisticCardGroup = defineComponent({
  name: 'StatisticCardGroup',
  props: {
    /** Number of equal tracks the children are split into. */
    columns: { type: Number, default: 2 },
    /** Group heading. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Header right-side node. */
    extra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Gap between children. */
    gutter: { type: [Number, Array] as PropType<number | [number, number]>, default: 0 },
    /** Draw dividers between the children. */
    split: { type: [Boolean, String] as PropType<boolean | 'vertical' | 'horizontal'>, default: 'vertical' },
    /** Outer border. */
    bordered: { type: Boolean, default: false },
    /** Width on the parent grid. */
    colSpan: { type: [Number, Object] as PropType<ProCardColSpan>, default: undefined },
    /** Wrap children onto new rows. */
    wrap: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    return () =>
      h(ProCardBase, {
        class: classNames('pro-statistic-card-group', props.split && 'is-split'),
        type: 'inner',
        title: props.title,
        extra: props.extra,
        gutter: props.gutter,
        split: props.split,
        bordered: props.bordered,
        wrap: props.wrap,
        direction: 'row',
        colSpan: props.colSpan,
        defaultSpan: Math.floor(24 / Math.max(1, props.columns)),
      }, slots)
  },
})
