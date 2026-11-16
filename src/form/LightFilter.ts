import { computed, defineComponent, h, reactive, ref, toRaw, watch, type PropType, type VNodeChild } from 'vue'
import { ElButton, ElIcon, ElPopover } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import type { ProColumns, ProSchema } from '../core/types'
import { getValue, setValue, unsetValue, type Path } from '../utils/path'
import { clone, isEmptyText } from '../utils'
import { useLocale } from '../locale'
import { ProField } from '../field/ProField'
import { searchColumnsOf } from './schema'
import { toPathArray } from './useFormContext'
import { columnPath, evalMaybe, valueTypeKeyOf } from './helpers'
import { formatFieldValue, type ProFormDateFormatterInput } from './formatValue'
import type { ProFormFieldRegistryEntry } from './types'

/**
 * ProComponents' "light filter": an inline strip of popovers, one per searchable column. Each
 * trigger shows the formatted current value, a dot marks anything that differs from its initial
 * value, and the popover body carries the control with 重置 / 确定 — nothing is committed until 确定.
 */
export const LightFilter = defineComponent({
  name: 'LightFilter',
  props: {
    /** Search schema; `search === false` and `hideInSearch` columns are dropped. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** `v-model` of the filter values. */
    modelValue: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Baseline for the "changed" dot and for 重置. */
    initialValues: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Loading state shown on every 确定 button. */
    loading: { type: Boolean, default: false },
    /** Popover placement. */
    placement: { type: String as PropType<'top' | 'bottom' | 'left' | 'right' | 'bottom-start' | 'top-start' | 'auto'>, default: 'bottom-start' },
    /** Overrides the popover 重置 label. */
    clearText: { type: String, default: undefined },
    /** Overrides the popover 确定 label. */
    confirmText: { type: String, default: undefined },
    /** How date-ish values leave the filter. */
    dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
    /** Popover width in pixels. */
    popoverWidth: { type: Number, default: 260 },
    /** Extra label suffix rendered after the value. */
    labelRender: { type: Function as PropType<(column: ProSchema, value: any) => VNodeChild>, default: undefined },
  },
  emits: ['update:modelValue', 'change', 'submit', 'reset'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const values = reactive<Record<string, any>>(clone(toRaw(props.modelValue ?? {})))
    const drafts = reactive<Record<string, any>>({})
    const openKeys = ref<Record<string, boolean>>({})
    const baseline = ref<Record<string, any>>(clone(toRaw(props.initialValues ?? props.modelValue ?? {})))

    watch(
      () => props.modelValue,
      (incoming) => {
        if (incoming === undefined || incoming === values) return
        assignInto(values, incoming)
      },
      { deep: true },
    )
    watch(
      () => props.initialValues,
      (incoming) => {
        if (incoming) baseline.value = clone(toRaw(incoming))
      },
      { deep: true },
    )

    function assignInto(target: Record<string, any>, source: Record<string, any>) {
      for (const key of Object.keys(target)) delete target[key]
      for (const [key, value] of Object.entries(clone(toRaw(source)))) setValue(target, key, value)
    }

    const items = computed(() => searchColumnsOf(props.columns, { light: true }))

    function pathOf(column: ProSchema): Path {
      return columnPath(column) ?? String(column.key ?? '')
    }
    function keyOf(column: ProSchema): string {
      return toPathArray(pathOf(column)).join('_').replace(/\./g, '_')
    }

    function currentValue(column: ProSchema): any {
      return getValue(values, pathOf(column))
    }

    function isChanged(column: ProSchema): boolean {
      const initial = getValue(baseline.value, pathOf(column))
      return JSON.stringify(currentValue(column) ?? null) !== JSON.stringify(initial ?? null)
    }

    function entryFor(column: ProSchema): ProFormFieldRegistryEntry {
      const path = toPathArray(pathOf(column))
      return {
        path: computed(() => path),
        valueType: computed(() => valueTypeKeyOf(column.valueType)),
        schema: computed(() => column),
        ignore: computed(() => false),
      }
    }

    function formattedValue(column: ProSchema): VNodeChild {
      const raw = currentValue(column)
      const value = formatFieldValue(entryFor(column), raw, { dateFormatter: props.dateFormatter })
      if (isEmptyText(value)) return null
      return h(ProField, {
        valueType: column.valueType ?? 'text',
        mode: 'read',
        type: 'light',
        value,
        record: values,
        valueEnum: column.valueEnum,
        ellipsis: { showTooltip: false },
      })
    }

    function open(key: string, column: ProSchema, next: boolean) {
      openKeys.value = { ...openKeys.value, [key]: next }
      if (next) drafts[key] = clone(toRaw(currentValue(column)))
    }

    function confirm(column: ProSchema, key: string) {
      const draft = drafts[key]
      if (isEmptyText(draft)) unsetValue(values, pathOf(column))
      else setValue(values, pathOf(column), clone(draft))
      const payload = formattedPayload()
      openKeys.value = { ...openKeys.value, [key]: false }
      emit('update:modelValue', clone(values))
      emit('change', payload)
      emit('submit', payload)
    }

    function clear(column: ProSchema, key: string) {
      drafts[key] = undefined
      unsetValue(values, pathOf(column))
      const payload = formattedPayload()
      openKeys.value = { ...openKeys.value, [key]: false }
      emit('update:modelValue', clone(values))
      emit('reset', payload)
      emit('change', payload)
    }

    /** Everything cleared in one go, the ProComponents "清除" affordance. */
    function clearAll() {
      for (const column of items.value) unsetValue(values, pathOf(column))
      const payload = formattedPayload()
      emit('update:modelValue', clone(values))
      emit('reset', payload)
      emit('change', payload)
    }

    function formattedPayload(): Record<string, any> {
      const payload = clone(toRaw(values))
      for (const column of items.value) {
        const path = toPathArray(pathOf(column))
        const entry = entryFor(column)
        setValue(payload, path, formatFieldValue(entry, getValue(values, path), { transform: searchTransform(column), dateFormatter: props.dateFormatter }))
      }
      return payload
    }

    function searchTransform(column: ProSchema) {
      const search = column.search
      const transform = search && typeof search === 'object' ? search.transform : undefined
      if (!transform) return undefined
      return (value: any, name: string, schema: ProSchema) => transform(value, name, schema)
    }

    function renderItem(column: ProSchema): VNodeChild {
      const key = keyOf(column)
      const label = (typeof column.label === 'string' ? column.label : undefined) ?? (typeof column.title === 'string' ? column.title : String(key))
      const value = currentValue(column)
      const empty = isEmptyText(value)
      const fieldProps = evalMaybe(column.fieldProps, values) ?? {}
      const visible = openKeys.value[key] === true
      return h(
        ElPopover,
        {
          visible,
          placement: props.placement,
          trigger: 'click',
          width: props.popoverWidth,
          popperClass: 'pro-light-filter__popper',
          'onUpdate:visible': (next: boolean) => open(key, column, next),
        },
        {
          reference: () => [
            h('button', { type: 'button', class: ['pro-light-filter__item', { 'is-active': !empty, 'is-changed': isChanged(column) }], 'data-path': String(key) }, [
              h('span', { class: 'pro-light-filter__label' }, label),
              empty
                ? h('span', { class: 'pro-light-filter__placeholder' }, t.value('form.lightFilterPlaceholder'))
                : h('span', { class: 'pro-light-filter__value' }, [formattedValue(column)]),
              props.labelRender?.(column, value) ?? null,
              isChanged(column) ? h('i', { class: 'pro-light-filter__dot' }) : null,
              h(ElIcon, { class: 'pro-light-filter__icon' }, () => h(ArrowDown)),
            ]),
          ],
          default: () => [
            h('div', { class: 'pro-light-filter__panel' }, [
              h(ProField, {
                valueType: column.valueType ?? 'text',
                mode: 'edit',
                type: 'form',
                value: drafts[key],
                record: values,
                fieldProps,
                valueEnum: column.valueEnum,
                request: column.request,
                params: column.params,
                placeholder: `${t.value('form.lightFilterPlaceholder')}${label ? ` ${label}` : ''}`,
                renderFormItem: column.renderFormItem,
                onChange: (next: any) => {
                  drafts[key] = next
                },
              }),
              h('div', { class: 'pro-light-filter__footer' }, [
                h(ElButton, { size: 'small', onClick: () => clear(column, key) }, () => props.clearText ?? t.value('global.reset')),
                h(ElButton, { size: 'small', type: 'primary', loading: props.loading, onClick: () => confirm(column, key) }, () => props.confirmText ?? t.value('global.confirm')),
              ]),
            ]),
          ],
        },
      )
    }

    expose({ clearAll, formattedPayload, values })

    return () =>
      h('div', { class: 'pro-light-filter' }, [
        ...items.value.map((column) => renderItem(column)),
        slots.default?.({ values: clone(values), submit: () => emit('submit', formattedPayload()), reset: clearAll }) ?? null,
      ])
  },
})

export type LightFilterInstance = InstanceType<typeof LightFilter>
