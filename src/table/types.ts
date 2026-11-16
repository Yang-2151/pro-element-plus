import type { Ref, VNodeChild } from 'vue'
import type {
  ProColumns,
  ProCoreActionType,
  ProPersistenceType,
  ProRequest,
  ProRequestPageInfo,
  ProRequestResult,
  ProSchema,
} from '../core/types'
import type { ProFormSpanSize } from '../form/responsive'

/* ---------------------------------------------------------------------------------------------
 * row identity / selection
 * ------------------------------------------------------------------------------------------ */

export type ProTableRowKey = string | number

/** `rowKey` accepts a field name or a function, exactly like ProComponents. */
export type ProTableRowKeyProp = string | ((record: Record<string, any>, index: number) => ProTableRowKey)

export type ProTableSortOrder = 'asc' | 'desc'

/** `{ [columnKey]: 'asc' | 'desc' }`, the payload `request` receives as its second argument. */
export type ProTableSort = Record<string, ProTableSortOrder>

/** `{ [columnKey]: checkedValues }`, the third `request` argument. */
export type ProTableFilter = Record<string, Array<string | number | boolean>>

export interface ProTableRowSelectionConfig<T = Record<string, any>> {
  /** `multiple` (checkboxes, the default) or `radio` / `single` for one row at a time. */
  type?: 'multiple' | 'checkbox' | 'radio' | 'single'
  /** Controlled selection; pair with `onChange` to own the keys from the parent. */
  selectedRowKeys?: ProTableRowKey[]
  /** Keys the table starts with when `selectedRowKeys` is not bound. */
  defaultSelectedRowKeys?: ProTableRowKey[]
  /** Keep selections that are not on the current page, the ProComponents namesake. */
  preserveSelectedRowKeys?: boolean
  /** Per-row checkbox props; `{ disabled: true }` greys the row out. */
  getCheckboxProps?: (record: T, index: number) => { disabled?: boolean; checked?: boolean } | Record<string, any>
  /** Width of the generated selection column. */
  columnWidth?: number | string
  /** Hide the header checkbox / select-all. */
  hideSelectAll?: boolean
  onChange?: (selectedRowKeys: ProTableRowKey[], selectedRows: T[]) => void
  onSelect?: (record: T, selected: boolean, rows: T[]) => void
  onSelectAll?: (selected: boolean, rows: T[]) => void
}

/* ---------------------------------------------------------------------------------------------
 * pagination / toolbar / column state
 * ------------------------------------------------------------------------------------------ */

export interface ProTablePaginationConfig {
  current?: number
  pageSize?: number
  total?: number
  defaultCurrent?: number
  defaultPageSize?: number
  /** Selectable page sizes; ProComponents calls this `pageSizeOptions`, Element Plus `page-sizes`. */
  pageSizeOptions?: number[]
  /** Alias of `pageSizeOptions`, kept for the Element Plus vocabulary. */
  pageSizeSizes?: number[]
  showSizeChanger?: boolean
  showQuickJumper?: boolean
  hideOnSinglePage?: boolean
  /** Render the compact pager. */
  small?: boolean
  background?: boolean
  /** `'total' | 'sizes' | 'prev, pager, next' | 'jumper'` fragments forwarded to `ElPagination`. */
  layout?: string
  /** Emit a `total` fragment (`共 {total} 条`) from the locale. */
  showTotal?: boolean
  position?: 'top' | 'bottom' | 'both'
}

export type ProTablePaginationProp = false | ProTablePaginationConfig

export interface ProTableOptionConfig {
  /** Show the 刷新 button. */
  reload?: boolean
  /** Show the 密度 menu. */
  density?: boolean
  /** Show the 列设置 popover; `false` hides it. */
  setting?: boolean
  /** Show the 全屏 button. */
  fullScreen?: boolean
  /** Show the toolbar quick-search box; `name` is the key it writes into the search values. */
  search?: boolean | { name?: string; placeholder?: string }
  /** Extra `ElTooltip` content for the 全屏 button. */
  fullScreenTooltip?: string
  /** Node appended after the option buttons; `optionsRender` still gets the last word. */
  extra?: VNodeChild
}

export interface ProTableToolbarConfig {
  /** Rendered above the option row, e.g. a statistic strip. */
  header?: VNodeChild | ((rows: Record<string, any>[], action: ProTableActionType) => VNodeChild)
  /** Inline styles for the toolbar root. */
  style?: Record<string, any>
  /** Columns the `header` node is laid out in; `true` is a sensible 2-up default. */
  cardMultiple?: number | boolean
  /** Put the option row on its own line under the title. */
  multipleLine?: boolean
}

/** One entry of `columnsState`: what the column-setting panel edits. */
export interface ProTableColumnState {
  show?: boolean
  fixed?: 'left' | 'right' | false
  /** Sort weight; columns with an order are re-arranged by it. */
  order?: number
  /** Locked in the panel — the user cannot toggle it. */
  disable?: boolean
}

export type ProTableColumnsState = Record<string, ProTableColumnState>

export interface ProTableColumnsStateConfig {
  defaultValue?: ProTableColumnsState
  /** Controlled state; when present it wins over the internal one. */
  value?: ProTableColumnsState
  onChange?: (state: ProTableColumnsState) => void
  /** Storage key. Persistence only happens while this is set. */
  persistenceKey?: string
  /** Overrides the provider's `persistentStorage` for this table. */
  persistenceType?: ProPersistenceType
  /** Extra segment appended to the storage key so two tables can share one namespace. */
  databases?: string
}

/* ---------------------------------------------------------------------------------------------
 * search
 * ------------------------------------------------------------------------------------------ */

export interface ProTableSearchConfig {
  /** `'query'` renders a `QueryFilter`, `'light'` a `LightFilter`. */
  filterType?: 'query' | 'light'
  labelWidth?: string | number
  defaultCollapsed?: boolean
  collapsed?: boolean
  span?: ProFormSpanSize
  collapseRender?: (collapsed: boolean, hiddenCount: number) => VNodeChild
  searchText?: string
  resetText?: string
  showHiddenCount?: boolean
  ignoreRules?: boolean
  inline?: boolean
  collapsable?: boolean
  /** Values the generated form starts (and resets) from. */
  initialValues?: Record<string, any>
  /** Overrides the searchable columns; defaults to the ones derived from `columns`. */
  columns?: ProColumns
  /** Popover width for the light filter. */
  popoverWidth?: number
  onCollapsedChange?: (collapsed: boolean) => void
}

/* ---------------------------------------------------------------------------------------------
 * expandable / row hooks
 * ------------------------------------------------------------------------------------------ */

export interface ProTableExpandableConfig<T = Record<string, any>> {
  /** Controlled expanded row keys. */
  expandedRowKeys?: ProTableRowKey[]
  defaultExpandedRowKeys?: ProTableRowKey[]
  /** Toggle the row by clicking anywhere on it, not just the caret. */
  expandRowByClick?: boolean
  /** `false` opts a row out of expanding. */
  rowExpandable?: (record: T, index: number) => boolean
  /** Function form of the `expand` slot. */
  expandedRowRender?: (record: T, index: number) => VNodeChild
  onExpand?: (expanded: boolean, record: T, rows: T[]) => void
}

/** `onRow` returns native props for the row; class/style fold into `rowClassName` / `rowStyle`. */
export type ProTableRowProps = Record<string, any>

/* ---------------------------------------------------------------------------------------------
 * request / action
 * ------------------------------------------------------------------------------------------ */

export type ProTableRequest<T = Record<string, any>> = (
  params: ProRequestPageInfo & Record<string, any>,
  sort: ProTableSort,
  filter: ProTableFilter,
  signal?: AbortSignal,
) => Promise<ProRequestResult<T> | T[] | undefined> | ProRequestResult<T> | T[] | undefined

/** `ProRequest` is looser (it types `sort` as the Element Plus sorter bag); this is the shape ProComponents documents. */
export type ProTableRequestLike = ProRequest | ProTableRequest

export interface ProTableActionType<T = Record<string, any>> extends ProCoreActionType<T> {
  /** Live paging snapshot, the ProComponents `actionRef.current.pageInfo`. */
  readonly pageInfo: ProRequestPageInfo
  /** Re-run `request`; `reset: true` first clears the page, filters and selection. */
  reload: (pageInfo?: Partial<ProRequestPageInfo>, reset?: boolean) => Promise<void>
  /** Back to page one and drop the selection, then reload. */
  reloadAndRest: () => Promise<void>
  /** Clear the search form and reload. */
  reset: () => void
  setPageInfo: (info: Partial<ProRequestPageInfo>) => void
  getPageInfo: () => ProRequestPageInfo
  clearSelected: () => void
  setSelectedRows: (rows: T[], keys: ProTableRowKey[]) => void
  getSelectedRows: () => T[]
  getSelectedRowKeys: () => ProTableRowKey[]
  /** Current rows, after local filter / sort / pagination. */
  getRows: () => T[]
  setRowData: (key: ProTableRowKey, data: Partial<T>) => void
  /** Present when the action object comes from an `EditableProTable`. */
  startEditable?: (key: ProTableRowKey, index?: number) => void
  endEditable?: (key?: ProTableRowKey, rows?: T[]) => void
  cancelEditable?: (key: ProTableRowKey) => void
  setEditableValue?: (values: T[]) => void
  getEditableValue?: () => T[]
  saveEditable?: (key: ProTableRowKey) => Promise<boolean>
  deleteRow?: (key: ProTableRowKey) => Promise<boolean>
}

/** Imperative handle: pass a `ref()` (or a callback) to `actionRef`. */
export type ProTableActionRef<T = Record<string, any>> =
  | Ref<ProTableActionType<T> | undefined>
  | ((action: ProTableActionType<T>) => void)

/* ---------------------------------------------------------------------------------------------
 * editable
 * ------------------------------------------------------------------------------------------ */

export type ProTableEditableKey = ProTableRowKey

export interface ProTableEditableConfig<T = Record<string, any>> {
  /** `'multiple'` (default) lets several rows be edited at once, `'single'` only one. */
  type?: 'multiple' | 'single'
  /** Controlled editable row keys. */
  editableKeys?: ProTableEditableKey[]
  onSave?: (
    rowKey: ProTableEditableKey,
    row: T,
    originRow: T,
    index: number,
  ) => Promise<false | null | undefined | void | T> | false | void
  onCancel?: (rowKey: ProTableEditableKey, row: T, originRow: T, index: number) => Promise<any> | any
  onDelete?: (rowKey: ProTableEditableKey, row: T) => Promise<any> | any
  /** Fires whenever the set of editable keys changes. */
  onChange?: (editableKeys: ProTableEditableKey[], editableRows: T[]) => void
  /** Fires on every keystroke inside an editing row. */
  onValuesChange?: (changedRow: Partial<T>, rows: T[]) => void
  /** Replace the default 编辑 / 保存 / 取消 / 删除 buttons. */
  actionRender?: (
    row: T,
    config: { index: number; editableKeys: ProTableEditableKey[]; rowKey: ProTableEditableKey },
    action: ProTableActionType<T>,
    defaultDoms: Record<'edit' | 'save' | 'cancel' | 'delete', VNodeChild>,
  ) => VNodeChild[]
  /** Only rows for which this returns `true` can enter edit mode. */
  editRowByKey?: (key: ProTableEditableKey) => T | undefined
}

export interface ProTableRecordCreatorProps<T = Record<string, any>> {
  position?: 'top' | 'bottom'
  /** The seed row, or a factory. A temp key is written into `rowKey` automatically. */
  record?: T | (() => T)
  creatorButtonText?: string
  /** Props forwarded to the 添加一行 `ElButton`. */
  newRecordType?: 'dataSource' | 'tensor'
  icon?: VNodeChild
}

/* ---------------------------------------------------------------------------------------------
 * props
 * ------------------------------------------------------------------------------------------ */

export interface ProTableProps<T = Record<string, any>> {
  columns: ProColumns
  request?: ProTableRequestLike
  dataSource?: T[]
  params?: Record<string, any>
  rowKey?: ProTableRowKeyProp
  pagination?: ProTablePaginationProp
  search?: false | ProTableSearchConfig
  lightFilter?: boolean
  filterType?: 'query' | 'light'
  formRef?: Ref<any> | ((instance: any) => void)
  actionRef?: ProTableActionRef<T>
  toolBarRender?: (action: ProTableActionType<T>, rows: T[]) => VNodeChild[]
  toolbar?: ProTableToolbarConfig | false
  options?: false | ProTableOptionConfig
  headerTitle?: string | VNodeChild
  optionsRender?: (dom: VNodeChild, action: ProTableActionType<T>, defaultDoms: ProTableOptionDoms) => VNodeChild
  rowSelection?: false | ProTableRowSelectionConfig<T>
  tableAlertRender?: (info: { selectedRowKeys: ProTableRowKey[]; selectedRows: T[]; onRemoveSelected: () => void }) => VNodeChild
  tableAlertOptionRender?: (info: { selectedRowKeys: ProTableRowKey[]; selectedRows: T[]; onRemoveSelected: () => void }) => VNodeChild
  tableLayout?: 'fixed' | 'auto'
  size?: 'large' | 'middle' | 'small' | 'default'
  bordered?: boolean
  loading?: boolean
  sticky?: boolean | { offsetHeader?: number; offsetScroll?: number }
  scroll?: { x?: number | string | true; y?: number | string }
  expandable?: ProTableExpandableConfig<T>
  /** Alias of `expandable.expandedRowRender`, matching the ProComponents prop name. */
  expandedRowRender?: (record: T, index: number) => VNodeChild
  defaultExpandAllRows?: boolean
  /** Field holding child rows; turns the table into a tree, the EditableProTable namesake. */
  childrenColumnName?: string
  rowClassName?: string | ((record: T, index: number) => string)
  rowStyle?: Record<string, any> | ((record: T, index: number) => Record<string, any>)
  onRow?: (record: T, index: number) => ProTableRowProps
  columnsState?: ProTableColumnsStateConfig
  /** Inline editing engine. `EditableProTable` fills this in; `ProTable` uses it directly too. */
  editable?: ProTableEditableConfig<T>
  dateFormatter?: 'string' | 'number' | false | ((value: any, type: string) => any)
  onChange?: (pagination: ProRequestPageInfo, filter: ProTableFilter, sorter: ProTableSorterInfo, extra?: { currentRow?: T }) => void
  onSubmit?: (params: Record<string, any>) => void
  onReset?: (params: Record<string, any>) => void
  onLoadingChange?: (loading: boolean) => void
  onRequestError?: (error: Error) => void
  /** Wrap the table + pager, the ProComponents `tableRender` escape hatch. */
  tableRender?: (action: ProTableActionType<T>, dom: VNodeChild, rows: T[]) => VNodeChild
  ghost?: boolean
  cardBordered?: boolean | { header?: boolean; body?: boolean }
  className?: string | string[] | Record<string, boolean>
  style?: Record<string, any>
  /** Anything else the inner `ElTable` should receive. */
  tableProps?: Record<string, any>
  emptyText?: string
}

export interface ProTableSorterInfo {
  /** Element Plus payload, kept for the `onChange` contract. */
  prop?: string
  order?: 'ascending' | 'descending' | null
  column?: Record<string, any>
  field?: string
}

export interface ProTableOptionDoms {
  reload: VNodeChild
  density: VNodeChild
  setting: VNodeChild
  fullScreen: VNodeChild
}

/* ---------------------------------------------------------------------------------------------
 * internal
 * ------------------------------------------------------------------------------------------ */

/** A column after the `columnsState` + `hideInTable` passes, ready to be rendered. */
export interface ResolvedTableColumn {
  schema: ProSchema
  /** Slot / storage / `column-key` identity. */
  key: string
  /** Fixed value after the state merge. */
  fixed?: 'left' | 'right' | false
  width?: number | string
  minWidth?: number | string
  level: number
  children: ResolvedTableColumn[]
}

export type { ProColumns, ProRequestPageInfo, ProSchema }
