import { computed, defineComponent, h, onMounted, type PropType, type VNodeChild } from 'vue'
import { ElButton, ElCol, ElFormItem, ElIcon, ElRow, ElTooltip } from 'element-plus'
import { ArrowDown, ArrowUp, CopyDocument, Delete } from '@element-plus/icons-vue'
import type { ProColumns, ProSchema, ProSchemaFormItemProps } from '../core/types'
import { clone, isFunction } from '../utils'
import type { Path } from '../utils/path'
import { useLocale } from '../locale'
import { FormScope } from './FormScope'
import { renderSchemaColumns } from './schema'
import { registerStructuralField } from './structuralRegistry'
import { toPathArray, toPropString, useProFormContext } from './useFormContext'
import { buildRules, labelForMessage, resolveTitle } from './helpers'

/** Button pair rendered per row; `false` removes the action entirely. */
export interface ProFormListButtonProps {
  /** Disable this action only. */
  disabled?: boolean
  /** Replaces the localised label. */
  text?: string
  /** Icon component rendered before the label. */
  icon?: VNodeChild
  /** Extra props forwarded to the `ElButton`. */
  props?: Record<string, any>
  /** `true` hides the button completely. */
  hidden?: boolean
}

/**
 * Editable list of sub-forms — `valueType: 'formList'`. Rows live in the model at
 * `<name>[i]`, each row providing its own form scope so nested `ElFormItem.prop` paths
 * (`users.0.name`) validate independently.
 */
export const ProFormList = defineComponent({
  name: 'ProFormList',
  props: {
    /** Array path in the model, e.g. `users` or `a.b.users`. */
    name: { type: [String, Number, Array] as PropType<Path>, required: true },
    /** Label rendered above the whole list. */
    label: { type: String, default: undefined },
    /** Schema for the row fields; the default slot is the manual alternative. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** Minimum rows; deleting below it is blocked. */
    min: { type: Number, default: undefined },
    /** Maximum rows; the creator button is disabled past it. */
    max: { type: Number, default: undefined },
    /** `false` removes the "add" button; the object overrides its label, icon and placement. */
    creatorButtonProps: { type: [Boolean, Object] as PropType<false | ProFormListButtonProps & { position?: 'bottom' | 'top' }>, default: undefined },
    /** Template for a new row, object or factory. */
    creatorRecord: { type: [Object, Function] as PropType<Record<string, any> | (() => Record<string, any>)>, default: undefined },
    /** `false` removes the delete button; the object overrides label / icon / props. */
    deleteButtonProps: { type: [Boolean, Object] as PropType<false | ProFormListButtonProps>, default: undefined },
    /** `false` removes the copy-row button. */
    copyButtonProps: { type: [Boolean, Object] as PropType<false | ProFormListButtonProps>, default: undefined },
    /** `false` removes the up / down move buttons. */
    actionMove: { type: Boolean, default: true },
    /** Replace the per-row action buttons entirely. */
    actionRender: {
      type: Function as PropType<(row: { index: number; value: any }, dom: Record<string, VNodeChild>, operation: ProFormListOperation) => VNodeChild>,
      default: undefined,
    },
    /** Wrap the rendered row. */
    itemContainerRender: {
      type: Function as PropType<(doms: VNodeChild[], defaultDoms: { children: VNodeChild[]; footer: VNodeChild }) => VNodeChild>,
      default: undefined,
    },
    /** Rules validated against the whole row array. */
    rules: { type: [Array, Object] as PropType<ProSchemaFormItemProps['rules']>, default: undefined },
    /** `ElFormItem` props for the list wrapper. */
    formItemProps: { type: [Object, Function] as PropType<ProSchema['formItemProps']>, default: undefined },
    /** `ElCol` props in grid mode. */
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Nesting depth, maintained by the schema renderer. */
    depth: { type: Number, default: 1 },
    /** Label above each row; the row number is the fallback. */
    itemLabel: { type: [String, Function] as PropType<string | ((row: { index: number; value: any }) => VNodeChild)>, default: undefined },
    /** Extra props forwarded to each generated row field. */
    fieldProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Disables every control in the list. */
    disabled: { type: null as unknown as PropType<boolean | undefined>, default: undefined },
  },
  emits: ['update:value', 'change'],
  setup(props, { slots, emit }) {
    const t = useLocale()
    const context = useProFormContext()
    const listPath = computed<Array<string | number>>(() => context.value?.resolvePath(props.name) ?? [])
    const rows = computed<any[]>(() => {
      const value = context.value?.getFieldValue(props.name)
      return Array.isArray(value) ? value : []
    })

    function write(next: any[]) {
      context.value?.setFieldValue(props.name, next)
      context.value?.onValuesChange(props.name, next, { [toPropString(listPath.value)]: next })
      emit('update:value', next)
      emit('change', next)
    }

    const operation: ProFormListOperation = {
      add(record?: Record<string, any>) {
        const template = record ?? (isFunction(props.creatorRecord) ? (props.creatorRecord as () => Record<string, any>)() : props.creatorRecord)
        write([...rows.value, clone(template ?? {})])
      },
      remove(index: number) {
        const next = [...rows.value]
        next.splice(index, 1)
        write(next)
      },
      copy(index: number) {
        const next = [...rows.value]
        next.splice(index + 1, 0, clone(next[index] ?? {}))
        write(next)
      },
      move(index: number, target: number) {
        const next = [...rows.value]
        if (target < 0 || target >= next.length) return
        const [row] = next.splice(index, 1)
        next.splice(target, 0, row)
        write(next)
      },
    }

    onMounted(() => {
      const value = context.value?.getFieldValue(props.name)
      if (!Array.isArray(value)) {
        const seed = [clone(isFunction(props.creatorRecord) ? (props.creatorRecord as () => any)() : props.creatorRecord ?? {})]
        context.value?.ensureInitialValue(props.name, seed)
        return
      }
      if (value.length === 0 && (props.min ?? 1) > 0) operation.add()
    })

    function actionButton(options: {
      label: string
      icon?: VNodeChild
      disabled?: boolean
      hidden?: boolean
      props?: Record<string, any>
      onClick: () => void
    }) {
      if (options.hidden) return null
      return h(
        ElButton,
        {
          link: true,
          type: 'primary',
          disabled: options.disabled,
          ...options.props,
          onClick: () => {
            if (options.disabled) return
            options.onClick()
          },
        },
        () => [options.icon, h('span', { class: 'pro-form-list__action-text' }, options.label)],
      )
    }

    function renderActions(index: number): VNodeChild {
      const total = rows.value.length
      const deleteDisabled = props.deleteButtonProps === false || (props.min !== undefined && total <= props.min)
      const dom: Record<string, VNodeChild> = {
        delete: actionButton({
          label: t.value('form.list.removeRow'),
          icon: h(ElIcon, {}, () => h(Delete)),
          hidden: props.deleteButtonProps === false || (props.deleteButtonProps as ProFormListButtonProps | undefined)?.hidden === true,
          disabled: deleteDisabled,
          props: (props.deleteButtonProps as ProFormListButtonProps | undefined)?.props,
          onClick: () => operation.remove(index),
        }),
        copy: props.copyButtonProps === false
          ? null
          : actionButton({
              label: t.value('global.copy'),
              icon: h(ElIcon, {}, () => h(CopyDocument)),
              props: (props.copyButtonProps as ProFormListButtonProps | undefined)?.props,
              onClick: () => operation.copy(index),
            }),
        moveUp: actionButton({
          label: '',
          icon: h(ElIcon, {}, () => h(ArrowUp)),
          hidden: !props.actionMove || index === 0,
          props: { 'aria-label': 'up' },
          onClick: () => operation.move(index, index - 1),
        }),
        moveDown: actionButton({
          label: '',
          icon: h(ElIcon, {}, () => h(ArrowDown)),
          hidden: !props.actionMove || index >= rows.value.length - 1,
          props: { 'aria-label': 'down' },
          onClick: () => operation.move(index, index + 1),
        }),
      }
      if (props.actionRender) return props.actionRender({ index, value: rows.value[index] }, dom, operation)
      return h('div', { class: 'pro-form-list__actions' }, Object.values(dom))
    }

    function renderRow(index: number): VNodeChild {
      const row = rows.value[index] ?? {}
      const children: VNodeChild[] = [
        slots.default
          ? slots.default({ index, value: rows.value[index], operations: operation })
          : renderSchemaColumns(props.columns, {
              type: 'form',
              model: () => row,
              extraProps: (column) => {
                if (!props.fieldProps) return { schema: column, index }
                const own = isFunction(column.fieldProps)
                  ? (column.fieldProps as (form: Record<string, any>, config: any) => Record<string, any>)(row, { type: 'form', record: row, form: row })
                  : column.fieldProps
                return { schema: column, index, fieldProps: { ...own, ...props.fieldProps } }
              },
            }),
      ]
      const footer = renderActions(index)
      if (props.itemContainerRender) return props.itemContainerRender([h('div', { class: 'pro-form-list__item-body' }, children), footer], { children, footer })
      const label = isFunction(props.itemLabel) ? (props.itemLabel as (row: { index: number; value: any }) => VNodeChild)({ index, value: rows.value[index] }) : props.itemLabel
      return h('div', { class: 'pro-form-list__item' }, [
        h('div', { class: 'pro-form-list__item-index' }, [label ?? String(index + 1)]),
        h('div', { class: 'pro-form-list__item-body' }, children),
        h('div', { class: 'pro-form-list__item-footer' }, [footer]),
      ])
    }

    const title = computed(() => resolveTitle(props.label, {}).text)

    const rules = computed(() => {
      const fromProps = isFunction(props.formItemProps)
        ? (props.formItemProps as (form: Record<string, any>, config: any) => Record<string, any>)(context.value?.model ?? {}, { type: 'form', record: context.value?.model ?? {} })
        : (props.formItemProps as Record<string, any> | undefined)
      const merged: Record<string, any> = { ...fromProps, rules: props.rules ?? fromProps?.rules }
      return buildRules({
        rules: merged.rules,
        required: merged.required,
        label: labelForMessage({ text: title.value }, props.name),
        isSelectLike: false,
        t: (path, params) => t.value(path, params),
      })
    })

    const isDisabled = computed(() => Boolean(props.disabled ?? context.value?.disabled.value))

    function renderCreator(position: 'bottom' | 'top'): VNodeChild {
      if (props.creatorButtonProps === false) return null
      const config = (props.creatorButtonProps ?? {}) as ProFormListButtonProps & { position?: 'bottom' | 'top' }
      if ((config.position ?? 'bottom') !== position || config.hidden) return null
      const overMax = props.max !== undefined && rows.value.length >= props.max
      const button = actionButton({
        label: config.text ?? t.value('form.list.addRow'),
        icon: config.icon ?? undefined,
        disabled: config.disabled === true || overMax,
        props: { class: 'pro-form-list__creator', ...config.props },
        onClick: () => operation.add(),
      })
      if (overMax && props.max !== undefined) return h(ElTooltip, { content: `${props.max}`, placement: 'top' }, { default: () => [button] })
      return button
    }

    const body = () => {
      const items = rows.value.map((_row, index) =>
        h(FormScope, { key: `row-${index}`, prefix: [...toPathArray(props.name), index] }, { default: () => [renderRow(index)] }),
      )
      const content = [renderCreator('top'), ...items, renderCreator('bottom')]
      if (rows.value.length === 0) content.push(h('div', { class: 'pro-form-list__empty' }, t.value('form.list.empty')))
      return h('div', { class: ['pro-form-list', `pro-form-list--depth${props.depth}`] }, [
        title.value ? h('div', { class: 'pro-form-list__title' }, title.value) : null,
        h(
          ElFormItem,
          { prop: toPropString(listPath.value) || undefined, rules: rules.value as any, class: 'pro-form-list__item-container', disabled: isDisabled.value ? true : undefined },
          { default: () => [content] },
        ),
      ])
    }

    return () => {
      if (!context.value) return body()
      if (context.value.grid.value) {
        return h(ElCol, { span: 24, ...props.colProps }, { default: () => [body()] })
      }
      if (context.value.layout.value === 'inline') return h(ElRow, { class: 'pro-form-list__inline' }, { default: () => [body()] })
      return body()
    }
  },
})

export interface ProFormListOperation {
  /** Append a row, optionally overriding `creatorRecord`. */
  add: (record?: Record<string, any>) => void
  /** Remove the row at `index`. */
  remove: (index: number) => void
  /** Duplicate the row at `index`. */
  copy: (index: number) => void
  /** Move a row to another index. */
  move: (index: number, target: number) => void
}

registerStructuralField('formList', ProFormList)

export type ProFormListInstance = InstanceType<typeof ProFormList>
