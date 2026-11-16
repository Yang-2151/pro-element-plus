import { computed, defineComponent, h, ref, watch, type PropType, type VNodeChild } from 'vue'
import { ElBadge, ElButton, ElCol } from 'element-plus'
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import type { ProColumns, ProFormInstance } from '../core/types'
import { useLocale } from '../locale'
import { clone } from '../utils'
import { ProForm } from './ProForm'
import { renderSchemaColumns, searchColumnsOf } from './schema'
import { resolveSpanSize, useWindowWidth, type ProFormSpanSize } from './responsive'
import type { ProFormDateFormatterInput } from './formatValue'

/** Responsive grid used when `span` is not set — the ProComponents defaults. */
export const DEFAULT_QUERY_SPAN = { xs: 24, sm: 24, md: 12, lg: 12, xl: 8 }

/**
 * The responsive search grid: fields on a 24 column row, an action cell that is always last and
 * right-aligned, and a 展开 / 收起 toggle carrying the count of hidden fields. `ProTable` binds its
 * query form here, so `submit` / `reset` / `change` / `update:modelValue` / `formInstance` /
 * `toggleCollapsed` are fixed contract names.
 */
export const QueryFilter = defineComponent({
  name: 'QueryFilter',
  props: {
    /** Search schema; `search === false`, `hideInSearch` and option / index columns are dropped. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** `v-model` of the search values. */
    modelValue: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Values the filter resets to. */
    initialValues: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Loading state shown on the 查询 button. */
    loading: { type: Boolean, default: false },
    /** Row visibility on first render; `true` like ProComponents. */
    defaultCollapsed: { type: Boolean, default: true },
    /** `v-model:collapsed` — controlled collapse. */
    collapsed: { type: null as unknown as PropType<boolean | undefined>, default: undefined },
    /** Grid cell size: a number or a responsive object. */
    span: { type: [Number, Object] as PropType<ProFormSpanSize>, default: () => ({ ...DEFAULT_QUERY_SPAN }) },
    /** Label column width; `'auto'` matches ProComponents. */
    labelWidth: { type: [String, Number] as PropType<string | number>, default: 'auto' },
    /** Overrides the 查询 label. */
    searchText: { type: String, default: undefined },
    /** Overrides the 重置 label. */
    resetText: { type: String, default: undefined },
    /** Replace the collapse control entirely. */
    collapseRender: { type: Function as PropType<(collapsed: boolean, hiddenCount: number) => VNodeChild>, default: undefined },
    /** Show how many fields the collapse hides. */
    showHiddenCount: { type: Boolean, default: true },
    /** Submit even when a rule fails — the ProComponents default for search forms. */
    ignoreRules: { type: Boolean, default: true },
    /** Lay the fields out inline instead of on the responsive grid. */
    inline: { type: Boolean, default: false },
    /** How date-ish values leave the filter. */
    dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
    /** Set to `false` to drop the collapse control. */
    collapsable: { type: Boolean, default: true },
  },
  emits: ['update:modelValue', 'submit', 'reset', 'change', 'update:collapsed', 'validate-error'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const width = useWindowWidth()
    const internalCollapsed = ref(props.collapsed ?? props.defaultCollapsed)
    watch(
      () => props.collapsed,
      (value) => {
        if (value !== undefined) internalCollapsed.value = value
      },
    )

    const formInstance = ref<ProFormInstance>()
    const searchable = computed(() => searchColumnsOf(props.columns))
    const cellSize = computed(() => resolveSpanSize(props.span, width.value))
    const perRow = computed(() => Math.max(1, Math.floor(24 / cellSize.value)))
    const collapsed = computed(() => internalCollapsed.value && props.collapsable)
    /** A collapsed filter shows the first row minus the action cell. */
    const visibleColumns = computed(() => (collapsed.value ? searchable.value.slice(0, Math.max(1, perRow.value - 1)) : searchable.value))
    const hiddenCount = computed(() => Math.max(0, searchable.value.length - visibleColumns.value.length))

    function toggleCollapsed(next?: boolean) {
      internalCollapsed.value = next ?? !internalCollapsed.value
      emit('update:collapsed', internalCollapsed.value)
    }

    /** Offset pinning the action cell to the right edge of the last visible row. */
    const actionOffset = computed(() => {
      const count = visibleColumns.value.length
      const inLastRow = count % perRow.value === 0 ? perRow.value : count % perRow.value
      return Math.max(0, 24 - cellSize.value * inLastRow - cellSize.value)
    })

    async function submit() {
      const form = formInstance.value
      if (!form) return
      if (!props.ignoreRules) {
        try {
          await form.validate()
        } catch (error) {
          emit('validate-error', error)
          return
        }
      }
      const values = clone(form.getFieldFormatValue())
      emit('submit', values)
      emit('change', values)
    }

    function reset() {
      const form = formInstance.value
      if (!form) return
      form.resetFields()
      const values = clone(form.getFieldFormatValue())
      emit('reset', values)
      emit('change', values)
    }

    function renderCollapseNode(): VNodeChild {
      if (props.collapseRender) return props.collapseRender(collapsed.value, hiddenCount.value)
      if (!props.collapsable || searchable.value.length <= Math.max(1, perRow.value - 1)) return null
      const badge = props.showHiddenCount && collapsed.value && hiddenCount.value > 0 ? String(hiddenCount.value) : undefined
      return h(
        ElButton,
        { link: true, type: 'primary', class: 'pro-query-filter__collapse', 'data-collapsed': String(collapsed.value), onClick: () => toggleCollapsed() },
        () => [
          h('span', { class: 'pro-query-filter__collapse-text' }, collapsed.value ? t.value('global.expand') : t.value('global.collapse')),
          h(ElBadge, { value: badge, class: 'pro-query-filter__badge', hidden: !badge, isDot: false }),
          h(collapsed.value ? ArrowDown : ArrowUp, { class: 'pro-query-filter__icon' }),
        ],
      )
    }

    function renderActionCell(): VNodeChild {
      const buttons = h('div', { class: 'pro-query-filter__submitter' }, [
        renderCollapseNode(),
        h(ElButton, { class: 'pro-query-filter__reset', onClick: () => reset() }, () => props.resetText ?? t.value('form.rest')),
        h(ElButton, { type: 'primary', loading: props.loading, class: 'pro-query-filter__submit', onClick: () => void submit() }, () => props.searchText ?? t.value('form.query')),
      ])
      if (props.inline) return h('div', { class: 'pro-query-filter__inline-submitter' }, [buttons])
      return h(ElCol, { span: cellSize.value, offset: actionOffset.value, class: 'pro-query-filter__col-submit' }, { default: () => [buttons] })
    }

    expose({ formInstance, toggleCollapsed, submit, reset, collapsed: internalCollapsed })

    return () =>
      h(
        'div',
        { class: ['pro-query-filter', { 'pro-query-filter--inline': props.inline, 'pro-query-filter--collapsed': collapsed.value }] },
        [
          h(
            ProForm,
            {
              formRef: (instance: ProFormInstance) => {
                formInstance.value = instance
              },
              modelValue: props.modelValue,
              'onUpdate:modelValue': (value: Record<string, any>) => emit('update:modelValue', value),
              initialValues: props.initialValues,
              submitter: false,
              grid: !props.inline,
              layout: props.inline ? 'inline' : 'horizontal',
              labelWidth: props.labelWidth,
              rowProps: { gutter: 16 },
              colProps: { span: cellSize.value },
              dateFormatter: props.dateFormatter,
            },
            {
              default: () => [
                ...renderSchemaColumns(visibleColumns.value, {
                  type: 'query',
                  model: () => formInstance.value?.getFieldsValue() ?? {},
                  colProps: { span: cellSize.value },
                }),
                slots.default?.({ columns: visibleColumns.value, toggleCollapsed, submit, reset }),
                slots.submitter?.({ collapsed: collapsed.value, hiddenCount: hiddenCount.value }) ?? renderActionCell(),
              ],
            },
          ),
        ],
      )
  },
})

export type QueryFilterInstance = InstanceType<typeof QueryFilter>
