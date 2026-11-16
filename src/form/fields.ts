import { defineComponent, h, type VNodeChild } from 'vue'
import { ElButton, ElIcon, ElRadioButton, ElRadioGroup, ElUpload } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import type { ProValueType } from '../core/types'
import { ProFormField, proFormFieldProps, createProFormField, type ProFormFieldControlContext } from './ProFormField'

/* ------------------------------------------------------------------ registry driven fields --- */

/** `valueType` → component name, the table the docs API list is generated from. */
const FIELD_MAP: Array<[ProValueType, string]> = [
  ['text', 'ProFormText'],
  ['textarea', 'ProFormTextArea'],
  ['password', 'ProFormPassword'],
  ['digit', 'ProFormDigit'],
  ['digitRange', 'ProFormDigitRange'],
  ['money', 'ProFormMoney'],
  ['percent', 'ProFormPercent'],
  ['progress', 'ProFormProgress'],
  ['rate', 'ProFormRate'],
  ['slider', 'ProFormSlider'],
  ['segmented', 'ProFormSegmented'],
  ['color', 'ProFormColor'],
  ['select', 'ProFormSelect'],
  ['multiSelect', 'ProFormMultiSelect'],
  ['tagsMode', 'ProFormTagsMode'],
  ['cascader', 'ProFormCascader'],
  ['treeSelect', 'ProFormTreeSelect'],
  ['radio', 'ProFormRadio'],
  ['checkbox', 'ProFormCheckbox'],
  ['switch', 'ProFormSwitch'],
  ['autoComplete', 'ProFormAutoComplete'],
  ['transfer', 'ProFormTransfer'],
  ['mentions', 'ProFormMentions'],
  ['code', 'ProFormCode'],
  ['jsonCode', 'ProFormJsonCode'],
  ['date', 'ProFormDate'],
  ['dateTime', 'ProFormDateTime'],
  ['dateWeek', 'ProFormDateWeek'],
  ['dateMonth', 'ProFormDateMonth'],
  ['dateQuarter', 'ProFormDateQuarter'],
  ['dateYear', 'ProFormDateYear'],
  ['dateRange', 'ProFormDateRange'],
  ['dateTimeRange', 'ProFormDateTimeRange'],
  ['time', 'ProFormTime'],
  ['timeRange', 'ProFormTimeRange'],
  ['fromNow', 'ProFormFromNow'],
]

/**
 * Named fields, one per `valueType`. Each is `createProFormField(valueType, name)`: the wrapper
 * only pins `valueType`, every other `ProFormField` prop stays available.
 */
export const proFormFields: Record<string, ReturnType<typeof createProFormField>> = {}

for (const [valueType, name] of FIELD_MAP) {
  proFormFields[name] = createProFormField(valueType, name)
}

export const ProFormText = proFormFields.ProFormText
export const ProFormTextArea = proFormFields.ProFormTextArea
export const ProFormPassword = proFormFields.ProFormPassword
export const ProFormDigit = proFormFields.ProFormDigit
export const ProFormDigitRange = proFormFields.ProFormDigitRange
export const ProFormMoney = proFormFields.ProFormMoney
export const ProFormPercent = proFormFields.ProFormPercent
export const ProFormProgress = proFormFields.ProFormProgress
export const ProFormRate = proFormFields.ProFormRate
export const ProFormSlider = proFormFields.ProFormSlider
export const ProFormSegmented = proFormFields.ProFormSegmented
export const ProFormColor = proFormFields.ProFormColor
export const ProFormSelect = proFormFields.ProFormSelect
export const ProFormMultiSelect = proFormFields.ProFormMultiSelect
export const ProFormTagsMode = proFormFields.ProFormTagsMode
export const ProFormCascader = proFormFields.ProFormCascader
export const ProFormTreeSelect = proFormFields.ProFormTreeSelect
export const ProFormRadio = proFormFields.ProFormRadio
export const ProFormCheckbox = proFormFields.ProFormCheckbox
export const ProFormSwitch = proFormFields.ProFormSwitch
export const ProFormAutoComplete = proFormFields.ProFormAutoComplete
export const ProFormTransfer = proFormFields.ProFormTransfer
export const ProFormMentions = proFormFields.ProFormMentions
export const ProFormCode = proFormFields.ProFormCode
export const ProFormJsonCode = proFormFields.ProFormJsonCode
export const ProFormDate = proFormFields.ProFormDate
export const ProFormDateTime = proFormFields.ProFormDateTime
export const ProFormDateWeek = proFormFields.ProFormDateWeek
export const ProFormDateMonth = proFormFields.ProFormDateMonth
export const ProFormDateQuarter = proFormFields.ProFormDateQuarter
export const ProFormDateYear = proFormFields.ProFormDateYear
export const ProFormDateRange = proFormFields.ProFormDateRange
export const ProFormDateTimeRange = proFormFields.ProFormDateTimeRange
export const ProFormTime = proFormFields.ProFormTime
export const ProFormTimeRange = proFormFields.ProFormTimeRange
export const ProFormFromNow = proFormFields.ProFormFromNow

/* ---------------------------------------------------- fields with an Element Plus-only control - */

/**
 * `ProFormRadioButton`: Element Plus renders button style radios with `ElRadioButton`, which the
 * shared registry does not model, so the control lives here instead.
 */
export const ProFormRadioButton = defineComponent({
  name: 'ProFormRadioButton',
  props: proFormFieldProps,
  inheritAttrs: false,
  setup(props, { slots, attrs }) {
    const control = (ctx: ProFormFieldControlContext): VNodeChild =>
      h(
        ElRadioGroup,
        {
          modelValue: ctx.value,
          disabled: ctx.disabled,
          ...ctx.fieldProps,
          'onUpdate:modelValue': (value: any) => ctx.onInput(value),
        },
        () =>
          ctx.options.map((option) =>
            h(ElRadioButton, { key: String(option.value), value: option.value, disabled: option.disabled }, () => option.label),
          ),
      )
    return () => h(ProFormField, { ...props, ...attrs, valueType: props.valueType ?? 'radioButton', control }, slots as any)
  },
})

function uploadControl(mode: 'button' | 'dragger') {
  return (ctx: ProFormFieldControlContext): VNodeChild =>
    h(
      ElUpload,
      {
        action: ctx.fieldProps.action ?? '',
        fileList: Array.isArray(ctx.value) ? ctx.value : [],
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        class: ['pro-upload', mode === 'dragger' ? 'pro-upload--dragger' : 'pro-upload--button', ctx.fieldProps.class],
        'onUpdate:fileList': (files: any[]) => ctx.onInput(files),
      },
      {
        default: () =>
          mode === 'dragger'
            ? h('div', { class: 'pro-upload__hint' }, [h(ElIcon, { class: 'pro-upload__icon' }, () => h(UploadFilled))])
            : h(ElButton, { ...(ctx.fieldProps.triggerButtonProps ?? {}) }, () => ctx.fieldProps.triggerText ?? [h(ElIcon, {}, () => h(UploadFilled))]),
      },
    )
}

/** `ProFormUploadButton`: `action` / `httpRequest` come from `fieldProps`; the value is the file list. */
export const ProFormUploadButton = defineComponent({
  name: 'ProFormUploadButton',
  props: proFormFieldProps,
  inheritAttrs: false,
  setup(props, { slots, attrs }) {
    return () => h(ProFormField, { ...props, ...attrs, valueType: props.valueType ?? 'uploadButton', control: uploadControl('button') }, slots as any)
  },
})

/** `ProFormUploadDragger`: the drop-zone variant of `ProFormUploadButton`. */
export const ProFormUploadDragger = defineComponent({
  name: 'ProFormUploadDragger',
  props: proFormFieldProps,
  inheritAttrs: false,
  setup(props, { slots, attrs }) {
    return () => h(ProFormField, { ...props, ...attrs, valueType: props.valueType ?? 'uploadDragger', control: uploadControl('dragger') }, slots as any)
  },
})
