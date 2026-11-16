import { h, type VNodeChild } from 'vue'
import { getValueTypeSpec, resolveValueType } from '../core/registry'
import type { ProSchema, ProSchemaConfig, ProSchemaTitle, ProValueType } from '../core/types'
import { isFunction } from '../utils'
import type { Path } from '../utils/path'

/** Unwrap the "value or `(model, config) => value`" convention ProComponents uses everywhere. */
export function evalMaybe<T>(source: T | ((model: Record<string, any>, config: ProSchemaConfig) => T) | undefined, model: Record<string, any>): T | undefined {
  if (source === undefined) return undefined
  if (isFunction(source)) return (source as (model: Record<string, any>, config: ProSchemaConfig) => T)(model, { type: 'form', record: model, form: model })
  return source
}

/** `boolean` or `(model, schema) => boolean`, used by `ignore` / `disable` / `hideInTable` style props. */
export function boolOf(
  source: boolean | ((model: Record<string, any>, schema: ProSchema) => boolean) | undefined,
  model: Record<string, any>,
  schema: ProSchema,
): boolean {
  if (source === undefined) return false
  if (isFunction(source)) return Boolean((source as (model: Record<string, any>, schema: ProSchema) => boolean)(model, schema))
  return Boolean(source)
}

/** The write path of a column: `dataIndex`, then `key`, then `undefined` for structural columns. */
export function columnPath(column: ProSchema): Path | undefined {
  if (column.dataIndex != null) return column.dataIndex
  if (column.key != null && !isFunction(column.title)) return column.key
  return undefined
}

export interface ResolvedTitle {
  text?: string
  node?: VNodeChild
}

/** `title` / `label` accept a string, a VNode or a function; ElFormItem needs one of the two forms. */
export function resolveTitle(title: ProSchemaTitle | undefined, schema: ProSchema): ResolvedTitle {
  if (title == null) return {}
  const value = isFunction(title) ? (title as (s: ProSchema) => VNodeChild)(schema) : title
  if (typeof value === 'string' || typeof value === 'number') return { text: String(value) }
  return { node: value as VNodeChild }
}

/** Sub-label used for the "请输入{label}" validation copy. */
export function labelForMessage(title: ResolvedTitle, fallback: Path | undefined): string {
  return title.text ?? (fallback == null ? '' : Array.isArray(fallback) ? fallback.join('.') : String(fallback))
}

export function valueTypeKeyOf(valueType: ProValueType | undefined): string {
  return String(resolveValueType(valueType).key)
}

/** Select-like types get `请选择{label}`, everything else `请输入{label}`. */
export function isOptionValueType(valueType: ProValueType | undefined): boolean {
  const key = valueTypeKeyOf(valueType)
  return getValueTypeSpec(key)?.usesOptions === true || ['date', 'dateTime', 'dateRange', 'dateTimeRange', 'time', 'timeRange', 'cascader', 'treeSelect', 'segmented'].includes(key)
}

export type RulesSource = any[] | Record<string, any> | undefined

/**
 * Merge explicit `rules`, `formItemProps.rules` and the auto-required rule from
 * `formItemProps.required`, exactly like BetaSchemaForm does.
 */
export function buildRules(
  options: {
    rules?: RulesSource
    formItemRules?: RulesSource
    required?: boolean
    label: string
    isSelectLike: boolean
    t: (path: string, params?: Record<string, any>) => string
  },
): RulesSource {
  const rules: any[] = []
  const explicit = options.rules ?? options.formItemRules
  if (Array.isArray(explicit)) rules.push(...explicit)
  else if (explicit) rules.push(explicit)

  if (options.required) {
    const hasRequired = rules.some((rule) => rule && typeof rule === 'object' && 'required' in rule)
    if (!hasRequired) {
      rules.push({
        required: true,
        message: options.t(options.isSelectLike ? 'form.validate.selectRequired' : 'form.validate.required', { label: options.label }),
      })
    }
  }
  return rules.length > 0 ? rules : undefined
}

/** `[{ dataIndex: 'a', columns: [...] }]` → the same list sorted by `order`, highest first. */
export function sortByOrder(columns: ProSchema[]): ProSchema[] {
  return columns
    .map((column, index) => ({ column, index }))
    .sort((a, b) => ((b.column.order ?? 0) - (a.column.order ?? 0)) || a.index - b.index)
    .map((item) => item.column)
}

/** Wrapper used by every generated field so the DOM is stable and styleable. */
export function withWidth(node: VNodeChild, width?: string | number): VNodeChild {
  if (width == null) return node
  const css = typeof width === 'number' ? `${width}px` : width
  return h('div', { class: 'pro-form-field__control', style: { width: css, maxWidth: '100%' } }, [node])
}
