import type { VNode, VNodeChild } from 'vue'

/* ---------------------------------------------------------------------------------------------
 * valueType
 *
 * `valueType` is the single idea ProComponents is built on: one declarative field type drives
 * three surfaces at once — the table cell, the search/filter widget and the form input.
 * Everything else in this library hangs off `ProValueTypeMap`.
 * ------------------------------------------------------------------------------------------ */

export type ProSimpleValueType =
  | 'text'
  | 'textarea'
  | 'password'
  | 'phone'
  | 'email'
  | 'url'
  | 'money'
  | 'digit'
  | 'digitRange'
  | 'percent'
  | 'progress'
  | 'rate'
  | 'slider'
  | 'segmented'
  | 'color'
  | 'code'
  | 'jsonCode'
  | 'markdown'
  | 'mentions'
  | 'image'
  | 'avatar'
  | 'icon'
  | 'switch'
  | 'radio'
  | 'radioButton'
  | 'checkbox'
  | 'select'
  | 'multiSelect'
  | 'tagsMode'
  | 'cascader'
  | 'treeSelect'
  | 'autoComplete'
  | 'transfer'
  | 'captcha'
  | 'uploadButton'
  | 'uploadDragger'
  | 'date'
  | 'dateWeek'
  | 'dateMonth'
  | 'dateQuarter'
  | 'dateYear'
  | 'dateTime'
  | 'time'
  | 'timeRange'
  | 'dateRange'
  | 'dateTimeRange'
  | 'dateWeekRange'
  | 'dateMonthRange'
  | 'dateQuarterRange'
  | 'dateYearRange'
  | 'fromNow'
  | 'second'
  | 'minute'
  | 'hour'
  | 'index'
  | 'indexBorder'
  | 'option'
  | 'readonly'
  | 'status'
  | 'tag'
  | 'form'
  | 'formList'
  | 'formSet'
  | 'group'
  | 'divider'
  | 'dependency'
  | 'object'
  | 'lazyLoad'

export type ProValueTypeKey = ProSimpleValueType | (string & {})

/** `[type, fieldProps]` tuple sugar, mirroring `<ProField valueType={['select', { mode: 'tags' }]} />`. */
export type ProValueType = ProValueTypeKey | [ProValueTypeKey, Record<string, any>]

/* ---------------------------------------------------------------------------------------------
 * valueEnum — the option dictionary shared by cells, filters and select-like inputs
 * ------------------------------------------------------------------------------------------ */

export type ProStatusType =
  | 'success'
  | 'error'
  | 'warning'
  | 'processing'
  | 'default'
  | 'disabled'
  /** ProComponents' PascalCase spellings are accepted too. */
  | 'Success'
  | 'Error'
  | 'Warning'
  | 'Processing'
  | 'Default'
  | (string & {})

export interface ProValueEnumItem {
  text?: string
  label?: string
  value?: string | number | boolean
  status?: ProStatusType
  color?: string
  icon?: VNode | (() => VNodeChild) | string
  disabled?: boolean
  /** Extra data kept around so `render` can reach it. */
  [key: string]: any
}

export type ProValueEnum =
  | Record<string, ProValueEnumItem | string | number | boolean>
  | Array<ProValueEnumItem | string | number>

export interface ProNormalizedOption {
  value: string | number | boolean
  label: string
  disabled?: boolean
  status?: ProStatusType
  color?: string
  icon?: VNode | (() => VNodeChild) | string
  raw: ProValueEnumItem
}

/* ---------------------------------------------------------------------------------------------
 * request — the one data-loading contract shared by ProTable / ProList / ProDescriptions
 * ------------------------------------------------------------------------------------------ */

export interface ProRequestPageInfo {
  current?: number
  pageSize?: number
  total?: number
}

export interface ProRequestSorter {
  field?: string
  order?: 'ascend' | 'descend' | null
  /** Element Plus emits `{ prop, order }`; we normalise to `{ field, order }` and keep both. */
  prop?: string
}

export interface ProRequestInfo {
  sort: ProRequestSorter | ProRequestSorter[]
  filter: Record<string, unknown>
}

export type ProRequestParams = ProRequestPageInfo & Record<string, any>

export interface ProRequestResult<T = Record<string, any>> {
  data: T[]
  success?: boolean
  total?: number
  message?: string
}

/**
 * The contract, matching ProComponents' positional form: filter/分页 values in `params`,
 * ordering in `sort`, active column filters in `filter`. `signal` is ours, for request cancellation.
 */
export type ProRequest<T = Record<string, any>, U extends Record<string, any> = ProRequestParams> = (
  params: U,
  sort: ProRequestSorter | ProRequestSorter[],
  filter: Record<string, unknown>,
  signal?: AbortSignal,
) => Promise<ProRequestResult<T> | T[] | undefined> | ProRequestResult<T> | T[] | undefined

/* ---------------------------------------------------------------------------------------------
 * schema
 * ------------------------------------------------------------------------------------------ */

export type ProSchemaTitle = string | VNode | ((schema: ProSchema) => VNodeChild)

export interface ProSchemaFormItemProps extends Record<string, any> {
  rules?: any[]
  required?: boolean
  label?: string
  help?: string | VNode
  extra?: string | VNode
  tooltip?: string
  prop?: string
}

export interface ProSchemaFieldConfig {
  /** Props forwarded to the Element Plus input rendered for this valueType. */
  fieldProps?: Record<string, any> | ((form: Record<string, any>, config: ProSchemaConfig) => Record<string, any>)
  /** Props forwarded to `ElFormItem`. */
  formItemProps?: ProSchemaFormItemProps | ((form: Record<string, any>, config: ProSchemaConfig) => ProSchemaFormItemProps)
  /** `renderFormItem` returning `false` opts a field out of the auto-generated form. */
  renderFormItem?: RenderFormItem
  /** Extra form fields nested under this column, ProComponents' `columns`/`proFormDependency` escape hatch. */
  columns?: ProColumns | ((schema: ProSchema, config: ProSchemaConfig) => ProColumns)
  ignore?: boolean | ((form: Record<string, any>, schema: ProSchema) => boolean)
  /** Applied to the model value before it reaches the control; the payload keeps the raw value. */
  convertValue?: (value: any) => any
  /** Payload-only conversion, replacing the `valueType` spec `transform` and the date formatting. */
  transform?: (value: any, name: string, schema: ProSchema) => any
  /** Field path this one re-renders with, e.g. `['startDate']`. */
  dependencies?: Array<string | number | Array<string | number>>
  /** `ElCol` props of the generated field; wins over the form's `colProps`. */
  colConfig?: { span?: number; xs?: number; sm?: number; md?: number; lg?: number; xl?: number }
  /* The keys below are read by the schema renderer when a column is a structural valueType (`formList`). */
  /** Row bounds for `valueType: 'formList'`. */
  min?: number
  max?: number
  /** `false` removes the creator button; the object form overrides its props and `position`. */
  creatorButtonProps?: false | Record<string, any>
  /** Template for a new row, as an object or a factory. */
  creatorRecord?: Record<string, any> | (() => Record<string, any>)
  /** `false` removes the delete button; the object form overrides its props. */
  deleteButtonProps?: false | Record<string, any>
  /** `false` removes the copy-row button; the object form overrides its props. */
  copyButtonProps?: false | Record<string, any>
  /** `false` removes the per-row up / down move buttons. */
  actionMove?: boolean
  /** Label shown on each row; the row number is the fallback. */
  itemLabel?: string | ((row: { index: number; value: any }) => VNodeChild)
  /** Replaces the default per-row action nodes. */
  actionRender?: (row: { index: number; value: any }, dom: Record<string, VNodeChild>, operation: Record<string, any>) => VNodeChild
  /** Wraps each row body plus its footer into a custom container. */
  itemContainerRender?: (children: VNodeChild[], dom: { children: VNodeChild[]; footer: VNodeChild }) => VNodeChild
  /** Rules validated against the whole row array. */
  rules?: any
}

export type RenderText = (
  text: any,
  record: Record<string, any>,
  index: number,
  schema: ProSchema,
) => any

export type Render = (
  dom: VNodeChild,
  entity: Record<string, any>,
  index: number,
  action: ProCoreActionType | undefined,
  schema: ProSchema & { index?: number; isEditable?: boolean; originRow?: Record<string, any> },
) => VNodeChild

export type RenderFormItem = (
  schema: ProSchema & { index?: number; isEditable?: boolean },
  config: ProSchemaConfig & { onChange?: (value: any) => void },
  dom: VNodeChild,
) => VNodeChild

export type ProSchemaType = 'table' | 'form' | 'descriptions' | 'list' | 'query' | 'light'

export interface ProSchemaConfig {
  type: ProSchemaType
  /** Current row for table/descriptions/list, or the whole form model for `type: 'form'`. */
  record: Record<string, any>
  index?: number
  rowsIndex?: number
  originRow?: Record<string, any>
  isEditable?: boolean
  action?: ProCoreActionType
  form?: Record<string, any>
  schema?: ProSchema
}

export interface ProCoreActionType<T = Record<string, any>> {
  reload?: (pageInfo?: Partial<ProRequestPageInfo>, reset?: boolean) => Promise<void> | void
  setPageInfo?: (info: Partial<ProRequestPageInfo>) => void
  startEditable?: (key: string | number, index?: number) => void
  endEditable?: (key?: string | number, rows?: T[]) => void
  cancelEditable?: (key: string | number) => void
  /** Commit an editing row: runs validation, then the editable `onValuesChange` / `onFinish`. */
  saveEditable?: (key: string | number, row?: T) => void
  setEditableValue?: (values: T[]) => void
  getEditableValue?: () => T[]
  clearSelected?: () => void
  setSelectedRows?: (rows: T[], keys: Array<string | number>) => void
  getSelectedRows?: () => T[]
  /** Imperative write into the row cache — used by inline edit + `proFormDependency`. */
  setRowData?: (key: string | number, data: Partial<T>) => void
}

export interface ProColumnFields {
  /** Column identity. Falls back to `dataIndex` then the array index. */
  key?: string | number | Array<string | number>
  /** The field this column reads from / writes to. Dot & bracket syntax supported. */
  dataIndex?: string | number | Array<string | number>
  title?: ProSchemaTitle
  /** Short label for the generated search form; falls back to `title`. */
  label?: ProSchemaTitle
  valueType?: ProValueType
  /** Read-mode render hook, applied over whatever the `valueType` rendered. */
  render?: Render
  /** Runs before `render` and before the `valueType` format step. */
  renderText?: RenderText
  valueEnum?: ProValueEnum | (() => ProValueEnum)
  /** Async option source for select-like valueTypes. */
  request?: ProRequest<any, Record<string, any>>
  /** Extra params merged into `request`, and part of its cache key. */
  params?: Record<string, any>
}

export interface ProTableColumnFields {
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  fixed?: boolean | 'left' | 'right'
  /** Header sort. `true` uses the default comparator, a function supplies its own; with `request` the order is handed over as the `sort` argument instead. */
  sorter?: boolean | ((a: Record<string, any>, b: Record<string, any>) => number)
  filters?: Array<{ text: string; value: any }> | boolean
  onFilter?: (value: any, record: Record<string, any>) => boolean
  /** `false` hides the column from the auto-generated search form; `'light'` renders a LightFilter widget. */
  search?: false | 'light' | { transform?: (value: any, field: string, entity: ProSchema) => any; defaultValue?: any }
  hideInTable?: boolean | ((config: { rows: Record<string, any>[]; page?: ProRequestPageInfo }) => boolean)
  hideInSearch?: boolean
  hideInForm?: boolean
  hideInDescriptions?: boolean
  hideInRender?: boolean
  editable?: boolean | ((entity: Record<string, any>, enumEntity: ProNormalizedOption | undefined) => boolean)
  copyable?: boolean | { text?: string; tooltips?: boolean }
  ellipsis?: boolean | { showTooltip?: boolean | 'tooltip' | 'ellipsis' }
  tooltip?: string | VNode | { title?: string; icon?: VNode; overlayClassName?: string }
  className?: string
  labelClassName?: string
  colSpan?: number
  span?: number
  /** Order weight for the generated forms; higher renders first. */
  order?: number
  /** Column settings: `true` pins the column so it can not be hidden. */
  disable?: boolean
  initialValue?: any
  /** Alias of `emptyText`, read by `ProDescriptions`. */
  columnEmptyText?: string | false
  emptyText?: string | false
  /** Keep this column visible but read-only while the row is in edit mode. */
  readonly?: boolean
  children?: ProColumns
}

export type ProSchema = ProColumnFields & ProSchemaFieldConfig & ProTableColumnFields

export type ProColumns = ProSchema[]

/* ---------------------------------------------------------------------------------------------
 * form
 * ------------------------------------------------------------------------------------------ */

export type ProFormLayoutType = 'vertical' | 'horizontal' | 'inline' | 'top'

export interface ProFormGridConfig {
  grid?: boolean
  rowProps?: Record<string, any>
  colProps?: { span?: number; xs?: number; sm?: number; md?: number; lg?: number; xl?: number; offset?: number }
}

export interface ProFormInstance {
  /** Element Plus `ElForm` instance. */
  formEl?: any
  getFieldsValue: (nameList?: Array<string | number>) => Record<string, any>
  getFieldFormatValue: (nameList?: Array<string | number>, formatter?: DateFormatterLike) => Record<string, any>
  setFieldsValue: (values: Record<string, any>) => void
  resetFields: (keys?: Array<string | number>) => void
  validate: () => Promise<Record<string, any>>
  validateFields: (props?: string | string[]) => Promise<Record<string, any>>
  clearValidate: (props?: string | string[]) => void
  scrollToField: (name: string) => void
  submit: () => void
  /** Values as they were when the form mounted / last reset. */
  getInitialValues: () => Record<string, any>
  addValidator?: (key: string, validator: (form: Record<string, any>) => any) => void
}

export type DateFormatterLike = 'date' | 'datetime' | 'time' | ((value: any, type: string) => any)

/* ---------------------------------------------------------------------------------------------
 * provider / config
 * ------------------------------------------------------------------------------------------ */

export type ProPersistenceType = 'localStorage' | 'sessionStorage' | 'none' | 'memory'

export interface ProBaseSettings {
  /** Namespace written to storage by `columnsState.persistenceKey` and form persistence. */
  persistentStorage?: ProPersistenceType
  /** Prefix for every storage key. */
  storagePrefix?: string
}

export interface ProThemeTokens {
  colorPrimary?: string
  borderRadius?: string
  headerBg?: string
  borderColor?: string
  textColor?: string
  /** Prefix applied to every generated class, default `pro`. */
  prefix?: string
}

export interface ProLocaleMessages {
  [key: string]: any
  name?: string
  table?: Record<string, any>
  form?: Record<string, any>
  search?: Record<string, any>
  date?: Record<string, string>
  locale?: string
}

export interface ProProviderConfig {
  /** Custom / overriding valueType implementations. */
  valueTypeMap?: Record<string, ProRenderFieldPropsType>
  locale?: ProLocaleMessages
  onLayoutChange?: (layout: Record<string, any>) => void
  theme?: ProThemeTokens
  settings?: ProBaseSettings
}

/* ---------------------------------------------------------------------------------------------
 * valueType registry entry
 *
 * One spec drives three surfaces: `format`/`display` render the read-only cell, `editor` renders
 * the form control, `transform` normalises the value that goes into a search request.
 * ------------------------------------------------------------------------------------------ */

export interface FieldRenderContext {
  schema: ProSchema
  config: ProSchemaConfig
  value: any
  onInput: (value: any) => void
  onBlur?: () => void
  options: ProNormalizedOption[]
  t: (path: string, params?: Record<string, any>) => string
  localeDate: Record<string, string>
  fieldProps: Record<string, any>
  /** Single string: Element Plus range widgets take `startPlaceholder` / `endPlaceholder` instead. */
  placeholder: string
  disabled?: boolean
  readonly?: boolean
}

export interface ValueTypeSpec {
  label?: string
  format?: (value: any, ctx: FieldRenderContext) => any
  display?: (value: any, ctx: FieldRenderContext) => VNodeChild
  editor?: (ctx: FieldRenderContext) => VNodeChild
  defaultProps?: Record<string, any> | ((ctx: FieldRenderContext) => Record<string, any>)
  usesOptions?: boolean
  isRange?: boolean
  transform?: (value: any, ctx: { name: string; schema: ProSchema }) => any
  filterable?: boolean
  emptyValue?: any
}

/** Alias kept for the public docs: a custom valueType implementation is a partial spec. */
export type ProRenderFieldPropsType = Partial<ValueTypeSpec>
