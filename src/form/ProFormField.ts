import { computed, defineComponent, h, onBeforeUnmount, reactive, ref, watch, type PropType, type VNodeChild } from 'vue'
import { ElCol, ElFormItem } from 'element-plus'
import { ProField } from '../field/ProField'
import { getValue, type Path } from '../utils/path'
import { isFunction, nanoid } from '../utils'
import { useLocale } from '../locale'
import type {
  ProRequest,
  ProSchema,
  ProSchemaConfig,
  ProValueEnum,
  ProValueType,
  Render,
  RenderFormItem,
} from '../core/types'
import { getValueTypeSpec, resolveValueType } from '../core/registry'
import { useFieldOptions } from '../core/useFieldOptions'
import { createDetachedFormContext, toPropString, useProFormContext } from './useFormContext'
import { boolOf, buildRules, columnPath, evalMaybe, isOptionValueType, labelForMessage, resolveTitle, valueTypeKeyOf, withWidth } from './helpers'
import type { ProFormFieldRegistryEntry } from './types'

/** `ElFormItem` props a schema column or a field can contribute. */
type FormItemValues = Record<string, any>

/** Everything a custom control renderer needs to stay a controlled input. */
export interface ProFormFieldControlContext {
  /** Current (already `convertValue`d) model value. */
  value: any
  /** Write the next value into the form model. */
  onInput: (value: any) => void
  /** Merged `fieldProps`, including anything the caller passed. */
  fieldProps: Record<string, any>
  /** Resolved options from `valueEnum` / `request`. */
  options: Array<{ value: any; label: string; disabled?: boolean; raw?: Record<string, any> }>
  /** Resolved placeholder text. */
  placeholder: string
  disabled: boolean
  readonly: boolean
  /** Localised label of this field. */
  label?: string
  /** Locale lookup for control-specific copy. */
  t: (path: string, params?: Record<string, any>) => string
}

/**
 * Every generated field shares this prop surface: explicit props win over the ones carried by the
 * `schema` column, which is how `columns` (BetaSchemaForm) and hand-written fields stay identical.
 */
export const proFormFieldProps = {
  /** Write path, dot / bracket syntax supported (`a.b`, `list[0].name`). */
  name: { type: [String, Number, Array] as unknown as PropType<Path>, default: undefined },
  /** Label text; falls back to the schema `label`/`title`. */
  label: { type: String, default: undefined },
  /** `valueType` driving the control, read text and payload transform. */
  valueType: { type: [String, Array] as unknown as PropType<ProValueType>, default: undefined },
  /** Option dictionary for select-like types. */
  valueEnum: { type: [Object, Array, Function] as unknown as PropType<ProValueEnum | (() => ProValueEnum)>, default: undefined },
  /** Async option source for select-like types. */
  request: { type: Function as PropType<ProRequest>, default: undefined },
  /** Extra params merged into `request` and part of its cache key. */
  params: { type: Object as PropType<Record<string, any>>, default: undefined },
  /** Props for the Element Plus control; a function receives the current model. */
  fieldProps: { type: [Object, Function] as PropType<ProSchema['fieldProps']>, default: undefined },
  /** Props for `ElFormItem`; a function receives the current model. */
  formItemProps: { type: [Object, Function] as PropType<ProSchema['formItemProps']>, default: undefined },
  /** Read-mode render hook. */
  render: { type: Function as PropType<Render>, default: undefined },
  /** Edit-mode render hook; returning `false` opts the field out of the form. */
  renderFormItem: { type: Function as PropType<RenderFormItem>, default: undefined },
  /** `ElCol` props when the form runs with `grid`. */
  colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
  /** Paths this field re-renders with. */
  dependencies: { type: Array as PropType<Array<string | number | Array<string | number>>>, default: undefined },
  /** Validation rules; `formItemProps.rules` when absent. */
  rules: { type: [Array, Object] as unknown as PropType<any>, default: undefined },
  /** Shortcut for a single `required` rule. */
  required: { type: null as unknown as PropType<boolean | undefined>, default: undefined },
  /** Value written into the model on mount when the path is still empty. */
  initialValue: { type: null as unknown as PropType<any>, default: undefined },
  /** Placeholder override for the control. */
  placeholder: { type: String, default: undefined },
  /** Tri-state: absent inherits the form, `true`/`false` wins. */
  disabled: { type: null as unknown as PropType<boolean | undefined>, default: undefined },
  /** Tri-state: absent inherits the form and renders read text when `true`. */
  readonly: { type: null as unknown as PropType<boolean | undefined>, default: undefined },
  /** Keep the value out of every payload; a function decides per model. */
  ignore: { type: [Boolean, Function] as PropType<boolean | ((model: Record<string, any>, schema: ProSchema) => boolean)>, default: undefined },
  /** Render the label in secondary colour, mirroring ProDescriptions. */
  secondary: { type: Boolean, default: false },
  /** Conversion applied to the model value before it reaches the control. */
  convertValue: { type: Function as PropType<(value: any) => any>, default: undefined },
  /** CSS width of the control, numbers become pixels. */
  width: { type: [String, Number] as PropType<string | number>, default: undefined },
  /** Schema column this field was generated from; every prop above overrides it. */
  schema: { type: Object as PropType<ProSchema>, default: undefined },
  /** Row index inside a `ProFormList`, forwarded to the render hooks. */
  index: { type: Number, default: undefined },
  /** Custom control renderer for valueTypes the registry does not implement. */
  control: { type: Function as PropType<(ctx: ProFormFieldControlContext) => VNodeChild>, default: undefined },
}

/**
 * `ElCol` (grid only) > `ElFormItem` > `ProField mode="edit"`. The value is read from and written to
 * the injected form context, so the parent model remains the single source of truth.
 */
export const ProFormField = defineComponent({
  name: 'ProFormField',
  props: proFormFieldProps,
  inheritAttrs: false,
  setup(props, { slots, attrs }) {
    const t = useLocale()
    const injected = useProFormContext()
    // A field rendered outside a `ProForm` keeps working against a private model.
    const detached = createDetachedFormContext(reactive<Record<string, any>>({}))
    const context = computed(() => injected.value ?? detached)

    const autoName = ref<string>(`__pro_${nanoid()}`)
    const schema = computed<ProSchema>(() => props.schema ?? {})
    const resolvedName = computed<Path>(() => {
      if (props.name != null && props.name !== '') return props.name
      const fromSchema = columnPath(schema.value)
      // Unnamed fields get a private path so the model still has somewhere to put the value.
      return fromSchema != null && fromSchema !== '' ? fromSchema : autoName.value
    })
    const path = computed(() => context.value.resolvePath(resolvedName.value))
    const propString = computed(() => toPropString(path.value))
    const valueType = computed<ProValueType | undefined>(() => props.valueType ?? schema.value.valueType)
    const valueTypeKey = computed(() => valueTypeKeyOf(valueType.value))

    const formItemProps = computed<FormItemValues>(() => {
      const fromSchema = evalMaybe<FormItemValues>(schema.value.formItemProps as any, context.value.model) ?? {}
      const fromProps = evalMaybe<FormItemValues>(props.formItemProps as any, context.value.model) ?? {}
      return { ...fromSchema, ...fromProps }
    })

    const fieldProps = computed<Record<string, any> | undefined>(() => {
      if (props.fieldProps !== undefined) return evalMaybe(props.fieldProps, context.value.model)
      return evalMaybe(schema.value.fieldProps, context.value.model)
    })

    const title = computed(() => {
      if (props.label != null) return resolveTitle(props.label, schema.value)
      return resolveTitle((schema.value.label ?? schema.value.title) as any, schema.value)
    })

    const isHidden = computed(() => schema.value.hideInForm === true || valueTypeKey.value === 'option')
    // `valueType: 'readonly'` is the per-column spelling of the form-level `readonly` prop.
    const isReadonly = computed(() => (props.readonly ?? context.value.readonly.value) || valueTypeKey.value === 'readonly')
    const isDisabled = computed(() => Boolean(props.disabled ?? context.value.disabled.value) || formItemProps.value.disabled === true)
    const isIgnored = computed(() => {
      const source = props.ignore ?? schema.value.ignore
      return source === undefined ? false : boolOf(source as any, context.value.model, schema.value)
    })

    // Touching the dependency paths is what re-renders this field when one of them moves.
    const dependencyValues = computed(() => (props.dependencies ?? []).map((dep) => getValue(context.value.model, dep as Path)))

    const value = computed(() => {
      // Reading dependencies explicitly keeps `renderFormItem` closures honest.
      void dependencyValues.value
      const raw = context.value.getFieldValue(resolvedName.value)
      const convert = props.convertValue ?? (schema.value as { convertValue?: (value: any) => any }).convertValue
      return convert ? convert(raw) : raw
    })

    const rules = computed(() =>
      buildRules({
        rules: props.rules ?? formItemProps.value.rules,
        required: props.required ?? formItemProps.value.required,
        label: labelForMessage(title.value, resolvedName.value),
        isSelectLike: isOptionValueType(valueType.value),
        t: (localePath, params) => t.value(localePath, params),
      }),
    )

    const spec = computed(() => getValueTypeSpec(resolveValueType(valueType.value as any).key))
    // Custom controls own their markup, so the option list has to be read here instead of in ProField.
    const { options: customOptions } = useFieldOptions(
      () => (props.control ? ({ ...schema.value, valueEnum: props.valueEnum ?? schema.value.valueEnum, request: props.request ?? schema.value.request, params: props.params ?? schema.value.params } as ProSchema) : undefined),
      () => Boolean(props.control),
    )

    const placeholderText = computed(() => {
      if (props.placeholder !== undefined) return props.placeholder
      const verb = spec.value?.usesOptions ? t.value('global.selectPlaceholder') : t.value('global.placeholder')
      return `${verb}${title.value.text ? ` ${title.value.text}` : ''}`
    })

    function onChange(next: any) {
      context.value.setFieldValue(resolvedName.value, next)
      context.value.onValuesChange(resolvedName.value, next, { [propString.value]: next })
    }

    const entry: ProFormFieldRegistryEntry = {
      path,
      valueType: computed(() => valueTypeKey.value),
      schema,
      ignore: computed(() => isHidden.value || isIgnored.value),
      convertValue: props.convertValue,
    }
    let unregister: (() => void) | undefined
    watch(
      () => context.value,
      (target) => {
        unregister?.()
        unregister = target.registerField(entry)
      },
      { immediate: true },
    )
    onBeforeUnmount(() => unregister?.())

    const initialValue = computed(() => props.initialValue ?? schema.value.initialValue)
    watch(
      initialValue,
      (next) => {
        if (next === undefined || isIgnored.value) return
        context.value.ensureInitialValue(resolvedName.value, isFunction(next) ? (next as () => any)() : next)
      },
      { immediate: true, flush: 'sync' },
    )

    function customControl(): VNodeChild {
      return props.control!({
        value: value.value,
        onInput: onChange,
        fieldProps: fieldProps.value ?? {},
        options: customOptions.value as any,
        placeholder: placeholderText.value,
        disabled: isDisabled.value,
        readonly: isReadonly.value,
        label: title.value.text,
        t: (path, params) => t.value(path, params),
      })
    }

    function renderControl(): VNodeChild {
      if (props.control && !isReadonly.value) return withWidth(customControl(), props.width ?? schema.value.width)
      const dom = h(ProField, {
        valueType: valueType.value ?? 'text',
        mode: isReadonly.value ? 'read' : 'edit',
        value: value.value,
        label: title.value.text,
        name: propString.value,
        record: context.value.model,
        type: 'form' as ProSchemaConfig['type'],
        index: props.index,
        placeholder: placeholderText.value,
        disabled: isDisabled.value,
        readonly: isReadonly.value,
        fieldProps: fieldProps.value,
        valueEnum: props.valueEnum ?? schema.value.valueEnum,
        request: props.request ?? schema.value.request,
        params: props.params ?? schema.value.params,
        render: props.render ?? schema.value.render,
        renderText: schema.value.renderText,
        copyable: schema.value.copyable,
        ellipsis: schema.value.ellipsis,
        tooltip: schema.value.tooltip,
        onChange,
      })
      const renderFormItem = props.renderFormItem ?? (schema.value.renderFormItem as RenderFormItem | undefined)
      if (!renderFormItem) return withWidth(dom, props.width ?? schema.value.width)
      const out = renderFormItem(
        {
          ...schema.value,
          dataIndex: propString.value,
          key: propString.value,
          valueType: valueType.value,
          index: props.index,
          isEditable: true,
        } as any,
        { type: 'form', record: context.value.model, form: context.value.model, onChange } as any,
        dom,
      )
      return out === false ? null : withWidth(out as VNodeChild, props.width ?? schema.value.width)
    }

    return () => {
      if (isHidden.value) return null
      const { class: itemClass, style: itemStyle, ...restItemProps } = formItemProps.value
      const item = h(
        ElFormItem,
        {
          ...(attrs as Record<string, any>),
          ...restItemProps,
          prop: propString.value || undefined,
          label: title.value.text,
          rules: rules.value,
          required: props.required ?? formItemProps.value.required,
          class: ['pro-form-field', `pro-form-field--${valueTypeKey.value}`, props.secondary ? 'pro-form-field--secondary' : '', itemClass, (attrs as Record<string, any>).class].filter(Boolean).join(' '),
          style: [itemStyle, (attrs as Record<string, any>).style].filter(Boolean),
        },
        { ...slots, default: () => [renderControl()] },
      )
      if (context.value.grid.value) {
        return h(ElCol, { ...context.value.colProps.value, ...schema.value.colConfig, ...props.colProps }, { default: () => [item] })
      }
      return item
    }
  },
})

export type ProFormFieldInstance = InstanceType<typeof ProFormField>

/**
 * Factory behind the named fields: `createProFormField('select')` → `ProFormSelect`, a thin wrapper
 * that pins `valueType` (and optionally default control props) then forwards everything else to
 * `ProFormField`.
 */
export function createProFormField(
  valueType: ProValueType,
  name?: string,
  options: {
    /** Default control props, used only when the caller passed no `fieldProps`. */
    fieldProps?: Record<string, any>
    /** Extra `ElFormItem` props implied by the field, e.g. the width of a date range. */
    formItemProps?: Record<string, any>
  } = {},
) {
  const key = valueTypeKeyOf(valueType)
  return defineComponent({
    name: name ?? `ProForm${key.charAt(0).toUpperCase()}${key.slice(1)}`,
    props: proFormFieldProps,
    inheritAttrs: false,
    setup(props, { slots, attrs }) {
      return () =>
        h(
          ProFormField,
          {
            ...props,
            ...(attrs as Record<string, any>),
            valueType: props.valueType ?? valueType,
            fieldProps: props.fieldProps ?? options.fieldProps,
            formItemProps: options.formItemProps ? { ...options.formItemProps, ...(props.formItemProps as any ?? {}) } : props.formItemProps,
          },
          slots as any,
        )
    },
  })
}
