import { h, type VNode, type VNodeChild } from 'vue'
import { ElDivider } from 'element-plus'
import type { ProColumns, ProSchema, ProSchemaConfig } from '../core/types'
import { isFunction } from '../utils'
import type { Path } from '../utils/path'
import { ProFormField } from './ProFormField'
import { getStructuralField } from './structuralRegistry'
import { columnPath, resolveTitle, sortByOrder, valueTypeKeyOf } from './helpers'

/** `valueType`s that never become a form control on their own. */
export const NON_FIELD_VALUE_TYPES = new Set(['option', 'lazyLoad', 'form', 'index', 'indexBorder'])

/** `valueType`s the search / filter forms skip: they carry no data the server can filter on. */
export const NON_SEARCHABLE_VALUE_TYPES = new Set([
  'option',
  'index',
  'indexBorder',
  'lazyLoad',
  'form',
  'formList',
  'formSet',
  'dependency',
  'readonly',
])

/** Composite fields, resolved through the registry so the module graph stays acyclic. */
const STRUCTURAL_VALUE_TYPES: Record<string, { component: string; needsPath: boolean }> = {
  group: { component: 'group', needsPath: false },
  object: { component: 'group', needsPath: true },
  formList: { component: 'formList', needsPath: true },
  formSet: { component: 'formSet', needsPath: true },
  dependency: { component: 'dependency', needsPath: false },
}

export interface SchemaRenderOptions {
  /** Surface the fields render for; forwarded to `ProSchemaConfig.type`. */
  type?: ProSchemaConfig['type']
  /** Reactive model, needed to evaluate the function forms of `columns` / `fieldProps`. */
  model?: () => Record<string, any>
  /** `ElCol` props merged into every generated field (grid mode). */
  colProps?: Record<string, any>
  /** Extra props merged into every generated field, e.g. a fixed span from `QueryFilter`. */
  extraProps?: (column: ProSchema, index: number) => Record<string, any>
  /** Depth guard, `1` at the top level. */
  depth?: number
}

/** Nested `columns`, resolving the function form ProComponents allows on a schema. */
export function childColumnsOf(column: ProSchema, model: Record<string, any>): ProColumns {
  const source = column.columns ?? column.children ?? []
  const resolved = isFunction(source) ? (source as (schema: ProSchema, config: ProSchemaConfig) => ProColumns)(column, { type: 'form', record: model, form: model }) : source
  return (resolved ?? []).filter(Boolean)
}

/** `true` when the column renders nothing into the form body. */
export function isHiddenInForm(column: ProSchema): boolean {
  const key = valueTypeKeyOf(column.valueType)
  if (column.hideInForm === true || column.hideInRender === true) return true
  if (NON_FIELD_VALUE_TYPES.has(key)) return true
  const structural = STRUCTURAL_VALUE_TYPES[key]
  if (structural) return structural.needsPath && columnPath(column) == null
  return columnPath(column) == null
}

/** Search columns for `QueryFilter` / `LightFilter`, honouring `search` / `hideInSearch` + column groups. */
export function searchColumnsOf(columns: ProColumns | undefined, options: { light?: boolean } = {}): ProSchema[] {
  const flat: ProSchema[] = []
  const walk = (list: ProColumns | undefined) => {
    for (const column of list ?? []) {
      if (!column) continue
      if (column.children?.length && !column.dataIndex) {
        walk(column.children)
        continue
      }
      flat.push(column)
    }
  }
  walk(columns)
  const visible = flat.filter((column) => {
    if (column.search === false || column.hideInSearch === true) return false
    const key = valueTypeKeyOf(column.valueType)
    if (NON_SEARCHABLE_VALUE_TYPES.has(key)) return false
    if (options.light && key === 'textarea') return false
    return columnPath(column) != null
  })
  return sortByOrder(visible)
}

/**
 * Schema → field VNodes. This is BetaSchemaForm for Vue: one `ProColumns` description produces the
 * `ProFormField` / `ProFormList` / `ProFormGroup` / `ProFormDependency` / `ProFormFieldSet` tree,
 * including `order`, `hideInForm` and the nested `columns` of the structural types.
 */
export function renderSchemaColumns(columns: ProColumns | undefined, options: SchemaRenderOptions = {}): VNode[] {
  if (!columns?.length) return []
  const model = options.model?.() ?? {}
  const depth = options.depth ?? 1
  const out: VNode[] = []

  sortByOrder(columns).forEach((column, index) => {
    if (!column) return
    const key = valueTypeKeyOf(column.valueType)
    const structural = STRUCTURAL_VALUE_TYPES[key]

    if (key === 'divider') {
      const title = resolveTitle(column.title ?? column.label, column)
      out.push(h(ElDivider, { class: 'pro-form-divider', ...extra(column, index, options) }, { default: () => [title.node ?? title.text ?? ''] }))
      return
    }

    if (structural) {
      if (column.hideInForm === true || column.hideInRender === true) return
      const component = getStructuralField(structural.component)
      if (!component) return
      const children = childColumnsOf(column, model)
      const name = columnPath(column) as Path | undefined
      const formItemProps = evalFormItemProps(column, model)
      const props: Record<string, any> = {
        name,
        label: resolveTitle(column.label ?? column.title, column).text,
        columns: children,
        colProps: column.colConfig ?? options.colProps,
        depth,
        ...extra(column, index, options),
      }
      if (structural.component === 'group') props.type = key === 'object' ? 'object' : 'group'
      if (structural.component === 'dependency') {
        delete props.name
        props.dependencies = (column.dependencies ?? (name != null ? [name] : [])) as any
      }
      if (structural.component === 'formList' || structural.component === 'formSet') {
        const listConfig = column as Record<string, any>
        props.min = listConfig.min
        props.max = listConfig.max
        props.creatorButtonProps = listConfig.creatorButtonProps
        props.creatorRecord = listConfig.creatorRecord
        props.deleteButtonProps = listConfig.deleteButtonProps
        props.copyButtonProps = listConfig.copyButtonProps
        props.actionMove = listConfig.actionMove
        props.actionRender = listConfig.actionRender
        props.itemContainerRender = listConfig.itemContainerRender
        props.rules = formItemProps?.rules ?? (listConfig.rules as any)
        props.itemLabel = listConfig.itemLabel
      }
      out.push(h(component, props))
      return
    }

    if (isHiddenInForm(column)) return
    out.push(
      h(ProFormField, {
        schema: column,
        colProps: column.colConfig ?? options.colProps,
        ...extra(column, index, options),
      }),
    )
  })

  return out
}

function extra(column: ProSchema, index: number, options: SchemaRenderOptions): Record<string, any> {
  return options.extraProps?.(column, index) ?? {}
}

function evalFormItemProps(column: ProSchema, model: Record<string, any>) {
  const source = column.formItemProps
  if (isFunction(source)) return (source as (form: Record<string, any>, config: ProSchemaConfig) => Record<string, any>)(model, { type: 'form', record: model, form: model })
  return source as Record<string, any> | undefined
}

/** Helper used by the containers: the same renderer, wrapped so it can sit inside a slot. */
export function schemaColumnsNode(columns: ProColumns | undefined, options: SchemaRenderOptions = {}): VNodeChild {
  return renderSchemaColumns(columns, options)
}
