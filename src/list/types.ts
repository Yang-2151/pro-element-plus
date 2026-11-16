import type { VNodeChild } from 'vue'
import type { ProSchema } from '../core/types'
import type {
  ProTableActionType,
  ProTableOptionConfig,
  ProTablePaginationProp,
  ProTableRequestLike,
  ProTableRowKeyProp,
  ProTableRowSelectionConfig,
  ProTableSearchConfig,
} from '../table/types'

/**
 * Where one part of a list item comes from: a `dataIndex` looked up in `columns`, a full column
 * schema, or a render function given the row plus whatever the default rendering produced.
 */
export type ProListField = string | ProSchema | ((row: Record<string, any>, index: number, defaultDom: VNodeChild) => VNodeChild)

/** `ElCol` props applied to every item when `grid` is on. */
export interface ProListGridConfig {
  span?: number
  xs?: number | { span: number; offset?: number }
  sm?: number | { span: number; offset?: number }
  md?: number | { span: number; offset?: number }
  lg?: number | { span: number; offset?: number }
  xl?: number | { span: number; offset?: number }
  offset?: number
}

/** Header strip of a list: heading, sub-heading, leading avatar and the action row. */
export interface ProListToolbarConfig {
  title?: string | VNodeChild
  subTitle?: string | VNodeChild
  /** Image source, or `ElAvatar` props. */
  avatar?: string | { src?: string; [key: string]: any }
  /** Nodes aligned to the right of the header, before the reload button. */
  actions?: VNodeChild[] | ((rows: Record<string, any>[], action: ProTableActionType) => VNodeChild[])
  /** Rendered below the header row, e.g. a filter chip group. */
  header?: VNodeChild | ((rows: Record<string, any>[], action: ProTableActionType) => VNodeChild)
}

export interface ProListProps<T = Record<string, any>> {
  /** Field dictionary. Items read their meta parts out of it, and the leftovers render as a detail row. */
  columns?: ProSchema[]
  request?: ProTableRequestLike
  /** Rows used instead of `request`; the list then pages and filters locally. */
  dataSource?: T[]
  params?: Record<string, any>
  rowKey?: ProTableRowKeyProp
  pagination?: ProTablePaginationProp
  search?: false | ProTableSearchConfig
  /** Shorthand for `search: { filterType: 'light' }`. */
  lightFilter?: boolean
  filterType?: 'query' | 'light'
  formRef?: any
  actionRef?: any
  toolBarRender?: (action: ProTableActionType<T>, rows: T[]) => VNodeChild[]
  toolbar?: ProListToolbarConfig | false
  options?: false | ProTableOptionConfig
  headerTitle?: string | VNodeChild
  dateFormatter?: 'string' | 'number' | false | ((value: any, type: string) => any)
  loading?: boolean
  onRequestError?: (error: Error) => void
  onLoadingChange?: (loading: boolean) => void
  onSubmit?: (params: Record<string, any>) => void
  onReset?: (params: Record<string, any>) => void

  /** `list` is a vertical row per record, `card` puts each item in its own `ProCard`. */
  type?: 'list' | 'card'
  /** Hide the header strip even when a title is present. */
  showHeader?: boolean
  /** Item heading. Defaults to the first `columns` entry that is not used elsewhere. */
  itemTitle?: ProListField
  subTitle?: ProListField
  /** Leading image; a string or `text` value renders as `ElAvatar`. */
  avatar?: ProListField
  /** Free text under the heading. */
  description?: ProListField
  /** Body of the item; defaults to the columns not consumed by the meta fields. */
  content?: ProListField
  /** Trailing text link(s), e.g. `编辑 / 删除`. */
  actions?: ProListField
  /** Top-right corner of the item. */
  extra?: ProListField
  /** Stack the meta block vertically inside the item. */
  itemLayout?: 'horizontal' | 'vertical'
  /** Lay items out in a responsive grid instead of one per row. */
  grid?: boolean
  gridProps?: ProListGridConfig
  /** Props forwarded to the `ProCard` wrapping each item in `card` mode. */
  itemCardProps?: Record<string, any>
  /** Replace the whole item node. */
  renderItem?: (row: T, index: number, defaultNode: VNodeChild) => VNodeChild
  rowSelection?: false | ProTableRowSelectionConfig<T>
  rowClassName?: string | ((record: T, index: number) => string)
  onRowClick?: (record: T, index: number) => void
  /** Node rendered under the last item — pagination, a 加载更多 button, nothing at all. */
  loadMore?: VNodeChild | ((rows: T[], action: ProTableActionType<T>) => VNodeChild)
  bordered?: boolean
  /** Transparent card, for embedding a list in another surface. */
  ghost?: boolean
  className?: string | string[] | Record<string, boolean>
  style?: Record<string, any>
  emptyText?: string
}

export type { ProTableActionType as ProListActionType }
