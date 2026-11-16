import type { CSSProperties, VNode, VNodeChild } from 'vue'
import type { ProColumns, ProCoreActionType, ProRequestPageInfo, ProRequestSorter, ProSchema } from '../core/types'

/** Headings accept a string, a VNode or a render function — ProComponents' `ReactNode` shim. */
export type ProDescriptionsTitle = string | VNode | ((schema: ProSchema) => VNodeChild)

/** `extra` payload of the toolbar. */
export type ProDescriptionsExtra = string | VNode | (() => VNodeChild)

/** Rows may be a single record or a list; a list renders one description block per record. */
export type ProDescriptionsData = Record<string, any> | Record<string, any>[]

/** Result of `request`; `data` is normalised from a single object or an array. */
export interface ProDescriptionsRequestResult {
  data?: ProDescriptionsData
  success?: boolean
  total?: number
  message?: string
}

/** The `request` contract of ProDescriptions: filter values in `params`, ordering in `sort`, filters in `filter`. */
export type ProDescriptionsRequest = (
  params: ProRequestPageInfo & Record<string, any>,
  sort: ProRequestSorter | ProRequestSorter[],
  filter: Record<string, unknown>,
) => Promise<ProDescriptionsRequestResult | ProDescriptionsData> | ProDescriptionsRequestResult | ProDescriptionsData

/** Labels of the inline-edit action column. */
export interface ProDescriptionsEditableText {
  /** Text of the "start editing" link, default `编辑`. */
  editText?: string
  /** Text of the save link, default `保存`. */
  saveText?: string
  /** Text of the cancel link, default `取消`. */
  cancelText?: string
  /** Text of the delete link, default `删除`. */
  deleteText?: string
}

/** Nodes of the built-in edit actions, handed to `actionRender` so callers can reorder them. */
export interface ProDescriptionsEditableActionDom {
  edit?: VNodeChild
  save?: VNodeChild
  cancel?: VNodeChild
  delete?: VNodeChild
}

/** `editable` config of ProDescriptions — drives the inline edit of description items. */
export interface ProDescriptionsEditableConfig {
  /** Controlled set of rows in edit mode. */
  editableKeys?: Array<string | number>
  /** Rows that start in edit mode. */
  defaultEditableKeys?: Array<string | number>
  /** Called on save with the merged row and the untouched original. */
  onSave?: (key: string | number, row: Record<string, any>, originRow: Record<string, any>) => unknown
  /** Called on cancel, after the draft is thrown away. */
  onCancel?: (key: string | number, row: Record<string, any>) => unknown
  /** Called on delete; the row is removed when it resolves. */
  onDelete?: (key: string | number, row: Record<string, any>) => unknown
  /** Mirror of the internal editable keys, for uncontrolled use. */
  editableKeysSync?: (keys: Array<string | number>) => void
  /** Reorders / replaces the built-in action links of an editable row. */
  actionRender?: (
    row: Record<string, any>,
    config: ProDescriptionsEditableConfig,
    dom: ProDescriptionsEditableActionDom,
    index?: number,
  ) => VNodeChild
  /** Props of the wrapper that holds the inline editors, merged onto the content cell. */
  formProps?: Record<string, any>
  /** Item-level config (rules, required, label) applied to each inline editor by the caller. */
  formItemProps?: ProSchema['formItemProps']
  /** Overrides of the action labels. */
  text?: ProDescriptionsEditableText
}

/** Attributes returned by `onRow`, merged onto every `<tr>` of that record. */
export type ProDescriptionsRowAttrs = Record<string, any> & {
  class?: string | Record<string, boolean> | Array<string | Record<string, boolean>>
  style?: CSSProperties
  onClick?: (e: MouseEvent) => void
  onMouseEnter?: (e: MouseEvent) => void
  onMouseLeave?: (e: MouseEvent) => void
}

/** Public props of `ProDescriptions`, exported for docs and wrappers. */
export interface ProDescriptionsProps {
  /** Field descriptors; `hideInDescriptions` opts a column out. */
  columns?: ProColumns
  /** The record(s) to display. */
  dataSource?: ProDescriptionsData
  /** Extra values merged into `request`. */
  params?: Record<string, any>
  /** Async data source, normalised from `{ data, success, total }` or a bare record/list. */
  request?: ProDescriptionsRequest
  /** Loading state of the body. */
  loading?: boolean
  /** Block heading. */
  title?: ProDescriptionsTitle
  /** Right-aligned node of the header. */
  extra?: ProDescriptionsExtra
  /** Question-mark tooltip next to `title`. */
  tooltip?: string | VNode | { title?: string; overlayStyle?: CSSProperties }
  /** Items per row, default 3. */
  column?: number
  /** Draws the grid borders. */
  bordered?: boolean
  /** `horizontal` puts the label left of the content, `vertical` above it. */
  layout?: 'horizontal' | 'vertical'
  /** Trailing colon on labels, default true. */
  colon?: boolean
  /** Cell padding: `large` / `default` / `small`. */
  size?: 'large' | 'default' | 'small'
  /** Styles of every label cell. */
  labelStyle?: CSSProperties
  /** Styles of every content cell. */
  contentStyle?: CSSProperties
  /** Reserved for ProTable parity: `false` removes the auto search form (never rendered here). */
  search?: false
  /** Hide items whose value is `null` / `undefined` entirely. */
  hideNone?: boolean
  /** Text for empty values; `false` renders an empty cell. */
  emptyText?: string | false
  /** Receives the imperative action handle. */
  actionRef?: (action: ProCoreActionType) => void
  /** Inline editing config. */
  editable?: ProDescriptionsEditableConfig
  /** Field (or function) identifying a record; defaults to `id` then the row index. */
  rowKey?: string | ((record: Record<string, any>, index: number) => string | number)
  /** Attributes merged onto each record's rows. */
  onRow?: (record: Record<string, any>, index: number) => ProDescriptionsRowAttrs
  /** Class of the root node. */
  class?: string | Record<string, boolean> | Array<string | Record<string, boolean>>
  /** Inline style of the root node. */
  style?: CSSProperties
}

export type { ProDescriptionsRequestResult as ProDescriptionsRequestResponse }
