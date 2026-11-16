import { computed, inject, provide, ref, shallowRef, type ComputedRef } from 'vue'
import type { ProFormInstance } from '../core/types'
import { getValue, pathKey, setValue, type Path } from '../utils/path'
import { clone, isObject } from '../utils'
import type { ProFormContext, ProFormFieldRegistryEntry } from './types'

const PRO_FORM_CONTEXT_KEY = Symbol('pro-form-context') as unknown as string

/** `'a.b[0].c'` → `['a','b','0','c']`; arrays are flattened one level. */
export function toPathArray(path: Path | null | undefined): Array<string | number> {
  if (path == null || path === '') return []
  if (Array.isArray(path)) {
    const out: Array<string | number> = []
    for (const segment of path) {
      if (segment == null || segment === '') continue
      out.push(...toPathArray(segment))
    }
    return out
  }
  return String(path)
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .filter((segment) => segment !== '')
}

/** Root path a field writes to: the scope prefix followed by the field's own name. */
export function joinPath(prefix: Array<string | number>, name?: Path | null): Array<string | number> {
  return name == null ? [...prefix] : [...prefix, ...toPathArray(name)]
}

/** Dotted path string, the shape `ElFormItem.prop` expects. */
export function toPropString(path: Array<string | number>): string {
  return path.join('.')
}

/** Deep merge that keeps untouched branches of `target` alive (used by `setFieldsValue`). */
export function mergeDeep(target: Record<string, any>, source: Record<string, any>): Record<string, any> {
  for (const key of Object.keys(source)) {
    const next = source[key]
    if (isObject(next) && isObject(target[key])) mergeDeep(target[key], next)
    else setValue(target, key, next === undefined ? undefined : clone(next))
  }
  return target
}

/**
 * Replace the contents of the reactive model in place, so `ElForm` keeps the same object identity
 * while every nested path is refreshed.
 */
export function assignModel(target: Record<string, any>, values: Record<string, any>): void {
  for (const key of Object.keys(target)) delete target[key]
  for (const key of Object.keys(values)) setValue(target, key, values[key])
}

/**
 * Derived context for a nested scope — a `ProFormList` row, an `object` group, a `formSet` item.
 * Everything delegates to `parent`; only the path prefix (and therefore `prop` strings, writes and
 * payload keys) changes, which is exactly what makes injection resolve to the nearest form.
 */
export function createFormScope(
  parent: ProFormContext,
  prefix: () => Array<string | number>,
): ProFormContext {
  const scopePrefix = computed(() => [...parent.prefix.value, ...prefix()])
  const resolvePath = (name?: Path | null) => joinPath(scopePrefix.value, name)
  return {
    model: parent.model,
    initialValues: parent.initialValues,
    prefix: scopePrefix,
    layout: parent.layout,
    grid: parent.grid,
    rowProps: parent.rowProps,
    colProps: parent.colProps,
    labelWidth: parent.labelWidth,
    labelAlign: parent.labelAlign,
    colon: parent.colon,
    size: parent.size,
    disabled: parent.disabled,
    readonly: parent.readonly,
    hidden: parent.hidden,
    bordered: parent.bordered,
    submitter: parent.submitter,
    resolvePath,
    getFieldValue: (name) => getValue(parent.model, resolvePath(name)),
    setFieldValue: (name, value) => setValue(parent.model, resolvePath(name), value),
    ensureInitialValue: (name, value) => parent.ensureInitialValue(resolvePath(name), value),
    onValuesChange: (path, value, fields) => parent.onValuesChange(joinPath(scopePrefix.value, path), value, fields),
    addValidator: (key, fn) => parent.addValidator(`${pathKey(scopePrefix.value)}:${key}`, fn),
    registerField: parent.registerField,
    getForm: parent.getForm,
  }
}

export function provideProFormContext(context: ProFormContext): ProFormContext {
  provide(PRO_FORM_CONTEXT_KEY, context)
  return context
}

/** The nearest form context, or `undefined` when the component is not inside a form. */
export function useProFormContext(): ComputedRef<ProFormContext | undefined> {
  const injected = inject<ProFormContext | undefined>(PRO_FORM_CONTEXT_KEY, undefined)
  return computed(() => injected)
}

/**
 * Stand-in context for a `ProFormField` rendered outside any `ProForm`: the field owns a local
 * model so it still behaves like a controlled `v-model` component instead of crashing.
 */
export function createDetachedFormContext(model: Record<string, any> = {}): ProFormContext {
  const prefix = computed(() => []) as ComputedRef<Array<string | number>>
  const constant = <T,>(value: T) => computed(() => value)
  const instance = shallowRef<ProFormInstance | undefined>(undefined)
  const fields: ProFormFieldRegistryEntry[] = []
  const ensureInitialValue = (name: Path, value: any) => {
    if (getValue(model, toPathArray(name)) === undefined) setValue(model, toPathArray(name), clone(value))
  }
  const form: ProFormInstance = {
    getFieldsValue: () => clone(model),
    getFieldFormatValue: () => clone(model),
    setFieldsValue: (values) => mergeDeep(model, values),
    resetFields: () => assignModel(model, {}),
    validate: () => Promise.resolve(clone(model)),
    validateFields: () => Promise.resolve(clone(model)),
    clearValidate: () => {},
    scrollToField: () => {},
    submit: () => {},
    getInitialValues: () => ({}),
  }
  instance.value = form
  return {
    model,
    initialValues: constant({}),
    prefix,
    layout: constant('horizontal'),
    grid: constant(false),
    rowProps: constant({}),
    colProps: constant({}),
    labelWidth: constant('120px'),
    labelAlign: constant('right'),
    colon: constant(true),
    size: constant(undefined),
    disabled: constant(false),
    readonly: constant(false),
    hidden: constant(false),
    bordered: constant(false),
    submitter: constant(false),
    resolvePath: (name) => joinPath([], name),
    getFieldValue: (name) => getValue(model, joinPath([], name)),
    setFieldValue: (name, value) => setValue(model, toPathArray(name), value),
    ensureInitialValue,
    onValuesChange: () => {},
    addValidator: () => () => {},
    registerField: (entry) => {
      fields.push(entry)
      return () => {
        const index = fields.indexOf(entry)
        if (index >= 0) fields.splice(index, 1)
      }
    },
    getForm: () => instance.value,
  }
}

/** Transient validators registered by composite fields; run right before `finish`. */
export function createValidatorRegistry() {
  const validators = ref(new Map<string, (model: Record<string, any>) => any>())
  return {
    addValidator(key: string, fn: (model: Record<string, any>) => any) {
      const map = new Map(validators.value)
      map.set(key, fn)
      validators.value = map
      return () => {
        if (validators.value.get(key) !== fn) return
        const next = new Map(validators.value)
        next.delete(key)
        validators.value = next
      }
    },
    async run(model: Record<string, any>): Promise<string[]> {
      const failures: string[] = []
      for (const [, fn] of validators.value) {
        try {
          const result = await fn(model)
          if (result === false || typeof result === 'string') failures.push(typeof result === 'string' ? result : 'validation failed')
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error))
        }
      }
      return failures
    },
  }
}

export { PRO_FORM_CONTEXT_KEY }
