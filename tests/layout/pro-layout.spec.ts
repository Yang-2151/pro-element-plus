import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { ProLayout } from '@src/layout/ProLayout'
import { ProProvider } from '@src/core/ProProvider'
import { resetSettingsEffects } from '@src/layout/utils/theme'
import type { MenuDataItem } from '@src/layout/types'

const menuData: MenuDataItem[] = [
  { path: '/welcome', name: 'welcome', icon: 'HomeFilled' },
  {
    path: '/list',
    name: 'list',
    children: [
      { path: 'articles', name: 'articles' },
      { path: 'owners', name: 'owners', disabled: true },
      { path: 'secret', name: 'secret', hideInMenu: true },
    ],
  },
  { path: '/account', name: 'account', children: [{ path: 'settings', name: 'settings' }] },
]

const BASE = { title: 'ProElement', menuData, path: '/welcome', settingsDrawer: false as const, persistSettings: false }

function setViewport(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width })
  window.dispatchEvent(new Event('resize'))
}

function mountLayout(props: Record<string, any> = {}, slots: Record<string, any> = {}) {
  return mount(ProLayout, { props: { ...BASE, ...props }, slots })
}

/** Mounted under a `ProProvider`, which is where `onLayoutChange` and the locale come from. */
function mountWithProvider(props: Record<string, any>, providerConfig: Record<string, any>) {
  return mount({
    render() {
      return h(
        ProProvider,
        { value: providerConfig },
        { default: () => h(ProLayout, { ...BASE, ...props }) },
      )
    },
  })
}

const layout = (wrapper: ReturnType<typeof mount>) => wrapper.findComponent({ name: 'ProLayout' })

beforeEach(() => {
  localStorage.clear()
  resetSettingsEffects()
  setViewport(1440)
})

describe('ProLayout', () => {
  it('renders the shell: sider, logo, title and menu', () => {
    const wrapper = mountLayout()
    expect(wrapper.find('.pro-layout').classes()).toContain('pro-layout--side')
    expect(wrapper.find('.pro-layout__sider').exists()).toBe(true)
    expect(wrapper.find('.pro-layout__title').text()).toBe('ProElement')
    expect(wrapper.findAll('.el-menu-item').map((item) => item.text())).toContain('welcome')
    expect(wrapper.findAll('.el-sub-menu').length).toBe(2)
    expect(wrapper.find('[data-menu-key="/welcome"] .pro-layout__menu-icon svg').exists()).toBe(true)
  })

  it('hides `hideInMenu` nodes but keeps them in the data', () => {
    const wrapper = mountLayout()
    expect(wrapper.find('[data-menu-key="/list/secret"]').exists()).toBe(false)
    const data = (layout(wrapper).vm as any).menuData as MenuDataItem[]
    expect(data.find((item) => item.path === '/list')?.children?.length).toBe(3)
  })

  it('derives matchMenuKeys from the longest prefix of the current path', () => {
    const wrapper = mountLayout({ path: '/list/articles' })
    const vm = layout(wrapper).vm as any
    expect(vm.matchMenuKeys).toEqual(['/list', '/list/articles'])
    expect(vm.pageTitle).toBe('articles')
    expect(vm.breadcrumb.map((item: MenuDataItem) => item.title)).toEqual(['list', 'articles'])
    expect(wrapper.find('.el-menu-item.is-active').text()).toBe('articles')
  })

  it('re-derives the trail when the path prop changes', async () => {
    const wrapper = mountLayout()
    await wrapper.setProps({ path: '/account/settings' })
    const vm = layout(wrapper).vm as any
    expect(vm.matchMenuKeys).toEqual(['/account', '/account/settings'])
    expect(wrapper.find('.el-menu-item.is-active').text()).toBe('settings')
  })

  it('accepts a router-like `location` object', () => {
    const wrapper = mountLayout({ path: undefined, location: { pathname: '/list/owners' } })
    expect((layout(wrapper).vm as any).matchMenuKeys).toEqual(['/list', '/list/owners'])
  })

  it('falls back to window.location.pathname', () => {
    const wrapper = mount({
      render: () => h(ProLayout, { ...BASE, path: undefined, menuData }),
    })
    // jsdom serves `/` — the point is that no router is required and nothing throws.
    expect(wrapper.find('.pro-layout').exists()).toBe(true)
  })

  it('translates menu names through the provider locale', () => {
    const wrapper = mountWithProvider(
      {},
      { locale: { menu: { welcome: '欢迎', list: '列表', articles: '文章' } } },
    )
    expect(wrapper.find('[data-menu-key="/welcome"]').text()).toBe('欢迎')
    expect(wrapper.find('[data-menu-key="/list/articles"]').text()).toBe('文章')
  })

  it('lets `menu.locale = false` opt out of translation', () => {
    const wrapper = mountWithProvider({ menu: { locale: false } }, { locale: { menu: { welcome: '欢迎' } } })
    expect(wrapper.find('[data-menu-key="/welcome"]').text()).toBe('welcome')
  })

  it('loads an async menu through `menu.request`', async () => {
    const request = vi.fn(async (_params: Record<string, any> = {}, _defaults: MenuDataItem[] = []) => [{ path: '/remote', name: 'remote-page' }])
    const wrapper = mountLayout({ menu: { request, params: { tenant: 'a' } } })
    expect(wrapper.find('[data-menu-key="/welcome"]').exists()).toBe(true)
    await flushPromises()
    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.calls[0][0]).toMatchObject({ tenant: 'a' })
    expect(wrapper.find('[data-menu-key="/remote"]').exists()).toBe(true)
    expect(wrapper.find('[data-menu-key="/welcome"]').exists()).toBe(false)
  })

  it('receives the static tree as the request default payload and may extend it', async () => {
    const request = vi.fn(async (_params: unknown, defaults: MenuDataItem[]) => [
      ...defaults,
      { path: '/extra', name: 'extra' },
    ])
    const wrapper = mountLayout({ menu: { request } })
    await flushPromises()
    expect(request.mock.calls[0][1]).toHaveLength(3)
    expect(wrapper.find('[data-menu-key="/welcome"]').exists()).toBe(true)
    expect(wrapper.find('[data-menu-key="/extra"]').exists()).toBe(true)
  })

  it('re-fires the request when `menu.params` change', async () => {
    const request = vi.fn(async (_params: Record<string, any> = {}, _defaults: MenuDataItem[] = []) => [{ path: '/x', name: 'x' }])
    const wrapper = mountLayout({ menu: { request, params: { tenant: 'a' } } })
    await flushPromises()
    await wrapper.setProps({ menu: { request, params: { tenant: 'b' } } })
    await flushPromises()
    expect(request).toHaveBeenCalledTimes(2)
    expect(request.mock.calls[1][0]).toMatchObject({ tenant: 'b' })
  })

  it('collapses through v-model and emits `collapse`', async () => {
    const onCollapse = vi.fn()
    const wrapper = mountLayout({ onCollapse })
    await wrapper.find('.pro-layout__collapsed-button').trigger('click')
    expect(wrapper.emitted('update:collapsed')?.[0]).toEqual([true])
    expect(wrapper.emitted('collapse')?.[0]).toEqual([true, 'menu'])
    expect(onCollapse).toHaveBeenCalledWith(true, 'menu')
    expect(wrapper.find('.pro-layout').classes()).toContain('pro-layout--collapsed')
  })

  it('honours a controlled `collapsed` prop and a custom button', async () => {
    const wrapper = mountLayout({ collapsed: true })
    expect((layout(wrapper).vm as any).collapsed).toBe(true)
    await wrapper.find('.pro-layout__collapsed-button').trigger('click')
    expect((layout(wrapper).vm as any).collapsed).toBe(true)

    const hidden = mountLayout({ collapsedButtonRender: false })
    expect(hidden.find('.pro-layout__collapsed-button').exists()).toBe(false)
  })

  it('emits `menu-click` with the node instead of navigating', async () => {
    const wrapper = mountLayout()
    await wrapper.find('[data-menu-key="/list/articles"]').trigger('click')
    const payload = wrapper.emitted('menu-click')?.[0]?.[0] as MenuDataItem
    expect(payload).toMatchObject({ path: '/list/articles', name: 'articles' })
  })

  it('drops the sider and reports the layout for narrow viewports', async () => {
    const onLayoutChange = vi.fn()
    const wrapper = mountWithProvider({}, { onLayoutChange })
    expect(onLayoutChange).toHaveBeenLastCalledWith({ layout: 'side', collapsed: false, isMobile: false })
    expect(wrapper.find('.pro-layout__drawer').exists()).toBe(false)

    setViewport(600)
    await flushPromises()
    expect(onLayoutChange).toHaveBeenLastCalledWith({ layout: 'side', collapsed: false, isMobile: true })
    expect(wrapper.find('.pro-layout').classes()).toContain('pro-layout--mobile')
    expect(wrapper.find('.pro-layout__sider').exists()).toBe(false)

    await wrapper.find('.pro-layout__collapsed-button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.pro-layout__drawer').exists()).toBe(true)
    expect(wrapper.find('.pro-layout__drawer [data-menu-key="/welcome"]').exists()).toBe(true)
  })

  it('keeps a desktop layout when `disableMobile` is set', async () => {
    const onLayoutChange = vi.fn()
    const wrapper = mountWithProvider({ disableMobile: true }, { onLayoutChange })
    setViewport(500)
    await flushPromises()
    expect(onLayoutChange).toHaveBeenLastCalledWith({ layout: 'side', collapsed: false, isMobile: false })
    expect(wrapper.find('.pro-layout__sider').exists()).toBe(true)
  })

  it('renders the header menu without a sider in `top` mode', () => {
    const wrapper = mountLayout({ layout: 'top' })
    expect(wrapper.find('.pro-layout').classes()).toContain('pro-layout--top')
    expect(wrapper.find('.pro-layout__sider').exists()).toBe(false)
    expect(wrapper.find('.pro-layout__menu--horizontal').exists()).toBe(true)
    expect(wrapper.find('.pro-layout__logo--header').exists()).toBe(true)
  })

  it('treats `split` as mix with the sider narrowed to the active section', () => {
    const wrapper = mountLayout({ layout: 'split', path: '/list/articles' })
    expect(wrapper.find('.pro-layout').classes()).toContain('pro-layout--mix')
    const siderKeys = wrapper.findAll('.pro-layout__sider .el-menu-item').map((item) => item.attributes('data-menu-key'))
    expect(siderKeys).toEqual(['/list/articles', '/list/owners'])
    expect(wrapper.findAll('.pro-layout__nav .el-menu-item').length).toBe(3)
  })

  it('hands the content, footer, actions and right slots to the host', () => {
    const wrapper = mountLayout(
      {},
      {
        default: () => h('div', { class: 'page-body' }, 'content'),
        footerRender: () => h('span', { class: 'page-footer' }, 'footer'),
        actions: () => h('button', { class: 'page-action' }, 'action'),
        rightContent: () => h('span', { class: 'page-right' }, 'right'),
      },
    )
    expect(wrapper.find('.pro-layout__content .page-body').text()).toBe('content')
    expect(wrapper.find('.pro-layout__footer .page-footer').text()).toBe('footer')
    expect(wrapper.find('.pro-layout__actions .page-action').exists()).toBe(true)
    expect(wrapper.find('.pro-layout__right-content .page-right').text()).toBe('right')
  })

  it('lets headerRender replace the whole header', () => {
    const wrapper = mountLayout({ headerRender: () => h('div', { class: 'custom-header' }) })
    expect(wrapper.find('.custom-header').exists()).toBe(true)
    expect(wrapper.find('.pro-layout__header').exists()).toBe(false)
  })

  it('applies the content width and the fixed modifiers', () => {
    const narrow = mountLayout({ contentWidth: 1000, fixedHeader: true, fixSiderbar: true })
    expect(narrow.find('.pro-layout__content').attributes('style')).toContain('max-width: 1000px')
    expect(narrow.find('.pro-layout__header').classes()).toContain('is-fixed')
    expect(narrow.find('.pro-layout__sider').classes()).toContain('is-fixed')

    const fluid = mountLayout({ contentWidth: 1000, fluid: true })
    expect(fluid.find('.pro-layout__content').attributes('style') ?? '').not.toContain('max-width: 1000px')
  })

  it('renders the settings drawer unless it is switched off', () => {
    const withDrawer = mountLayout({ settingsDrawer: {} })
    expect(withDrawer.find('.pro-setting-drawer__handle').exists()).toBe(true)
    expect(withDrawer.find('.pro-setting-drawer').classes()).toContain('is-fixed')

    const without = mountLayout({ settingsDrawer: false })
    expect(without.find('.pro-setting-drawer').exists()).toBe(false)

    const loose = mountLayout({ settingsDrawer: { fixed: false } })
    expect(loose.find('.pro-setting-drawer').classes()).not.toContain('is-fixed')
  })
})
