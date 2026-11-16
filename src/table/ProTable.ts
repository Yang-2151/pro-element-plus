import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  toRaw,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { ElButton, ElForm, ElFormItem, ElMessage, ElPagination, ElRadio, ElTable, ElTableColumn } from 'element-plus'
import { useProRequest } from '../core/useRequest'
import { normalizeValueEnum } from '../core/valueEnum'
import { renderEllipsis, renderTooltipTitle } from '../core/renderers'
import type { ProColumns, ProRequest, ProRequestPageInfo, ProSchema } from '../core/types'
import { ProField } from '../field/ProField'
import { QueryFilter } from '../form/QueryFilter'
import { LightFilter } from '../form/LightFilter'
import { columnPath, resolveTitle, valueTypeKeyOf } from '../form/helpers'
import type { ProFormDateFormatterInput } from '../form/formatValue'
import { useLocale } from '../locale'
import { classNames, clone, isFunction } from '../utils'
import { getValue, setValue, type Path } from '../utils/path'
import { ProTableToolbar, type ProTableDensity } from './Toolbar'
import { applyColumnsState, useColumnsState } from './useColumnsState'
import {
  applySearchTransform,
  cleanParams,
  columnKeyOf,
  columnPropOf,
  filterRowsInMemory,
  filtersOf,
  pageSizeOptionsOf,
  rowKeyOf,
  sanitizeRowKey,
  searchableColumnsOf,
  searchInitialValues,
  sortRowsInMemory,
  toSortPayload,
} from './utils'
import type {
  ProTableActionType,
  ProTableColumnsState,
  ProTableEditableConfig,
  ProTableFilter,
  ProTablePaginationProp,
  ProTableProps,
  ProTableSearchConfig,
  ProTableSort,
  ProTableSorterInfo,
  ProTableRowKey,
  ProTableRowSelectionConfig,
} from './types'

/** `dateFormatter: false` means "hand me the raw value"; the form layer only takes a formatter. */
const identityFormatter = (value: any) => value

/** A column plus the identity used for slots, `columnsState` and request payloads. */
interface RenderedColumn {
  schema: ProSchema
  key: string
  index: number
}

/** Leaf columns of a (possibly grouped) list, in render order. */
export function renderedColumnsOf(columns: ProColumns | undefined): RenderedColumn[] {
  const out: RenderedColumn[] = []
  const walk = (list: ProColumns | undefined, base: number) => {
    ;(list ?? []).forEach((column, index) => {
      if (!column) return
      if (column.children?.length) {
        walk(column.children, base + index + 1)
        return
      }
      out.push({ schema: column, key: columnKeyOf(column, base + index), index })
    })
  }
  walk(columns, 0)
  return out
}

function dotPath(path: Path): string {
  return Array.isArray(path) ? path.join('.') : String(path)
}

/**
 * ProTable: a schema driven table over Element Plus. `columns` describe the data, `request`
 * (or `dataSource`) supplies it, and every cell reads through `ProField` — so one `valueType` drives
 * the cell, the generated search form and, through `editable`, the inline editor.
 */
export const ProTableBase = defineComponent({
  name: 'ProTable',
  props: {
    columns: { type: Array as PropType<ProTableProps['columns']>, default: () => [] },
    request: { type: Function as PropType<ProTableProps['request']>, default: undefined },
    dataSource: { type: Array as PropType<Record<string, any>[]>, default: undefined },
    params: { type: Object as PropType<Record<string, any>>, default: undefined },
    rowKey: { type: [String, Function] as PropType<ProTableProps['rowKey']>, default: undefined },
    pagination: { type: [Object, Boolean] as PropType<ProTablePaginationProp>, default: undefined },
    search: { type: [Object, Boolean] as PropType<false | ProTableSearchConfig>, default: undefined },
    lightFilter: { type: Boolean, default: false },
    filterType: { type: String as PropType<'query' | 'light'>, default: undefined },
    formRef: { type: [Object, Function] as PropType<ProTableProps['formRef']>, default: undefined },
    actionRef: { type: [Object, Function] as PropType<ProTableProps['actionRef']>, default: undefined },
    toolBarRender: { type: Function as PropType<ProTableProps['toolBarRender']>, default: undefined },
    toolbar: { type: [Object, Boolean] as PropType<ProTableProps['toolbar']>, default: undefined },
    options: { type: [Object, Boolean] as PropType<ProTableProps['options']>, default: undefined },
    headerTitle: { type: [String, Object, Function] as PropType<ProTableProps['headerTitle']>, default: undefined },
    optionsRender: { type: Function as PropType<ProTableProps['optionsRender']>, default: undefined },
    rowSelection: { type: [Object, Boolean] as PropType<false | ProTableRowSelectionConfig>, default: undefined },
    tableAlertRender: { type: Function as PropType<ProTableProps['tableAlertRender']>, default: undefined },
    tableAlertOptionRender: { type: Function as PropType<ProTableProps['tableAlertOptionRender']>, default: undefined },
    tableLayout: { type: String as PropType<'fixed' | 'auto'>, default: undefined },
    size: { type: String as PropType<'large' | 'middle' | 'small' | 'default'>, default: undefined },
    bordered: { type: Boolean, default: false },
    loading: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    sticky: { type: [Object, Boolean] as PropType<ProTableProps['sticky']>, default: undefined },
    scroll: { type: Object as PropType<ProTableProps['scroll']>, default: undefined },
    expandable: { type: Object as PropType<ProTableProps['expandable']>, default: undefined },
    expandedRowRender: { type: Function as PropType<ProTableProps['expandedRowRender']>, default: undefined },
    defaultExpandAllRows: { type: Boolean, default: false },
    childrenColumnName: { type: String, default: undefined },
    rowClassName: { type: [String, Function] as PropType<ProTableProps['rowClassName']>, default: undefined },
    rowStyle: { type: [Object, Function] as PropType<ProTableProps['rowStyle']>, default: undefined },
    onRow: { type: Function as PropType<ProTableProps['onRow']>, default: undefined },
    columnsState: { type: Object as PropType<ProTableProps['columnsState']>, default: undefined },
    dateFormatter: { type: [String, Function, Boolean] as PropType<ProTableProps['dateFormatter']>, default: undefined },
    onChange: { type: Function as PropType<ProTableProps['onChange']>, default: undefined },
    onSubmit: { type: Function as PropType<ProTableProps['onSubmit']>, default: undefined },
    onReset: { type: Function as PropType<ProTableProps['onReset']>, default: undefined },
    onLoadingChange: { type: Function as PropType<ProTableProps['onLoadingChange']>, default: undefined },
    onRequestError: { type: Function as PropType<ProTableProps['onRequestError']>, default: undefined },
    tableRender: { type: Function as PropType<ProTableProps['tableRender']>, default: undefined },
    ghost: { type: Boolean, default: false },
    cardBordered: { type: [Boolean, Object] as PropType<ProTableProps['cardBordered']>, default: undefined },
    className: { type: [String, Array, Object] as PropType<ProTableProps['className']>, default: undefined },
    style: { type: Object as PropType<Record<string, any>>, default: undefined },
    tableProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    emptyText: { type: String, default: undefined },
    /** Inline editing engine — the ProComponents `editable` prop; `EditableProTable` configures it. */
    editable: { type: Object as PropType<ProTableEditableConfig>, default: undefined },
  },
  emits: [
    'change',
    'submit',
    'reset',
    'loading-change',
    'request-error',
    'sort-change',
    'filter-change',
    'selection-change',
    'page-change',
    'row-click',
    'update:dataSource',
    'update:columnsState',
    'editable-change',
    'values-change',
  ],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    /** The props bag read through `ProTableProps`, so every getter keeps its narrow type. */
    const p = () => props as unknown as ProTableProps<Record<string, any>>

    const tableRef = shallowRef<any>()
    const editFormRef = shallowRef<any>()

    /* ------------------------------------------------------------------ query state */

    const page = reactive<Required<ProRequestPageInfo>>({ current: 1, pageSize: 10, total: 0 })
    {
      const pg = p().pagination
      if (pg && typeof pg === 'object') {
        page.current = pg.current ?? pg.defaultCurrent ?? 1
        page.pageSize = pg.pageSize ?? pg.defaultPageSize ?? 10
      }
    }
    const sortState = ref<ProTableSort>({})
    const filterState = ref<ProTableFilter>({})
    /** Values the search form committed; only these reach `request` (ProComponents semantics). */
    const appliedSearch = ref<Record<string, any>>({})
    const density = ref<ProTableDensity>(props.size === 'large' ? 'large' : props.size === 'small' ? 'small' : 'default')
    const isFullScreen = ref(false)
    /** Working copy of the rows: what `request` returned, or the local `dataSource`. */
    const rows = ref<Record<string, any>[]>([])
    const remoteTotal = ref(0)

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
    const searchPayload = computed(() => applySearchTransform(searchColumns.value, appliedSearch.value))

    const requestParams = computed<Record<string, any>>(() => ({
      ...cleanParams(p().params ?? {}),
      ...cleanParams(searchPayload.value),
      ...(paginationEnabled.value ? { current: page.current, pageSize: page.pageSize } : {}),
    }))

    const requester = useProRequest<Record<string, any>>(
      ((params: Record<string, any>, _sort: unknown, _filter: unknown, signal?: AbortSignal) => {
        const request = p().request
        if (!isFunction(request)) return { data: [], success: true }
        return (request as NonNullable<ProTableProps['request']>)(
          params as ProRequestPageInfo & Record<string, any>,
          sortState.value,
          filterState.value,
          signal,
        )
      }) as ProRequest<Record<string, any>>,
      {
        params: requestParams,
        noCache: true,
        manual: true,
        onError: (error) => {
          // `onRequestError` is a declared prop, so calling it covers both `:on-request-error` and
          // `@request-error`; emitting as well would double-fire.
          p().onRequestError?.(error as Error)
        },
      },
    )

    const tableLoading = computed(() => (props.loading === undefined ? requester.loading.value : Boolean(props.loading)))
    watch(tableLoading, (value) => {
      p().onLoadingChange?.(value)
    })

    async function load(): Promise<void> {
      if (!hasRequest.value) return
      const result = await requester.run(requestParams.value)
      rows.value = result.data
      remoteTotal.value = result.total ?? result.data.length
    }

    /* ------------------------------------------------------------------ local filter / sort / paging */

    const processed = computed<Record<string, any>[]>(() => {
      if (hasRequest.value) return rows.value
      const columns = p().columns
      const filtered = filterRowsInMemory(rows.value, filterState.value, columns)
      return sortRowsInMemory(filtered, sortState.value, columns)
    })
    const currentTotal = computed(() => (hasRequest.value ? remoteTotal.value : processed.value.length))
    const displayRows = computed<Record<string, any>[]>(() => {
      if (!paginationEnabled.value) return processed.value
      const start = (page.current - 1) * page.pageSize
      return processed.value.slice(start, start + page.pageSize)
    })

    watch(
      () => props.dataSource,
      (incoming) => {
        if (hasRequest.value) return
        rows.value = Array.isArray(incoming) ? incoming : []
      },
      { immediate: true },
    )
    // Any part of the query (`params`, submitted search values, paging) re-fires the request.
    watch(
      requestParams,
      (next, prev) => {
        if (!hasRequest.value) return
        if (JSON.stringify(next) === JSON.stringify(prev)) return
        void load()
      },
      { deep: true },
    )

    /* ------------------------------------------------------------------ row identity */

    function keyOfRow(row: Record<string, any>, index: number): ProTableRowKey {
      return rowKeyOf(p().rowKey, row, index)
    }
    function keyOfDisplayed(row: Record<string, any>): ProTableRowKey {
      const index = displayRows.value.indexOf(row)
      return keyOfRow(row, index < 0 ? rows.value.indexOf(row) : index)
    }
    function indexOfRow(key: ProTableRowKey): number {
      return rows.value.findIndex((row, index) => String(keyOfRow(row, index)) === String(key))
    }
    function rowByKey(key: ProTableRowKey): Record<string, any> | undefined {
      const direct = rows.value.find((row, index) => String(keyOfRow(row, index)) === String(key))
      if (direct) return direct
      const field = p().childrenColumnName
      if (!field) return undefined
      const walk = (list: Record<string, any>[]): Record<string, any> | undefined => {
        for (const row of list) {
          const children = row[field]
          if (!Array.isArray(children)) continue
          const hit = children.find((child: Record<string, any>, index: number) => String(keyOfRow(child, index)) === String(key))
          if (hit) return hit
          const nested = walk(children)
          if (nested) return nested
        }
        return undefined
      }
      return walk(rows.value)
    }
    function syncRows(next: Record<string, any>[]) {
      rows.value = next
      if (hasRequest.value) remoteTotal.value = next.length
      emit('update:dataSource', next)
    }

    /* ------------------------------------------------------------------ columnsState */

    const columnStore = useColumnsState(() => p().columnsState, () => p().columns)
    const resolvedColumns = computed<ProColumns>(() =>
      applyColumnsState(p().columns, columnStore.state.value, {
        rows: displayRows.value,
        page: { current: page.current, pageSize: page.pageSize, total: currentTotal.value },
      }),
    )
    const leafColumns = computed(() => renderedColumnsOf(resolvedColumns.value))

    /* ------------------------------------------------------------------ row selection */

    const selectionConfig = computed<ProTableRowSelectionConfig | undefined>(() => {
      const value = p().rowSelection
      return value === false || value === undefined ? undefined : value
    })
    const isRadioSelection = computed(() => selectionConfig.value?.type === 'radio' || selectionConfig.value?.type === 'single')
    const selectedKeys = ref<ProTableRowKey[]>([])
    /** Key → row, so `getSelectedRows()` still answers for rows that left the page. */
    const selectedRowCache = ref<Record<string, Record<string, any>>>({})
    let syncingSelection = false

    function selectableOf(row: Record<string, any>, index: number): boolean {
      const config = selectionConfig.value
      if (!config?.getCheckboxProps) return true
      return config.getCheckboxProps(row, index)?.disabled !== true
    }
    function getSelectedRows(): Record<string, any>[] {
      return selectedKeys.value
        .map((key) => rowByKey(key) ?? selectedRowCache.value[String(key)])
        .filter((row): row is Record<string, any> => !!row)
    }
    function applySelection(keys: ProTableRowKey[], source: 'user' | 'props' | 'api' = 'api') {
      const next = keys.filter((key, index) => keys.findIndex((item) => String(item) === String(key)) === index)
      selectedKeys.value = next
      const selectedRows = next
        .map((key) => rowByKey(key))
        .filter((row): row is Record<string, any> => !!row)
      for (const row of selectedRows) selectedRowCache.value = { ...selectedRowCache.value, [String(keyOfDisplayed(row))]: row }
      if (source !== 'props') {
        selectionConfig.value?.onChange?.(next, selectedRows)
        emit('selection-change', next, selectedRows)
      }
    }
    watch(
      () => selectionConfig.value?.selectedRowKeys,
      (incoming) => {
        if (incoming) applySelection([...incoming], 'props')
      },
      { immediate: true, deep: true },
    )
    /** Push our key set into ElTable after every render; `syncingSelection` keeps the loop closed. */
    async function syncSelection() {
      const table = tableRef.value
      if (!table || !selectionConfig.value || isRadioSelection.value) return
      const keys = new Set(selectedKeys.value.map(String))
      syncingSelection = true
      displayRows.value.forEach((row, index) => {
        // `ignoreSelectable = false` keeps `getCheckboxProps({disabled})` rows out of the selection.
        table.toggleRowSelection(row, keys.has(String(keyOfRow(row, index))), false)
      })
      await nextTick()
      syncingSelection = false
    }
    watch([selectedKeys, displayRows], () => void syncSelection(), { flush: 'post' })

    function onTableSelectionChange(list: Record<string, any>[]) {
      if (syncingSelection) return
      const pageKeys = new Set(displayRows.value.map((row, index) => String(keyOfRow(row, index))))
      const chosen = new Set(list.map((row) => String(keyOfDisplayed(row))))
      const onScreen = displayRows.value
        .filter((row, index) => chosen.has(String(keyOfRow(row, index))))
        .map((row, index) => keyOfRow(row, index))
      const kept = selectionConfig.value?.preserveSelectedRowKeys ? selectedKeys.value.filter((key) => !pageKeys.has(String(key))) : []
      applySelection([...kept, ...onScreen], 'user')
    }
    function onSelectRow(list: Record<string, any>[], row: Record<string, any>) {
      const key = keyOfDisplayed(row)
      selectionConfig.value?.onSelect?.(row, list.some((item) => String(keyOfDisplayed(item)) === String(key)), getSelectedRows())
    }
    function onSelectAll(list: Record<string, any>[]) {
      selectionConfig.value?.onSelectAll?.(list.length > 0, list)
    }
    function clearSelected() {
      selectedKeys.value = []
      selectedRowCache.value = {}
      tableRef.value?.clearSelection?.()
      selectionConfig.value?.onChange?.([], [])
      emit('selection-change', [], [])
    }

    /* ------------------------------------------------------------------ editable */

    const editableConfig = computed(() => p().editable)
    const editingKeys = ref<ProTableRowKey[]>([])
    const drafts = reactive<Record<string, Record<string, any>>>({})

    function editableKeys(): ProTableRowKey[] {
      return editableConfig.value?.editableKeys ?? editingKeys.value
    }
    function isEditing(key: ProTableRowKey): boolean {
      return editableKeys().some((item) => String(item) === String(key))
    }
    function emitEditableKeys() {
      const keys = [...editableKeys()]
      const list = keys.map((key) => rowByKey(key)).filter((row): row is Record<string, any> => !!row)
      editableConfig.value?.onChange?.(keys, list)
      emit('editable-change', keys, list)
    }
    function seedDraft(key: ProTableRowKey) {
      const sKey = sanitizeRowKey(key)
      if (drafts[sKey]) return
      const row = rowByKey(key)
      if (row) drafts[sKey] = clone(toRaw(row))
    }
    function startEditable(keys: ProTableRowKey[]) {
      editingKeys.value = editableConfig.value?.type === 'single' ? keys.slice(-1) : [...keys]
      for (const key of editingKeys.value) seedDraft(key)
      emitEditableKeys()
    }
    function stopEditing(key: ProTableRowKey) {
      delete drafts[sanitizeRowKey(key)]
      editingKeys.value = editableKeys().filter((item) => String(item) !== String(key))
      emitEditableKeys()
    }
    function stopAllEditing(silent = false) {
      editingKeys.value = []
      for (const key of Object.keys(drafts)) delete drafts[key]
      if (!silent) emitEditableKeys()
    }
    function startRowEditable(key: ProTableRowKey) {
      if (editableConfig.value?.type === 'single') stopAllEditing(true)
      startEditable([...editableKeys().filter((item) => String(item) !== String(key)), key])
    }
    function cancelEditable(key: ProTableRowKey) {
      const row = rowByKey(key)
      const index = indexOfRow(key)
      void Promise.resolve(editableConfig.value?.onCancel?.(key, row ?? {}, row ?? {}, index)).then(() => stopEditing(key))
    }
    function endEditable(key?: ProTableRowKey, next?: Record<string, any>[]) {
      if (next) syncRows(next)
      if (key === undefined) {
        stopAllEditing()
        return
      }
      stopEditing(key)
    }
    function draftOf(key: ProTableRowKey): Record<string, any> | undefined {
      return drafts[sanitizeRowKey(key)]
    }
    function writeDraft(key: ProTableRowKey, path: Path, value: unknown) {
      const draft = draftOf(key)
      if (!draft) return
      setValue(draft, path, value)
      editableConfig.value?.onValuesChange?.(clone(draft), rows.value)
      emit('values-change', clone(draft), rows.value)
    }
    function columnEditable(column: ProSchema, row: Record<string, any>): boolean {
      const key = valueTypeKeyOf(column.valueType)
      if (key === 'option' || key === 'index' || key === 'indexBorder' || key === 'lazyLoad' || key === 'form') return false
      if (column.editable === false) return false
      if (isFunction(column.editable)) return Boolean(column.editable(row, undefined))
      return true
    }
    /** `ElForm` prop paths of one editing row — what `validateField` needs. */
    function editableFieldsOf(key: ProTableRowKey): string[] {
      const sKey = sanitizeRowKey(key)
      const row = rowByKey(key) ?? drafts[sKey] ?? {}
      const out: string[] = []
      for (const column of leafColumns.value) {
        if (!columnEditable(column.schema, row)) continue
        const path = columnPath(column.schema)
        if (path == null) continue
        out.push(`${sKey}.${dotPath(path)}`)
      }
      return out
    }
    function editableRules(column: ProSchema): any[] | undefined {
      const item = isFunction(column.formItemProps) ? undefined : column.formItemProps
      const rules = item?.rules
      if (Array.isArray(rules)) return rules
      if (rules) return [rules]
      if (item?.required) {
        const label = resolveTitle(column.label ?? column.title, column).text ?? ''
        return [{ required: true, message: t.value('form.validate.required', { label }) }]
      }
      return undefined
    }
    async function saveEditable(key: ProTableRowKey): Promise<boolean> {
      const draft = draftOf(key)
      if (!draft) return false
      const origin = rowByKey(key) ?? draft
      const index = indexOfRow(key)
      const fields = editableFieldsOf(key)
      if (fields.length && typeof editFormRef.value?.validateField === 'function') {
        const valid = await Promise.resolve(editFormRef.value.validateField(fields)).then(() => true).catch(() => false)
        if (!valid) {
          ElMessage.warning(t.value('table.editable.confirmSave'))
          return false
        }
      }
      const values = clone(draft)
      const result = await editableConfig.value?.onSave?.(key, values, clone(toRaw(origin)), index)
      if (result === false || result === null) return false
      const final = result && typeof result === 'object' ? { ...values, ...(result as Record<string, any>) } : values
      if (index >= 0) {
        const next = [...rows.value]
        next[index] = { ...next[index], ...final }
        syncRows(next)
      }
      stopEditing(key)
      return true
    }
    async function deleteRow(key: ProTableRowKey): Promise<boolean> {
      const row = rowByKey(key)
      if (!row) return false
      const result = await editableConfig.value?.onDelete?.(key, row)
      if (result === false) return false
      syncRows(rows.value.filter((item, index) => String(keyOfRow(item, index)) !== String(key)))
      stopEditing(key)
      if (selectedKeys.value.some((item) => String(item) === String(key))) {
        applySelection(selectedKeys.value.filter((item) => String(item) !== String(key)))
      }
      return true
    }
    watch(
      () => editableConfig.value?.editableKeys,
      (incoming) => {
        if (!incoming) return
        editingKeys.value = [...incoming]
        for (const key of incoming) seedDraft(key)
      },
      { deep: true, immediate: true },
    )

    /* ------------------------------------------------------------------ actionRef */

    function setPageInfo(info: Partial<ProRequestPageInfo>) {
      if (info.current !== undefined) page.current = info.current
      if (info.pageSize !== undefined) page.pageSize = info.pageSize
      if (info.total !== undefined) page.total = info.total
      emit('page-change', { ...page })
    }
    function getPageInfo(): ProRequestPageInfo {
      return { current: page.current, pageSize: page.pageSize, total: currentTotal.value }
    }
    function resetSearch() {
      sortState.value = {}
      filterState.value = {}
      page.current = 1
      tableRef.value?.clearFilter?.()
      tableRef.value?.clearSort?.()
      formInstance.value?.resetFields?.()
      // Whatever the form falls back to (`search.defaultValue` included) is the new query.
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
        sortState.value = {}
        filterState.value = {}
        page.current = 1
      }
      await load()
    }
    async function reloadAndRest(): Promise<void> {
      clearSelected()
      sortState.value = {}
      filterState.value = {}
      page.current = 1
      await load()
    }

    const action: ProTableActionType = {
      get pageInfo() {
        return getPageInfo()
      },
      reload,
      reloadAndRest,
      reset,
      setPageInfo,
      getPageInfo,
      clearSelected,
      setSelectedRows: (nextRows, keys) => {
        nextRows.forEach((row, index) => {
          const key = keys?.[index] ?? keyOfRow(row, index)
          selectedRowCache.value = { ...selectedRowCache.value, [String(key)]: row }
        })
        applySelection(keys && keys.length ? [...keys] : nextRows.map((row, index) => keyOfRow(row, index)))
      },
      getSelectedRows,
      getSelectedRowKeys: () => [...selectedKeys.value],
      getRows: () => displayRows.value,
      setRowData: (key, data) => {
        const index = rows.value.findIndex((row, rowIndex) => String(keyOfRow(row, rowIndex)) === String(key))
        if (index >= 0) rows.value[index] = { ...rows.value[index], ...data }
        const draft = draftOf(key)
        if (draft) Object.assign(draft, data)
      },
      startEditable: (key) => startRowEditable(key),
      endEditable: (key, nextRows) => endEditable(key, nextRows as Record<string, any>[] | undefined),
      cancelEditable,
      saveEditable,
      deleteRow,
      setEditableValue: (values) => syncRows([...values]),
      getEditableValue: () => rows.value,
    }

    const formInstance = shallowRef<any>()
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
      if (isFullScreen.value && typeof document !== 'undefined') document.documentElement.classList.remove('pro-table-full-screen')
    })

    expose({
      action,
      reload,
      reloadAndRest,
      reset,
      setPageInfo,
      clearSelected,
      getSelectedRows,
      startRowEditable,
      saveEditable,
      deleteRow,
      tableRef,
    })

    /* ------------------------------------------------------------------ table events */

    function emitChange(extra?: { currentRow?: Record<string, any> }) {
      const pageInfo: ProRequestPageInfo = { current: page.current, pageSize: page.pageSize, total: currentTotal.value }
      const sorter: ProTableSorterInfo = { prop: undefined, order: null }
      const entry = Object.entries(sortState.value)[0]
      if (entry) {
        sorter.prop = entry[0]
        sorter.field = entry[0]
        sorter.order = entry[1] === 'asc' ? 'ascending' : 'descending'
      }
      p().onChange?.(pageInfo, { ...filterState.value }, sorter, extra)
    }

    function onSortChange(payload: ProTableSorterInfo | ProTableSorterInfo[]) {
      sortState.value = toSortPayload(payload, p().columns)
      emit('sort-change', Array.isArray(payload) ? payload[0] ?? null : payload)
      if (hasRequest.value) void load()
      emitChange()
    }

    function onFilterChange(payload: Record<string, unknown>) {
      const next: ProTableFilter = {}
      for (const [key, values] of Object.entries(payload)) next[key] = (Array.isArray(values) ? values : []) as Array<string | number | boolean>
      filterState.value = next
      emit('filter-change', next)
      if (hasRequest.value) void load()
      emitChange()
    }

    function onRowClick(row: Record<string, any>, _column: unknown, event: MouseEvent) {
      const index = Math.max(0, displayRows.value.indexOf(row))
      p().onRow?.(row, index)?.onClick?.(event)
      if (p().expandable?.expandRowByClick) tableRef.value?.toggleRowExpansion?.(row)
      emit('row-click', row, index)
    }

    function onExpand(expanded: boolean, row: Record<string, any>) {
      p().expandable?.onExpand?.(expanded, row, displayRows.value)
    }

    /* ------------------------------------------------------------------ header / cell rendering */

    function filterOptionsOf(column: ProSchema) {
      const valueEnum = isFunction(column.valueEnum) ? column.valueEnum() : column.valueEnum
      return normalizeValueEnum(valueEnum).map((option) => ({ value: option.value, label: option.label }))
    }

    function cellValue(column: ProSchema, row: Record<string, any>, absoluteIndex: number): unknown {
      const key = valueTypeKeyOf(column.valueType)
      if (key === 'index' || key === 'indexBorder') return absoluteIndex + 1
      const path = columnPath(column)
      return path == null ? undefined : getValue(row, path)
    }

    function renderEditor(entry: RenderedColumn, key: ProTableRowKey): VNodeChild {
      const column = entry.schema
      const path = columnPath(column)
      const draft = draftOf(key)
      if (path == null || !draft) return null
      const item = isFunction(column.formItemProps) ? undefined : column.formItemProps
      const fieldProps = isFunction(column.fieldProps)
        ? column.fieldProps(draft, { type: 'form', record: draft, form: draft, isEditable: true, schema: column })
        : column.fieldProps
      return h(
        ElFormItem,
        {
          class: 'pro-table__editor-item',
          prop: `${sanitizeRowKey(key)}.${dotPath(path)}`,
          rules: editableRules(column),
          label: item?.label,
          inlineMessage: true,
        },
        () =>
          h(ProField, {
            class: 'pro-table__editor',
            valueType: column.valueType ?? 'text',
            type: 'form',
            mode: 'edit',
            modelValue: getValue(draft, path),
            record: draft,
            dataIndex: path,
            label: resolveTitle(column.label ?? column.title, column).text,
            fieldProps,
            valueEnum: column.valueEnum,
            request: column.request,
            params: column.params,
            renderFormItem: column.renderFormItem,
            readonly: column.readonly === true,
            plain: true,
            'onUpdate:modelValue': (value: any) => writeDraft(key, path, value),
          }),
      )
    }

    function renderCell(entry: RenderedColumn, row: Record<string, any>, pageIndex: number): VNodeChild {
      const column = entry.schema
      const absolute = paginationEnabled.value ? (page.current - 1) * page.pageSize + pageIndex : pageIndex
      const rowKey = keyOfRow(row, pageIndex)
      const editing = editableConfig.value !== undefined && isEditing(rowKey)
      if (editing && columnEditable(column, row)) return renderEditor(entry, rowKey)

      const custom = slots[entry.key] ?? column.render
      const value = cellValue(column, row, absolute)
      const field = h(ProField, {
        valueType: column.valueType ?? 'text',
        type: 'table',
        mode: 'read',
        value,
        record: row,
        index: absolute,
        label: resolveTitle(column.title, column).text,
        fieldProps: column.fieldProps,
        valueEnum: column.valueEnum,
        request: column.request,
        params: column.params,
        render: custom ? undefined : column.render,
        renderText: column.renderText,
        copyable: column.copyable ?? false,
        ellipsis: custom ? false : (column.ellipsis ?? false),
        tooltip: custom ? undefined : (column.tooltip as string | Record<string, any> | undefined),
        emptyText: column.emptyText === false ? false : column.emptyText,
        plain: true,
      })
      if (slots[entry.key]) return slots[entry.key]!({ dom: field, entity: row, index: absolute, action, schema: column })
      if (column.render) {
        let out = column.render(field, row, absolute, action, { ...column, index: absolute, isEditable: editing, originRow: row })
        if (column.ellipsis) out = renderEllipsis(out, column.ellipsis, String(value ?? ''))
        if (column.tooltip) out = renderTooltipTitle(out, column.tooltip)
        return out
      }
      return field
    }

    function headerPropsOf(column: ProSchema): Record<string, any> {
      const title = resolveTitle(column.title, column)
      if (!title.node && title.text !== undefined && column.tooltip === undefined) return { label: title.text }
      return {
        renderHeader: () => {
          const node = title.node ?? title.text ?? ''
          return column.tooltip ? renderTooltipTitle(node, column.tooltip) : node
        },
      }
    }

    function columnCommonProps(column: ProSchema): Record<string, any> {
      return {
        align: column.align,
        width: column.width,
        minWidth: column.minWidth,
        fixed: column.fixed === true ? 'left' : column.fixed,
        className: classNames('pro-table__column', column.className),
        labelClassName: classNames('pro-table__column-label', column.labelClassName),
        showOverflowTooltip: false,
      }
    }

    function renderLeaf(entry: RenderedColumn): VNodeChild {
      const column = entry.schema
      const filters = filtersOf(column, filterOptionsOf(column))
      const sortable = column.sorter !== undefined && column.sorter !== false
      return h(
        ElTableColumn,
        {
          ...columnCommonProps(column),
          ...headerPropsOf(column),
          key: entry.key,
          columnKey: entry.key,
          prop: columnPropOf(column),
          sortable: sortable ? 'custom' : false,
          filters: filters?.length ? filters : undefined,
        } as any,
        {
          default: (scope: { row: Record<string, any>; $index: number }) => renderCell(entry, scope.row, scope.$index),
        },
      )
    }

    function renderColumnNodes(columns: ProColumns | undefined, base = 0): VNodeChild[] {
      const out: VNodeChild[] = []
      ;(columns ?? []).forEach((column, index) => {
        if (!column) return
        const key = columnKeyOf(column, base + index)
        if (column.children?.length) {
          out.push(
            h(
              ElTableColumn,
              { ...columnCommonProps(column), ...headerPropsOf(column), key, columnKey: key } as any,
              { default: () => renderColumnNodes(column.children, base + index + 1) },
            ),
          )
          return
        }
        out.push(renderLeaf({ schema: column, key, index }))
      })
      return out
    }

    function renderSelectionColumn(): VNodeChild {
      const config = selectionConfig.value
      if (!config) return null
      const width = config.columnWidth ?? 48
      if (isRadioSelection.value) {
        return h(
          ElTableColumn,
          { width, align: 'center', columnKey: '__radio' } as any,
          {
            default: (scope: { row: Record<string, any>; $index: number }) =>
              h(
                ElRadio,
                {
                  class: 'pro-table__radio',
                  modelValue: selectedKeys.value.some((key) => String(key) === String(keyOfRow(scope.row, scope.$index))),
                  disabled: !selectableOf(scope.row, scope.$index),
                  'onUpdate:modelValue': () => applySelection([keyOfRow(scope.row, scope.$index)], 'user'),
                },
                () => '\u00a0',
              ),
          },
        )
      }
      return h(ElTableColumn, {
        type: 'selection',
        width,
        align: 'center',
        columnKey: '__selection',
        reserveSelection: config.preserveSelectedRowKeys === true,
        selectable: (row: Record<string, any>, index: number) => selectableOf(row, index),
      } as any)
    }

    function renderExpandColumn(): VNodeChild {
      const render = p().expandable?.expandedRowRender ?? p().expandedRowRender
      if (!render && !slots.expand) return null
      return h(ElTableColumn, { type: 'expand', columnKey: '__expand' } as any, {
        default: (scope: { row: Record<string, any>; $index: number }) =>
          slots.expand?.({ row: scope.row, index: scope.$index, action }) ?? render!(scope.row, scope.$index),
      })
    }

    /* ------------------------------------------------------------------ search / toolbar / pager */

    function handleSearchSubmit(values: Record<string, any>) {
      appliedSearch.value = values
      page.current = 1
      p().onSubmit?.(values)
      if (hasRequest.value) void load()
      emitChange()
    }
    function handleSearchReset(values: Record<string, any>) {
      // `reset` gives back the form's baseline, which is where `search.defaultValue` lives again.
      appliedSearch.value = values
      page.current = 1
      p().onReset?.(values)
      if (hasRequest.value) void load()
      emitChange()
    }

    function renderSearchForm(): VNodeChild {
      if (p().search === false || searchColumns.value.length === 0) return null
      const config = (p().search && typeof p().search === 'object' ? p().search : {}) as ProTableSearchConfig
      // Uncontrolled on purpose: `ProForm` owns the live values, `appliedSearch` owns what was
      // submitted, and `actionRef.reset()` walks the form instance to restore `initialValues`.
      const shared = {
        columns: searchColumns.value,
        initialValues: searchInitial.value,
        loading: tableLoading.value,
        dateFormatter: dateFormatterInput.value,
        onSubmit: handleSearchSubmit,
        onReset: handleSearchReset,
      }
      const node =
        filterType.value === 'light'
          ? h(LightFilter, { ...shared, popoverWidth: config.popoverWidth })
          : h(QueryFilter, {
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
            })
      return h('div', { class: 'pro-table__search' }, [node])
    }

    function onColumnStateChange(next: ProTableColumnsState) {
      columnStore.setState(next)
      emit('update:columnsState', next)
    }

    function toggleFullScreen(value: boolean) {
      isFullScreen.value = value
      if (typeof document === 'undefined') return
      const root = document.documentElement
      if (value && root.requestFullscreen) {
        void Promise.resolve(root.requestFullscreen()).catch(() => {})
        root.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) isFullScreen.value = false }, { once: true })
      } else if (!value && document.fullscreenElement) {
        void Promise.resolve(document.exitFullscreen()).catch(() => {})
      }
    }

    function toolBarNodes(): VNodeChild {
      const render = p().toolBarRender
      if (!render) return undefined
      return render(action, displayRows.value) as VNodeChild
    }

    function renderToolbar(): VNodeChild {
      const options = p().options
      const toolbar = p().toolbar
      const hasTitle = p().headerTitle !== undefined || slots.headerTitle !== undefined
      const hasExtras = p().toolBarRender !== undefined || slots.toolbar !== undefined
      if (options === false && toolbar === false && !hasTitle && !hasExtras) return null
      return h(ProTableToolbar, {
        headerTitle: slots.headerTitle?.({ action, rows: displayRows.value }) ?? p().headerTitle,
        options,
        toolbar: toolbar === false ? undefined : toolbar,
        columns: p().columns,
        state: columnStore.state.value,
        action,
        rows: displayRows.value,
        loading: tableLoading.value,
        size: density.value,
        fullScreen: isFullScreen.value,
        optionsRender: p().optionsRender,
        extra: toolBarNodes(),
        onSizeChange: (value: ProTableDensity) => {
          density.value = value
        },
        onFullScreenChange: toggleFullScreen,
        onStateChange: onColumnStateChange,
        onResetColumns: () => {
          columnStore.reset()
          emit('update:columnsState', columnStore.state.value)
        },
        onQuickSearch: (name: string, value: string) => {
          appliedSearch.value = { ...appliedSearch.value, [name]: value }
          page.current = 1
          if (hasRequest.value) void load()
        },
      }, {
        toolbar: () => slots.toolbar?.({ action, rows: displayRows.value }),
      })
    }

    function handlePageChange(current: number) {
      page.current = current
      emit('page-change', { ...page })
      if (hasRequest.value) void load()
      emitChange()
    }
    function handleSizeChange(size: number) {
      page.pageSize = size
      page.current = 1
      emit('page-change', { ...page })
      if (hasRequest.value) void load()
      emitChange()
    }

    function renderPagination(): VNodeChild {
      const config = p().pagination
      if (config === false) return null
      const merged = config ?? {}
      if (merged.hideOnSinglePage && currentTotal.value <= page.pageSize) return null
      // `layout` wins; otherwise the two booleans pick the `sizes` / `jumper` fragments, both on by default.
      const layout =
        merged.layout ??
        [
          merged.showSizeChanger === false ? '' : 'sizes',
          'prev',
          'pager',
          'next',
          merged.showQuickJumper === false ? '' : 'jumper',
        ]
          .filter(Boolean)
          .join(', ')
      return h(
        'div',
        {
          class: ['pro-table__pagination', `is-${merged.position ?? 'center'}`, props.sticky ? 'is-sticky' : ''],
          style: props.sticky ? stickyVars.value : undefined,
        },
        [
          merged.showTotal === false ? null : h('span', { class: 'pro-table__total' }, t.value('table.total', { total: currentTotal.value })),
          h(ElPagination, {
            class: 'pro-table__pager',
            currentPage: page.current,
            pageSize: page.pageSize,
            total: currentTotal.value,
            pageSizes: pageSizeOptionsOf(merged as Record<string, any>),
            layout,
            small: merged.small ?? props.size === 'small',
            background: merged.background !== false,
            hideOnSinglePage: false,
            'onUpdate:currentPage': handlePageChange,
            'onUpdate:pageSize': handleSizeChange,
          }),
        ],
      )
    }

    /* ------------------------------------------------------------------ render */

    function rowClassOf({ row, rowIndex }: { row: Record<string, any>; rowIndex: number }): string {
      const config = p().rowClassName
      const fromHook = p().onRow?.(row, rowIndex)?.class
      return classNames('pro-table__row', typeof config === 'function' ? config(row, rowIndex) : config, fromHook)
    }
    function rowStyleOf({ row, rowIndex }: { row: Record<string, any>; rowIndex: number }): Record<string, any> {
      const config = p().rowStyle
      const fromHook = p().onRow?.(row, rowIndex)?.style
      const base = typeof config === 'function' ? config(row, rowIndex) : config
      return { ...(base ?? {}), ...(fromHook ?? {}) }
    }

    function renderTable(): VNodeChild {
      const columns = [renderExpandColumn(), renderSelectionColumn(), ...renderColumnNodes(resolvedColumns.value)]
      const expandable = p().expandable
      const table = h(
        ElTable,
        {
          ref: tableRef,
          data: displayRows.value,
          rowKey: (row: Record<string, any>, index: number) => keyOfRow(row, index),
          tableLayout: p().tableLayout ?? (props.scroll?.x ? 'fixed' : 'auto'),
          size: density.value,
          border: props.bordered,
          loading: tableLoading.value,
          emptyText: p().emptyText,
          rowClassName: rowClassOf,
          rowStyle: rowStyleOf,
          treeProps: p().childrenColumnName ? { children: p().childrenColumnName } : undefined,
          defaultExpandAll: props.defaultExpandAllRows,
          expandRowKeys: expandable?.expandedRowKeys,
          maxHeight: props.scroll?.y,
          style: props.scroll?.x ? { width: typeof props.scroll.x === 'number' ? `${props.scroll.x}px` : props.scroll.x } : undefined,
          class: classNames('pro-table__table', { 'is-sticky': props.sticky !== undefined && props.sticky !== false, 'is-select-none': selectionConfig.value?.hideSelectAll === true }),
          onSortChange,
          onFilterChange,
          onSelectionChange: onTableSelectionChange,
          onSelect: onSelectRow,
          onSelectAll: onSelectAll,
          onRowClick,
          onExpand,
          ...(props.tableProps ?? {}),
        } as any,
        {
          default: () => columns.filter(Boolean),
          ...(slots.empty ? { empty: () => slots.empty?.({ action, rows: displayRows.value }) } : {}),
          ...(slots.append ? { append: () => slots.append?.() } : {}),
        },
      )
      const pagination = p().pagination
      const position = (pagination && typeof pagination === 'object' ? pagination.position : undefined) ?? 'bottom'
      const pager = renderPagination()
      return h('div', { class: 'pro-table__table-area' }, [
        position === 'top' || position === 'both' ? pager : null,
        h('div', { class: 'pro-table__scroll', style: { ...(props.scroll?.x ? { overflowX: 'auto' } : {}), ...stickyVars.value } }, [table]),
        position === 'top' ? null : pager,
        position === 'both' ? pager : null,
      ])
    }

    function renderAlertBar(): VNodeChild {
      const config = selectionConfig.value
      if (!config || selectedKeys.value.length === 0) return null
      const info = { selectedRowKeys: [...selectedKeys.value], selectedRows: getSelectedRows(), onRemoveSelected: clearSelected }
      const alertRender = p().tableAlertRender
      const optionRender = p().tableAlertOptionRender
      return h('div', { class: 'pro-table__alert' }, [
        h('div', { class: 'pro-table__alert-info' }, [
          alertRender
            ? alertRender(info)
            : h(
                'span',
                { class: 'pro-table__alert-text' },
                `${t.value('table.alert.selected')} ${info.selectedRowKeys.length} ${t.value('table.alert.items')}`,
              ),
        ]),
        h('div', { class: 'pro-table__alert-options' }, [
          optionRender
            ? optionRender(info)
            : h(ElButton, { link: true, type: 'primary', class: 'pro-table__alert-clear', onClick: () => clearSelected() }, () =>
                t.value('table.alert.clear'),
              ),
        ]),
      ])
    }

    /** `sticky` offsets: the header sticks at `offsetHeader`, the pager at `offsetScroll`. */
    const stickyConfig = computed(() => (props.sticky && typeof props.sticky === 'object' ? props.sticky : {}))
    const stickyVars = computed<Record<string, string>>(() => ({
      '--pro-table-sticky-header': `${stickyConfig.value.offsetHeader ?? 0}px`,
      '--pro-table-sticky-scroll': `${stickyConfig.value.offsetScroll ?? 0}px`,
    }))

    const cardBordered = computed(() => {
      const value = p().cardBordered
      if (value === undefined || value === false) return { header: false, body: false }
      if (value === true) return { header: true, body: true }
      return { header: value.header !== false, body: value.body !== false }
    })

    return () => {
      const tableArea = renderTable()
      const shellContent: VNodeChild = editableConfig.value
        ? h(
            ElForm,
            {
              ref: editFormRef,
              model: drafts,
              class: 'pro-table__edit-form',
              labelWidth: '0',
              inlineMessage: true,
            },
            () => [tableArea],
          )
        : tableArea
      const shell = h('div', { class: 'pro-table__table-shell' }, [shellContent])
      const tableRender = p().tableRender
      const body = tableRender ? tableRender(action, shell, displayRows.value) : shell
      return h(
        'div',
        {
          class: [
            'pro-table',
            props.className,
            {
              'pro-table--bordered': props.bordered,
              'pro-table--ghost': props.ghost,
              'is-full-screen': isFullScreen.value,
            },
          ],
          style: props.style,
        },
        [
          renderSearchForm(),
          h('div', { class: classNames('pro-table__card', { 'is-bordered': cardBordered.value.body || props.bordered, 'is-ghost': props.ghost }) }, [
            renderToolbar(),
            renderAlertBar(),
            body,
          ]),
        ],
      )
    }
  },
})

export type ProTableInstance = InstanceType<typeof ProTableBase>
