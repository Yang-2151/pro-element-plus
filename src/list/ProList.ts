import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { ElAvatar, ElButton, ElCheckbox, ElIcon, ElPagination, ElRadio, ElSkeleton, ElTooltip } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import type { ProColumns, ProRequest, ProRequestPageInfo, ProSchema } from '../core/types'
import { useProRequest } from '../core/useRequest'
import { useLocale } from '../locale'
import { ProField } from '../field/ProField'
import { QueryFilter } from '../form/QueryFilter'
import { LightFilter } from '../form/LightFilter'
import { ProCardBase } from '../card/ProCard'
import { columnPath, resolveTitle, valueTypeKeyOf } from '../form/helpers'
import { activeBreakpoint, useWindowWidth } from '../form/responsive'
import { classNames, getValue, isFunction } from '../utils'
import type { Path } from '../utils/path'
import {
  applySearchTransform,
  cleanParams,
  columnKeyOf,
  pageSizeOptionsOf,
  rowKeyOf,
  searchableColumnsOf,
  searchInitialValues,
} from '../table/utils'
import type {
  ProTableActionType,
  ProTableOptionConfig,
  ProTablePaginationProp,
  ProTableSearchConfig,
  ProTableRowKey,
  ProTableRowSelectionConfig,
} from '../table/types'
import type { ProFormDateFormatterInput } from '../form/formatValue'
import type { ProListField, ProListGridConfig, ProListProps, ProListToolbarConfig } from './types'

const identityFormatter = (value: any) => value

/** Gutter of `.pro-list__grid`, kept in step with the stylesheet so the column maths below stays exact. */
const GRID_GAP = 12

/** `itemTitle: 'name'` → the `columns` entry with that key, or a synthetic text column. */
function columnFor(field: ProListField | undefined, columns: ProSchema[]): ProSchema | undefined {
  if (!field || isFunction(field)) return undefined
  if (typeof field === 'string') {
    const found = columns.find((column) => String(column.key ?? '') === field || String(column.dataIndex ?? '') === field)
    return found ?? { dataIndex: field, valueType: 'text' }
  }
  return field
}

function isAvatarLike(column: ProSchema): boolean {
  const key = valueTypeKeyOf(column.valueType)
  return key === 'avatar' || key === 'image'
}

export const ProListBase = defineComponent({
  name: 'ProList',
  props: {
    columns: { type: Array as PropType<ProColumns>, default: () => [] },
    request: { type: Function as PropType<ProListProps['request']>, default: undefined },
    dataSource: { type: Array as PropType<Record<string, any>[]>, default: undefined },
    params: { type: Object as PropType<Record<string, any>>, default: undefined },
    rowKey: { type: [String, Function] as PropType<ProListProps['rowKey']>, default: undefined },
    pagination: { type: [Object, Boolean] as PropType<ProTablePaginationProp>, default: undefined },
    search: { type: [Object, Boolean] as PropType<false | ProTableSearchConfig>, default: undefined },
    lightFilter: { type: Boolean, default: false },
    filterType: { type: String as PropType<'query' | 'light'>, default: undefined },
    formRef: { type: [Object, Function] as PropType<ProListProps['formRef']>, default: undefined },
    actionRef: { type: [Object, Function] as PropType<ProListProps['actionRef']>, default: undefined },
    toolBarRender: { type: Function as PropType<ProListProps['toolBarRender']>, default: undefined },
    toolbar: { type: Object as PropType<false | ProListToolbarConfig>, default: undefined },
    options: { type: [Object, Boolean] as PropType<ProListProps['options']>, default: undefined },
    headerTitle: { type: [String, Object, Function] as PropType<ProListProps['headerTitle']>, default: undefined },
    dateFormatter: { type: [String, Function] as PropType<ProListProps['dateFormatter']>, default: 'string' },
    loading: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    onRequestError: { type: Function as PropType<ProListProps['onRequestError']>, default: undefined },
    onLoadingChange: { type: Function as PropType<ProListProps['onLoadingChange']>, default: undefined },
    onSubmit: { type: Function as PropType<ProListProps['onSubmit']>, default: undefined },
    onReset: { type: Function as PropType<ProListProps['onReset']>, default: undefined },

    type: { type: String as PropType<'list' | 'card'>, default: 'list' },
    showHeader: { type: Boolean, default: true },
    itemTitle: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    subTitle: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    avatar: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    description: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    content: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    actions: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    extra: { type: [String, Object, Function] as PropType<ProListField>, default: undefined },
    itemLayout: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    grid: { type: Boolean, default: false },
    gridProps: { type: Object as PropType<ProListGridConfig>, default: () => ({ span: 8 }) },
    itemCardProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    renderItem: { type: Function as PropType<ProListProps['renderItem']>, default: undefined },
    rowSelection: { type: [Object, Boolean] as PropType<false | ProTableRowSelectionConfig>, default: undefined },
    rowClassName: { type: [String, Function] as PropType<ProListProps['rowClassName']>, default: undefined },
    onRowClick: { type: Function as PropType<ProListProps['onRowClick']>, default: undefined },
    loadMore: { type: [Object, Array, String, Number, Function] as unknown as PropType<ProListProps['loadMore']>, default: undefined },
    bordered: { type: Boolean, default: false },
    ghost: { type: Boolean, default: false },
    className: { type: [String, Array, Object] as PropType<ProListProps['className']>, default: undefined },
    style: { type: Object as PropType<Record<string, any>>, default: undefined },
    emptyText: { type: String, default: undefined },
  },
  emits: ['item-click', 'selection-change', 'page-change'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const p = () => props as unknown as ProListProps<Record<string, any>>
    const width = useWindowWidth()

    /* ------------------------------------------------------------------ query state */

    const page = reactive<Required<ProRequestPageInfo>>({ current: 1, pageSize: 10, total: 0 })
    {
      const pg = p().pagination
      if (pg && typeof pg === 'object') {
        page.current = pg.current ?? pg.defaultCurrent ?? 1
        page.pageSize = pg.pageSize ?? pg.defaultPageSize ?? 10
      }
    }
    const appliedSearch = ref<Record<string, any>>({})
    const rows = ref<Record<string, any>[]>([])
    const remoteTotal = ref(0)
    const formInstance = shallowRef<any>()

    const hasRequest = computed(() => isFunction(p().request))
    const paginationEnabled = computed(() => p().pagination !== false)
    const searchColumns = computed<ProColumns>(() => {
      const config = p().search
      const source = config && typeof config === 'object' && config.columns ? config.columns : p().columns
      return searchableColumnsOf(source)
    })
    const filterType = computed<'query' | 'light'>(() => {
      const config = p().search
      const explicit = config && typeof config === 'object' ? config.filterType : undefined
      return explicit ?? p().filterType ?? (p().lightFilter ? 'light' : 'query')
    })
    const searchInitial = computed(() => {
      const config = p().search
      return searchInitialValues(searchColumns.value, (config && typeof config === 'object' ? config.initialValues : undefined) ?? {})
    })
    const dateFormatterInput = computed<ProFormDateFormatterInput>(() => {
      const formatter = p().dateFormatter
      if (formatter === false) return identityFormatter
      if (formatter === undefined) return 'string'
      return formatter as ProFormDateFormatterInput
    })
    const requestParams = computed<Record<string, any>>(() => ({
      ...cleanParams(p().params ?? {}),
      ...cleanParams(applySearchTransform(searchColumns.value, appliedSearch.value)),
      ...(paginationEnabled.value ? { current: page.current, pageSize: page.pageSize } : {}),
    }))

    const requester = useProRequest<Record<string, any>>(
      ((params: Record<string, any>, _sort: unknown, _filter: unknown, signal?: AbortSignal) => {
        const request = p().request
        if (!isFunction(request)) return { data: [], success: true }
        return (request as NonNullable<ProRequest>)(params as ProRequestPageInfo & Record<string, any>, undefined as any, undefined as any, signal)
      }) as ProRequest<Record<string, any>>,
      {
        params: requestParams,
        noCache: true,
        manual: true,
        // `onRequestError` is a declared prop, so calling it covers both the prop and the listener.
        onError: (error) => p().onRequestError?.(error as Error),
      },
    )

    const listLoading = computed(() => (props.loading === undefined ? requester.loading.value : Boolean(props.loading)))
    watch(listLoading, (value) => p().onLoadingChange?.(value))

    async function load(): Promise<void> {
      if (!hasRequest.value) return
      const result = await requester.run(requestParams.value)
      rows.value = result.data
      remoteTotal.value = result.total ?? result.data.length
    }

    /** Local rows still page, so a `dataSource` list behaves like the remote one. */
    const processed = computed(() => rows.value)
    const currentTotal = computed(() => (hasRequest.value ? remoteTotal.value : processed.value.length))
    const displayRows = computed<Record<string, any>[]>(() => {
      if (!paginationEnabled.value || hasRequest.value) return processed.value
      const start = (page.current - 1) * page.pageSize
      return processed.value.slice(start, start + page.pageSize)
    })

    watch(
      () => props.dataSource,
      (incoming) => {
        if (hasRequest.value) return
        rows.value = Array.isArray(incoming) ? incoming : []
      },
      { immediate: true, deep: true },
    )
    watch(
      requestParams,
      (next, prev) => {
        if (!hasRequest.value) return
        if (JSON.stringify(next) === JSON.stringify(prev)) return
        void load()
      },
      { deep: true },
    )

    /* ------------------------------------------------------------------ row identity + selection */

    function keyOfRow(row: Record<string, any>, index: number): ProTableRowKey {
      return rowKeyOf(p().rowKey, row, index)
    }

    const selectionConfig = computed<ProTableRowSelectionConfig | undefined>(() => {
      const config = p().rowSelection
      return config === false ? undefined : config
    })
    const isRadioSelection = computed(() => selectionConfig.value?.type === 'radio' || selectionConfig.value?.type === 'single')
    const selectedKeys = ref<ProTableRowKey[]>([...(selectionConfig.value?.selectedRowKeys ?? selectionConfig.value?.defaultSelectedRowKeys ?? [])])
    const selectedRowCache = shallowRef<Record<string, Record<string, any>>>({})

    watch(
      () => selectionConfig.value?.selectedRowKeys,
      (incoming) => {
        if (incoming) selectedKeys.value = [...incoming]
      },
      { deep: true },
    )

    function isSelected(key: ProTableRowKey): boolean {
      return selectedKeys.value.some((item) => String(item) === String(key))
    }
    function getSelectedRows(): Record<string, any>[] {
      return selectedKeys.value.map((key) => selectedRowCache.value[String(key)] ?? rows.value.find((row, index) => String(keyOfRow(row, index)) === String(key))).filter((row): row is Record<string, any> => !!row)
    }
    function applySelection(keys: ProTableRowKey[]) {
      const unique: ProTableRowKey[] = []
      for (const key of keys) if (!unique.some((item) => String(item) === String(key))) unique.push(key)
      selectedKeys.value = unique
      const selected = unique.map((key) => rows.value.find((row, index) => String(keyOfRow(row, index)) === String(key))).filter((row): row is Record<string, any> => !!row)
      const cache = { ...selectedRowCache.value }
      for (const row of selected) cache[String(keyOfRow(row, rows.value.indexOf(row)))] = row
      if (!selectionConfig.value?.preserveSelectedRowKeys) {
        const visible = new Set(selected.map((row) => String(keyOfRow(row, rows.value.indexOf(row)))))
        for (const key of Object.keys(cache)) if (!visible.has(key) && !unique.some((item) => String(item) === key)) delete cache[key]
      }
      selectedRowCache.value = cache
      selectionConfig.value?.onChange?.([...unique], selected)
      emit('selection-change', [...unique], selected)
    }
    function toggleRow(row: Record<string, any>, index: number) {
      const key = keyOfRow(row, index)
      const next = isSelected(key) ? selectedKeys.value.filter((item) => String(item) !== String(key)) : [...selectedKeys.value, key]
      selectionConfig.value?.onSelect?.(row, !isSelected(key), getSelectedRows())
      applySelection(isRadioSelection.value && !isSelected(key) ? [key] : next)
    }
    function clearSelected() {
      selectedKeys.value = []
      selectedRowCache.value = {}
      selectionConfig.value?.onChange?.([], [])
      emit('selection-change', [], [])
    }
    const allSelected = computed(() => displayRows.value.length > 0 && displayRows.value.every((row, index) => isSelected(keyOfRow(row, index))))
    const someSelected = computed(() => displayRows.value.some((row, index) => isSelected(keyOfRow(row, index))) && !allSelected.value)
    function toggleAll(value: boolean) {
      const keys = displayRows.value.map((row, index) => String(keyOfRow(row, index)))
      selectionConfig.value?.onSelectAll?.(value, displayRows.value)
      applySelection(
        value
          ? [...selectedKeys.value, ...keys.filter((key) => !isSelected(key))]
          : selectedKeys.value.filter((selected) => !keys.includes(String(selected))),
      )
    }
    function checkboxPropsOf(row: Record<string, any>, index: number): { disabled?: boolean; checked?: boolean } {
      return (selectionConfig.value?.getCheckboxProps?.(row, index) ?? {}) as { disabled?: boolean; checked?: boolean }
    }

    /* ------------------------------------------------------------------ actionRef */

    function setPageInfo(info: Partial<ProRequestPageInfo>) {
      if (info.current !== undefined) page.current = info.current
      if (info.pageSize !== undefined) page.pageSize = info.pageSize
      if (info.total !== undefined) page.total = info.total
      emit('page-change', { ...page })
    }
    function resetSearch() {
      page.current = 1
      formInstance.value?.resetFields?.()
      appliedSearch.value = formInstance.value?.getFieldFormatValue?.() ?? {}
    }
    function reset() {
      resetSearch()
      void load()
    }
    async function reload(pageInfo?: Partial<ProRequestPageInfo>, resetFirst?: boolean): Promise<void> {
      if (pageInfo) setPageInfo(pageInfo)
      if (resetFirst) {
        clearSelected()
        page.current = 1
      }
      await load()
    }
    async function reloadAndRest(): Promise<void> {
      clearSelected()
      page.current = 1
      await load()
    }

    const action: ProTableActionType = {
      get pageInfo() {
        return { current: page.current, pageSize: page.pageSize, total: currentTotal.value }
      },
      reload,
      reloadAndRest,
      reset,
      setPageInfo,
      getPageInfo: () => ({ current: page.current, pageSize: page.pageSize, total: currentTotal.value }),
      clearSelected,
      setSelectedRows: (nextRows, keys) => {
        nextRows.forEach((row, index) => {
          const key = keys?.[index] ?? keyOfRow(row, index)
          selectedRowCache.value = { ...selectedRowCache.value, [String(key)]: row }
        })
        applySelection(keys?.length ? [...keys] : nextRows.map((row, index) => keyOfRow(row, index)))
      },
      getSelectedRows,
      getSelectedRowKeys: () => [...selectedKeys.value],
      getRows: () => displayRows.value,
      setRowData: (key, data) => {
        const index = rows.value.findIndex((row, rowIndex) => String(keyOfRow(row, rowIndex)) === String(key))
        if (index >= 0) rows.value[index] = { ...rows.value[index], ...data }
      },
    }

    function bindForm(instance: any) {
      formInstance.value = instance?._formInstance ?? instance?.formInstance ?? instance
      const target = p().formRef
      if (isFunction(target)) (target as (value: any) => void)(formInstance.value)
      else if (target && typeof target === 'object') (target as { value: any }).value = formInstance.value
    }
    function bindActionRef() {
      const target = p().actionRef
      if (isFunction(target)) (target as (value: ProTableActionType) => void)(action)
      else if (target && typeof target === 'object' && 'value' in target) (target as { value: ProTableActionType | undefined }).value = action
    }
    bindActionRef()

    onMounted(() => {
      bindActionRef()
      const defaults = selectionConfig.value?.defaultSelectedRowKeys
      if (defaults?.length && !selectionConfig.value?.selectedRowKeys) applySelection([...defaults])
      void load()
    })
    onBeforeUnmount(() => {
      const target = p().actionRef
      if (target && typeof target === 'object' && 'value' in target) (target as { value: undefined }).value = undefined
    })

    expose({ action, reload, reloadAndRest, reset, setPageInfo, clearSelected, getSelectedRows })

    /* ------------------------------------------------------------------ search */

    function handleSearchSubmit(values: Record<string, any>) {
      appliedSearch.value = values
      page.current = 1
      p().onSubmit?.(values)
      if (hasRequest.value) void load()
    }
    function handleSearchReset(values: Record<string, any>) {
      appliedSearch.value = values
      page.current = 1
      p().onReset?.(values)
      if (hasRequest.value) void load()
    }

    function renderSearchForm(): VNodeChild {
      if (p().search === false || searchColumns.value.length === 0) return null
      const config = (p().search && typeof p().search === 'object' ? p().search : {}) as ProTableSearchConfig
      const shared = {
        columns: searchColumns.value,
        initialValues: searchInitial.value,
        loading: listLoading.value,
        dateFormatter: dateFormatterInput.value,
        onSubmit: handleSearchSubmit,
        onReset: handleSearchReset,
      }
      // Loosely typed on purpose: every unset `search` option must stay `undefined` so the filter's
      // own default wins, and a keyed bag is how `h()` accepts that without re-declaring the props.
      const lightProps: Record<string, any> = { ...shared, popoverWidth: config.popoverWidth }
      const queryProps: Record<string, any> = {
        ...shared,
        ref: bindForm,
        labelWidth: config.labelWidth,
        defaultCollapsed: config.defaultCollapsed,
        collapsed: config.collapsed,
        span: config.span,
        collapseRender: config.collapseRender,
        searchText: config.searchText,
        resetText: config.resetText,
        showHiddenCount: config.showHiddenCount,
        ignoreRules: config.ignoreRules,
        inline: config.inline,
        collapsable: config.collapsable,
        'onUpdate:collapsed': (value: boolean) => config.onCollapsedChange?.(value),
      }
      const node = filterType.value === 'light' ? h(LightFilter, lightProps) : h(QueryFilter, queryProps)
      return h('div', { class: 'pro-list__search' }, [node])
    }

    /* ------------------------------------------------------------------ items */

    const allColumns = computed<ProSchema[]>(() => (p().columns ?? []).filter((column): column is ProSchema => !!column))

    /** With no `itemTitle` the first column is the heading, which is what ProComponents does. */
    const titleColumn = computed<ProSchema | undefined>(() => {
      if (p().itemTitle !== undefined) return columnFor(p().itemTitle, allColumns.value)
      return allColumns.value.find((column) => column.hideInTable !== true)
    })

    /** Columns the meta props did not consume: those become the item detail row. */
    const detailColumns = computed<ProSchema[]>(() => {
      const used = new Set<ProSchema>()
      for (const field of [p().subTitle, p().avatar, p().description, p().content, p().actions, p().extra]) {
        const column = columnFor(field, allColumns.value)
        if (column) used.add(column)
      }
      if (titleColumn.value) used.add(titleColumn.value)
      return allColumns.value.filter((column) => !used.has(column) && column.hideInTable !== true && valueTypeKeyOf(column.valueType) !== 'option')
    })

    function fieldPath(column: ProSchema): Path | undefined {
      return columnPath(column)
    }

    function renderFieldValue(field: ProListField | undefined, column: ProSchema | undefined, row: Record<string, any>, index: number): VNodeChild {
      if (isFunction(field)) return field(row, index, column ? renderColumnValue(column, row, index) : null)
      if (!column) return null
      return renderColumnValue(column, row, index)
    }

    function renderColumnValue(column: ProSchema, row: Record<string, any>, index: number): VNodeChild {
      const path = fieldPath(column)
      const absolute = paginationEnabled.value && !hasRequest.value ? (page.current - 1) * page.pageSize + index : index
      const value = path == null ? undefined : getValue(row, path)
      const slotNode = slots[`field:${columnKeyOf(column, index)}`]
      const field = h(ProField, {
        valueType: column.valueType ?? 'text',
        type: 'list',
        mode: 'read',
        value,
        record: row,
        index: absolute,
        label: resolveTitle(column.title, column).text,
        fieldProps: column.fieldProps,
        valueEnum: column.valueEnum,
        request: column.request,
        params: column.params,
        render: slotNode ? undefined : column.render,
        renderText: column.renderText,
        copyable: column.copyable ?? false,
        plain: true,
      })
      if (slotNode) return slotNode({ dom: field, entity: row, index: absolute, schema: column })
      return field
    }

    function renderAvatar(row: Record<string, any>, index: number): VNodeChild {
      if (slots.avatar) return slots.avatar({ row, index })
      const field = p().avatar
      if (!field) return null
      if (isFunction(field)) return h('div', { class: 'pro-list__item-avatar' }, [renderFieldValue(field, undefined, row, index)])
      const column = columnFor(field, allColumns.value)
      if (!column) return null
      const path = fieldPath(column)
      const value = path == null ? undefined : getValue(row, path)
      if (value == null || value === '') return null
      // `avatar` always means "picture here", whatever the column's own `valueType` says.
      if (!isAvatarLike(column) && valueTypeKeyOf(column.valueType) !== 'text') return renderColumnValue(column, row, index)
      const src = typeof value === 'object' ? (value as any).src ?? (value as any).url : String(value)
      const alt = typeof value === 'object' ? (value as any).alt : undefined
      const fieldProps = (column.fieldProps ?? {}) as Record<string, any>
      return h('div', { class: 'pro-list__item-avatar' }, [
        h(ElAvatar, { src, alt, size: props.type === 'card' ? 40 : 36, ...fieldProps } as any, () => alt ?? String(src ?? '').charAt(0)),
      ])
    }

    function renderMeta(row: Record<string, any>, index: number): VNodeChild {
      const title = titleColumn.value
      const subTitle = columnFor(p().subTitle, allColumns.value)
      const description = columnFor(p().description, allColumns.value)
      const heading = h('div', { class: 'pro-list__item-heading' }, [
        h(
          'div',
          { class: 'pro-list__item-title' },
          [
            slots.title ? slots.title({ row, index }) : title ? renderColumnValue(title, row, index) : null,
            subTitle ? h('span', { class: 'pro-list__item-subtitle' }, [slots.subTitle ? slots.subTitle({ row, index }) : renderColumnValue(subTitle, row, index)]) : null,
          ],
        ),
        renderCorner(row, index),
      ])
      const desc = description ? h('div', { class: 'pro-list__item-description' }, [slots.description ? slots.description({ row, index }) : renderColumnValue(description, row, index)]) : null
      if (!title && !subTitle && !description && !slots.title) return null
      return h('div', { class: 'pro-list__item-meta' }, [heading, desc])
    }

    function renderCorner(row: Record<string, any>, index: number): VNodeChild {
      if (slots.extra) return h('div', { class: 'pro-list__item-extra' }, slots.extra({ row, index }))
      const column = columnFor(p().extra, allColumns.value)
      if (!column && !isFunction(p().extra)) return null
      return h('div', { class: 'pro-list__item-extra' }, [renderFieldValue(p().extra, column, row, index)])
    }

    function renderActions(row: Record<string, any>, index: number): VNodeChild {
      if (slots.actions) return h('div', { class: 'pro-list__item-actions' }, slots.actions({ row, index }))
      const field = p().actions
      const column = columnFor(field, allColumns.value)
      if (!field) return null
      return h('div', { class: 'pro-list__item-actions' }, [renderFieldValue(field, column, row, index)])
    }

    function renderContent(row: Record<string, any>, index: number): VNodeChild {
      if (slots.content) return h('div', { class: 'pro-list__item-content' }, slots.content({ row, index }))
      const column = columnFor(p().content, allColumns.value)
      const nodes: VNodeChild[] = []
      if (p().content) nodes.push(renderFieldValue(p().content, column, row, index))
      for (const detail of detailColumns.value) nodes.push(h('div', { class: 'pro-list__item-field', key: columnKeyOf(detail, 0) }, [renderColumnValue(detail, row, index)]))
      if (!nodes.length) return null
      return h('div', { class: 'pro-list__item-content' }, nodes)
    }

    function renderDefaultItem(row: Record<string, any>, index: number): VNodeChild {
      const inner = h('div', { class: 'pro-list__item-body' }, [renderMeta(row, index), renderContent(row, index)])
      return h('div', { class: 'pro-list__item-main' }, [renderAvatar(row, index), inner, renderActions(row, index)])
    }

    function checkboxCell(row: Record<string, any>, index: number): VNodeChild {
      if (!selectionConfig.value) return null
      const key = keyOfRow(row, index)
      const config = checkboxPropsOf(row, index)
      const common = { disabled: config.disabled, modelValue: isSelected(key) }
      return h(
        'div',
        { class: 'pro-list__item-select', onClick: (event: MouseEvent) => event.stopPropagation() },
        [
          isRadioSelection.value
            ? h(ElRadio, { ...common, value: true, 'onUpdate:modelValue': () => toggleRow(row, index) } as any, () => '')
            : h(ElCheckbox, { ...common, 'onUpdate:modelValue': () => toggleRow(row, index) } as any),
        ],
      )
    }

    function onItemClick(row: Record<string, any>, index: number) {
      p().onRowClick?.(row, index)
      emit('item-click', row, index)
    }

    function renderItem(row: Record<string, any>, index: number): VNodeChild {
      const classes = classNames(
        'pro-list__item',
        props.type === 'card' ? 'pro-list__item--card' : '',
        props.rowClassName ? (isFunction(props.rowClassName) ? props.rowClassName(row, index) : props.rowClassName) : '',
        { 'is-selected': isSelected(keyOfRow(row, index)), 'is-clickable': Boolean(p().onRowClick) },
      )
      const defaultNode = h(
        'div',
        { class: [classes, props.itemLayout === 'vertical' ? 'pro-list__item--vertical' : ''], onClick: () => onItemClick(row, index) },
        [checkboxCell(row, index), renderDefaultItem(row, index)],
      )
      const custom = props.renderItem ? (props.renderItem as NonNullable<ProListProps['renderItem']>)(row, index, defaultNode) : undefined
      const node = slots.item ? slots.item({ row, index, defaultNode: custom ?? defaultNode }) : custom
      const rendered = node ?? defaultNode
      if (props.type !== 'card') return rendered
      return h(ProCardBase, { class: 'pro-list__card', shadow: 'never', bordered: props.bordered, ...(props.itemCardProps ?? {}) }, { default: () => [rendered] })
    }

    /* ------------------------------------------------------------------ header / pager */

    const optionsConfig = computed<ProTableOptionConfig>(() => {
      const options = p().options
      return options && typeof options === 'object' ? options : {}
    })
    const toolbarConfig = computed<ProListToolbarConfig | undefined>(() => {
      const toolbar = p().toolbar
      return toolbar && typeof toolbar === 'object' ? toolbar : undefined
    })

    function reloadNode(): VNodeChild {
      if (p().options === false || optionsConfig.value.reload === false) return null
      return h(
        ElTooltip,
        { content: t.value('table.toolbar.reload'), placement: 'top', showAfter: 200 },
        {
          default: () =>
            h(
              ElButton,
              { class: 'pro-list__reload', link: true, loading: listLoading.value, title: t.value('table.toolbar.reload'), onClick: () => void reload() },
              () => (listLoading.value ? undefined : h(ElIcon, { class: 'pro-list__reload-icon' }, () => h(Refresh))),
            ),
        },
      )
    }

    function toolbarActions(): VNodeChild[] {
      const fromProp = toolbarConfig.value?.actions
      const list = isFunction(fromProp) ? fromProp(displayRows.value, action) : fromProp
      const nodes: VNodeChild[] = [...(((list ?? []) as VNodeChild[]) ?? []), ...((p().toolBarRender?.(action, displayRows.value) ?? []) as VNodeChild[])]
      return nodes
    }

    function renderHeader(): VNodeChild {
      if (p().showHeader === false) return null
      const config = toolbarConfig.value
      const title = slots.headerTitle?.({ action, rows: displayRows.value }) ?? p().headerTitle ?? config?.title
      const subTitle = config?.subTitle
      const actions = [...toolbarActions(), reloadNode()]
      const hasExtras = slots.toolbar !== undefined || actions.some((node) => node != null)
      if (title == null && subTitle == null && !config?.avatar && !hasExtras) return null
      const header = h('div', { class: 'pro-list__header' }, [
        h('div', { class: 'pro-list__header-title' }, [
          config?.avatar ? h(ElAvatar, { src: typeof config.avatar === 'string' ? config.avatar : config.avatar.src, ...(typeof config.avatar === 'string' ? {} : config.avatar) } as any) : null,
          title != null ? h('span', { class: 'pro-list__title' }, [title as any]) : null,
          subTitle != null ? h('span', { class: 'pro-list__sub-title' }, [subTitle as any]) : null,
        ]),
        hasExtras ? h('div', { class: 'pro-list__header-tools' }, [slots.toolbar?.({ action, rows: displayRows.value }), actions]) : null,
      ])
      const extra = config?.header
      const extraNode = isFunction(extra) ? (extra as (rows: Record<string, any>[], action: ProTableActionType) => VNodeChild)(displayRows.value, action) : extra
      return extraNode ? h('div', { class: 'pro-list__header-wrap' }, [header, h('div', { class: 'pro-list__header-extra' }, [extraNode])]) : header
    }

    function handlePageChange(current: number) {
      page.current = current
      emit('page-change', { ...page })
      if (hasRequest.value) void load()
    }
    function handleSizeChange(size: number) {
      page.pageSize = size
      page.current = 1
      emit('page-change', { ...page })
      if (hasRequest.value) void load()
    }

    function renderPagination(): VNodeChild {
      const config = p().pagination
      if (config === false) return null
      const merged = config ?? {}
      if (merged.hideOnSinglePage && currentTotal.value <= page.pageSize) return null
      return h(
        'div',
        { class: ['pro-list__pagination', `is-${merged.position ?? 'right'}`] },
        [
          merged.showTotal === false ? null : h('span', { class: 'pro-list__total' }, t.value('table.total', { total: currentTotal.value })),
          h(ElPagination, {
            class: 'pro-list__pager',
            currentPage: page.current,
            pageSize: page.pageSize,
            total: currentTotal.value,
            pageSizes: pageSizeOptionsOf(merged as Record<string, any>),
            layout: merged.layout ?? 'sizes, prev, pager, next',
            small: merged.small ?? false,
            background: merged.background !== false,
            hideOnSinglePage: false,
            'onUpdate:currentPage': handlePageChange,
            'onUpdate:pageSize': handleSizeChange,
          }),
        ],
      )
    }

    function renderAlertBar(): VNodeChild {
      if (!selectionConfig.value || selectedKeys.value.length === 0) return null
      return h('div', { class: 'pro-list__alert' }, [
        h('span', null, `${t.value('table.selected')} ${selectedKeys.value.length}`),
        h(ElButton, { link: true, type: 'primary', class: 'pro-list__alert-clear', onClick: clearSelected }, () => t.value('table.clear')),
      ])
    }

    function renderLoadMore(): VNodeChild {
      if (slots.loadMore) return h('div', { class: 'pro-list__more' }, slots.loadMore({ rows: displayRows.value, action }))
      const node = p().loadMore
      if (!node) return null
      const rendered = isFunction(node) ? (node as (rows: Record<string, any>[], action: ProTableActionType) => VNodeChild)(displayRows.value, action) : node
      return h('div', { class: 'pro-list__more' }, [rendered as VNodeChild])
    }

    /** `gridProps` mirrors `ElCol`: the active breakpoint wins, then the plain `span` / `offset`. */
    function gridSizeOf(): { span: number; offset: number } {
      const grid = p().gridProps ?? {}
      const size = grid[activeBreakpoint(width.value)]
      const resolved = typeof size === 'object' ? size : size == null ? undefined : { span: size }
      return { span: resolved?.span ?? grid.span ?? 8, offset: resolved?.offset ?? grid.offset ?? 0 }
    }

    function renderGrid(children: VNodeChild[]): VNodeChild {
      const { span, offset } = gridSizeOf()
      const num = (value: number) => String(Number(value.toFixed(4)))
      // The basis gives every cell its share of the row minus the share of the gutter it would otherwise push over.
      const style = {
        flexBasis: `calc(${num((span / 24) * 100)}% - ${num((GRID_GAP * (24 - span)) / 24)}px)`,
        ...(offset ? { marginLeft: `calc(${num((offset / 24) * 100)}% + ${num((GRID_GAP * offset) / 24)}px)` } : {}),
      }
      return h(
        'div',
        { class: 'pro-list__grid', style: { gap: `${GRID_GAP}px` } },
        children.map((child, index) => h('div', { class: 'pro-list__grid-cell', style, key: index }, [child])),
      )
    }

    function renderBody(): VNodeChild {
      if (listLoading.value && !displayRows.value.length) {
        return h(ElSkeleton, { animated: true, loading: true, rows: 4, count: 2 })
      }
      if (!displayRows.value.length) {
        if (slots.empty) return h('div', { class: 'pro-list__empty' }, slots.empty())
        return h('div', { class: 'pro-list__empty' }, [props.emptyText ?? t.value('global.noData')])
      }
      const items = displayRows.value.map((row, index) => renderItem(row, index))
      return props.grid || props.type === 'card' ? renderGrid(items) : h('div', { class: 'pro-list__items' }, items)
    }

    return () => {
      const selectable = Boolean(selectionConfig.value) && !selectionConfig.value!.hideSelectAll && !isRadioSelection.value
      return h(
        'div',
        { class: [classNames('pro-list', `pro-list--${props.type}`, { 'pro-list--bordered': props.bordered, 'pro-list--ghost': props.ghost }), props.className] },
        [
          renderSearchForm(),
          h('div', { class: 'pro-list__card' }, [
            renderHeader(),
            renderAlertBar(),
            selectable
              ? h('div', { class: 'pro-list__select-all' }, [
                  h(ElCheckbox, { modelValue: allSelected.value, indeterminate: someSelected.value, onChange: (value: any) => toggleAll(Boolean(value)) } as any),
                ])
              : null,
            h('div', { class: 'pro-list__body', style: props.style }, [renderBody()]),
            renderPagination(),
            renderLoadMore(),
          ]),
        ],
      )
    }
  },
})

export type ProListInstance = InstanceType<typeof ProListBase>
