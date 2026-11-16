import { computed, defineComponent, h, nextTick, ref, watch, type PropType, type VNodeChild } from 'vue'
import { ElButton, ElIcon } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import type { ProColumns, ProSchema } from '../core/types'
import { useLocale } from '../locale'
import { isFunction, nanoid } from '../utils'
import { ProTableBase } from './ProTable'
import { columnKeyOf, rowKeyOf } from './utils'
import type {
  ProTableActionType,
  ProTableEditableConfig,
  ProTablePaginationProp,
  ProTableProps,
  ProTableRecordCreatorProps,
  ProTableRowKey,
} from './types'

interface EditableProTableExtraProps {
  /** The row data — ProComponents' `value`, also bound with `v-model`. */
  value?: Record<string, any>[]
  modelValue?: Record<string, any>[]
  /** Fires with the whole row list after a save / delete / create. */
  onChange?: (rows: Record<string, any>[], changedRow?: Record<string, any>) => void
  editable?: ProTableEditableConfig
  recordCreatorProps?: false | ProTableRecordCreatorProps
  maxLength?: number
  optionTitle?: string
  /** The `ProTable` `change` event (paging / sorting / filtering) under a non-clashing name. */
  onTableChange?: ProTableProps['onChange']
}

/** Options `EditableProTable` adds to — or redefines from — the `ProTable` prop set. */
const editableProps = {
  value: { type: Array as PropType<Record<string, any>[]>, default: undefined },
  modelValue: { type: Array as PropType<Record<string, any>[]>, default: undefined },
  onChange: { type: Function as PropType<EditableProTableExtraProps['onChange']>, default: undefined },
  editable: { type: Object as PropType<ProTableEditableConfig>, default: undefined },
  recordCreatorProps: { type: [Object, Boolean] as PropType<false | ProTableRecordCreatorProps>, default: undefined },
  maxLength: { type: Number, default: undefined },
  optionTitle: { type: String, default: undefined },
  onTableChange: { type: Function as PropType<ProTableProps['onChange']>, default: undefined },
}

/**
 * EditableProTable: `ProTable` with inline row editing. The rows are `v-model`-able
 * (`value` / `modelValue` + `onChange`), new rows get a temporary key before their first save, and
 * the generated 操作 column swaps between 编辑 / 删除 and 保存 / 取消 depending on the editing state.
 */
export const EditableProTableBase = defineComponent({
  name: 'EditableProTable',
  props: { ...(ProTableBase.props as Record<string, unknown>), ...editableProps },
  emits: ['change', 'update:value', 'update:modelValue', 'editable-change', 'values-change', 'update:dataSource'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const source = () => props as unknown as ProTableProps<Record<string, any>> & EditableProTableExtraProps

    const rows = ref<Record<string, any>[]>([])
    const innerAction = ref<ProTableActionType | undefined>()
    const editingKeys = ref<ProTableRowKey[]>([])

    watch(
      () => source().value ?? source().modelValue ?? source().dataSource,
      (incoming) => {
        rows.value = Array.isArray(incoming) ? [...incoming] : []
      },
      { immediate: true },
    )

    const hasRequest = computed(() => isFunction(source().request))
    const keyField = computed(() => {
      const rowKey = source().rowKey
      return typeof rowKey === 'string' ? rowKey : 'id'
    })

    function keyOf(row: Record<string, any>, index: number): ProTableRowKey {
      return rowKeyOf(source().rowKey, row, index)
    }
    function keyOfRow(row: Record<string, any>, fallbackIndex = 0): ProTableRowKey {
      const index = rows.value.indexOf(row)
      return keyOf(row, index < 0 ? fallbackIndex : index)
    }
    function commitRows(next: Record<string, any>[], changedRow?: Record<string, any>) {
      rows.value = next
      emit('update:value', next)
      emit('update:modelValue', next)
      emit('update:dataSource', next)
      emit('change', next, changedRow)
    }

    function startEditable(key: ProTableRowKey) {
      innerAction.value?.startEditable?.(key)
    }

    /** The generated 操作 column: edit / delete at rest, save / cancel while editing. */
    function optionColumn(): ProSchema {
      return {
        key: 'option',
        title: source().optionTitle ?? '操作',
        valueType: 'option',
        render: (_dom, row, index, action) => {
          const rowKey = keyOfRow(row, index)
          const config = {
            editableKeys: [...editingKeys.value],
            rowKey,
            index: rows.value.indexOf(row) < 0 ? index : rows.value.indexOf(row),
          }
          const editing = editingKeys.value.some((key) => String(key) === String(rowKey))
          const host = (action ?? innerAction.value) as ProTableActionType
          const defaults = {
            edit: h(
              ElButton,
              { link: true, type: 'primary', class: 'pro-editable-table__edit', onClick: () => startEditable(rowKey) },
              () => t.value('global.edit'),
            ),
            save: h(
              ElButton,
              { link: true, type: 'primary', class: 'pro-editable-table__save', onClick: () => void host.saveEditable?.(rowKey) },
              () => t.value('table.editable.save'),
            ),
            cancel: h(
              ElButton,
              { link: true, class: 'pro-editable-table__cancel', onClick: () => host.cancelEditable?.(rowKey) },
              () => t.value('table.editable.cancel'),
            ),
            delete: h(
              ElButton,
              { link: true, type: 'danger', class: 'pro-editable-table__delete', onClick: () => void host.deleteRow?.(rowKey) },
              () => t.value('table.editable.delete'),
            ),
          }
          const rendered = source().editable?.actionRender?.(row, config, host, defaults)
          if (rendered !== undefined) return rendered
          return h('span', { class: 'pro-editable-table__options' }, editing ? [defaults.save, defaults.cancel] : [defaults.edit, defaults.delete])
        },
      }
    }

    const mergedColumns = computed<ProColumns>(() => {
      const columns = (source().columns ?? []).filter((column): column is ProSchema => !!column)
      const hasOption = columns.some((column) => columnKeyOf(column) === 'option' || String(column.valueType ?? '') === 'option')
      return hasOption ? columns : [...columns, optionColumn()]
    })

    /** Local editable lists show every row by default, exactly like ProComponents. */
    const paginationProp = computed<ProTablePaginationProp | undefined>(() => source().pagination ?? (hasRequest.value ? undefined : false))

    const creatorPosition = computed<'top' | 'bottom'>(() => {
      const config = source().recordCreatorProps
      if (config === false || config === undefined) return 'bottom'
      return config.position ?? 'bottom'
    })

    function createRow() {
      const config = source().recordCreatorProps
      if (config === false) return
      const maxLength = source().maxLength
      if (maxLength !== undefined && rows.value.length >= maxLength) return
      const seed = isFunction(config?.record) ? (config!.record as () => Record<string, any>)() : { ...(config?.record ?? {}) }
      const tempKey: ProTableRowKey = `tmp-${nanoid(8)}`
      const record = { ...seed, [keyField.value]: tempKey }
      const next = creatorPosition.value === 'top' ? [record, ...rows.value] : [...rows.value, record]
      // With `request` the table owns the data, so the new row is pushed in through the action.
      if (hasRequest.value) innerAction.value?.setEditableValue?.(next)
      else commitRows(next, record)
      editingKeys.value = [...editingKeys.value, tempKey]
      void nextTick(() => startEditable(tempKey))
    }

    function renderCreator(): VNodeChild {
      const config = source().recordCreatorProps
      if (config === false) return null
      const maxLength = source().maxLength
      if (maxLength !== undefined && rows.value.length >= maxLength) return null
      return h('div', { class: ['pro-editable-table__creator-row', `is-${creatorPosition.value}`] }, [
        h(
          ElButton,
          {
            class: 'pro-editable-table__creator',
            type: 'primary',
            plain: true,
            icon: (config?.icon as never) ?? h(ElIcon, {}, () => h(Plus)),
            onClick: () => createRow(),
          },
          () => config?.creatorButtonText ?? t.value('table.editable.addRow'),
        ),
      ])
    }

    const tableProps = computed<Record<string, any>>(() => {
      const {
        value,
        modelValue,
        onChange,
        editable,
        recordCreatorProps,
        maxLength,
        optionTitle,
        onTableChange,
        className,
        pagination,
        columns,
        dataSource,
        actionRef,
        tableRender,
        ...rest
      } = source()
      void value
      void modelValue
      void onChange
      void editable
      void recordCreatorProps
      void maxLength
      void optionTitle
      void pagination
      void columns
      void tableRender
      return {
        ...rest,
        className,
        columns: mergedColumns.value,
        pagination: paginationProp.value,
        dataSource: hasRequest.value ? dataSource : rows.value,
        editable: editable ?? {},
        onChange: onTableChange,
        actionRef: (action: ProTableActionType) => {
          innerAction.value = action
          const target = actionRef
          if (isFunction(target)) (target as (value: ProTableActionType) => void)(action)
          else if (target && typeof target === 'object' && 'value' in target) (target as { value: ProTableActionType | undefined }).value = action
        },
        'onUpdate:dataSource': (next: Record<string, any>[]) => {
          if (next === rows.value) return
          commitRows([...next])
        },
        'onEditable-change': (keys: ProTableRowKey[]) => {
          editingKeys.value = [...keys]
          emit(
            'editable-change',
            keys,
            keys.map((key) => rows.value.find((row, index) => String(keyOf(row, index)) === String(key))).filter((row): row is Record<string, any> => !!row),
          )
        },
        'onValues-change': (draft: Record<string, any>, list: Record<string, any>[]) => {
          emit('values-change', draft, list)
        },
      }
    })

    expose({
      action: () => innerAction.value,
      startEditable,
      saveEditable: (key: ProTableRowKey) => innerAction.value?.saveEditable?.(key) ?? Promise.resolve(false),
      cancelEditable: (key: ProTableRowKey) => innerAction.value?.cancelEditable?.(key),
      deleteRow: (key: ProTableRowKey) => innerAction.value?.deleteRow?.(key) ?? Promise.resolve(false),
      reload: () => innerAction.value?.reload(),
      getRows: () => rows.value,
    })

    return () => {
      const userRender = source().tableRender
      const tableRender = (action: ProTableActionType, dom: VNodeChild, list: Record<string, any>[]) => {
        const inner = userRender ? userRender(action, dom, list) : dom
        const creator = renderCreator()
        if (!creator) return inner
        return h('div', { class: 'pro-editable-table__body' }, [
          creatorPosition.value === 'top' ? creator : null,
          inner,
          creatorPosition.value === 'top' ? null : creator,
        ])
      }
      return h('div', { class: ['pro-editable-table', source().className ?? ''] }, [
        h(ProTableBase, { ...tableProps.value, tableRender }, slots),
      ])
    }
  },
})

export type EditableProTableInstance = InstanceType<typeof EditableProTableBase>
