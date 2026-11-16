import type { CSSProperties, Component, VNode, VNodeChild } from 'vue'

/** Headings accept a string, a VNode or a render function, mirroring ProComponents' `title` ReactNode. */
export type ProCardTitle = string | VNode | (() => VNodeChild)

/** `extra` / `headerExtra` payload: text, node or render function, also overridable by slot. */
export type ProCardExtra = string | VNode | (() => VNodeChild)

/** `tooltip` — a plain string or the ProComponents object form `{ title, icon, overlayStyle }`. */
export interface ProCardTooltipConfig {
  /** Tooltip copy. */
  title?: string
  /** Replaces the default `QuestionFilled` icon. */
  icon?: Component | VNode | (() => VNodeChild)
  /** Styles forwarded to the tooltip overlay. */
  overlayStyle?: CSSProperties
  /** Tooltip placement, default `top`. */
  placement?: 'top' | 'bottom' | 'left' | 'right'
}

/** One entry of the footer `actions` bar. */
export interface ProCardAction {
  /** Action label. */
  title?: ProCardTitle
  /** Leading icon, component or VNode. */
  icon?: Component | VNode | (() => VNodeChild)
  /** Secondary line under the title. */
  description?: ProCardTitle
  /** Click handler. */
  onClick?: (e: MouseEvent) => void
  /** Disable the action. */
  disabled?: boolean
}

/** One tab of `tabs.items`; the child `ProCard` at the same position is the tab panel. */
export interface ProCardTabItem {
  /** Tab key, matched against `tabs.activeKey` / `v-model:activeKey`. */
  key: string | number
  /** Tab label. */
  label?: ProCardTitle
  /** Tab cannot be activated. */
  disabled?: boolean
  /** Show the close button (needs `tabs.editable`). */
  closable?: boolean
  /** Leading icon. */
  icon?: Component | VNode | (() => VNodeChild)
}

/** `tabs` configuration — the header becomes a tab strip and only the active child card renders. */
export interface ProCardTabs {
  /** Controlled active key. */
  activeKey?: string | number
  /** Alias of `activeKey`, so `v-model` on the tabs object works. */
  modelValue?: string | number
  /** `'card'` draws boxed tabs, `'line'` the underline variant. */
  type?: 'card' | 'line'
  /** Tab definitions; index i maps to the i-th direct child `ProCard`. */
  items: ProCardTabItem[]
  /** Called with the new key. */
  onChange?: (key: string | number) => void
  /** Called when a tab is clicked, before the change. */
  onTabClick?: (item: ProCardTabItem, e: MouseEvent) => void
  /** Renders the add button and per-tab close icons. */
  editable?: boolean
  /** Icon of the add button, defaults to `Plus`. */
  addIcon?: Component | VNode | (() => VNodeChild)
  /** Right-aligned node inside the tab strip, see also the `tabsExtra` slot. */
  tabBarExtraContent?: ProCardExtra
}

/** Responsive `colSpan`, mobile first: the smallest defined breakpoint wins below its media query. */
export interface ProCardResponsiveSpan {
  /** `< 576px`. */
  xs?: number
  /** `>= 576px`. */
  sm?: number
  /** `>= 768px`. */
  md?: number
  /** `>= 992px`. */
  lg?: number
  /** `>= 1200px`. */
  xl?: number
  /** `>= 1920px`. */
  xxl?: number
}

/** Width on the 24-column parent grid; `0` removes the card entirely. */
export type ProCardColSpan = number | ProCardResponsiveSpan

/** Divider drawn between direct child cards: `'vertical'` = left border, `'horizontal'` = top border. */
export type ProCardSplit = boolean | 'vertical' | 'horizontal'

/** Axis the child cards flow on; `'inherit'` keeps the parent's direction. */
export type ProCardDirection = 'row' | 'column' | 'inherit'

/** `true` = whole header toggles, `'icon'` = only the arrow does, `'header'` = header text only. */
export type ProCardCollapsible = boolean | 'icon' | 'header'

/** Props of `ProCard`, exported so wrappers (StatisticCard / CheckCard) can reuse them. */
export interface ProCardProps {
  title?: ProCardTitle
  subTitle?: ProCardTitle
  tooltip?: string | ProCardTooltipConfig
  extra?: ProCardExtra
  actions?: ProCardAction[]
  colSpan?: ProCardColSpan
  direction?: 'row' | 'column' | 'inherit'
  wrap?: boolean
  gutter?: number | [number, number]
  split?: boolean | 'vertical' | 'horizontal'
  bordered?: boolean
  headerBordered?: boolean | 'header' | 'both'
  collapsible?: boolean | 'icon' | 'header'
  collapsed?: boolean
  defaultCollapsed?: boolean
  ghost?: boolean
  hoverable?: boolean
  loading?: boolean | 'Skeleton' | 'Spin'
  checked?: boolean
  type?: 'default' | 'inner'
  size?: 'small' | 'default'
  tabs?: ProCardTabs
  layout?: 'default' | 'center'
}

/** `statistic` descriptor of `StatisticCard`. */
export interface ProStatistic {
  /** Small caption above the value. */
  title?: ProCardTitle
  /** The number itself. */
  value?: number | string
  /** Fixed decimals. */
  precision?: number
  /** Full control over the rendered value. */
  formatter?: (value: number | string | undefined) => VNodeChild | string | number
  /** Text before the value, e.g. `¥`. */
  prefix?: string
  /** Text after the value, e.g. `%`. */
  suffix?: string
  /** Thousands separator, default `true`. */
  groupSeparator?: boolean
  /** Skeleton while the number is unknown. */
  loading?: boolean
  /** Inline style of the value node. */
  style?: CSSProperties
  /** Class of the value node. */
  className?: string
}

/** Declarative option of `CheckCardGroup.options`. */
export interface ProCheckCardOption {
  /** Selection value. */
  value: string | number
  /** Card heading. */
  title?: ProCardTitle
  /** Secondary text under the title. */
  description?: ProCardTitle
  /** Avatar image url or node. */
  avatar?: string | VNode | (() => VNodeChild)
  /** Cover image url. */
  cover?: string | VNode | (() => VNodeChild)
  /** Extra node on the right of the header. */
  extra?: ProCardExtra
  /** Body content. */
  content?: ProCardExtra
  /** Cannot be selected. */
  disabled?: boolean
  /** Skeleton. */
  loading?: boolean
}
