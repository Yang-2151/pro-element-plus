import { computed, defineComponent, h, ref, watch, type CSSProperties, type PropType, type VNode } from 'vue'
import { ElIcon, ElSkeleton, ElTooltip } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import { ProField } from '../field/ProField'
import { renderTooltipTitle } from '../core/renderers'
import { bems, classNames, clone, getValue, isFunction, isNil, pathKey, setValue } from '../utils'
import { useLocale } from '../locale'
import type { ProColumns, ProCoreActionType, ProRequestPageInfo, ProRequestSorter, ProSchema } from '../core/types'
import type {
  ProDescriptionsData,
  ProDescriptionsEditableActionDom,
  ProDescriptionsEditableConfig,
  ProDescriptionsExtra,
  ProDescriptionsRequest,
  ProDescriptionsRequestResult,
  ProDescriptionsRowAttrs,
  ProDescriptionsTitle,
} from './types'

const css = bems('pro-descriptions')

/** Strings pass through, VNodes are kept, functions are called with the column — the `title` shim. */
export function resolveTitle(title: ProDescriptionsTitle | undefined, schema: ProSchema): any {
  if (title == null) return null
  if (isFunction(title)) return (title as (s: ProSchema) => any)(schema)
  return title as any
}

/** `['text', '1']` / `'text.1'` → `text_1`: the suffix of the `label_` / `content_` slot names. */
export function slotSuffix(col: ProSchema, index: number): string {
  const raw = col.key ?? col.dataIndex
  return raw == null ? String(index) : pathKey(raw)
}

/** A record is one block, a list is one block per record — the ProComponents `dataSource` rule. */
export function normalizeRecords(dataSource: ProDescriptionsData | undefined): Record<string, any>[] {
  if (dataSource == null) return []
  if (Array.isArray(dataSource)) return dataSource.filter((item): item is Record<string, any> => !!item)
  return [dataSource]
}

/** `{ data, success, total }`, a bare list and a single record all collapse to the same list. */
export function normalizeResponse(result: unknown): { records: Record<string, any>[]; total?: number; success?: boolean } {
  if (!result) return { records: [], success: false }
  if (Array.isArray(result)) return { records: result as Record<string, any>[], success: true }
  const wrapper = result as ProDescriptionsRequestResult
  if (wrapper && typeof wrapper === 'object' && 'data' in wrapper && wrapper.data !== undefined) {
    return { records: normalizeRecords(wrapper.data), total: wrapper.total, success: wrapper.success !== false }
  }
  return { records: [wrapper as Record<string, any>], success: true }
}

interface PackedCell {
  index: number
  span: number
  /** Last cell of a partly filled row: it takes the leftover width. */
  filler: boolean
}

/**
 * Greedy packing of items into rows of `column` slots. An item whose `span` does not fit moves to a
 * fresh row and the row it left gets its last content cell widened — the padding antd applies.
 */
export function packRows(items: Array<{ span: number }>, column: number): PackedCell[][] {
  const rows: PackedCell[][] = []
  let current: PackedCell[] = []
  let used = 0
  const flush = () => {
    if (!current.length) return
    const rest = column - used
    if (rest > 0) current[current.length - 1].filler = true
    rows.push(current)
    current = []
    used = 0
  }
  items.forEach((item, index) => {
    const span = Math.max(1, Math.min(column, Math.round(item.span || 1)))
    if (used + span > column) flush()
    current.push({ index, span, filler: false })
    used += span
    if (used >= column) flush()
  })
  flush()
  return rows
}

/**
 * `ProDescriptions` — a schema-driven read view of one record (or a list of them). Values render
 * through `ProField type="descriptions"`, so `valueType`, `valueEnum`, `render`, `copyable` and
 * `ellipsis` behave exactly as in a table cell; the `content_<key>` slots are the Vue-native answer
 * to ProComponents' `render` overrides, `label_<key>` replaces a label.
 */
export const ProDescriptions = defineComponent({
  name: 'ProDescriptions',
  props: {
    /** Field descriptors; `hideInDescriptions` opts a column out of the view. */
    columns: { type: Array as PropType<ProColumns>, default: () => [] },
    /** Record(s) to display; a list renders one block per record. */
    dataSource: { type: [Object, Array] as PropType<ProDescriptionsData>, default: undefined },
    /** Values merged into `request`; changing them re-fires it. */
    params: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** Async data source; single records, lists and `{ data, success, total }` all work. */
    request: { type: Function as PropType<ProDescriptionsRequest>, default: undefined },
    /** Skeleton over the body. */
    loading: { type: Boolean, default: false },
    /** Block heading, also available as the `title` slot. */
    title: { type: [String, Object, Function] as PropType<ProDescriptionsTitle>, default: undefined },
    /** Right-aligned node of the header, also available as the `extra` slot. */
    extra: { type: [String, Object, Function] as PropType<ProDescriptionsExtra>, default: undefined },
    /** Question-mark tooltip drawn after `title`. */
    tooltip: { type: [String, Object] as PropType<string | Record<string, any>>, default: undefined },
    /** Items per row. */
    column: { type: Number, default: 3 },
    /** Draws the cell grid borders. */
    bordered: { type: Boolean, default: false },
    /** `horizontal` = label left of content, `vertical` = label above it. */
    layout: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    /** Trailing colon on every label; never drawn when `bordered` or `vertical`. */
    colon: { type: Boolean, default: true },
    /** Cell padding. */
    size: { type: String as PropType<'large' | 'default' | 'small'>, default: 'default' },
    /** Inline style of every label cell. */
    labelStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Inline style of every content cell. */
    contentStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Opt-out of any generated search area; this view never renders one. */
    search: { type: Boolean as unknown as PropType<false>, default: undefined },
    /** Skip items whose value is `null` / `undefined` instead of rendering an empty cell. */
    hideNone: { type: Boolean, default: false },
    /** Text used for empty values; `false` renders a blank cell. */
    emptyText: { type: [String, Boolean] as PropType<string | false>, default: undefined },
    /** Receives the imperative action handle during setup. */
    actionRef: { type: Function as PropType<(action: ProCoreActionType) => void>, default: undefined },
    /** Inline editing of the displayed record. */
    editable: { type: Object as PropType<ProDescriptionsEditableConfig>, default: undefined },
    /** Field name or function identifying a record; `id`, `key` then the index are the fallbacks. */
    rowKey: {
      type: [String, Function] as PropType<string | ((record: Record<string, any>, index: number) => string | number)>,
      default: undefined,
    },
    /** Attributes merged onto the rows of a record. */
    onRow: { type: Function as PropType<(record: Record<string, any>, index: number) => ProDescriptionsRowAttrs>, default: undefined },
  },
  emits: ['update:dataSource', 'reload', 'change', 'update:editableKeys'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const records = ref<Record<string, any>[]>(normalizeRecords(props.dataSource))
    const fetching = ref(false)
    const pageInfo = ref<ProRequestPageInfo>({})
    /** Draft copies keyed by row key, one per record in edit mode. */
    const drafts = ref<Record<string, Record<string, any>>>({})
    const innerEditableKeys = ref<Array<string | number>>([
      ...(props.editable?.editableKeys ?? props.editable?.defaultEditableKeys ?? []),
    ])

    /** `editable.editableKeys` is authoritative when supplied, otherwise the internal list wins. */
    const editableKeys = computed<Array<string | number>>(() => props.editable?.editableKeys ?? innerEditableKeys.value)

    watch(
      () => props.dataSource,
      (next) => {
        records.value = normalizeRecords(next)
      },
    )

    watch(
      () => props.editable?.editableKeys,
      (next) => {
        if (next) innerEditableKeys.value = [...next]
      },
    )

    if (!props.editable?.editableKeys && props.editable?.defaultEditableKeys?.length) {
      watch(editableKeys, (next) => props.editable?.editableKeysSync?.(next), { deep: true })
    }

    const visibleColumns = computed<ProSchema[]>(() =>
      (props.columns ?? []).filter((col) => col.hideInDescriptions !== true && col.hideInRender !== true),
    )

    /** Items per row, the unit every `span` is counted in. */
    const columnCount = computed(() => Math.max(1, Math.round(props.column || 3)))

    function rowKeyOf(record: Record<string, any>, index: number): string | number {
      if (isFunction(props.rowKey)) return (props.rowKey as (r: Record<string, any>, i: number) => string | number)(record, index)
      if (typeof props.rowKey === 'string') return (getValue(record, props.rowKey) as string | number) ?? index
      const raw = record?.id ?? record?.key ?? record?.__id__
      return raw == null ? index : (raw as string | number)
    }

    function isEditing(key: string | number) {
      return editableKeys.value.some((item) => String(item) === String(key))
    }

    /* ------------------------------------------------------------------ data ---------------- */

    async function fetchData(): Promise<void> {
      if (!props.request) return
      fetching.value = true
      try {
        const merged = { ...(props.params ?? {}), ...pageInfo.value }
        const result = await props.request(merged as any, {} as ProRequestSorter, {})
        const normalised = normalizeResponse(result)
        records.value = normalised.records
        pageInfo.value = { ...pageInfo.value, total: normalised.total ?? normalised.records.length }
        emit('update:dataSource', normalised.records)
        emit('change', normalised.records)
      } finally {
        fetching.value = false
      }
    }

    watch(
      () => props.request,
      (next) => {
        if (next) void fetchData()
      },
    )

    watch(
      () => props.params,
      () => {
        if (props.request) void fetchData()
      },
      { deep: true },
    )

    if (props.request) void fetchData()

    function applyRecords(next: Record<string, any>[]) {
      records.value = next
      emit('change', next)
      emit('update:dataSource', next)
    }

    /* ------------------------------------------------------------------ editing ------------- */

    function syncKeys(next: Array<string | number>) {
      innerEditableKeys.value = next
      props.editable?.editableKeysSync?.(next)
      emit('update:editableKeys', next)
    }

    function indexOfKey(key: string | number): number {
      return records.value.findIndex((record, index) => String(rowKeyOf(record, index)) === String(key))
    }

    function draftOf(key: string | number): Record<string, any> {
      const current = drafts.value[String(key)]
      if (current) return current
      const index = indexOfKey(key)
      const seed = clone(index >= 0 ? records.value[index] : {})
      drafts.value = { ...drafts.value, [String(key)]: seed }
      return seed
    }

    function startEditable(key: string | number) {
      draftOf(key)
      if (!isEditing(key)) syncKeys([...editableKeys.value, key])
    }

    function cancelEditable(key: string | number) {
      const index = indexOfKey(key)
      const record = records.value[index] ?? {}
      dropDraft(key)
      syncKeys(editableKeys.value.filter((item) => String(item) !== String(key)))
      void Promise.resolve(props.editable?.onCancel?.(key, clone(record))).catch(() => undefined)
    }

    function dropDraft(key: string | number) {
      const rest: Record<string, Record<string, any>> = { ...drafts.value }
      delete rest[String(key)]
      drafts.value = rest
    }

    /** Merges the draft (or an explicit `row`) into the record and hands old + new to `onSave`. */
    async function saveEditable(key: string | number, row?: Record<string, any>): Promise<boolean> {
      const index = indexOfKey(key)
      const originRow = records.value[index] ?? {}
      const draft = row ?? drafts.value[String(key)] ?? originRow
      const merged = { ...clone(originRow), ...clone(draft) }
      try {
        await props.editable?.onSave?.(key, merged, clone(originRow))
      } catch {
        return false
      }
      const next = records.value.slice()
      if (index >= 0) next.splice(index, 1, merged)
      else next.push(merged)
      records.value = next
      dropDraft(key)
      syncKeys(editableKeys.value.filter((item) => String(item) !== String(key)))
      emit('change', next)
      emit('update:dataSource', next)
      return true
    }

    async function deleteRecord(key: string | number): Promise<boolean> {
      const index = indexOfKey(key)
      const record = records.value[index] ?? {}
      try {
        await props.editable?.onDelete?.(key, clone(record))
      } catch {
        return false
      }
      dropDraft(key)
      syncKeys(editableKeys.value.filter((item) => String(item) !== String(key)))
      if (index >= 0) applyRecords(records.value.filter((_, i) => i !== index))
      return true
    }

    function setEditableValue(values: Record<string, any>[]) {
      const next: Record<string, Record<string, any>> = { ...drafts.value }
      values.forEach((row, index) => {
        next[String(rowKeyOf(row, index))] = { ...row }
      })
      drafts.value = next
    }

    function endEditable(key?: string | number, rows?: Record<string, any>[]) {
      if (key == null) {
        drafts.value = {}
        syncKeys([])
        return
      }
      if (rows?.length) setEditableValue(rows)
      void saveEditable(key)
    }

    /** Imperative write into the live draft, the shape `ProCoreActionType` promises. */
    function setRowData(key: string | number, data: Record<string, any>) {
      drafts.value = { ...drafts.value, [String(key)]: { ...draftOf(key), ...data } }
    }

    const actions: ProCoreActionType = {
      reload: async (next?: Partial<ProRequestPageInfo>) => {
        pageInfo.value = { ...pageInfo.value, ...(next ?? {}) }
        emit('reload', pageInfo.value)
        await fetchData()
      },
      setPageInfo: (info) => {
        pageInfo.value = { ...pageInfo.value, ...info }
      },
      startEditable,
      cancelEditable,
      endEditable,
      saveEditable: (key, row?) => void saveEditable(key, row),
      setEditableValue,
      getEditableValue: () => Object.values(drafts.value),
      setRowData,
    }

    props.actionRef?.(actions)
    expose({ ...actions, getEditableKeys: () => editableKeys.value.slice(), deleteRecord, records, fetchData })

    /* ------------------------------------------------------------------ cells --------------- */

    /** `renderText` runs first, exactly as in ProComponents, and its result is what gets displayed. */
    function valueOf(col: ProSchema, record: Record<string, any>, index: number): unknown {
      const path = col.dataIndex ?? col.key
      let raw = path == null ? undefined : getValue(record, path)
      if (isFunction(col.renderText)) raw = (col.renderText as NonNullable<ProSchema['renderText']>)(raw, record, index, col)
      return raw
    }

    /** `option` cells and `editable: false` columns never become editors. */
    function editableCell(col: ProSchema): boolean {
      const key = Array.isArray(col.valueType) ? col.valueType[0] : col.valueType
      if (key === 'option') return false
      if (col.editable === false || col.readonly === true) return false
      return true
    }

    function writeDraft(key: string | number, path: ProSchema['dataIndex'], value: unknown) {
      if (path == null) return
      const draft = draftOf(key)
      setValue(draft, path, value)
      drafts.value = { ...drafts.value, [String(key)]: draft }
    }

    function renderField(col: ProSchema, record: Record<string, any>, index: number, key: string | number, editing: boolean) {
      const contentSlot = slots[`content_${slotSuffix(col, index)}`]
      if (!editing && contentSlot) {
        return h('span', { class: css.e('slot') }, contentSlot({ value: valueOf(col, record, index), record, index, column: col }))
      }
      const path = col.dataIndex ?? col.key
      const value = editing ? (path == null ? undefined : getValue(draftOf(key), path)) : valueOf(col, record, index)

      return h(ProField, {
        type: 'descriptions',
        valueType: col.valueType ?? 'text',
        mode: editing ? 'edit' : 'read',
        value: editing ? undefined : value,
        modelValue: editing ? value : undefined,
        record,
        index,
        dataIndex: path,
        name: col.key ?? path,
        label: typeof col.title === 'string' ? col.title : undefined,
        valueEnum: col.valueEnum,
        request: col.request,
        params: col.params,
        fieldProps: col.fieldProps,
        render: col.render,
        renderFormItem: col.renderFormItem,
        copyable: col.copyable,
        ellipsis: col.ellipsis,
        emptyText: (col.emptyText ?? col.columnEmptyText ?? props.emptyText) as string | false,
        'onUpdate:modelValue': (next: unknown) => writeDraft(key, path, next),
        onChange: (next: unknown) => {
          if (editing) writeDraft(key, path, next)
        },
      })
    }

    function renderLabel(col: ProSchema, index: number, record: Record<string, any>, recordIndex: number) {
      const slot = slots[`label_${slotSuffix(col, index)}`]
      const inner = slot ? slot({ col, index: recordIndex, record }) : resolveTitle(col.title ?? col.label, col)
      return renderTooltipTitle(inner, col.tooltip)
    }

    /** Built-in edit links; `actionRender` may reorder or replace them. */
    function renderActions(record: Record<string, any>, key: string | number, index: number) {
      const text = props.editable?.text ?? {}
      const link = (label: string, handler: () => void, state: string) =>
        h(
          'a',
          {
            class: ['pro-descriptions__action', `pro-descriptions__action--${state}`],
            href: 'javascript:;',
            onClick: (e: MouseEvent) => {
              e.preventDefault()
              handler()
            },
          },
          label,
        )

      const dom: ProDescriptionsEditableActionDom = {}
      if (isEditing(key)) {
        dom.save = link(text.saveText ?? t.value('description.save'), () => void saveEditable(key), 'save')
        dom.cancel = link(text.cancelText ?? t.value('description.cancel'), () => cancelEditable(key), 'cancel')
        if (props.editable?.onDelete) {
          dom.delete = link(text.deleteText ?? t.value('global.delete'), () => void deleteRecord(key), 'delete')
        }
      } else {
        dom.edit = link(text.editText ?? t.value('description.edit'), () => startEditable(key), 'edit')
        if (props.editable?.onDelete) {
          dom.delete = link(text.deleteText ?? t.value('global.delete'), () => void deleteRecord(key), 'delete')
        }
      }

      const rendered = props.editable?.actionRender?.(record, props.editable ?? {}, dom, index)
      if (rendered != null) return rendered
      const nodes = [dom.edit, dom.save, dom.cancel, dom.delete].filter(Boolean)
      return nodes.length ? h('span', { class: 'pro-descriptions__actions' }, nodes) : null
    }

    /* ------------------------------------------------------------------ rows ---------------- */

    interface Item {
      col: ProSchema
      index: number
      span: number
    }

    function recordItems(record: Record<string, any>): Item[] {
      const items: Item[] = []
      visibleColumns.value.forEach((col, index) => {
        if (props.hideNone && isNil(valueOf(col, record, index))) return
        items.push({ col, index, span: Math.max(1, Math.min(columnCount.value, Number(col.span ?? col.colSpan ?? 1))) })
      })
      return items
    }

    function rowAttrs(record: Record<string, any>, recordIndex: number): Record<string, any> {
      const attrs = props.onRow?.(record, recordIndex)
      if (!attrs) return {}
      const { class: extraClass, ...rest } = attrs as ProDescriptionsRowAttrs
      return { ...rest, extraClass }
    }

    /** Horizontal layout: one `<tr>` per packed row, `th` + `td` pairs. */
    function renderHorizontalRows(record: Record<string, any>, recordIndex: number, editing: boolean, key: string | number): VNode[] {
      const items = recordItems(record)
      const column = columnCount.value
      const { extraClass, ...attrs } = rowAttrs(record, recordIndex)
      const showColon = props.colon !== false && !props.bordered && props.layout !== 'vertical'
      return packRows(
        items.map((item) => ({ span: item.span })),
        column,
      ).map((row) => {
        const used = row.reduce((sum, cell) => sum + cell.span, 0)
        const cells: VNode[] = []
        row.forEach((cell, cellIndex) => {
          const item = items[cell.index]
          const filler = cellIndex === row.length - 1 && used < column ? column - used : 0
          const span = cell.span + filler
          cells.push(
            h('th', { class: [css.e('label'), item.col.labelClassName], style: props.labelStyle }, [
              h('span', { class: css.e('label-text') }, [renderLabel(item.col, item.index, record, recordIndex)]),
              showColon ? h('span', { class: css.e('colon') }, '：') : null,
            ]),
          )
          cells.push(
            h(
              'td',
              { class: [css.e('content'), item.col.className], colspan: span * 2 - 1, style: props.contentStyle },
              [renderField(item.col, record, item.index, key, editing && editableCell(item.col))],
            ),
          )
        })
        return h('tr', { ...attrs, class: [css.e('row'), extraClass] }, cells)
      })
    }

    /** Vertical layout: a label row then a content row, both sharing the same packing. */
    function renderVerticalRows(record: Record<string, any>, recordIndex: number, editing: boolean, key: string | number): VNode[] {
      const items = recordItems(record)
      const column = columnCount.value
      const { extraClass, ...attrs } = rowAttrs(record, recordIndex)
      const out: VNode[] = []
      packRows(
        items.map((item) => ({ span: item.span })),
        column,
      ).forEach((row) => {
        const used = row.reduce((sum, cell) => sum + cell.span, 0)
        const spans = row.map((cell, cellIndex) => cell.span + (cellIndex === row.length - 1 && used < column ? column - used : 0))
        out.push(
          h(
            'tr',
            { ...attrs, class: [css.e('row'), css.e('row-labels'), extraClass] },
            row.map((cell, cellIndex) => {
              const item = items[cell.index]
              return h('th', { class: [css.e('label'), item.col.labelClassName], colspan: spans[cellIndex], style: props.labelStyle }, [
                renderLabel(item.col, item.index, record, recordIndex),
              ])
            }),
          ),
        )
        out.push(
          h(
            'tr',
            { ...attrs, class: [css.e('row'), css.e('row-contents'), extraClass] },
            row.map((cell, cellIndex) => {
              const item = items[cell.index]
              return h(
                'td',
                { class: [css.e('content'), item.col.className], colspan: spans[cellIndex], style: props.contentStyle },
                [renderField(item.col, record, item.index, key, editing && editableCell(item.col))],
              )
            }),
          ),
        )
      })
      return out
    }

    function renderRecord(record: Record<string, any>, recordIndex: number): VNode[] {
      const key = rowKeyOf(record, recordIndex)
      const editing = isEditing(key)
      const rows =
        props.layout === 'vertical'
          ? renderVerticalRows(record, recordIndex, editing, key)
          : renderHorizontalRows(record, recordIndex, editing, key)

      /** With several records the edit links cannot live in a shared header, so they get their own row. */
      if (props.editable && records.value.length > 1) {
        rows.push(
          h('tr', { class: [css.e('row'), css.e('row-options')] }, [
            h('th', { class: css.e('label') }, [h('span', { class: css.e('label-text') }, '操作')]),
            h('td', { class: css.e('content'), colspan: columnCount.value * 2 - 1 }, [renderActions(record, key, recordIndex)]),
          ]),
        )
      }
      return rows
    }

    function renderBody() {
      if (!records.value.length) {
        return h('div', { class: css.e('empty') }, [props.emptyText === false ? '' : String(props.emptyText ?? t.value('global.noData'))])
      }
      return h(
        'table',
        { class: [css.e('table'), props.bordered ? 'is-bordered' : '', props.layout === 'vertical' ? 'is-vertical' : ''] },
        [h('tbody', null, records.value.flatMap((record, index) => renderRecord(record, index)))],
      )
    }

    /** Edit links of a single record live in the header, right next to `extra`. */
    function renderHeaderActions() {
      if (!props.editable || records.value.length !== 1) return null
      const record = records.value[0]
      return renderActions(record, rowKeyOf(record, 0), 0)
    }

    function renderHeader() {
      if (slots.header) return h('div', { class: css.e('header') }, slots.header())
      const hasTitle = props.title != null || !!slots.title
      const hasExtra = props.extra != null || !!slots.extra
      const headerActions = renderHeaderActions()
      if (!hasTitle && !hasExtra && !headerActions) return null
      const tooltip = props.tooltip
        ? h(
            ElTooltip,
            {
              placement: 'top',
              effect: 'dark',
              ...(typeof props.tooltip === 'object' ? props.tooltip : {}),
              content: typeof props.tooltip === 'string' ? props.tooltip : (props.tooltip as Record<string, any>).title ?? '',
            },
            { default: () => [h(ElIcon, { class: css.e('tooltip') }, () => h(QuestionFilled))] },
          )
        : null
      return h('div', { class: css.e('header') }, [
        h('div', { class: css.e('title') }, [slots.title ? slots.title() : resolveTitle(props.title, {} as ProSchema), tooltip]),
        h('div', { class: css.e('toolbar') }, [hasExtra ? (slots.extra ? slots.extra() : resolveTitle(props.extra, {} as ProSchema)) : null, headerActions]),
      ])
    }

    return () => {
      const loading = props.loading || fetching.value
      return h(
        'div',
        {
          class: classNames(
            css.b(),
            css.m(`size-${props.size}`),
            css.m(`layout-${props.layout}`),
            props.bordered ? css.is('bordered') : '',
            loading ? css.is('loading') : '',
          ),
        },
        [
          renderHeader(),
          slots.toolbar ? h('div', { class: css.e('tools') }, slots.toolbar()) : null,
          loading
            ? h('div', { class: css.e('loading') }, [h(ElSkeleton, { animated: true, loading: true, rows: 2, count: 1 })])
            : renderBody(),
          slots.default ? h('div', { class: css.e('children') }, slots.default()) : null,
        ],
      )
    }
  },
})
