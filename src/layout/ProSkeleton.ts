import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { ElCol, ElIcon, ElRow, ElSkeleton, ElSkeletonItem } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { classNames } from '../utils'
import type { ProSkeletonSize, ProSkeletonType } from './types'

/**
 * Skeletons that describe a *surface*, not a paragraph: ProTable's loading state is a filter row
 * plus a grid, ProDescriptions' is label/value pairs. `ElSkeleton` supplies the shimmering tiles,
 * the grids below supply the shape, which is what makes ProComponents' `ProSkeleton` recognisable.
 */

const item = (variant: 'text' | 'p' | 'h3' | 'rect' | 'circle' | 'image', cls?: string) =>
  h(ElSkeletonItem, { class: classNames('pro-skeleton__item', cls), variant })

function grid(columns: number, rows: number, cell: (index: number) => VNodeChild) {
  return h(
    'div',
    { class: 'pro-skeleton__grid', style: { gridTemplateColumns: `repeat(${Math.max(1, columns)}, minmax(0, 1fr))` } },
    Array.from({ length: Math.max(0, columns) * Math.max(0, rows) }, (_, index) =>
      h('div', { class: 'pro-skeleton__cell', key: index }, [cell(index)]),
    ),
  )
}

export const ProSkeleton = defineComponent({
  name: 'ProSkeleton',
  props: {
    /** `false` renders the default slot (or nothing), which is how `PageContainer` swaps it out. */
    loading: { type: Boolean, default: true },
    /** Shimmer. */
    active: { type: Boolean, default: true },
    type: { type: String as PropType<ProSkeletonType>, default: 'TABLE' },
    /** Breakpoint of the grid — same vocabulary as ProTable's `size`. */
    size: { type: String as PropType<ProSkeletonSize>, default: 'default' },
    /** Body rows / list items. */
    rows: { type: Number, default: 4 },
    /** Columns of the table and card grids. */
    columns: { type: Number, default: 4 },
  },
  setup(props, { slots }) {
    /** Filter row + toolbar + table body, the shape of a ProTable mid-request. */
    const renderTable = () => {
      const filterCount = Math.max(2, Math.min(4, props.columns))
      return [
        h('div', { class: 'pro-skeleton__query' }, [
          h(ElRow, { gutter: 16 }, {
            default: () =>
              Array.from({ length: filterCount }, (_, index) =>
                h(ElCol, { key: index, xs: 24, sm: 12, md: 8, lg: 6 }, {
                  default: () =>
                    h('div', { class: 'pro-skeleton__field' }, [
                      item('text', 'pro-skeleton__field-label'),
                      item('rect', 'pro-skeleton__field-input'),
                    ]),
                }),
              ),
          }),
        ]),
        h('div', { class: 'pro-skeleton__toolbar' }, [
          item('h3', 'pro-skeleton__toolbar-title'),
          h('div', { class: 'pro-skeleton__toolbar-actions' }, [item('rect'), item('rect')]),
        ]),
        h('div', { class: 'pro-skeleton__table' }, [
          grid(props.columns, 1, () => item('text', 'pro-skeleton__head')),
          grid(props.columns, props.rows, () => item('text')),
        ]),
      ]
    }

    const renderList = () =>
      h('div', { class: 'pro-skeleton__list' }, [
        ...Array.from({ length: Math.max(1, props.rows) }, (_, index) =>
          h('div', { class: 'pro-skeleton__list-item', key: index }, [
            item('circle', 'pro-skeleton__avatar'),
            h('div', { class: 'pro-skeleton__lines' }, [item('h3', 'pro-skeleton__line-title'), item('text')]),
            item('rect', 'pro-skeleton__list-action'),
          ]),
        ),
      ])

    const renderDescribed = () =>
      h('div', { class: 'pro-skeleton__described' }, [
        ...Array.from({ length: Math.max(1, props.rows) }, (_, rowIndex) =>
          h(
            'div',
            {
              class: 'pro-skeleton__described-row',
              key: rowIndex,
              style: { gridTemplateColumns: `repeat(${Math.max(1, Math.min(props.columns, 3))}, minmax(0, 1fr))` },
            },
            Array.from({ length: Math.max(1, Math.min(props.columns, 3)) }, (_, cellIndex) =>
              h('div', { class: 'pro-skeleton__described-cell', key: cellIndex }, [
                item('text', 'pro-skeleton__label'),
                item('text', 'pro-skeleton__value'),
              ]),
            ),
          ),
        ),
      ])

    const renderCardList = () =>
      h(
        'div',
        { class: 'pro-skeleton__cards', style: { gridTemplateColumns: `repeat(${Math.max(1, props.columns)}, minmax(0, 1fr))` } },
        Array.from({ length: Math.max(1, props.rows) }, (_, index) =>
          h('div', { class: 'pro-skeleton__card', key: index }, [
            item('rect', 'pro-skeleton__card-cover'),
            item('h3', 'pro-skeleton__card-title'),
            item('text'),
            item('text', 'pro-skeleton__card-short'),
          ]),
        ),
      )

    const renderDefault = () => [
      item('h3', 'pro-skeleton__paragraph-title'),
      ...Array.from({ length: Math.max(2, props.rows) }, (_, index) =>
        h('div', { class: 'pro-skeleton__paragraph', key: index }, [item('text')]),
      ),
    ]

    const template = computed<VNodeChild[]>(() => {
      switch (props.type) {
        case 'LIST':
          return [renderList()]
        case 'DESCRIBED':
          return [renderDescribed()]
        case 'CARD_LIST':
          return [renderCardList()]
        case 'DEFAULT':
          return renderDefault()
        case 'TABLE':
        default:
          return renderTable()
      }
    })

    return () => {
      if (!props.loading) return slots.default?.() ?? null
      return h(
        'div',
        { class: classNames('pro-skeleton', `pro-skeleton--${props.type.toLowerCase()}`, `pro-skeleton--${props.size}`) },
        [
          h(ElSkeleton, { animated: props.active, loading: true, count: 1 }, {
            template: () => h('div', { class: 'pro-skeleton__body' }, template.value),
          }),
        ],
      )
    }
  },
})

/**
 * Full-page spinner, the `PageLoading` export of `@ant-design/pro-components`. Sits in the shell
 * while a lazily loaded route or a slow first request resolves.
 */
export const PageLoading = defineComponent({
  name: 'PageLoading',
  props: {
    loading: { type: Boolean, default: true },
    tip: { type: String, default: undefined },
    /** Height of the placeholder block, so the page does not jump when content lands. */
    height: { type: [Number, String], default: 'auto' },
  },
  setup(props, { slots }) {
    return () => {
      if (!props.loading) return slots.default?.() ?? null
      return h('div', { class: 'pro-page-loading', style: { height: typeof props.height === 'number' ? `${props.height}px` : props.height } }, [
        h(ElIcon, { class: 'is-loading pro-page-loading__icon' }, { default: () => h(Loading) }),
        props.tip || slots.tip ? h('span', { class: 'pro-page-loading__tip' }, slots.tip?.() ?? props.tip) : null,
      ])
    }
  },
})

export type ProSkeletonInstance = InstanceType<typeof ProSkeleton>
