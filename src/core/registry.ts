import { h, type VNodeChild } from 'vue'
import {
  ElAutocomplete,
  ElCascader,
  ElCheckbox,
  ElCheckboxGroup,
  ElColorPicker,
  ElDatePicker,
  ElInput,
  ElInputNumber,
  ElMention,
  ElOption,
  ElProgress,
  ElRadio,
  ElRadioGroup,
  ElRate,
  ElSegmented,
  ElSelect,
  ElSlider,
  ElSwitch,
  ElTimePicker,
  ElTimeSelect,
  ElTransfer,
  ElTreeSelect,
  ElRadioButton,
  ElButton,
  ElUpload,
} from 'element-plus'
import type { FieldRenderContext, ProSimpleValueType, ProValueType, ProValueTypeKey, ValueTypeSpec } from './types'
import { findOption, normalizeValueEnum } from './valueEnum'
import {
  formatDate,
  formatDateMonth,
  formatDateQuarter,
  formatDateWeek,
  formatDateYear,
  formatDateTime,
  formatDigit,
  formatDuration,
  formatFromNow,
  formatMoney,
  formatPercent,
  formatTime,
  isEmptyText,
} from '../utils/format'
import { renderStatusTag, renderTagList, renderText } from './renderers'

export type { FieldRenderContext, ValueTypeSpec } from './types'

/* ------------------------------------------------------------------ editor helpers ------------ */

function textInput(ctx: FieldRenderContext, extra: Record<string, any> = {}) {
  return h(ElInput, {
    modelValue: ctx.value ?? '',
    placeholder: ctx.placeholder,
    disabled: ctx.disabled,
    clearable: true,
    ...ctx.fieldProps,
    ...extra,
    'onUpdate:modelValue': (value: any) => ctx.onInput(value),
    onBlur: () => ctx.onBlur?.(),
  })
}

function control(Editor: Parameters<typeof h>[0], ctx: FieldRenderContext, extraProps: Record<string, any> = {}, children?: (ctx: FieldRenderContext) => VNodeChild) {
  const props = {
    modelValue: ctx.value,
    placeholder: ctx.placeholder,
    disabled: ctx.disabled,
    clearable: true,
    ...ctx.fieldProps,
    ...extraProps,
    'onUpdate:modelValue': (value: any) => ctx.onInput(value),
  }
  return children ? h(Editor as any, props, () => children(ctx)) : h(Editor as any, props)
}

function optionNodes(ctx: FieldRenderContext): VNodeChild {
  return ctx.options.map((option) =>
    h(ElOption, {
      key: String(option.value),
      label: option.label,
      value: option.value,
      disabled: option.disabled,
    }),
  )
}

/** Element Plus needs `value-format` to emit strings instead of `Date` objects. */
function valueFormatFor(type: string, fieldProps: Record<string, any>) {
  if (fieldProps.valueFormat) return {}
  if (type === 'datetime' || type === 'datetimerange') return { valueFormat: 'YYYY-MM-DD HH:mm:ss' }
  if (type === 'time' || type === 'timerange') return { valueFormat: 'HH:mm:ss' }
  return {}
}

function dateEditor(ctx: FieldRenderContext, type: string) {
  return control(ElDatePicker, ctx, {
    type,
    rangeSeparator: ctx.t('global.rangeSeparator'),
    startPlaceholder: ctx.t('search.startDate'),
    endPlaceholder: ctx.t('search.endDate'),
    unlinkPanels: true,
    ...valueFormatFor(type, ctx.fieldProps),
  })
}

function timeEditor(ctx: FieldRenderContext, range: boolean) {
  if (range) return control(ElTimePicker, ctx, { isRange: true, ...valueFormatFor('timerange', ctx.fieldProps) })
  return control(ctx.fieldProps.useSelect ? ElTimeSelect : ElTimePicker, ctx, { ...valueFormatFor('time', ctx.fieldProps) })
}

function formatRange(value: any, ctx: FieldRenderContext, single: (value: any) => string): string {
  if (!Array.isArray(value) || value.length < 2) {
    return isEmptyText(value) ? ctx.t('global.noData') : String(value)
  }
  return `${single(value[0])} ${ctx.t('global.rangeSeparator')} ${single(value[1])}`
}

/** Shared read-mode rendering for every option-backed valueType. */
function formatFromOptions(value: any, ctx: FieldRenderContext): any {
  if (isEmptyText(value)) return ctx.t('global.noData')
  if (ctx.options.length > 0) {
    const option = findOption(ctx.options, value)
    if (option) return option.label
  }
  if (ctx.schema.valueEnum) {
    const option = findOption(normalizeValueEnum(ctx.schema.valueEnum), value)
    if (option) return option.label
  }
  return Array.isArray(value) ? value.join('、') : String(value)
}

function plainText(value: any, ctx: FieldRenderContext): any {
  if (isEmptyText(value)) return ctx.t('global.noData')
  const fromOptions = formatFromOptions(value, ctx)
  return fromOptions
}

function statusDisplay(value: any, ctx: FieldRenderContext): VNodeChild {
  if (isEmptyText(value)) return ctx.t('global.noData')
  const option = findOption(ctx.options, value)
  if (!option) return renderText(String(value))
  if (option.status) return renderStatusTag(option)
  if (option.color) return renderTagList([option], 'primary')
  return renderText(option.label)
}

/* ------------------------------------------------------------------ the registry -------------- */

export const valueTypeSpecs: Partial<Record<ProSimpleValueType, ValueTypeSpec>> & Record<string, ValueTypeSpec> = {
  /* ---------- text ---------- */
  text: { label: '文本', format: plainText, editor: (ctx) => textInput(ctx) },
  textarea: {
    label: '多行文本',
    format: plainText,
    editor: (ctx) => textInput(ctx, { type: 'textarea', rows: 4, autosize: ctx.fieldProps.autosize ?? { minRows: 3, maxRows: 6 } }),
    defaultProps: { type: 'textarea' },
  },
  password: {
    label: '密码',
    format: (value) => (isEmptyText(value) ? '' : '******'),
    editor: (ctx) => textInput(ctx, { type: 'password', showPassword: true }),
    defaultProps: { showPassword: true },
  },
  phone: { label: '手机号', format: plainText, editor: (ctx) => textInput(ctx, { maxlength: ctx.fieldProps.maxlength ?? 11 }) },
  email: { label: '邮箱', format: plainText, editor: (ctx) => textInput(ctx) },
  url: {
    label: '链接',
    format: plainText,
    display: (value, ctx) =>
      isEmptyText(value)
        ? ctx.t('global.noData')
        : h('a', { href: String(value), target: '_blank', rel: 'noreferrer noopener', class: 'pro-link' }, String(value)),
    editor: (ctx) => textInput(ctx),
  },
  code: {
    label: '代码',
    display: (value) => (isEmptyText(value) ? '' : h('pre', { class: 'pro-code' }, String(value))),
    editor: (ctx) => textInput(ctx, { type: 'textarea' }),
  },
  jsonCode: {
    label: 'JSON',
    display: (value) => {
      if (isEmptyText(value)) return ''
      let text = String(value)
      try {
        text = JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value, null, 2)
      } catch {
        /* not valid JSON — render as-is rather than throwing during paint */
      }
      return h('pre', { class: 'pro-code pro-code--json' }, text)
    },
    editor: (ctx) => textInput(ctx, { type: 'textarea' }),
  },
  markdown: { label: 'Markdown', format: plainText, editor: (ctx) => textInput(ctx, { type: 'textarea' }) },
  mentions: {
    label: '提及',
    format: plainText,
    editor: (ctx) =>
      h(ElMention, {
        modelValue: ctx.value ?? '',
        placeholder: ctx.placeholder,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },

  /* ---------- number ---------- */
  digit: {
    label: '数字',
    format: (value, ctx) => (isEmptyText(value) ? ctx.t('global.noData') : formatDigit(value, { precision: ctx.fieldProps.precision })),
    editor: (ctx) =>
      h(ElInputNumber, {
        modelValue: ctx.value ?? undefined,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        controlsPosition: ctx.fieldProps.controlsPosition ?? 'right',
        'onUpdate:modelValue': (value: number | undefined) => ctx.onInput(value),
      }),
    defaultProps: { controlsPosition: 'right' },
    emptyValue: undefined,
  },
  digitRange: {
    label: '数字区间',
    isRange: true,
    format: (value, ctx) =>
      !Array.isArray(value) || value.every((item) => item == null)
        ? ctx.t('global.noData')
        : `${formatDigit(value[0])} ${ctx.t('global.rangeSeparator')} ${formatDigit(value[1])}`,
    editor: (ctx) =>
      h(ElSlider, {
        modelValue: Array.isArray(ctx.value) ? ctx.value : [0, 100],
        range: true,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
    defaultProps: { range: true },
    emptyValue: [undefined, undefined],
  },
  money: {
    label: '金额',
    format: (value, ctx) =>
      isEmptyText(value)
        ? ctx.t('global.noData')
        : formatMoney(value, { precision: ctx.fieldProps.precision, symbol: ctx.fieldProps.symbol, suffix: ctx.fieldProps.suffix }),
    editor: (ctx) =>
      h(ElInputNumber, {
        modelValue: ctx.value ?? undefined,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        precision: ctx.fieldProps.precision ?? 2,
        controlsPosition: ctx.fieldProps.controlsPosition ?? 'right',
        'onUpdate:modelValue': (value: number | undefined) => ctx.onInput(value),
      }),
    defaultProps: { precision: 2 },
    transform: (value) => (value === '' || value == null ? undefined : Number(value)),
  },
  percent: {
    label: '百分比',
    format: (value, ctx) => (isEmptyText(value) ? ctx.t('global.noData') : formatPercent(value, ctx.fieldProps.precision)),
    editor: (ctx) =>
      h(ElInputNumber, {
        modelValue: ctx.value == null ? undefined : Number(ctx.value) * 100,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        min: ctx.fieldProps.min ?? 0,
        max: ctx.fieldProps.max ?? 100,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value == null ? undefined : Number(value) / 100),
      }),
    transform: (value) => (value == null ? undefined : Number(value) / 100),
  },
  progress: {
    label: '进度',
    display: (value, ctx) =>
      isEmptyText(value)
        ? ctx.t('global.noData')
        : h(ElProgress, {
            percentage: Math.min(100, Math.max(0, Number(value))),
            showText: ctx.fieldProps.showText ?? true,
            strokeWidth: 8,
            ...ctx.fieldProps,
          }),
    editor: (ctx) =>
      h(ElSlider, {
        modelValue: Number(ctx.value ?? 0),
        disabled: ctx.disabled,
        showInput: true,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
    defaultProps: { showInput: true },
  },
  rate: {
    label: '评分',
    display: (value, ctx) => (isEmptyText(value) ? ctx.t('global.noData') : h(ElRate, { modelValue: Number(value), disabled: true, ...ctx.fieldProps })),
    editor: (ctx) =>
      h(ElRate, {
        modelValue: ctx.value ?? 0,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        allowHalf: ctx.fieldProps.allowHalf ?? true,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },
  slider: {
    label: '滑块',
    format: plainText,
    editor: (ctx) =>
      h(ElSlider, {
        modelValue: ctx.value ?? 0,
        disabled: ctx.disabled,
        showInput: true,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
    defaultProps: { showInput: true },
  },
  segmented: {
    label: '分段选择',
    usesOptions: true,
    format: plainText,
    editor: (ctx) =>
      h(ElSegmented, {
        modelValue: ctx.value,
        disabled: ctx.disabled,
        options: ctx.options.map((option) => ({ label: option.label, value: option.value as any, disabled: option.disabled })),
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },
  color: {
    label: '颜色',
    display: (value) =>
      isEmptyText(value)
        ? ''
        : h('span', { class: 'pro-color' }, [h('i', { class: 'pro-color__block', style: { background: String(value) } }), String(value)]),
    editor: (ctx) =>
      h(ElColorPicker, {
        modelValue: ctx.value ?? '',
        disabled: ctx.disabled,
        showAlpha: false,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },
  second: { label: '秒', format: (value) => formatDuration(value, 'second'), editor: (ctx) => textInput(ctx) },
  minute: { label: '分钟', format: (value) => formatDuration(value, 'minute'), editor: (ctx) => textInput(ctx) },
  hour: { label: '小时', format: (value) => formatDuration(value, 'hour'), editor: (ctx) => textInput(ctx) },
  index: { label: '序号', format: (_value, ctx) => String((ctx.config.index ?? 0) + 1), filterable: false },
  indexBorder: {
    label: '序号(边框)',
    display: (_value, ctx) => h('span', { class: 'pro-index-border' }, String((ctx.config.index ?? 0) + 1)),
    format: (_value, ctx) => String((ctx.config.index ?? 0) + 1),
    filterable: false,
  },

  /* ---------- selection ---------- */
  select: { label: '下拉选择', usesOptions: true, format: plainText, editor: (ctx) => control(ElSelect, ctx, {}, optionNodes) },
  multiSelect: {
    label: '多选下拉',
    usesOptions: true,
    format: (value, ctx) =>
      Array.isArray(value)
        ? value.map((item) => findOption(ctx.options, item)?.label ?? String(item)).join('、')
        : plainText(value, ctx),
    display: (value, ctx) =>
      Array.isArray(value)
        ? renderTagList(value.map((item) => findOption(ctx.options, item) ?? { value: item, label: String(item), raw: {} }))
        : statusDisplay(value, ctx),
    editor: (ctx) => control(ElSelect, ctx, { multiple: true, collapseTags: true }, optionNodes),
    defaultProps: { multiple: true },
    emptyValue: [],
  },
  tagsMode: {
    label: '标签输入',
    usesOptions: true,
    format: (value, ctx) => (Array.isArray(value) ? value.join('、') : plainText(value, ctx)),
    display: (value) =>
      Array.isArray(value)
        ? renderTagList(value.map((item) => ({ value: item, label: String(item), raw: {} })))
        : String(value ?? ''),
    editor: (ctx) => control(ElSelect, ctx, { multiple: true, filterable: true, allowCreate: true, reserveKeyword: false }, optionNodes),
    defaultProps: { multiple: true, allowCreate: true, filterable: true },
    emptyValue: [],
  },
  radio: {
    label: '单选',
    usesOptions: true,
    format: plainText,
    editor: (ctx) =>
      h(
        ElRadioGroup,
        {
          modelValue: ctx.value,
          disabled: ctx.disabled,
          ...ctx.fieldProps,
          'onUpdate:modelValue': (value: any) => ctx.onInput(value),
        },
        () => ctx.options.map((option) => h(ElRadio, { key: String(option.value), value: option.value, disabled: option.disabled }, () => option.label)),
      ),
  },
  checkbox: {
    label: '多选框',
    usesOptions: true,
    format: (value, ctx) =>
      Array.isArray(value) ? value.map((item) => findOption(ctx.options, item)?.label ?? String(item)).join('、') : plainText(value, ctx),
    editor: (ctx) =>
      h(
        ElCheckboxGroup,
        {
          modelValue: Array.isArray(ctx.value) ? ctx.value : ctx.value == null ? [] : [ctx.value],
          disabled: ctx.disabled,
          ...ctx.fieldProps,
          'onUpdate:modelValue': (value: any) => ctx.onInput(value),
        },
        () =>
          ctx.options.map((option) =>
            h(ElCheckbox, { key: String(option.value), value: option.value, disabled: option.disabled, label: option.label }, () => option.label),
          ),
      ),
    emptyValue: [],
  },
  switch: {
    label: '开关',
    display: (value, ctx) => {
      if (ctx.options.length > 0 && !isEmptyText(value)) return renderText(findOption(ctx.options, value)?.label ?? String(value))
      const truthy = value === true || value === 1 || value === '1' || value === ctx.fieldProps.activeValue
      return h('span', { class: 'pro-switch-text' }, truthy ? ctx.t('global.confirm') : ctx.t('global.cancel'))
    },
    format: (_value, ctx) => (ctx.options.length > 0 ? plainText(_value, ctx) : ''),
    editor: (ctx) =>
      h(ElSwitch, {
        modelValue: ctx.value ?? false,
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
    transform: (value) => Boolean(value),
  },
  cascader: {
    label: '级联选择',
    usesOptions: true,
    format: (value, ctx) => (Array.isArray(value) ? value.filter((item) => !isEmptyText(item)).join(' / ') : plainText(value, ctx)),
    editor: (ctx) =>
      control(ElCascader, ctx, {
        options: ctx.fieldProps.options ?? ctx.options.map((option) => option.raw),
        props: ctx.fieldProps.props ?? { value: 'value', label: 'label', children: 'children' },
      }),
  },
  treeSelect: {
    label: '树形选择',
    usesOptions: true,
    format: (value, ctx) => (Array.isArray(value) ? value.join(' / ') : plainText(value, ctx)),
    editor: (ctx) =>
      control(ElTreeSelect, ctx, {
        data: ctx.fieldProps.data ?? ctx.options.map((option) => option.raw),
        props: ctx.fieldProps.props ?? { label: 'label', value: 'value', children: 'children' },
        checkStrictly: true,
        renderAfterExpand: false,
      }),
  },
  transfer: {
    label: '穿梭框',
    usesOptions: true,
    format: (value, ctx) =>
      Array.isArray(value) ? value.map((item) => findOption(ctx.options, item)?.label ?? String(item)).join('、') : plainText(value, ctx),
    editor: (ctx) =>
      h(ElTransfer, {
        modelValue: Array.isArray(ctx.value) ? ctx.value : [],
        data: ctx.fieldProps.data ?? ctx.options.map((option) => ({ key: option.value as any, label: option.label, disabled: option.disabled })),
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
    emptyValue: [],
  },
  autoComplete: {
    label: '自动补全',
    format: plainText,
    editor: (ctx) =>
      h(ElAutocomplete, {
        modelValue: ctx.value ?? '',
        placeholder: ctx.placeholder,
        disabled: ctx.disabled,
        fetchSuggestions:
          ctx.fieldProps.fetchSuggestions ??
          ((query: string, cb: (items: any[]) => void) =>
            cb(ctx.options.filter((option) => String(option.label).includes(query)).map((option) => ({ value: String(option.label) })))),
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },

  /* ---------- enum display ---------- */
  status: {
    label: '状态',
    usesOptions: true,
    format: plainText,
    display: statusDisplay,
    editor: (ctx) => control(ElSelect, ctx, {}, optionNodes),
  },
  tag: {
    label: '标签',
    usesOptions: true,
    format: plainText,
    display: (value, ctx) => {
      const pool = ctx.options.length > 0 ? ctx.options : normalizeValueEnum(ctx.schema.valueEnum)
      const list = (Array.isArray(value) ? value : [value]).map((item) =>
        item !== null && typeof item === 'object'
          ? normalizeValueEnum([item as any])[0]
          : findOption(pool, item),
      )
      if (list.every((option) => !option)) return renderText(String(value ?? ''))
      return renderTagList(list)
    },
    editor: (ctx) => control(ElSelect, ctx, {}, optionNodes),
  },

  /* ---------- date & time ---------- */
  date: { label: '日期', format: (value) => formatDate(value), editor: (ctx) => dateEditor(ctx, 'date') },
  dateTime: { label: '日期时间', format: (value) => formatDateTime(value), editor: (ctx) => dateEditor(ctx, 'datetime') },
  dateWeek: { label: '周', format: (value) => formatDateWeek(value), editor: (ctx) => dateEditor(ctx, 'week') },
  dateMonth: { label: '月份', format: (value) => formatDateMonth(value), editor: (ctx) => dateEditor(ctx, 'month') },
  dateQuarter: { label: '季度', format: (value) => formatDateQuarter(value), editor: (ctx) => dateEditor(ctx, 'quarter') },
  dateYear: { label: '年份', format: (value) => formatDateYear(value), editor: (ctx) => dateEditor(ctx, 'year') },
  time: { label: '时间', format: (value) => formatTime(value), editor: (ctx) => timeEditor(ctx, false) },
  timeRange: { label: '时间范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatTime), editor: (ctx) => timeEditor(ctx, true) },
  dateRange: { label: '日期范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatDate), editor: (ctx) => dateEditor(ctx, 'daterange') },
  dateTimeRange: {
    label: '日期时间范围',
    isRange: true,
    format: (value, ctx) => formatRange(value, ctx, formatDateTime),
    editor: (ctx) => dateEditor(ctx, 'datetimerange'),
  },
  fromNow: {
    label: '相对时间',
    format: (value, ctx) => formatFromNow(value, ctx.localeDate),
    editor: (ctx) => dateEditor(ctx, 'datetime'),
  },

  /* ---------- media ---------- */
  image: {
    label: '图片',
    display: (value, ctx) => (isEmptyText(value) ? ctx.t('global.noData') : h('img', { src: String(value), class: 'pro-image', loading: 'lazy', alt: '' })),
    format: plainText,
    editor: (ctx) => textInput(ctx),
  },
  avatar: {
    label: '头像',
    display: (value) => (isEmptyText(value) ? '' : h('img', { src: String(value), class: 'pro-avatar', alt: '' })),
    format: plainText,
    editor: (ctx) => textInput(ctx),
  },
  icon: {
    label: '图标',
    display: (value) => (isEmptyText(value) ? '' : h('span', { class: 'pro-icon' }, String(value))),
    format: plainText,
    editor: (ctx) => textInput(ctx),
  },

  /* ---------- structural (rendered by ProForm, not here) ---------- */
  readonly: { label: '只读', format: plainText, filterable: false },
  object: { label: '对象', format: plainText, filterable: false },
  form: { label: '表单组', filterable: false },
  formList: { label: '表单列表', filterable: false },
  group: { label: '分组', filterable: false },
  dependency: { label: '联动', filterable: false },
  lazyLoad: { label: '懒加载', filterable: false },
  radioButton: {
    label: '单选按钮组',
    usesOptions: true,
    format: plainText,
    editor: (ctx) =>
      h(
        ElRadioGroup,
        {
          modelValue: ctx.value,
          disabled: ctx.disabled,
          ...ctx.fieldProps,
          'onUpdate:modelValue': (value: any) => ctx.onInput(value),
        },
        () => ctx.options.map((option) => h(ElRadioButton, { key: String(option.value), value: option.value, disabled: option.disabled }, () => option.label)),
      ),
    defaultProps: { type: 'radio-group' },
  },
  dateWeekRange: { label: '周范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatDateWeek), editor: (ctx) => dateEditor(ctx, 'weekrange') },
  dateMonthRange: { label: '月份范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatDateMonth), editor: (ctx) => dateEditor(ctx, 'monthrange') },
  dateQuarterRange: { label: '季度范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatDateQuarter), editor: (ctx) => dateEditor(ctx, 'quarterrange') },
  dateYearRange: { label: '年份范围', isRange: true, format: (value, ctx) => formatRange(value, ctx, formatDateYear), editor: (ctx) => dateEditor(ctx, 'yearrange') },
  captcha: {
    label: '验证码',
    format: plainText,
    editor: (ctx) =>
      h(ElInput, {
        modelValue: ctx.value ?? '',
        placeholder: ctx.placeholder,
        disabled: ctx.disabled,
        maxlength: ctx.fieldProps.maxlength ?? 6,
        ...ctx.fieldProps,
        'onUpdate:modelValue': (value: any) => ctx.onInput(value),
      }),
  },
  uploadButton: {
    label: '上传',
    format: (value, ctx) => (Array.isArray(value) ? String(value.length) : plainText(value, ctx)),
    display: (value, ctx) => (Array.isArray(value) ? value.map((item) => item?.name ?? String(item)).join('、') : plainText(value, ctx)),
    editor: (ctx) =>
      h(ElUpload, {
        fileList: Array.isArray(ctx.value) ? ctx.value : [],
        disabled: ctx.disabled,
        limit: ctx.fieldProps.limit ?? 1,
        ...ctx.fieldProps,
        'onUpdate:fileList': (value: any) => ctx.onInput(value),
      }, () => [h(ElButton, { type: 'primary' }, () => ctx.t('global.add'))]),
    emptyValue: [],
  },
  uploadDragger: {
    label: '拖拽上传',
    format: (value, ctx) => (Array.isArray(value) ? String(value.length) : plainText(value, ctx)),
    editor: (ctx) =>
      h(ElUpload, {
        drag: true,
        fileList: Array.isArray(ctx.value) ? ctx.value : [],
        disabled: ctx.disabled,
        ...ctx.fieldProps,
        'onUpdate:fileList': (value: any) => ctx.onInput(value),
      }, () => [h('div', { class: 'el-upload__text' }, [ctx.t('form.uploadDragger')])]),
    emptyValue: [],
  },
  option: { label: '操作', filterable: false },
  formSet: { label: '组合字段', filterable: false },
  divider: { label: '分割线', filterable: false },
}

/* ------------------------------------------------------------------ resolve ------------------ */

export function resolveValueType(valueType: ProValueType | undefined): { key: ProValueTypeKey; fieldProps: Record<string, any> } {
  if (valueType == null) return { key: 'text', fieldProps: {} }
  if (Array.isArray(valueType)) {
    const [key, props] = valueType
    return { key: (key ?? 'text') as ProValueTypeKey, fieldProps: props ?? {} }
  }
  return { key: valueType, fieldProps: {} }
}

export function getValueTypeSpec(key: ProValueTypeKey, overrides: Record<string, Partial<ValueTypeSpec>> = {}): ValueTypeSpec | undefined {
  if (overrides[key]) return { ...valueTypeSpecs[key], ...overrides[key] }
  return valueTypeSpecs[key]
}

export const valueTypeKeys = Object.keys(valueTypeSpecs) as ProValueTypeKey[]
