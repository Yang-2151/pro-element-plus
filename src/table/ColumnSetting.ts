import { computed, defineComponent, h, type PropType } from 'vue'
import { ElButton, ElCheckbox, ElIcon } from 'element-plus'
import { ArrowDown, ArrowUp, Lock, Unlock } from '@element-plus/icons-vue'
import type { ProColumns } from '../core/types'
import { useLocale } from '../locale'
import { moveOrder, settingItemsOf } from './useColumnsState'
import type { ProTableColumnState, ProTableColumnsState } from './types'

const NEXT_FIXED = { false: 'left', left: 'right', right: false } as const

/**
 * The 列设置 panel: one row per leaf column with a visibility checkbox, up / down re-ordering that
 * writes dense `order` values into `columnsState`, and a lock button cycling 无 → 左 → 右. Everything
 * it does leaves through `onStateChange`, so persistence stays in one place (`useColumnsState`).
 */
export const ProTableColumnSetting = defineComponent({
  name: 'ProTableColumnSetting',
  props: {
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    state: { type: Object as PropType<ProTableColumnsState>, default: () => ({}) },
    /** Replace the whole bag; the consumer re-merges it over the generated defaults. */
    onStateChange: { type: Function as PropType<(next: ProTableColumnsState) => void>, required: true },
    /** 重置 hook — clears storage and falls back to `defaultValue` when the consumer supplies one. */
    onReset: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    const t = useLocale()
    const items = computed(() => settingItemsOf(props.columns, props.state))
    /** Panel order: explicit `order` first (ascending), schema order for the rest. */
    const ordered = computed(() =>
      [...items.value].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.index - b.index),
    )
    const editableItems = computed(() => ordered.value.filter((item) => !item.disable))
    const checkedCount = computed(() => editableItems.value.filter((item) => item.show).length)
    const allChecked = computed(() => editableItems.value.length > 0 && checkedCount.value === editableItems.value.length)
    const indeterminate = computed(() => checkedCount.value > 0 && !allChecked.value)

    function write(next: ProTableColumnsState) {
      props.onStateChange(next)
    }

    function patch(key: string, value: ProTableColumnState) {
      write({ ...props.state, [key]: { ...props.state[key], ...value } })
    }

    function toggleAll(checked: unknown) {
      const show = Boolean(checked)
      const next: ProTableColumnsState = { ...props.state }
      for (const item of editableItems.value) next[item.key] = { ...next[item.key], show }
      write(next)
    }

    function move(state: ProTableColumnsState, list: typeof items.value, key: string, delta: -1 | 1) {
      write(moveOrder(state, list, key, delta))
    }

    function renderRow(item: (typeof ordered.value)[number], index: number) {
      const entry = props.state[item.key]
      const fixed = entry?.fixed ?? false
      return h(
        'li',
        {
          class: ['pro-table-column-setting__item', { 'is-disabled': item.disable }],
          'data-column-key': item.key,
          style: { paddingLeft: `${Math.max(0, item.level) * 12}px` },
        },
        [
          h(
            ElCheckbox,
            {
              class: 'pro-table-column-setting__checkbox',
              modelValue: item.show,
              disabled: item.disable,
              'onUpdate:modelValue': (checked: string | number | boolean) => patch(item.key, { show: Boolean(checked) }),
            },
            () => item.title,
          ),
          h('span', { class: 'pro-table-column-setting__actions' }, [
            h(
              ElButton,
              {
                link: true,
                class: 'pro-table-column-setting__fixed',
                type: fixed ? 'primary' : 'default',
                title: t.value('table.columnSetting.sticky'),
                onClick: () => patch(item.key, { fixed: NEXT_FIXED[fixed as keyof typeof NEXT_FIXED] }),
              },
              () => h(ElIcon, { class: 'pro-table-column-setting__icon' }, () => h(fixed ? Lock : Unlock)),
            ),
            h(
              ElButton,
              {
                link: true,
                class: 'pro-table-column-setting__up',
                disabled: index === 0,
                onClick: () => move(props.state, items.value, item.key, -1),
              },
              () => h(ElIcon, { class: 'pro-table-column-setting__icon' }, () => h(ArrowUp)),
            ),
            h(
              ElButton,
              {
                link: true,
                class: 'pro-table-column-setting__down',
                disabled: index === ordered.value.length - 1,
                onClick: () => move(props.state, items.value, item.key, 1),
              },
              () => h(ElIcon, { class: 'pro-table-column-setting__icon' }, () => h(ArrowDown)),
            ),
          ]),
        ],
      )
    }

    return () =>
      h('div', { class: 'pro-table-column-setting' }, [
        h('div', { class: 'pro-table-column-setting__header' }, [
          h(
            ElCheckbox,
            {
              class: 'pro-table-column-setting__all',
              modelValue: allChecked.value,
              indeterminate: indeterminate.value,
              'onUpdate:modelValue': (checked: string | number | boolean) => toggleAll(checked),
            },
            () => t.value('table.columnSetting.show'),
          ),
          h(
            ElButton,
            {
              link: true,
              type: 'primary',
              class: 'pro-table-column-setting__reset',
              onClick: () => (props.onReset ? props.onReset() : write({})),
            },
            () => t.value('table.columnSetting.reset'),
          ),
        ]),
        h(
          'ul',
          { class: 'pro-table-column-setting__list' },
          ordered.value.map((item, index) => renderRow(item, index)),
        ),
      ])
  },
})

export type ProTableColumnSettingInstance = InstanceType<typeof ProTableColumnSetting>
