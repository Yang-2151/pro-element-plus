import { computed, defineComponent, h, ref, type PropType, type VNodeChild } from 'vue'
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu, ElIcon, ElInput, ElPopover, ElTooltip } from 'element-plus'
import { FullScreen, Operation, Refresh, Search, Setting } from '@element-plus/icons-vue'
import type { ProColumns } from '../core/types'
import { useLocale } from '../locale'
import { ProTableColumnSetting } from './ColumnSetting'
import type { ProTableActionType, ProTableColumnsState, ProTableOptionConfig, ProTableToolbarConfig } from './types'

export type ProTableDensity = 'large' | 'default' | 'small'

/**
 * The card header of ProTable: title on the left, 刷新 / 密度 / 列设置 / 全屏 + `toolBarRender` on the
 * right, with the optional quick-search box ProComponents puts in front of the option buttons.
 * It owns no state beyond the open/closed popover — density, full screen and `columnsState` all live
 * in ProTable so `actionRef` and the persistence layer see the same values.
 */
export const ProTableToolbar = defineComponent({
  name: 'ProTableToolbar',
  props: {
    headerTitle: { type: [String, Object, Function] as PropType<VNodeChild>, default: undefined },
    options: { type: [Object, Boolean] as PropType<false | ProTableOptionConfig>, default: undefined },
    toolbar: { type: Object as PropType<ProTableToolbarConfig | false>, default: undefined },
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    state: { type: Object as PropType<ProTableColumnsState>, default: () => ({}) },
    action: { type: Object as PropType<ProTableActionType>, required: true },
    rows: { type: Array as PropType<Record<string, any>[]>, default: () => [] },
    loading: { type: Boolean, default: false },
    size: { type: String as PropType<ProTableDensity>, default: 'default' },
    fullScreen: { type: Boolean, default: false },
    /** `optionsRender` gets the finished button row and the four default nodes. */
    optionsRender: {
      type: Function as PropType<(dom: VNodeChild, action: ProTableActionType, defaultDoms: Record<'reload' | 'density' | 'setting' | 'fullScreen', VNodeChild>) => VNodeChild>,
      default: undefined,
    },
    /** `toolBarRender` nodes, already evaluated by ProTable. */
    extra: { type: [Object, Array, String, Number] as unknown as PropType<VNodeChild>, default: undefined },
    onSizeChange: { type: Function as PropType<(size: ProTableDensity) => void>, default: undefined },
    onFullScreenChange: { type: Function as PropType<(active: boolean) => void>, default: undefined },
    onStateChange: { type: Function as PropType<(next: ProTableColumnsState) => void>, default: undefined },
    onResetColumns: { type: Function as PropType<() => void>, default: undefined },
    onQuickSearch: { type: Function as PropType<(name: string, value: string) => void>, default: undefined },
  },
  setup(props, { slots }) {
    const t = useLocale()
    const settingOpen = ref(false)
    const keyword = ref('')

    const config = computed<ProTableOptionConfig>(() => (props.options && typeof props.options === 'object' ? props.options : {}))
    const enabled = computed(() => props.options !== false)

    function densityLabel(size: ProTableDensity): string {
      if (size === 'large') return t.value('table.toolbar.densityComfortable')
      if (size === 'small') return t.value('table.toolbar.densityCompact')
      return t.value('table.toolbar.densityDefault')
    }

    function reloadNode(): VNodeChild {
      if (!enabled.value || config.value.reload === false) return null
      return h(
        ElTooltip,
        { content: t.value('table.toolbar.reload'), placement: 'top', showAfter: 200 },
        {
          default: () =>
            h(
              ElButton,
              {
                class: 'pro-table-toolbar__reload',
                link: true,
                loading: props.loading,
                title: t.value('table.toolbar.reload'),
                onClick: () => void props.action.reload?.(),
              },
              () => (props.loading ? undefined : h(ElIcon, { class: 'pro-table-toolbar__icon' }, () => h(Refresh))),
            ),
        },
      )
    }

    function densityNode(): VNodeChild {
      if (!enabled.value || config.value.density === false) return null
      return h(
        ElDropdown,
        { class: 'pro-table-toolbar__density', trigger: 'click' },
        {
          default: () =>
            h(
              ElTooltip,
              { content: t.value('table.toolbar.density'), placement: 'top', showAfter: 200 },
              {
                default: () =>
                  h(ElButton, { link: true, title: t.value('table.toolbar.density') }, () =>
                    h(ElIcon, { class: 'pro-table-toolbar__icon' }, () => h(Operation)),
                  ),
              },
            ),
          dropdown: () =>
            h(
              ElDropdownMenu,
              { class: 'pro-table-toolbar__density-menu' },
              (['large', 'default', 'small'] as ProTableDensity[]).map((size) =>
                h(
                  ElDropdownItem,
                  {
                    class: ['pro-table-toolbar__density-item', `is-${size}`, { 'is-active': props.size === size }],
                    'data-density': size,
                    onClick: () => props.onSizeChange?.(size),
                  },
                  () => densityLabel(size),
                ),
              ),
            ),
        },
      )
    }

    function settingNode(): VNodeChild {
      if (!enabled.value || config.value.setting === false) return null
      return h(
        ElPopover,
        {
          visible: settingOpen.value,
          'onUpdate:visible': (value: boolean) => {
            settingOpen.value = value
          },
          trigger: 'click',
          placement: 'bottom-end',
          width: 280,
          popperClass: 'pro-table-toolbar__setting-popover',
          persistent: false,
        },
        {
          reference: () =>
            h(
              ElTooltip,
              { content: t.value('table.toolbar.columnSetting'), placement: 'top', showAfter: 200, disabled: settingOpen.value },
              {
                default: () =>
                  h(
                    ElButton,
                    {
                      link: true,
                      class: 'pro-table-toolbar__setting',
                      title: t.value('table.toolbar.columnSetting'),
                      onClick: () => {
                        settingOpen.value = !settingOpen.value
                      },
                    },
                    () => h(ElIcon, { class: 'pro-table-toolbar__icon' }, () => h(Setting)),
                  ),
              },
            ),
          default: () =>
            h(ProTableColumnSetting, {
              columns: props.columns,
              state: props.state,
              onStateChange: (next: ProTableColumnsState) => props.onStateChange?.(next),
              onReset: () => props.onResetColumns?.(),
            }),
        },
      )
    }

    function fullScreenNode(): VNodeChild {
      if (!enabled.value || config.value.fullScreen === false) return null
      const label = props.fullScreen ? t.value('table.toolbar.exitFullScreen') : t.value('table.toolbar.fullScreen')
      return h(
        ElTooltip,
        { content: config.value.fullScreenTooltip ?? label, placement: 'top', showAfter: 200 },
        {
          default: () =>
            h(
              ElButton,
              {
                link: true,
                class: ['pro-table-toolbar__full-screen', { 'is-active': props.fullScreen }],
                title: label,
                onClick: () => props.onFullScreenChange?.(!props.fullScreen),
              },
              () => h(ElIcon, { class: 'pro-table-toolbar__icon' }, () => h(FullScreen)),
            ),
        },
      )
    }

    function searchNode(): VNodeChild {
      const search = config.value.search
      if (!enabled.value || !search) return null
      const name = typeof search === 'object' ? search.name ?? 'keyword' : 'keyword'
      const placeholder =
        (typeof search === 'object' ? search.placeholder : undefined) ?? t.value('global.searchPlaceholder')
      return h(ElInput, {
        class: 'pro-table-toolbar__search',
        modelValue: keyword.value,
        placeholder,
        'onUpdate:modelValue': (value: string) => {
          keyword.value = value
        },
        clearable: true,
        prefixIcon: Search,
        onKeyup: (event: KeyboardEvent) => {
          if (event.key === 'Enter') props.onQuickSearch?.(name, keyword.value)
        },
      })
    }

    return () => {
      const title = slots.headerTitle?.({ action: props.action, rows: props.rows }) ?? props.headerTitle
      const defaultDoms = { reload: reloadNode(), density: densityNode(), setting: settingNode(), fullScreen: fullScreenNode() }
      const defaults = [defaultDoms.reload, defaultDoms.density, defaultDoms.setting, defaultDoms.fullScreen]
      // `optionsRender` replaces the whole button row, `toolBarRender` only appends to it.
      const optionRow = props.optionsRender
        ? props.optionsRender(h('span', { class: 'pro-table-toolbar__defaults' }, defaults), props.action, defaultDoms)
        : defaults
      const buttons = h('div', { class: 'pro-table-toolbar__option' }, [
        searchNode(),
        optionRow,
        enabled.value ? config.value.extra : null,
        slots.options?.({ action: props.action, rows: props.rows }),
        props.extra,
        slots.toolbar?.({ action: props.action, rows: props.rows }),
      ])
      const header = typeof props.toolbar === 'object' && props.toolbar.header !== undefined
        ? h('div', { class: 'pro-table-toolbar__header' }, [
            typeof props.toolbar.header === 'function' ? (props.toolbar.header as (rows: Record<string, any>[], action: ProTableActionType) => VNodeChild)(props.rows, props.action) : props.toolbar.header,
          ])
        : null
      return h(
        'div',
        {
          class: ['pro-table-toolbar', { 'pro-table-toolbar--multiple-line': props.toolbar && typeof props.toolbar === 'object' && props.toolbar.multipleLine }],
          style: props.toolbar && typeof props.toolbar === 'object' ? props.toolbar.style : undefined,
        },
        [
          header,
          h('div', { class: 'pro-table-toolbar__row' }, [
            title != null && title !== '' ? h('div', { class: 'pro-table-toolbar__title' }, [title]) : null,
            buttons,
          ]),
        ],
      )
    }
  },
})

export type ProTableToolbarInstance = InstanceType<typeof ProTableToolbar>
