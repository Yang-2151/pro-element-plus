import {
  computed,
  defineComponent,
  Fragment,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { ElButton, ElDrawer, ElIcon, ElMenu, ElScrollbar } from 'element-plus'
import { Close, Expand, Fold, Menu as MenuIcon } from '@element-plus/icons-vue'
import { usePersistence, useProContext } from '../core/provider'
import { useProRequest } from '../core/useRequest'
import { useLocale } from '../locale'
import { classNames, omitUndefined } from '../utils'
import { PRO_LAYOUT_KEY, type ProLayoutChannel } from './context'
import { ProMenuList } from './MenuList'
import { DEFAULT_LAYOUT_SETTINGS, SettingDrawer } from './SettingDrawer'
import { WaterMark } from './WaterMark'
import {
  filterMenuForRender,
  findMenuItem,
  getBreadcrumb,
  getMenuChildren,
  getMenuKey,
  getMenuName,
  getOpenKeys,
  getMatchMenus,
  getRootMenu,
  normalizePath,
  resolveMenuPaths,
} from './utils/menu'
import { renderIcon } from './utils/render'
import { applySettings } from './utils/theme'
import type {
  BreadcrumbItem,
  MenuDataItem,
  ProContentWidth,
  ProLayoutIcon,
  ProLayoutMode,
  ProLayoutRender,
  ProLayoutRenderProps,
  ProLayoutSettings,
  ProLayoutTitleRender,
  ProMenuConfig,
  ResolvedLayoutMode,
  SettingDrawerConfig,
} from './types'

/** `mix` keeps a sider next to the top strip; `split` is `mix` with the sider narrowed to the active section. */
function normalizeMode(mode: ProLayoutMode | undefined): ResolvedLayoutMode {
  switch (mode) {
    case 'top':
    case 'top-menu':
      return 'top'
    case 'mix':
    case 'split':
      return 'mix'
    default:
      return 'side'
  }
}

/** Keys of nodes that own children — what `menu.defaultOpenAll` has to open. */
function collectParentKeys(data: MenuDataItem[]): string[] {
  const keys: string[] = []
  const visit = (list: MenuDataItem[]) => {
    for (const item of list) {
      const children = getMenuChildren(item)
      if (children.length) {
        keys.push(getMenuKey(item))
        visit(children)
      }
    }
  }
  visit(asList(data))
  return keys
}

/** Guard against a host passing a single node instead of an array. */
function asList(data: MenuDataItem[] | undefined): MenuDataItem[] {
  return Array.isArray(data) ? data : data ? [data] : []
}

export type CollapseSource = 'menu' | 'responsive'

/**
 * The application shell: sider, header, path-driven selection, async menu, responsive drawer and
 * the persisted settings drawer.
 *
 * No vue-router dependency — `matchMenuKeys` is derived by longest-prefix matching on
 * `path` (prop, else `window.location.pathname`), and clicking a node only emits `menu-click`,
 * leaving navigation to the host.
 */
export const ProLayout = defineComponent({
  name: 'ProLayout',
  props: {
    /** Product title rendered next to the logo. */
    title: { type: String, default: undefined },
    /** Logo: image url, component, VNode or render function. */
    logo: { type: [String, Object, Function] as PropType<ProLayoutIcon>, default: undefined },
    /** `side` | `top` (`top-menu`) | `mix` (`split`). */
    layout: { type: String as PropType<ProLayoutMode>, default: undefined },
    fixedHeader: { type: Boolean, default: undefined },
    fixSiderbar: { type: Boolean, default: undefined },
    /** Content fills the viewport, ignoring `contentWidth`. */
    fluid: { type: Boolean, default: false },
    /** Tinted page background behind the content. */
    bgLayout: { type: Boolean, default: undefined },
    contentWidth: { type: [String, Number] as PropType<ProContentWidth>, default: undefined },
    navTheme: { type: String as PropType<'light' | 'dark' | 'realDark'>, default: undefined },
    /** In `mix` mode, show only the active section in the sider. */
    splitMenus: { type: Boolean, default: undefined },
    siderWidth: { type: Number, default: 208 },
    /** Never switch to the mobile drawer (desktop-only admin). */
    disableMobile: { type: Boolean, default: false },
    mobileBreakpoint: { type: Number, default: 768 },
    defaultCollapsed: { type: Boolean, default: false },
    /** `v-model:collapsed`; uncontrolled when omitted. */
    collapsed: { type: Boolean, default: undefined },
    onCollapse: { type: Function as PropType<(collapsed: boolean, type: CollapseSource) => void>, default: undefined },
    /** Menu tree; equivalent to `menu.data`. */
    menuData: { type: Array as PropType<MenuDataItem[]>, default: undefined },
    menu: { type: Object as PropType<ProMenuConfig>, default: () => ({}) },
    /** Current location: a path string or a router-like `{ pathname }` / `{ path }`. */
    location: { type: [String, Object] as PropType<string | { pathname?: string; path?: string; fullPath?: string }>, default: undefined },
    path: { type: String },
    /** Controlled `matchMenuKeys`, overriding path derivation. */
    matchMenuKeys: { type: Array as PropType<string[]>, default: undefined },
    /** Controlled selection; the first entry wins. */
    selectedKeys: { type: Array as PropType<string[]>, default: undefined },
    /** Props merged into the rendered `ElMenu`. */
    menuProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    collapsedButtonRender: { type: [Boolean, Function] as PropType<false | ProLayoutRender>, default: undefined },
    headerRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    footerRender: { type: [Boolean, Function] as PropType<false | ProLayoutRender>, default: undefined },
    menuRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    menuHeaderRender: { type: [Boolean, Function] as PropType<false | ProLayoutTitleRender>, default: undefined },
    headerTitleRender: { type: [Boolean, Function] as PropType<false | ProLayoutTitleRender>, default: undefined },
    rightRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    actionsRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    headerContentRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    menuExtraRender: { type: Function as PropType<ProLayoutRender>, default: undefined },
    breadcrumbRender: { type: Function as PropType<(props: ProLayoutRenderProps, items: BreadcrumbItem[]) => VNodeChild>, default: undefined },
    onMenuClick: { type: Function as PropType<(item: MenuDataItem) => void>, default: undefined },
    onMenuTitleClick: { type: Function as PropType<(item: MenuDataItem | undefined, props: ProLayoutRenderProps) => void>, default: undefined },
    /** `false` hides the gear; an object configures the drawer. On by default. */
    settingsDrawer: { type: [Boolean, Object] as PropType<false | SettingDrawerConfig>, default: () => ({}) },
    defaultSettings: { type: Object as PropType<ProLayoutSettings>, default: () => ({}) },
    onSettingsChange: { type: Function as PropType<(settings: ProLayoutSettings) => void>, default: undefined },
    /** Turn the `layout-setting` read/write off. */
    persistSettings: { type: Boolean, default: true },
    waterMarkProps: { type: [Object, Boolean] as PropType<Record<string, any> | false>, default: undefined },
  },
  emits: ['update:collapsed', 'collapse', 'menu-click', 'menu-title-click', 'settings-change', 'layout-change'],
  setup(props, { slots, emit, expose }) {
    const context = useProContext()
    const storage = usePersistence()
    const t = useLocale()

    /* --------------------------------------------------------------------------------------------
     * settings: defaults < persisted `layout-setting` < `defaultSettings` < explicit props
     * ------------------------------------------------------------------------------------------ */
    const propOverrides = computed<ProLayoutSettings>(() =>
      omitUndefined({
        navTheme: props.navTheme,
        layout: props.layout,
        contentWidth: props.contentWidth,
        fixedHeader: props.fixedHeader,
        fixSiderbar: props.fixSiderbar,
        splitMenus: props.splitMenus,
      }) as ProLayoutSettings,
    )

    function composeSettings(): ProLayoutSettings {
      const stored = props.persistSettings ? storage.get<ProLayoutSettings>('layout-setting') : undefined
      return {
        ...DEFAULT_LAYOUT_SETTINGS,
        ...(stored && typeof stored === 'object' ? stored : {}),
        ...(props.defaultSettings ?? {}),
        ...propOverrides.value,
      }
    }

    const settings = ref<ProLayoutSettings>(composeSettings())
    watch([() => props.defaultSettings, propOverrides, () => props.persistSettings], () => {
      settings.value = composeSettings()
    }, { deep: true })

    const mode = computed<ResolvedLayoutMode>(() => normalizeMode(settings.value.layout))
    const splitMenus = computed(() => settings.value.splitMenus ?? mode.value === 'mix')
    const fixedHeader = computed(() => settings.value.fixedHeader === true)
    const fixSiderbar = computed(() => settings.value.fixSiderbar !== false)
    const bgLayout = computed(() => props.bgLayout ?? false)

    /* --------------------------------------------------------------------------------------------
     * collapsed + responsive
     * ------------------------------------------------------------------------------------------ */
    const collapsedInner = ref(props.defaultCollapsed)
    const collapsed = computed(() => props.collapsed ?? collapsedInner.value)

    function setCollapsed(next: boolean, type: CollapseSource = 'menu') {
      if (props.collapsed === undefined) collapsedInner.value = next
      emit('update:collapsed', next)
      emit('collapse', next, type)
    }

    const viewportWidth = ref(typeof window === 'undefined' ? 0 : window.innerWidth)
    const isMobile = computed(
      () => !props.disableMobile && viewportWidth.value > 0 && viewportWidth.value < props.mobileBreakpoint,
    )
    const drawerVisible = ref(false)

    /* --------------------------------------------------------------------------------------------
     * menu: static tree + optional async source
     * ------------------------------------------------------------------------------------------ */
    function currentPath(): string {
      const raw = props.path ?? props.location
      if (typeof raw === 'string') return normalizePath(raw)
      if (raw && typeof raw === 'object') return normalizePath(raw.pathname ?? raw.path ?? raw.fullPath ?? '/')
      if (typeof window !== 'undefined' && window.location?.pathname) return normalizePath(window.location.pathname)
      return '/'
    }

    const routePath = ref(currentPath())

    const staticMenuData = computed<MenuDataItem[]>(() =>
      resolveMenuPaths(props.menuData?.length ? props.menuData : asList(props.menu?.data)),
    )

    const menuParams = computed<Record<string, any>>(() => props.menu?.params ?? {})
    const menuRequestState = useProRequest<MenuDataItem>(
      (params) => {
        const request = props.menu?.request
        if (!request) return Promise.resolve([])
        return Promise.resolve(request(params as Record<string, any>, staticMenuData.value)).then((data) => data ?? [])
      },
      { manual: true, noCache: true },
    )

    function loadMenu(): Promise<void> {
      if (!props.menu?.request) return Promise.resolve()
      return menuRequestState.run({ ...menuParams.value }).then(() => undefined)
    }

    watch([() => props.menu?.request, menuParams], () => {
      void loadMenu()
    }, { immediate: true, deep: true })

    const resolvedMenuData = computed<MenuDataItem[]>(() => {
      const requested = props.menu?.request ? menuRequestState.data.value : undefined
      // Async trees may still carry relative child paths, so they are resolved the same way.
      return resolveMenuPaths(requested && requested.length ? requested : staticMenuData.value)
    })

    const menuLoading = computed(() => props.menu?.loading === true || (!!props.menu?.request && menuRequestState.loading.value))

    const renderMenuData = computed(() =>
      filterMenuForRender(resolvedMenuData.value, {
        flatMenu: props.menu?.flatMenu,
        ignoreFlatMenu: props.menu?.ignoreFlatMenu,
      }),
    )

    /* --------------------------------------------------------------------------------------------
     * selection / breadcrumbs
     * ------------------------------------------------------------------------------------------ */
    const matchMenus = computed(() => getMatchMenus(resolvedMenuData.value, routePath.value))
    const derivedMatchKeys = computed(() => matchMenus.value.map(getMenuKey).filter(Boolean))
    const activeKeys = computed(() => props.matchMenuKeys ?? derivedMatchKeys.value)
    const selectedKey = computed(() => props.selectedKeys?.[0] ?? activeKeys.value[activeKeys.value.length - 1] ?? '')

    const menuLocaleEnabled = computed(() => props.menu?.locale !== false)
    const localeOptions = computed(() => ({ locale: menuLocaleEnabled.value, messages: context.value.locale }))

    const breadcrumb = computed(() => getBreadcrumb(matchMenus.value, localeOptions.value))
    const pageTitle = computed(() => {
      const leaf = matchMenus.value[matchMenus.value.length - 1]
      return leaf ? getMenuName(leaf, localeOptions.value) : ''
    })

    const topMenuData = computed(() => (mode.value === 'mix' ? getRootMenu(renderMenuData.value) : renderMenuData.value))

    const siderMenuData = computed<MenuDataItem[]>(() => {
      if (mode.value !== 'mix' || !splitMenus.value) return renderMenuData.value
      const rootKey = activeKeys.value[0]
      const root = rootKey ? renderMenuData.value.find((item) => getMenuKey(item) === rootKey) : undefined
      return root ? getMenuChildren(root) : []
    })

    const openKeys = ref<string[]>(
      props.menu?.defaultOpenAll
        ? collectParentKeys(renderMenuData.value)
        : getOpenKeys(resolvedMenuData.value, selectedKey.value),
    )

    const inlineMenu = ref<{ open: (index: string) => void } | null>(null)

    // Route changes have to reveal the new selection; `ElMenu` only reads `default-openeds` once,
    // so the diff is pushed through its imperative `open()`.
    watch([selectedKey, renderMenuData], () => {
      const next = props.menu?.defaultOpenAll
        ? collectParentKeys(renderMenuData.value)
        : getOpenKeys(resolvedMenuData.value, selectedKey.value)
      const added = next.filter((key) => !openKeys.value.includes(key))
      openKeys.value = props.menu?.defaultOpenAll ? next : Array.from(new Set([...openKeys.value, ...next]))
      if (!added.length) return
      void nextTick(() => {
        for (const key of added) {
          try {
            inlineMenu.value?.open?.(key)
          } catch {
            /* not mounted: top layout, or a closed mobile drawer */
          }
        }
      })
    })

    /* --------------------------------------------------------------------------------------------
     * events
     * ------------------------------------------------------------------------------------------ */
    function handleMenuClick(item: MenuDataItem) {
      emit('menu-click', item)
      if (isMobile.value) drawerVisible.value = false
    }

    function onMenuSelect(index: string) {
      const item = findMenuItem(resolvedMenuData.value, index)
      if (item) handleMenuClick(item)
    }

    function onMenuOpen(_index: string, opened: string[]) {
      openKeys.value = opened
      props.menu?.onOpenChange?.(opened)
    }

    function notifyLayoutChange() {
      const payload = { layout: mode.value, collapsed: collapsed.value, isMobile: isMobile.value }
      context.value.onLayoutChange?.(payload)
      emit('layout-change', payload)
    }

    watch([mode, collapsed, isMobile], () => notifyLayoutChange())

    function onSettingsChange(next: ProLayoutSettings) {
      settings.value = { ...settings.value, ...next }
      if (props.persistSettings) storage.set('layout-setting', next)
      emit('settings-change', next)
      applySettings(next)
    }

    const drawerConfig = computed(() => (props.settingsDrawer && typeof props.settingsDrawer === 'object' ? props.settingsDrawer : {}))

    function syncLocation() {
      routePath.value = currentPath()
    }

    function handleResize() {
      if (typeof window === 'undefined') return
      const next = window.innerWidth
      if (next === viewportWidth.value) return
      viewportWidth.value = next
      if (next >= props.mobileBreakpoint) drawerVisible.value = false
    }

    onMounted(() => {
      viewportWidth.value = typeof window === 'undefined' ? 0 : window.innerWidth
      syncLocation()
      applySettings(settings.value)
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', handleResize)
        // History navigation without vue-router: `popstate` / hash changes re-derive the trail.
        window.addEventListener('popstate', syncLocation)
        window.addEventListener('hashchange', syncLocation)
      }
      notifyLayoutChange()
    })

    onBeforeUnmount(() => {
      if (typeof window === 'undefined') return
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('popstate', syncLocation)
      window.removeEventListener('hashchange', syncLocation)
    })

    watch([() => props.path, () => props.location], () => syncLocation())

    /* --------------------------------------------------------------------------------------------
     * channel consumed by `PageContainer`
     * ------------------------------------------------------------------------------------------ */
    provide(
      PRO_LAYOUT_KEY,
      computed<ProLayoutChannel>(() => ({
        breadcrumb: breadcrumb.value,
        pageTitle: pageTitle.value,
        matchMenus: matchMenus.value,
        settings: settings.value,
        layout: mode.value,
        collapsed: collapsed.value,
        isMobile: isMobile.value,
        onMenuClick: handleMenuClick,
      })),
    )

    const renderProps = computed<ProLayoutRenderProps>(() => ({
      title: props.title ?? settings.value.title,
      logo: props.logo,
      layout: mode.value,
      collapsed: collapsed.value,
      isMobile: isMobile.value,
      settings: settings.value,
      menuData: resolvedMenuData.value,
      matchMenus: matchMenus.value,
      matchMenuKeys: activeKeys.value,
      pageTitle: pageTitle.value,
      location: routePath.value,
      breadcrumb: breadcrumb.value,
    }))

    expose({
      matchMenuKeys: activeKeys,
      matchMenus,
      menuData: resolvedMenuData,
      pageTitle,
      breadcrumb,
      collapsed,
      isMobile,
      settings,
      setCollapsed,
      reloadMenu: loadMenu,
    })

    /* --------------------------------------------------------------------------------------------
     * render
     * ------------------------------------------------------------------------------------------ */
    function logoNode(): VNodeChild {
      const fromSlot = slots.logo?.()
      if (fromSlot?.length) return h('span', { class: 'pro-layout__logo-media' }, fromSlot)
      const logo = props.logo ?? settings.value.logo
      if (!logo) return null
      if (typeof logo === 'string') return h('img', { class: 'pro-layout__logo-media', src: logo, alt: '' })
      return h('span', { class: 'pro-layout__logo-media' }, [renderIcon(logo)])
    }

    function titleNode(): VNodeChild {
      const fromSlot = slots.title?.()
      if (fromSlot?.length) return h('span', { class: 'pro-layout__title' }, fromSlot)
      const text = props.title ?? settings.value.title
      if (!text) return null
      return h('span', { class: 'pro-layout__title' }, text)
    }

    /** `menuHeaderRender` / `headerTitleRender` keep ProComponents' `(logo, title, props)` shape. */
    function renderSiderHeader(): VNodeChild {
      const defaultDom = h(Fragment, null, [logoNode(), titleNode()])
      const render = props.menuHeaderRender ?? props.headerTitleRender
      if (render === false) return null
      if (typeof render === 'function') {
        const custom = render(logoNode(), titleNode(), renderProps.value)
        return custom === false ? null : (custom ?? defaultDom)
      }
      const fromSlot = slots.menuHeaderRender?.({ logo: logoNode(), title: titleNode(), ...renderProps.value })
      return fromSlot?.length ? fromSlot : defaultDom
    }

    function renderMenuNode(target: 'sider' | 'header'): VNodeChild {
      const items = target === 'header' ? topMenuData.value : siderMenuData.value
      const horizontal = target === 'header'
      return h(
        ElMenu,
        {
          class: classNames('pro-layout__menu', horizontal ? 'pro-layout__menu--horizontal' : 'pro-layout__menu--inline', {
            'is-collapse': !horizontal && collapsed.value && !isMobile.value,
          }),
          // Element Plus spells the sider flavour `vertical`; `inline` is antd's vocabulary and is
          // only kept in the class name.
          mode: horizontal ? 'horizontal' : 'vertical',
          'default-active': selectedKey.value,
          'default-openeds': openKeys.value,
          collapse: !horizontal && collapsed.value && !isMobile.value,
          'unique-opened': props.menu?.autoCollapse === true,
          ellipsis: false,
          ref: horizontal ? undefined : inlineMenu,
          onSelect: onMenuSelect,
          onOpen: onMenuOpen,
          onClose: onMenuOpen,
          ...props.menuProps,
        },
        {
          default: () =>
            h(ProMenuList, {
              items,
              // A horizontal strip cannot collapse, so a nested parent is always a popup submenu.
              type: props.menu?.type ?? 'sub',
              locale: menuLocaleEnabled.value,
              messages: context.value.locale,
            }),
        },
      )
    }

    function renderMenuExtra(): VNodeChild {
      const defaultDom = slots.menuExtra?.(renderProps.value)
      const custom = props.menuExtraRender ? props.menuExtraRender(renderProps.value, defaultDom) : defaultDom
      if (!custom) return null
      return h('div', { class: 'pro-layout__menu-extra' }, [custom])
    }

    function renderSiderInner(): VNodeChild {
      return h(Fragment, null, [
        h('div', { class: 'pro-layout__logo' }, [renderSiderHeader()]),
        h(ElScrollbar, { class: 'pro-layout__sider-scroll' }, {
          default: () => [renderMenuNode('sider'), renderMenuExtra()],
        }),
      ])
    }

    function renderSider(): VNodeChild {
      const defaultDom = h(
        'aside',
        {
          class: classNames('pro-layout__sider', { 'is-fixed': fixSiderbar.value, 'is-collapsed': collapsed.value }),
          style: { width: collapsed.value ? '64px' : `${props.siderWidth}px` },
        },
        [renderSiderInner()],
      )
      const custom = props.menuRender ? props.menuRender(renderProps.value, defaultDom) : undefined
      if (custom === false) return null
      return custom ?? defaultDom
    }

    function renderCollapsedButton(): VNodeChild {
      const mobile = isMobile.value
      const defaultDom = h(
        ElButton,
        {
          class: 'pro-layout__collapsed-button',
          text: true,
          title: mobile ? t.value('layout.expandMenu') : t.value(collapsed.value ? 'layout.expandMenu' : 'layout.collapse'),
          onClick: () => (mobile ? (drawerVisible.value = true) : setCollapsed(!collapsed.value, 'menu')),
        },
        { default: () => h(ElIcon, null, { default: () => h(mobile ? MenuIcon : collapsed.value ? Expand : Fold) }) },
      )
      const render = props.collapsedButtonRender
      if (render === false) return null
      if (typeof render === 'function') {
        const custom = render(renderProps.value, defaultDom)
        return custom === false ? null : (custom ?? defaultDom)
      }
      return defaultDom
    }

    function renderActions(): VNodeChild {
      const fromSlot = slots.actions?.(renderProps.value)
      const custom = props.actionsRender ? props.actionsRender(renderProps.value, fromSlot) : fromSlot
      if (!custom) return null
      return h('div', { class: 'pro-layout__actions' }, [custom])
    }

    function renderRightContent(): VNodeChild {
      const fromSlot = slots.rightContent?.(renderProps.value)
      const custom = props.rightRender ? props.rightRender(renderProps.value, fromSlot) : fromSlot
      if (!custom) return null
      return h('div', { class: 'pro-layout__right-content' }, [custom])
    }

    function renderHeaderContent(): VNodeChild {
      const fromSlot = slots.headerContentRender?.(renderProps.value)
      const custom = props.headerContentRender ? props.headerContentRender(renderProps.value, fromSlot) : fromSlot
      if (!custom) return null
      return h('div', { class: 'pro-layout__header-content' }, [custom])
    }

    function renderHeader(): VNodeChild {
      const siderVisible = mode.value === 'side' && !isMobile.value
      const left: VNodeChild[] = []
      if (mode.value === 'side' || isMobile.value) left.push(renderCollapsedButton())
      if (!siderVisible) {
        left.push(
          h(
            'div',
            {
              class: 'pro-layout__logo pro-layout__logo--header',
              onClick: () => emit('menu-title-click', matchMenus.value[0], renderProps.value),
            },
            [renderSiderHeader()],
          ),
        )
      }
      if (mode.value !== 'side') left.push(h('div', { class: 'pro-layout__nav' }, [renderMenuNode('header')]))

      const defaultDom = h(
        'header',
        { class: classNames('pro-layout__header', { 'is-fixed': fixedHeader.value }) },
        [
          h('div', { class: 'pro-layout__header-row' }, [
            h('div', { class: 'pro-layout__header-left' }, left),
            h('div', { class: 'pro-layout__header-right' }, [renderActions(), renderRightContent()]),
          ]),
          renderHeaderContent(),
        ],
      )
      const custom = props.headerRender ? props.headerRender(renderProps.value, defaultDom) : undefined
      if (custom === false) return null
      return custom ?? defaultDom
    }

    function renderFooter(): VNodeChild {
      if (props.footerRender === false) return null
      const fromSlot = slots.footerRender?.(renderProps.value)
      const custom = props.footerRender ? props.footerRender(renderProps.value, fromSlot) : fromSlot
      if (!custom) return null
      return h('footer', { class: 'pro-layout__footer' }, [custom])
    }

    function renderBreadcrumb(): VNodeChild {
      const fromSlot = slots.breadcrumbRender?.(renderProps.value, breadcrumb.value)
      const custom = props.breadcrumbRender ? props.breadcrumbRender(renderProps.value, breadcrumb.value) : fromSlot
      if (!custom) return null
      return h('div', { class: 'pro-layout__breadcrumb' }, [custom])
    }

    function renderMobileDrawer(): VNodeChild {
      return h(
        ElDrawer,
        {
          modelValue: drawerVisible.value,
          direction: 'ltr',
          size: `${props.siderWidth}px`,
          withHeader: false,
          modal: true,
          class: 'pro-layout__drawer',
          'append-to-body': false,
          'onUpdate:modelValue': (value: boolean) => (drawerVisible.value = value),
        },
        {
          default: () => [
            h('div', { class: 'pro-layout__sider pro-layout__sider--drawer' }, [
              h(
                'button',
                { type: 'button', class: 'pro-layout__drawer-close', onClick: () => (drawerVisible.value = false) },
                [h(ElIcon, null, { default: () => h(Close) })],
              ),
              renderSiderInner(),
            ]),
          ],
        },
      )
    }

    function renderContent(): VNodeChild {
      const width = props.fluid ? 'Fluid' : (settings.value.contentWidth ?? 'Fluid')
      const maxWidth = width === 'Wide' ? '1200px' : typeof width === 'number' ? `${width}px` : undefined
      const body = h(
        'main',
        {
          class: classNames('pro-layout__content', { 'is-fixed-header': fixedHeader.value }),
          style: { maxWidth, margin: maxWidth ? '0 auto' : undefined, width: '100%' },
        },
        [renderBreadcrumb(), slots.default?.(renderProps.value)],
      )
      if (props.waterMarkProps) {
        return h(WaterMark, { ...(typeof props.waterMarkProps === 'object' ? props.waterMarkProps : {}) }, {
          default: () => body,
        })
      }
      return body
    }

    return () =>
      h(
        'div',
        {
          class: classNames('pro-layout', `pro-layout--${mode.value}`, {
            'pro-layout--mobile': isMobile.value,
            'pro-layout--collapsed': collapsed.value,
            'pro-layout--bg': bgLayout.value,
            'pro-layout--menu-loading': menuLoading.value,
          }),
          style: { '--pro-layout-sider-width': `${props.siderWidth}px` } as Record<string, string>,
        },
        [
          h('div', { class: 'pro-layout__body' }, [
            mode.value !== 'top' && !isMobile.value ? renderSider() : null,
            isMobile.value ? renderMobileDrawer() : null,
            h('div', { class: 'pro-layout__main' }, [renderHeader(), renderContent(), renderFooter()]),
          ]),
          props.settingsDrawer === false
            ? null
            : h(SettingDrawer, {
                settings: settings.value,
                fixed: drawerConfig.value.fixed ?? true,
                width: drawerConfig.value.width,
                open: drawerConfig.value.open,
                title: drawerConfig.value.title,
                persist: props.persistSettings,
                'onUpdate:settings': onSettingsChange,
              }),
        ],
      )
  },
})

export type ProLayoutInstance = InstanceType<typeof ProLayout>
