import type { Component, ComputedRef, VNode, VNodeChild } from 'vue'
import type {
  DateFormatterLike,
  ProColumns,
  ProFormGridConfig,
  ProFormInstance,
  ProFormLayoutType,
  ProSchema,
  ProSchemaFormItemProps,
} from '../core/types'
import type { Path } from '../utils/path'

/** Props forwarded to the generated 提交 / 重置 button pair. */
export interface ProFormSubmitterProps {
  /** Overrides for the two button labels, e.g. `{ submitText: '保存', resetText: '清空' }`. */
  searchConfig?: { submitText?: string; resetText?: string; submitTooltip?: string; resetTooltip?: string }
  /** Render function replacing the whole submitter; receives the ready-made buttons. */
  render?: (submitDom: VNode, resetDom: VNode, config: ProFormSubmitterProps) => VNodeChild
  /** Horizontal alignment of the button pair. */
  align?: 'left' | 'right'
  /** Props forwarded to the submit `ElButton`. */
  submitButtonProps?: Record<string, any>
  /** Props forwarded to the reset `ElButton`. */
  resetButtonProps?: Record<string, any>
}

/** One field as registered by `ProFormField`, used to build formatted payloads. */
export interface ProFormFieldRegistryEntry {
  /** Full path from the root model, scope prefixes included. */
  path: ComputedRef<Array<string | number>>
  /** Resolved `valueType` key. */
  valueType: ComputedRef<string>
  /** Schema behind the field, when it was generated from `columns`. */
  schema: ComputedRef<ProSchema | undefined>
  /** `true` keeps the value out of every payload. */
  ignore: ComputedRef<boolean>
  /** Display conversion applied before the value reaches the control. */
  convertValue?: (value: any) => any
}

/** The injected contract every form field reads. Provided by `ProForm`, narrowed by nested scopes. */
export interface ProFormContext {
  /** Reactive root model — the object handed to `ElForm`. */
  model: Record<string, any>
  /** Values the form started from; what `resetFields` writes back. */
  initialValues: ComputedRef<Record<string, any>>
  /** Path prefix contributed by the nearest enclosing scope (list row, object group, field set). */
  prefix: ComputedRef<Array<string | number>>
  layout: ComputedRef<ProFormLayoutType>
  grid: ComputedRef<boolean>
  rowProps: ComputedRef<Record<string, any>>
  colProps: ComputedRef<Record<string, any>>
  labelWidth: ComputedRef<string | number>
  labelAlign: ComputedRef<'left' | 'right'>
  colon: ComputedRef<boolean>
  size: ComputedRef<'large' | 'default' | 'small' | undefined>
  disabled: ComputedRef<boolean>
  readonly: ComputedRef<boolean>
  hidden: ComputedRef<boolean>
  bordered: ComputedRef<boolean>
  submitter: ComputedRef<false | ProFormSubmitterProps>
  /** Normalises `name` into a root path honouring the scope prefix. */
  resolvePath: (name?: Path | null) => Array<string | number>
  getFieldValue: (name?: Path | null) => any
  setFieldValue: (name: Path, value: any) => void
  /** Seeds a default value when the path is still empty; also records it for `resetFields`. */
  ensureInitialValue: (name: Path, value: any) => void
  onValuesChange: (path: Path, value: any, fields: Record<string, any>) => void
  addValidator: (key: string, fn: (model: Record<string, any>) => any) => () => void
  registerField: (entry: ProFormFieldRegistryEntry) => () => void
  /** Imperative API of the nearest `ProForm`; `undefined` for a detached field. */
  getForm: () => ProFormInstance | undefined
}

/** One `StepsForm` step definition. */
export interface ProFormStepItem {
  /** Title rendered in `ElSteps`. */
  title?: string
  /** ProComponents renders `subTitle` next to the title; folded into the title here. */
  subTitle?: string
  /** Secondary line under the title. */
  description?: string
  /** Schema-driven content for this step. */
  columns?: ProColumns
  /** Extra props forwarded to this step's `ElStep`. */
  props?: Record<string, any>
}

/** Payload emitted by `QueryFilter` / `LightFilter` / `StepsForm`. */
export type ProFormValues = Record<string, any>

/** Grid config shared by every container, re-exported for docs. */
export type ProFormContainerGrid = ProFormGridConfig

/** Formatter accepted by `ProFormInstance.getFieldFormatValue` and the `dateFormatter` prop. */
export type ProFormDateFormatter = DateFormatterLike | 'string' | 'number'

/** Internal: any component that can render a schema column. */
export type ProFormStructuralComponent = Component

export type { ProSchemaFormItemProps }
