import { withInstall } from '../utils'
import { ProTableBase } from './ProTable'
import { EditableProTableBase } from './EditableProTable'
import { ProTableToolbar as ProTableToolbarBase } from './Toolbar'
import { ProTableColumnSetting as ProTableColumnSettingBase } from './ColumnSetting'

import './style/index.scss'

/** Schema driven table: `request` + `columns` + generated search form + toolbar. */
export const ProTable = withInstall(ProTableBase, 'ProTable')
/** `ProTable` with inline row editing and a `v-model`-able row list. */
export const EditableProTable = withInstall(EditableProTableBase, 'EditableProTable')
/** The card header row (title + 刷新 / 密度 / 列设置 / 全屏), exported for custom shells. */
export const ProTableToolbar = withInstall(ProTableToolbarBase, 'ProTableToolbar')
/** The 列设置 panel, exported so it can live in a drawer instead of a popover. */
export const ProTableColumnSetting = withInstall(ProTableColumnSettingBase, 'ProTableColumnSetting')

/** Everything the root `app.use()` registers from this module. */
export const tableComponents = [ProTable, EditableProTable, ProTableToolbar, ProTableColumnSetting]

export { ProTableBase, EditableProTableBase, ProTableToolbarBase, ProTableColumnSettingBase }
export { renderedColumnsOf } from './ProTable'
export {
  applyColumnsState,
  defaultColumnsState,
  moveOrder,
  settingItemsOf,
  useColumnsState,
  type ColumnsStateStore,
  type ColumnSettingItem,
} from './useColumnsState'
export {
  applySearchTransform,
  columnKeyOf,
  columnPropOf,
  filterRowsInMemory,
  filtersOf,
  flattenColumns,
  isDateValueType,
  pageSizeOptionsOf,
  rowKeyOf,
  sanitizeRowKey,
  searchableColumnsOf,
  searchInitialValues,
  sortRowsInMemory,
  toSortPayload,
} from './utils'
export * from './types'
export type { ProTableDensity } from './Toolbar'
export type { ProTableInstance } from './ProTable'
export type { EditableProTableInstance } from './EditableProTable'
