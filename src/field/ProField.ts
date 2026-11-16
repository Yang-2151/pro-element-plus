import { computed, defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { ElMessage } from 'element-plus'
import { getValueTypeSpec, resolveValueType } from '../core/registry'
import { copyToClipboard, renderEllipsis, renderText, renderTooltipTitle } from '../core/renderers'
import { useProContext } from '../core/provider'
import { useFieldOptions } from '../core/useFieldOptions'
import { useLocale } from '../locale'
import type {
  FieldRenderContext,
  ProSchema,
  ProSchemaConfig,
  ProValueType,
  Render,
  RenderFormItem,
} from '../core/types'
import { isEmptyText } from '../utils/format'
import { getValue } from '../utils/path'
import { isFunction } from '../utils'

/**
 * The single component every surface reads through: `valueType` picks a spec from the registry,
 * `mode="read"` renders text and `mode="edit"` renders the Element Plus control. ProTable cells,
 * ProDescriptions bodies, ProForm fields and ProList items are all arrangements of this.
 */
export const ProField = defineComponent({
  name: 'ProField',
  props: {
    valueType: { type: [String, Array] as unknown as PropType<ProValueType> },
    value: { type: null as unknown as PropType<any> },
    modelValue: { type: null as unknown as PropType<any> },
    mode: { type: String as PropType<'read' | 'edit'>, default: 'read' },
    type: { type: String as PropType<ProSchemaConfig['type']>, default: 'form' },
    record: { type: Object as PropType<Record<string, any>> },
    index: { type: Number },
    fieldProps: { type: [Object, Function] as PropType<ProSchema['fieldProps']> },
    valueEnum: { type: [Object, Array, Function] as PropType<ProSchema['valueEnum']> },
    request: { type: Function as PropType<ProSchema['request']> },
    params: { type: Object as PropType<Record<string, any>> },
    render: { type: Function as PropType<Render> },
    /** Runs before the `valueType` format step and decides the displayed value. */
    renderText: { type: Function as PropType<ProSchema['renderText']> },
    renderFormItem: { type: Function as PropType<RenderFormItem> },
    /** Dot path into `record`; used to read the value when none is passed explicitly. */
    dataIndex: { type: [String, Number, Array] as PropType<ProSchema['dataIndex']> },
    name: { type: [String, Number, Array] as PropType<ProSchema['dataIndex']> },
    label: { type: String },
    placeholder: { type: String },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    /** `default: undefined` keeps Vue's absent-Boolean casting from turning this into `false`. */
    emptyText: { type: [String, Boolean] as PropType<string | false>, default: undefined },
    copyable: { type: [Boolean, Object] as PropType<ProSchema['copyable']> },
    ellipsis: { type: [Boolean, Object] as PropType<ProSchema['ellipsis']> },
    tooltip: { type: [String, Object] as PropType<ProSchema['tooltip']> },
    onChange: { type: Function as PropType<(value: any) => void> },
    light: { type: Boolean, default: false },
    plain: { type: Boolean, default: false },
  },
  emits: ['update:value', 'update:modelValue', 'change', 'blur'],
  setup(props, { slots, emit }) {
    const context = useProContext()
    const t = useLocale()

    const schema = computed<ProSchema>(() => ({
      key: props.name ?? props.dataIndex,
      dataIndex: props.name ?? props.dataIndex,
      title: props.label,
      label: props.label,
      valueType: props.valueType,
      valueEnum: props.valueEnum,
      request: props.request,
      params: props.params,
      fieldProps: props.fieldProps,
      render: props.render,
      renderFormItem: props.renderFormItem,
      copyable: props.copyable,
      ellipsis: props.ellipsis,
      tooltip: props.tooltip,
      emptyText: props.emptyText,
    }))

    const resolved = computed(() => resolveValueType(schema.value.valueType))
    const spec = computed(() => getValueTypeSpec(resolved.value.key, context.value.valueTypeMap))

    const effectiveValue = computed(() => {
      if (props.modelValue !== undefined) return props.modelValue
      if (props.value !== undefined) return props.value
      if (props.dataIndex != null && props.record) return getValue(props.record, props.dataIndex)
      return undefined
    })

    /** Read-side only: `renderText` rewrites the value before the `valueType` format step. */
    const displayValue = computed(() =>
      isFunction(props.renderText)
        ? (props.renderText as NonNullable<ProSchema['renderText']>)(effectiveValue.value, props.record ?? {}, props.index ?? 0, schema.value)
        : effectiveValue.value,
    )

    const needsOptions = computed(
      () => spec.value?.usesOptions === true || (props.mode === 'edit' && schema.value.request != null) || schema.value.valueEnum != null,
    )
    const { options } = useFieldOptions(() => (needsOptions.value ? schema.value : undefined), () => needsOptions.value)

    const config = computed<ProSchemaConfig>(() => ({
      type: props.type,
      record: props.record ?? {},
      index: props.index,
      isEditable: props.mode === 'edit',
    }))

    const placeholder = computed<string>(() => {
      if (props.placeholder !== undefined) return props.placeholder
      const label = props.label ? ` ${props.label}` : ''
      const verb = spec.value?.usesOptions ? t.value('global.selectPlaceholder') : t.value('global.placeholder')
      return `${verb}${label}`
    })

    const mergedFieldProps = computed<Record<string, any>>(() => {
      const fromSpec = isFunction(spec.value?.defaultProps)
        ? (spec.value!.defaultProps as any)(buildContext(effectiveValue.value, () => {}))
        : spec.value?.defaultProps
      const fromSchema = isFunction(schema.value.fieldProps)
        ? (schema.value.fieldProps as (form: any, c: ProSchemaConfig) => Record<string, any>)(props.record ?? {}, config.value)
        : schema.value.fieldProps
      return {
        ...(fromSpec ?? {}),
        ...(fromSchema ?? {}),
        ...(resolved.value.fieldProps ?? {}),
      }
    })

    function buildContext(value: any, onInput: (next: any) => void, extra?: Partial<ProSchemaConfig>): FieldRenderContext {
      return {
        schema: schema.value,
        config: { ...config.value, ...extra },
        value,
        onInput,
        options: options.value,
        t: (path, params) => t.value(path, params),
        localeDate: (context.value.locale?.date ?? {}) as Record<string, string>,
        fieldProps: mergedFieldProps.value,
        placeholder: placeholder.value,
        disabled: props.disabled || mergedFieldProps.value.disabled === true,
        readonly: props.readonly,
      }
    }

    function writeValue(next: any) {
      emit('update:value', next)
      emit('update:modelValue', next)
      emit('change', next)
    }

    function applyCopy(dom: VNodeChild, text: unknown): VNodeChild {
      if (!props.copyable) return dom
      const config2 = typeof props.copyable === 'object' ? props.copyable : {}
      const content = String(config2.text ?? text ?? '')
      const label = t.value('global.copy')
      return h('span', { class: 'pro-copyable' }, [
        dom,
        h(
          'a',
          {
            class: 'pro-copy-trigger',
            onClick: async () => {
              const ok = await copyToClipboard(content)
              ElMessage[ok ? 'success' : 'error'](t.value(ok ? 'global.copySuccess' : 'global.copyError'))
            },
          },
          label,
        ),
      ])
    }

    function renderEdit(): VNodeChild {
      if (slots.default) return slots.default({ value: effectiveValue.value, onChange: writeValue, fieldProps: mergedFieldProps.value })
      const ctx = buildContext(effectiveValue.value, writeValue, { isEditable: true })
      const auto = spec.value?.editor ? spec.value.editor(ctx) : null
      if (props.renderFormItem) {
        const out = props.renderFormItem({ ...schema.value, index: props.index, isEditable: true }, ctx.config, auto)
        return out === false ? null : out
      }
      return auto ?? h('span', { class: 'pro-field pro-field--unsupported' }, String(resolved.value.key))
    }

    function renderRead(): VNodeChild {
      if (slots.render) {
        return slots.render({ text: displayValue.value, record: props.record, index: props.index, schema: schema.value })
      }
      const ctx = buildContext(displayValue.value, writeValue)
      const raw = displayValue.value

      if (isEmptyText(raw) && !spec.value?.display) {
        if (props.emptyText === false) return h('span', { class: 'pro-field' }, '')
        return h('span', { class: 'pro-field' }, String(props.emptyText ?? t.value('global.noData')))
      }

      if (spec.value?.display) {
        let dom = spec.value.display(raw, ctx)
        if (props.render) dom = props.render(dom, props.record ?? {}, props.index ?? 0, undefined, schema.value)
        return wrap(dom, raw)
      }

      const formatted = spec.value?.format ? spec.value.format(raw, ctx) : raw
      let dom: VNodeChild = renderText(formatted)
      if (props.render) dom = props.render(dom, props.record ?? {}, props.index ?? 0, undefined, { ...schema.value, text: formatted } as any)
      return wrap(dom, formatted)
    }

    function wrap(dom: VNodeChild, text: unknown): VNodeChild {
      let node = applyCopy(dom, text)
      if (props.ellipsis) node = renderEllipsis(node, props.ellipsis, String(text ?? ''))
      if (props.tooltip) node = renderTooltipTitle(node, props.tooltip)
      return h(
        'span',
        { class: ['pro-field', `pro-field--${resolved.value.key}`, props.plain ? 'is-plain' : undefined] },
        [node],
      )
    }

    return () => (props.mode === 'edit' ? renderEdit() : renderRead())
  },
})

export type ProFieldInstance = InstanceType<typeof ProField>
