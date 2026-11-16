import { computed, defineComponent, h, ref, type CSSProperties, type PropType, type VNode, type VNodeChild } from 'vue'
import { ElIcon, ElSkeleton, ElTooltip } from 'element-plus'
import { Close, Loading, Plus, QuestionFilled, Right } from '@element-plus/icons-vue'
import { bems, classNames, isFunction } from '../utils'
import type {
  ProCardAction,
  ProCardCollapsible,
  ProCardColSpan,
  ProCardDirection,
  ProCardExtra,
  ProCardSplit,
  ProCardTabItem,
  ProCardTabs,
  ProCardTitle,
  ProCardTooltipConfig,
} from './types'
import { createProCardGroupContext, isResponsiveSpan, resolveDirection, spanStyle, useProCardChild, useProCardSelect } from './context'

const css = bems('pro-card')

/** Element modifier, e.g. `em('head', 'bordered')` → `pro-card__head--bordered`. */
function em(element: string, modifier: string) {
  return `${css.e(element)}--${modifier}`
}

/** Strings become text, functions are called, VNodes pass through — the `ReactNode` shim ProComponents relies on. */
export function resolveNode(value: ProCardTitle | ProCardExtra | undefined): VNodeChild {
  if (value == null) return null
  if (isFunction(value)) return (value as () => VNodeChild)()
  return value as VNodeChild
}

/** Icon payload: a component, a VNode or a render function. */
export function resolveIcon(icon: NonNullable<ProCardAction['icon']>): VNodeChild {
  if (!icon) return null
  if (isFunction(icon)) return (icon as () => VNodeChild)()
  if (typeof icon === 'object' && ('render' in (icon as Record<string, unknown>) || 'name' in (icon as Record<string, unknown>))) {
    return h(icon as never)
  }
  return icon as VNodeChild
}

function parseGutter(gutter: number | [number, number] | undefined): [number, number] {
  if (gutter == null) return [0, 0]
  if (Array.isArray(gutter)) return [Number(gutter[0]) || 0, Number(gutter[1]) || 0]
  return [Number(gutter) || 0, Number(gutter) || 0]
}

/** `split: true` means the same as `'vertical'`, as in ProComponents. */
function normalizeSplit(split: ProCardSplit): 'vertical' | 'horizontal' | null {
  if (split === true) return 'vertical'
  if (split === false || split == null) return null
  return split
}

export const ProCardBase = defineComponent({
  name: 'ProCard',
  props: {
    /** Main heading; string, VNode or render function, overridable by the `title` slot. */
    title: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Softer secondary heading rendered after `title`. */
    subTitle: { type: [String, Object, Function] as PropType<ProCardTitle>, default: undefined },
    /** Question-mark tooltip after the title; string or `{ title, icon, overlayStyle }`. */
    tooltip: { type: [String, Object] as PropType<string | ProCardTooltipConfig>, default: undefined },
    /** Right-aligned node of the header. */
    extra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Alias of `extra`, kept for ProComponents parity. */
    headerExtra: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** Footer action bar entries: `{ title, icon, description, onClick }`. */
    actions: { type: Array as PropType<ProCardAction[]>, default: undefined },
    /** Width on the parent's 24-column grid, or a responsive map; `0` hides the card entirely. */
    colSpan: { type: [Number, Object] as PropType<ProCardColSpan>, default: undefined },
    /** Axis this card's own child cards flow on; `'inherit'` keeps the parent's axis. */
    direction: { type: String as PropType<ProCardDirection>, default: 'inherit' },
    /** Let child cards wrap onto new grid rows. */
    wrap: { type: Boolean, default: false },
    /** `[horizontal, vertical]` gap between child cards; a single number applies to both axes. */
    gutter: { type: [Number, Array] as PropType<number | [number, number]>, default: 0 },
    /** Draw dividers between child cards; `true` equals `'vertical'`. */
    split: { type: [Boolean, String] as PropType<ProCardSplit>, default: false },
    /** Draw an outer border around the card. */
    bordered: { type: Boolean, default: false },
    /** Header divider: `true`/`'header'` = bottom border, `'both'` = top and bottom. */
    headerBordered: { type: [Boolean, String] as PropType<boolean | 'header' | 'both'>, default: false },
    /** `true` = whole header toggles, `'icon'` = only the arrow toggles, `'header'` = header text. */
    collapsible: { type: [Boolean, String] as PropType<ProCardCollapsible>, default: false },
    /** Controlled collapse state, pairs with `v-model:collapsed`. */
    collapsed: { type: Boolean, default: undefined },
    /** Initial collapse state when `collapsed` is not bound. */
    defaultCollapsed: { type: Boolean, default: false },
    /** Collapse callback, also reachable as `@collapse`. */
    onCollapse: { type: Function as PropType<(collapsed: boolean, e: MouseEvent) => void>, default: undefined },
    /** Transparent card: no background, border, shadow or body padding. */
    ghost: { type: Boolean, default: false },
    /** Lift the shadow on hover. */
    hoverable: { type: Boolean, default: false },
    /** `true`/`'Skeleton'` renders an animated `ElSkeleton`; `'Spin'` overlays the content. */
    loading: { type: [Boolean, String] as PropType<boolean | 'Skeleton' | 'Spin'>, default: false },
    /** Controlled selection state of a selectable card, pairs with `v-model:checked`. */
    checked: { type: Boolean, default: undefined },
    /** Selection callback, also reachable as `@checked-change`. */
    onCheckedChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
    /** `'inner'` = nested look: tinted background, lighter header, no body padding. */
    type: { type: String as PropType<'default' | 'inner'>, default: 'default' },
    /** Density preset. */
    size: { type: String as PropType<'small' | 'default'>, default: 'default' },
    /** Tab strip in the header; only the active child card renders. */
    tabs: { type: Object as PropType<ProCardTabs>, default: undefined },
    /** Controlled active tab key, so `v-model:active-key` works next to `tabs.activeKey`. */
    activeKey: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** Style written to the card root, on top of the generated grid placement. */
    colStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Style written to the header. */
    headerStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Style written to the body. */
    bodyStyle: { type: Object as PropType<CSSProperties>, default: undefined },
    /** Class written to the body. */
    bodyClass: { type: [String, Object, Array] as PropType<string | Array<string | Record<string, boolean>>>, default: undefined },
    /** Class written to the header. */
    headerClass: { type: [String, Object, Array] as PropType<string | Array<string | Record<string, boolean>>>, default: undefined },
    /** Image url or node rendered above the body. */
    cover: { type: [String, Object, Function] as PropType<ProCardExtra>, default: undefined },
    /** `'center'` centres the body content horizontally. */
    layout: { type: String as PropType<'default' | 'center'>, default: 'default' },
    /** Internal flag: force the nested (square corner, no shadow) presentation. */
    isNestedContext: { type: Boolean, default: false },
    /** Width handed to child cards that declare no `colSpan`; drives `StatisticCard`'s `columns`. */
    defaultSpan: { type: [Number, Object] as PropType<ProCardColSpan>, default: undefined },
    /** Selection identity used by `ProCard.Group`; falls back to the registration index. */
    value: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** Stop the card from reacting to selection. */
    disabled: { type: Boolean, default: false },
  },
  emits: [
    'update:collapsed',
    'update:checked',
    'update:activeKey',
    'update:modelValue',
    'collapse',
    'checked-change',
    'tab-change',
    'tab-click',
    'tab-add',
    'tab-remove',
  ],
  setup(props, { slots, emit }) {
    const innerCollapsed = ref(props.defaultCollapsed)
    /** Collapse state, controlled by `v-model:collapsed` when that prop is bound. */
    const isCollapsed = computed(() => props.collapsed ?? innerCollapsed.value)

    const innerChecked = ref(false)
    const tabs = computed(() => props.tabs)
    const tabItems = computed<ProCardTabItem[]>(() => tabs.value?.items ?? [])
    /** Uncontrolled active tab, seeded with `tabs.activeKey` then the first item. */
    const innerActiveKey = ref<string | number | undefined>(tabs.value?.activeKey ?? tabs.value?.modelValue ?? tabItems.value[0]?.key)
    const currentKey = computed<string | number | undefined>(
      () => props.activeKey ?? tabs.value?.activeKey ?? tabs.value?.modelValue ?? innerActiveKey.value,
    )
    const activeIndex = computed(() => {
      const index = tabItems.value.findIndex((item) => String(item.key) === String(currentKey.value))
      return index < 0 ? 0 : index
    })

    /** Grid placement and divider class inherited from the parent card group. */
    const child = useProCardChild(computed(() => props.colSpan))
    const select = useProCardSelect()

    const direction = computed<'row' | 'column'>(() => resolveDirection(props.direction, child.group?.direction))
    const gutter = computed(() => parseGutter(props.gutter))

    /** This card's own group: every direct child `ProCard` registers here. */
    const ownGroup = createProCardGroupContext({
      direction,
      gutter,
      split: computed<ProCardSplit>(() => props.split),
      wrap: computed(() => props.wrap),
      tabbing: computed(() => !!tabs.value),
      activeIndex,
      defaultSpan: computed(() => props.defaultSpan),
    })

    const isGroup = computed(() => ownGroup.children.value.length > 0)
    const selectable = computed(() => (select ? select.selectable.value && !props.disabled : props.checked !== undefined))
    const isChecked = computed(() => (select ? select.isChecked(child.id, props.value) : (props.checked ?? innerChecked.value)))

    /** Divider drawn by the parent: never on the first card of a row. */
    const splitClass = computed(() => {
      const group = child.group
      if (!group || child.index.value <= 0) return ''
      const mode = normalizeSplit(group.split.value)
      if (!mode) return ''
      if (group.direction.value === 'column') return css.is('split-horizontal')
      if (mode === 'horizontal') return css.is('split-horizontal')
      return child.rowStart.value ? '' : css.is('split-vertical')
    })

    const rootStyle = computed<CSSProperties>(() => {
      const group = child.group
      if (!group) return { ...props.colStyle }
      if (group.direction.value === 'column') return { gridColumn: '1 / -1', ...props.colStyle }
      return { ...spanStyle(child.effectiveColSpan.value), ...(group.wrap.value ? {} : { gridRow: 1 }), ...props.colStyle }
    })

    function setCollapsed(next: boolean, e: MouseEvent) {
      if (props.collapsed === undefined) innerCollapsed.value = next
      emit('update:collapsed', next)
      emit('collapse', next, e)
    }

    function onHeaderClick(e: MouseEvent) {
      if (!props.collapsible || props.collapsible === 'icon') return
      setCollapsed(!isCollapsed.value, e)
    }

    function onCardClick(e: MouseEvent) {
      if (!selectable.value) return
      if (select) {
        select.toggle(child.id, props.value)
      } else {
        const next = !(props.checked ?? innerChecked.value)
        if (props.checked === undefined) innerChecked.value = next
        emit('update:checked', next)
        emit('checked-change', next, e)
      }
    }

    function setActiveKey(key: string | number) {
      innerActiveKey.value = key
      emit('update:activeKey', key)
      emit('update:modelValue', key)
      emit('tab-change', key)
      tabs.value?.onChange?.(key)
    }

    /* ---------------------------------------------------------------------------- header ----- */

    function renderTooltip(): VNodeChild {
      if (!props.tooltip) return null
      const config: ProCardTooltipConfig = typeof props.tooltip === 'string' ? { title: props.tooltip } : props.tooltip
      const icon = config.icon ? resolveIcon(config.icon) : h(ElIcon, { class: css.e('tooltip-icon'), size: 14 }, () => h(QuestionFilled))
      return h(
        ElTooltip,
        { placement: config.placement ?? 'top', content: config.title, overlayStyle: config.overlayStyle },
        { default: () => [h('span', { class: css.e('tooltip-trigger') }, [icon])] },
      )
    }

    function renderCollapseIcon(): VNodeChild {
      if (!props.collapsible) return null
      return h(
        'span',
        {
          class: classNames(css.e('head-icon'), isCollapsed.value ? 'is-collapsed' : 'is-expanded'),
          onClick: (e: MouseEvent) => {
            e.stopPropagation()
            setCollapsed(!isCollapsed.value, e)
          },
        },
        [h(ElIcon, null, () => h(Right))],
      )
    }

    function renderTitle(): VNodeChild {
      const titleNode = slots.title ? slots.title() : resolveNode(props.title)
      const subTitleNode = slots.subTitle ? slots.subTitle() : resolveNode(props.subTitle)
      if (!titleNode && !subTitleNode && !props.tooltip) return null
      return h('div', { class: css.e('title') }, [
        titleNode ? h('span', { class: classNames(css.e('heading'), props.collapsible === 'header' && 'is-clickable') }, [titleNode, renderTooltip()]) : null,
        subTitleNode ? h('span', { class: css.e('sub-title') }, [subTitleNode]) : null,
      ])
    }

    function renderExtra(): VNodeChild {
      const node = slots.extra ? slots.extra() : resolveNode(props.extra ?? props.headerExtra)
      if (!node) return null
      return h('div', { class: css.e('extra') }, [node])
    }

    function renderTabStrip(): VNodeChild {
      const config = tabs.value
      if (!config) return null
      const editable = config.editable === true
      const listClass = classNames(css.e('tabs'), `${css.e('tabs')}--${config.type ?? 'line'}`)
      const nodes: VNode[] = tabItems.value.map((item, index) => {
        const isActive = String(item.key) === String(currentKey.value)
        const children: VNode[] = []
        if (item.icon) children.push(h('span', { class: css.e('tab-icon') }, [resolveIcon(item.icon)]))
        children.push(h('span', { class: css.e('tab-label') }, [resolveNode(item.label ?? String(item.key))]))
        if (editable && (item.closable ?? true)) {
          children.push(
            h(
              'span',
              {
                class: css.e('tab-close'),
                onClick: (e: MouseEvent) => {
                  e.stopPropagation()
                  emit('tab-remove', item.key, index, e)
                },
              },
              [h(ElIcon, { size: 12 }, () => h(Close))],
            ),
          )
        }
        return h(
          'div',
          {
            key: String(item.key),
            class: classNames(css.e('tab'), isActive && 'is-active', item.disabled && 'is-disabled'),
            onClick: (e: MouseEvent) => {
              config.onTabClick?.(item, e)
              emit('tab-click', item.key, index, e)
              if (item.disabled || isActive) return
              setActiveKey(item.key)
            },
          },
          children,
        )
      })
      if (editable) {
        nodes.push(
          h(
            'div',
            { class: css.e('tab-add'), onClick: () => emit('tab-add') },
            [h(ElIcon, null, () => (config.addIcon ? resolveIcon(config.addIcon) : h(Plus)))],
          ),
        )
      }
      const extraNode = slots.tabsExtra ? slots.tabsExtra() : resolveNode(config.tabBarExtraContent)
      return h('div', { class: css.e('head-tabs') }, [
        h('div', { class: listClass }, nodes),
        extraNode ? h('div', { class: css.e('tabs-extra') }, [extraNode]) : null,
        renderCollapseIcon(),
      ])
    }

    function renderHead(): VNodeChild {
      const hasTitle = !!(props.title || props.subTitle || props.tooltip || slots.title || slots.subTitle)
      const hasHeader = hasTitle || props.tabs || slots.header || slots.extra || props.extra || props.headerExtra || props.collapsible
      if (!hasHeader) return null
      if (slots.header) {
        return h('div', { class: [classNames(css.e('head'), em('head', 'custom')), props.headerClass] }, [slots.header()])
      }
      const bordered = props.headerBordered === true || props.headerBordered === 'header' || props.headerBordered === 'both'
      return h(
        'div',
        {
          class: [
            classNames(
              css.e('head'),
              bordered && em('head', 'bordered'),
              props.headerBordered === 'both' && em('head', 'bordered-both'),
              props.tabs && em('head', 'tabs'),
              props.collapsible === true && 'is-clickable',
            ),
            props.headerClass,
          ],
          style: props.headerStyle,
          onClick: onHeaderClick,
        },
        [props.tabs ? renderTabStrip() : [renderTitle(), h('div', { class: css.e('head-right') }, [renderExtra(), renderCollapseIcon()])]],
      )
    }

    /* ----------------------------------------------------------------------------- body ------ */

    function renderContent(): VNodeChild {
      if (isCollapsed.value) return null
      const [horizontal, vertical] = gutter.value
      return h(
        'div',
        {
          class: classNames(css.e('content'), isGroup.value && em('content', 'group'), isGroup.value && !props.wrap && em('content', 'nowrap')),
          style: { columnGap: `${horizontal}px`, rowGap: `${vertical}px` },
        },
        [slots.default?.()],
      )
    }

    function renderActions(): VNodeChild {
      const list = props.actions
      const slotNodes = slots.actions?.()
      if (!list?.length && !slotNodes) return null
      if (slotNodes) return h('div', { class: css.e('actions') }, [slotNodes])
      return h(
        'div',
        { class: css.e('actions') },
        list!.map((action, index) =>
          h(
            'button',
            {
              key: index,
              type: 'button',
              class: classNames(css.e('action'), action.disabled && 'is-disabled'),
              disabled: action.disabled,
              onClick: (e: MouseEvent) => action.onClick?.(e),
            },
            [
              action.icon ? h('span', { class: css.e('action-icon') }, [resolveIcon(action.icon)]) : null,
              h('span', { class: css.e('action-text') }, [
                h('span', { class: css.e('action-title') }, [resolveNode(action.title)]),
                action.description ? h('span', { class: css.e('action-description') }, [resolveNode(action.description)]) : null,
              ]),
            ],
          ),
        ),
      )
    }

    function renderLoading(): VNodeChild {
      const mode = props.loading
      if (slots.loading) return slots.loading({ mode: String(mode ?? 'Skeleton') })
      if (mode === 'Spin') {
        return h('div', { class: css.e('loading') }, [
          h('div', { class: css.e('spin') }, [h(ElIcon, { class: css.e('spin-icon') }, () => h(Loading))]),
          renderContent(),
        ])
      }
      if (!mode) return renderContent()
      return h(ElSkeleton, { animated: true, loading: true, rows: 4, count: 1 }, { default: () => [renderContent()] })
    }

    function renderBody(): VNodeChild {
      if (isCollapsed.value) return null
      const cover = slots.cover ? slots.cover() : resolveNode(props.cover)
      return h(
        'div',
        {
          class: [classNames(css.e('body'), props.layout === 'center' && em('body', 'center')), props.bodyClass],
          style: props.bodyStyle,
        },
        [
          cover
            ? h('div', { class: css.e('cover') }, [typeof props.cover === 'string' ? h('img', { src: props.cover, alt: '' }) : cover])
            : null,
          renderLoading(),
          renderActions(),
        ],
      )
    }

    return () => {
      /** `colSpan: 0` removes the card from the layout; responsive zeroes are handled in CSS. */
      if (typeof child.effectiveColSpan.value === 'number' && child.effectiveColSpan.value === 0) return null
      const group = child.group
      if (group?.tabbing.value && child.index.value >= 0 && child.index.value !== group.activeIndex.value) return null

      const rootClass = classNames(
        css.b(),
        css.m(props.type),
        props.size !== 'default' && css.m(props.size),
        props.bordered && css.is('bordered'),
        props.ghost && css.is('ghost'),
        props.hoverable && css.is('hoverable'),
        !!props.loading && css.is('loading'),
        isChecked.value && css.is('checked'),
        selectable.value && css.is('selectable'),
        props.disabled && css.is('disabled'),
        isCollapsed.value && css.is('collapsed'),
        isGroup.value && css.is('group-parent'),
        (!!group || props.isNestedContext) && css.is('nested'),
        isResponsiveSpan(child.effectiveColSpan.value) && css.is('responsive'),
        splitClass.value,
        !!tabs.value && css.is('tabbing'),
      )

      return h(
        'div',
        {
          class: rootClass,
          style: rootStyle.value,
          onClick: selectable.value ? onCardClick : undefined,
        },
        [renderHead(), renderBody()],
      )
    }
  },
})
