import type { Component, VNode, VNodeChild } from 'vue'

/**
 * Shared types of the application shell. Everything here mirrors the ProComponents names so a
 * React codebase can be ported one prop at a time; the render-prop payloads are `VNodeChild`
 * instead of `ReactNode`.
 */

/** Globally registered Element Plus icon name, a component, a VNode or a render function. */
export type ProLayoutIcon = string | Component | VNode | (() => VNodeChild)

/** One node of the menu tree — the Vue twin of ProComponents' `MenuDataItem`. */
export interface MenuDataItem {
  /** Unique key used by `ElMenu`; defaults to the resolved `path`. */
  key?: string
  /** Route path. Drives selection, breadcrumbs and the parent-prefix of its children. */
  path?: string
  /** Display name, translated through `menu.<name>` when locale is on. */
  name?: string
  icon?: ProLayoutIcon
  /** Locale key override; `false` opts this single item out of translation. */
  locale?: string | false
  hideInMenu?: boolean
  /** Keep the node selectable but hide its subtree from the menu. */
  hideChildrenInMenu?: boolean
  disabled?: boolean
  /** Link target, forwarded to `menu-click` so the host can open a new window. */
  target?: string
  children?: MenuDataItem[]
  /** ProComponents' router config spells children `routes`; both are accepted. */
  routes?: MenuDataItem[]
  /** Hoist this node's children into its parent while rendering. */
  flatMenu?: boolean
  /** Path as authored, before the parent prefix was applied. */
  originPath?: string
  /** Any app-specific payload (access keys, badges, …) is kept and forwarded to `menu-click`. */
  [key: string]: any
}

/** Async menu source: `(params, defaultMenuData) => MenuDataItem[]`, resolved through `useProRequest`. */
export type ProMenuRequest = (
  params: Record<string, any>,
  defaultMenuData: MenuDataItem[],
) => Promise<MenuDataItem[] | undefined | void> | MenuDataItem[] | undefined | void

export interface ProMenuConfig {
  /** Static tree, alternative to the `menuData` prop. */
  data?: MenuDataItem[]
  /** Translate item names through `menu.<key>`; on by default. */
  locale?: boolean
  /** Server side menu; its result replaces the static tree. */
  request?: ProMenuRequest
  /** Changing params re-fires `request`. */
  params?: Record<string, any>
  /** External loading flag, OR-ed with the request's own. */
  loading?: boolean
  /** Flatten every `flatMenu` node in one pass. */
  flatMenu?: boolean
  /** Open all sub-menus on first render. */
  defaultOpenAll?: boolean
  /** Only one sub-menu open at a time (`ElMenu`'s `unique-opened`). */
  autoCollapse?: boolean
  /** Ignore both `menu.flatMenu` and per-item `flatMenu`. */
  ignoreFlatMenu?: boolean
  /** How a parent renders: nested popups (`sub`) or `ElMenuItemGroup` headings. */
  type?: 'sub' | 'group'
  onOpenChange?: (openKeys: string[]) => void
}

/** `split` is an alias of `mix` + `splitMenus`, `top-menu` an alias of `top`. */
export type ProLayoutMode = 'side' | 'top' | 'top-menu' | 'mix' | 'split'
/** Normalised modes actually rendered. */
export type ResolvedLayoutMode = 'side' | 'top' | 'mix'
export type ProLayoutTheme = 'light' | 'dark' | 'realDark'
export type ProContentWidth = 'Fluid' | 'Wide' | number

/** The object `SettingDrawer` edits and `usePersistence()` stores under `layout-setting`. */
export interface ProLayoutSettings {
  navTheme?: ProLayoutTheme
  colorPrimary?: string
  layout?: ProLayoutMode
  contentWidth?: ProContentWidth
  fixedHeader?: boolean
  fixSiderbar?: boolean
  splitMenus?: boolean
  lang?: string
  title?: string
  [key: string]: any
}

export interface BreadcrumbItem {
  title: VNodeChild
  path?: string
  href?: string
}

/** Payload handed to every ProLayout render prop so a host can rebuild any region itself. */
export interface ProLayoutRenderProps {
  title?: string
  logo?: ProLayoutIcon
  layout: ResolvedLayoutMode
  collapsed: boolean
  isMobile: boolean
  settings: ProLayoutSettings
  menuData: MenuDataItem[]
  matchMenus: MenuDataItem[]
  matchMenuKeys: string[]
  pageTitle: string
  location: string
  breadcrumb: BreadcrumbItem[]
}

export type ProLayoutRender = (props: ProLayoutRenderProps, defaultDom: VNodeChild) => VNodeChild
/** ProComponents' `menuHeaderRender` / `headerTitleRender` take `(logo, title, props)`. */
export type ProLayoutTitleRender = (
  logo: VNodeChild,
  title: VNodeChild,
  props: ProLayoutRenderProps,
) => VNodeChild

export interface SettingDrawerConfig {
  /** Pin the drawer handle to the viewport edge. */
  fixed?: boolean
  /** Drawer width in px. */
  width?: number
  /** Start expanded instead of waiting for the handle click. */
  open?: boolean
  title?: string
}

/* ----------------------------------------------------------------------------------------------
 * PageContainer
 * ------------------------------------------------------------------------------------------- */

export interface PageContainerTabItem {
  key: string | number
  /** ProComponents' `tabList` spells the label `tab`; `tabs.items` spells it `label`. */
  tab?: VNodeChild
  label?: VNodeChild
  disabled?: boolean
  icon?: ProLayoutIcon
  closable?: boolean
}

export interface PageContainerTabs {
  items: PageContainerTabItem[]
  activeKey?: string | number
  onChange?: (key: string | number) => void
  /** Extra node on the trailing edge of the tab strip. */
  tabBarExtraContent?: VNodeChild
}

export interface PageContainerBreadcrumb {
  items?: BreadcrumbItem[]
  /** ProComponents' naming for the same list. */
  routes?: Array<{ path?: string; title?: VNodeChild }>
}

export interface PageContainerHeader {
  title?: VNodeChild
  subTitle?: VNodeChild
  tooltip?: string
  breadcrumb?: PageContainerBreadcrumb | BreadcrumbItem[] | false
  extra?: Array<VNodeChild | (() => VNodeChild)>
  onBack?: () => void
}

export interface PageContainerProps {
  title?: VNodeChild
  subTitle?: VNodeChild
  tooltip?: string
  tabs?: PageContainerTabs
  tabList?: PageContainerTabItem[]
  tabActiveKey?: string | number
  onTabChange?: (key: string | number) => void
  header?: PageContainerHeader
  ghost?: boolean
  fixedHeader?: boolean
  childrenContent?: string
  content?: VNodeChild
  extra?: Array<VNodeChild | (() => VNodeChild)>
  footer?: VNodeChild
  waterMarkProps?: Record<string, any> | false
  loading?: boolean
}

/* ----------------------------------------------------------------------------------------------
 * WaterMark / ProSkeleton
 * ------------------------------------------------------------------------------------------- */

export interface WaterMarkProps {
  content?: string | string[]
  gapX?: number
  gapY?: number
  width?: number
  height?: number
  rotate?: number
  fontSize?: number
  fontFamily?: string
  fontColor?: string
  zIndex?: number
  markUrl?: string
}

export type ProSkeletonType = 'TABLE' | 'LIST' | 'DESCRIBED' | 'CARD_LIST' | 'DEFAULT'
export type ProSkeletonSize = 'large' | 'default' | 'small'
