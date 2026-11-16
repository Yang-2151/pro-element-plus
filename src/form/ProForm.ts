import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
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
import { ElForm, ElRow } from 'element-plus'
import type { DateFormatterLike, ProColumns, ProFormInstance, ProFormLayoutType } from '../core/types'
import { getValue, setValue, unsetValue, type Path } from '../utils/path'
import { clone, isFunction, pruneEmpty } from '../utils'
import { useLocale } from '../locale'
import { assignModel, createValidatorRegistry, joinPath, mergeDeep, provideProFormContext, toPathArray } from './useFormContext'
import { extraPathsFor, formatFieldValue, type ProFormDateFormatterInput } from './formatValue'
import { renderSchemaColumns } from './schema'
import { renderFormSubmitter } from './submitter'
import type { ProFormContext, ProFormFieldRegistryEntry, ProFormSubmitterProps } from './types'

/**
 * The engine of the family: a reactive model plus a provided `ProFormContext`, an `ElForm` wrapper
 * and — with `columns` — the schema driven BetaSchemaForm. Hand-written fields and generated ones
 * interleave in the same row, and every field writes through the context so this component owns the
 * only copy of the values.
 */
export const ProForm = defineComponent({
  name: 'ProForm',
  props: {
    /** Schema driven fields (BetaSchemaForm). Rendered after the default slot. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** `v-model` object holding the values. */
    modelValue: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Values the form starts from and resets to. */
    initialValues: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Field arrangement: `horizontal` (label left), `vertical` / `top` (label above) or `inline`. */
    layout: { type: String as PropType<ProFormLayoutType>, default: 'horizontal' },
    /** Lay the fields out on a 24 column grid. */
    grid: { type: Boolean, default: false },
    /** Props forwarded to the grid `ElRow`. */
    rowProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Default `ElCol` props for every field. */
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** `false` removes the 重置 / 提交 pair; an object overrides labels, props or the whole render. */
    submitter: { type: [Boolean, Object] as PropType<false | ProFormSubmitterProps>, default: undefined },
    /** Render every field as read text. */
    readonly: { type: Boolean, default: false },
    /** Disable every control. */
    disabled: { type: Boolean, default: false },
    /** Hide the form without unmounting the fields. */
    hidden: { type: Boolean, default: false },
    /** Draw a card-like border around the form. */
    bordered: { type: Boolean, default: false },
    /** Element Plus size for every control. */
    size: { type: String as PropType<'large' | 'default' | 'small'>, default: undefined },
    /** Show the colon after horizontal labels. */
    colon: { type: Boolean, default: true },
    /** Hide the red required asterisk. */
    hideRequiredMark: { type: Boolean, default: false },
    /** Label column width, e.g. `'120px'` or `'auto'`. */
    labelWidth: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** Label alignment for the horizontal layout. */
    labelAlign: { type: String as PropType<'left' | 'right'>, default: 'right' },
    /** How date-ish values leave the form: `'string'`, `'number'` or a function. */
    dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
    /** Emit `update:modelValue` on every change so the parent model stays in sync. */
    syncToValuesOnChange: { type: Boolean, default: true },
    /** Drop `null` / `undefined` / `''` / `[]` from every emitted payload. */
    omitNil: { type: Boolean, default: false },
    /** Receives the imperative instance once the form is mounted. */
    formRef: { type: Function as PropType<(instance: ProFormInstance) => void>, default: undefined },
    /** Extra classes merged onto the root, used by the containers. */
    formClass: { type: [String, Array, Object] as PropType<string | unknown[] | Record<string, boolean>>, default: undefined },
  },
  emits: ['update:modelValue', 'submit', 'finish', 'reset', 'valuesChange', 'validate-error'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const vnodeInstance = getCurrentInstance()
    const elFormRef = shallowRef<any>()
    const submitting = ref(false)

    const fields: ProFormFieldRegistryEntry[] = []
    const validators = createValidatorRegistry()

    /** Column `initialValue`s belong to the reset snapshot, exactly like ProComponents. */
    function columnInitialValues(): Record<string, any> {
      const out: Record<string, any> = {}
      const walk = (list?: ProColumns) => {
        for (const column of list ?? []) {
          if (!column) continue
          const path = column.dataIndex ?? column.key
          if (path != null && column.initialValue !== undefined) setValue(out, toPathArray(path), clone(column.initialValue))
          const nested = (column.columns ?? column.children) as ProColumns | undefined
          if (Array.isArray(nested)) walk(nested)
        }
      }
      walk(props.columns)
      return out
    }

    const initialValues = reactive<Record<string, any>>({})
    function rebuildInitialValues() {
      assignModel(initialValues, mergeDeep(columnInitialValues(), clone(toRaw(props.initialValues ?? {}))))
    }
    rebuildInitialValues()

    const model = reactive<Record<string, any>>({})
    assignModel(model, mergeDeep(clone(initialValues), clone(toRaw(props.modelValue ?? {}))))

    let lastEmitted: Record<string, any> | undefined
    let internalUpdate = false

    /** Vue drops `emit()` return values, so the abortable hooks are dispatched by hand. */
    function callHook<T = unknown>(name: string, ...args: any[]): T | undefined {
      const vnodeProps = (vnodeInstance?.vnode.props ?? {}) as Record<string, any>
      const camel = `on${name.charAt(0).toUpperCase()}${name.slice(1)}`
      const kebab = `on${camel.replace(/([A-Z])/g, (letter) => `-${letter.toLowerCase()}`)}`
      const handler = vnodeProps[camel] ?? vnodeProps[kebab]
      if (!handler) return undefined
      const list = Array.isArray(handler) ? handler : [handler]
      const results = list.filter((fn: unknown) => isFunction(fn)).map((fn: (...a: any[]) => any) => fn(...args))
      const meaningful = results.filter((result: unknown) => result !== undefined)
      return meaningful[meaningful.length - 1] as T | undefined
    }

    function snapshot(): Record<string, any> {
      return clone(toRaw(model))
    }

    function emitModel() {
      const next = snapshot()
      lastEmitted = next
      emit('update:modelValue', next)
    }

    /** `_path` is positional: nested contexts prefix it, the root already has it inside `changed`. */
    function onValuesChange(_path: Path, value: any, changed: Record<string, any>) {
      internalUpdate = true
      emit('valuesChange', snapshot(), { ...changed, target: value })
      if (props.syncToValuesOnChange) emitModel()
      Promise.resolve().then(() => {
        internalUpdate = false
      })
    }

    const formInstance: ProFormInstance = {} as ProFormInstance

    const context: ProFormContext = {
      model,
      initialValues: computed(() => initialValues),
      prefix: computed(() => []),
      layout: computed(() => props.layout),
      grid: computed(() => props.grid),
      // ElRow only understands a horizontal gutter; the vertical rhythm comes from the form items.
      rowProps: computed(() => ({ gutter: 16, ...props.rowProps })),
      colProps: computed(() => ({ span: 8, ...props.colProps })),
      labelWidth: computed(() => props.labelWidth ?? '120px'),
      labelAlign: computed(() => props.labelAlign),
      colon: computed(() => props.colon),
      size: computed(() => props.size),
      disabled: computed(() => props.disabled),
      readonly: computed(() => props.readonly),
      hidden: computed(() => props.hidden === true),
      bordered: computed(() => props.bordered),
      submitter: computed(() => (props.submitter === undefined ? {} : props.submitter)),
      resolvePath: (name) => joinPath([], name),
      getFieldValue: (name) => getValue(model, joinPath([], name)),
      setFieldValue: (name, value) => setValue(model, joinPath([], name), value),
      ensureInitialValue: (name, value) => {
        const target = joinPath([], name)
        if (getValue(model, target) !== undefined) return
        setValue(model, target, clone(value))
        setValue(initialValues, target, clone(value))
      },
      onValuesChange,
      addValidator: validators.addValidator,
      registerField: (entry) => {
        fields.push(entry)
        return () => {
          const index = fields.indexOf(entry)
          if (index >= 0) fields.splice(index, 1)
        }
      },
      getForm: () => formInstance,
    }
    provideProFormContext(context)

    watch(() => props.initialValues, rebuildInitialValues, { deep: true })

    watch(
      () => props.modelValue,
      (incoming) => {
        if (internalUpdate || incoming == null || incoming === lastEmitted || incoming === model) return
        assignModel(model, mergeDeep(clone(initialValues), clone(toRaw(incoming))))
      },
      { deep: true },
    )

    function findEntry(name: Path): ProFormFieldRegistryEntry | undefined {
      const key = toPathArray(name).join('.')
      return fields.find((entry) => entry.path.value.join('.') === key)
    }

    function getFieldsValue(nameList?: Array<string | number>): Record<string, any> {
      if (!nameList?.length) return snapshot()
      const out: Record<string, any> = {}
      for (const name of nameList) {
        const target = toPathArray(name)
        setValue(out, target, clone(getValue(model, target)))
      }
      return out
    }

    function getFieldFormatValue(nameList?: Array<string | number>, formatter?: DateFormatterLike | 'string' | 'number'): Record<string, any> {
      const result = snapshot()
      const wanted: Array<Array<string | number>> = nameList?.length ? nameList.map((name) => toPathArray(name)) : fields.map((entry) => entry.path.value)
      for (const target of wanted) {
        const entry = findEntry(target)
        if (!entry) continue
        if (entry.ignore.value) {
          unsetValue(result, target)
          continue
        }
        const value = formatFieldValue(entry, getValue(model, target), { dateFormatter: formatter ?? props.dateFormatter })
        setValue(result, target, value)
        for (const extra of extraPathsFor(entry, value)) setValue(result, extra.path, extra.value)
      }
      return props.omitNil ? pruneEmpty(result) : result
    }

    function setFieldsValue(values: Record<string, any>) {
      mergeDeep(model, values ?? {})
      if (props.syncToValuesOnChange) emitModel()
    }

    function resetFields(keys?: Array<string | number>) {
      if (keys?.length) {
        for (const key of keys) {
          const target = toPathArray(key)
          setValue(model, target, clone(getValue(initialValues, target)))
        }
      } else {
        assignModel(model, clone(initialValues))
      }
      elFormRef.value?.clearValidate(keys?.length ? keys.map((key) => String(key)) : undefined)
      emit('reset', snapshot())
      emit('valuesChange', snapshot(), {})
      if (props.syncToValuesOnChange) emitModel()
    }

    async function validate(): Promise<Record<string, any>> {
      if (elFormRef.value?.validate) await elFormRef.value.validate()
      return getFieldsValue()
    }

    async function validateFields(names?: string | string[]): Promise<Record<string, any>> {
      const list = names == null ? undefined : Array.isArray(names) ? names : [names]
      if (elFormRef.value?.validateField) await elFormRef.value.validateField(list as string[] | string)
      return list?.length ? getFieldsValue(list as Array<string | number>) : getFieldsValue()
    }

    function clearValidate(names?: string | string[]) {
      const list = names == null ? undefined : Array.isArray(names) ? names : [names]
      elFormRef.value?.clearValidate(list as string[] | string)
    }

    function scrollToField(name: string) {
      elFormRef.value?.scrollToField?.(name)
    }

    /** A real accessor: `Object.assign` would evaluate the getter once and freeze it at `undefined`. */
    Object.defineProperty(formInstance, 'formEl', {
      get: () => elFormRef.value,
      enumerable: true,
      configurable: true,
    })

    Object.assign(formInstance, {
      getFieldsValue,
      getFieldFormatValue,
      setFieldsValue,
      resetFields,
      validate,
      validateFields,
      clearValidate,
      scrollToField,
      submit: () => void handleSubmit(),
      getInitialValues: () => clone(initialValues),
      addValidator: validators.addValidator,
    } satisfies ProFormInstance)

    expose(formInstance)
    onMounted(() => props.formRef?.(formInstance))
    onBeforeUnmount(() => {
      fields.length = 0
    })

    /**
     * Validate → transient validators → `submit` (may return `false`) → `finish`.
     * The result lets the containers decide whether to stay open.
     */
    async function handleSubmit(): Promise<{ ok: boolean; values: Record<string, any>; error?: unknown }> {
      let values: Record<string, any>
      try {
        await validate()
        values = getFieldFormatValue()
      } catch (error) {
        emit('validate-error', error)
        return { ok: false, values: snapshot(), error }
      }
      const failures = await validators.run(model)
      if (failures.length > 0) {
        emit('validate-error', failures)
        return { ok: false, values, error: failures }
      }
      submitting.value = true
      try {
        if (callHook<unknown>('submit', values) === false) return { ok: false, values }
        const finishResult = await callHook<unknown>('finish', values)
        // `callHook` already dispatched the `finish` listener: `emit()` would call the same handler twice.
        if (finishResult === false) return { ok: false, values }
        return { ok: true, values }
      } finally {
        submitting.value = false
      }
    }

    return () => {
      const content: VNodeChild[] = [...(slots.default?.() ?? []), ...renderSchemaColumns(props.columns, { type: 'form', model: () => model, colProps: props.colProps })]
      const isEmpty = content.length === 0
      const body = isEmpty ? [slots.empty?.() ?? null] : content
      const submitterNode = renderFormSubmitter({
        config: context.submitter.value,
        t: (path, params) => t.value(path, params),
        onSubmit: () => void handleSubmit(),
        onReset: () => resetFields(),
        loading: submitting.value,
        slot: slots.submitter?.({ submit: () => void handleSubmit(), reset: () => resetFields(), loading: submitting.value }),
        grid: props.grid,
        colProps: props.colProps,
      })

      const inside = props.grid
        ? h(ElRow, { class: 'pro-form__row', ...context.rowProps.value }, { default: () => [...body, submitterNode] })
        : [...body, submitterNode]

      return h('div', { class: ['pro-form', `pro-form--${props.layout}`, props.formClass, { 'pro-form--colon': props.colon, 'pro-form--bordered': props.bordered, 'is-hidden': props.hidden === true }] }, [
        h(
          ElForm,
          {
            ref: elFormRef,
            model,
            labelPosition: props.layout === 'vertical' || props.layout === 'top' ? 'top' : props.labelAlign,
            labelWidth: props.layout === 'vertical' || props.layout === 'top' ? undefined : (props.labelWidth ?? undefined),
            hideRequiredAsterisk: props.hideRequiredMark,
            inline: props.layout === 'inline',
            size: props.size,
            disabled: props.disabled,
            onSubmit: (event: Event) => {
              event.preventDefault()
              void handleSubmit()
            },
          },
          { default: () => [inside] },
        ),
        slots.footer?.() ?? null,
      ])
    }
  },
})

export type ProFormComponent = InstanceType<typeof ProForm>
