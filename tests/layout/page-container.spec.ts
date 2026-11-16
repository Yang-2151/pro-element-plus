import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ElButton } from 'element-plus'
import { PageContainer } from '@src/layout/PageContainer'
import { ProLayout } from '@src/layout/ProLayout'
import type { MenuDataItem } from '@src/layout/types'

const menuData: MenuDataItem[] = [
  { path: '/dashboard', name: 'dashboard' },
  {
    path: '/list',
    name: 'list',
    children: [{ path: 'articles', name: 'articles', children: [{ path: 'edit', name: 'editArticle' }] }],
  },
]

/** ElBreadcrumb appends its separator inside the item, so the text needs trimming. */
function trail(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('.pro-page-container__breadcrumb-item')
    .map((item) => item.text().replace(/\s*\/$/, ''))
}

function mountContainer(props: Record<string, any> = {}, slots: Record<string, any> = {}) {
  return mount(PageContainer, { props, slots })
}

describe('PageContainer', () => {
  it('renders title, subtitle and a tooltip icon', () => {
    const wrapper = mountContainer({ title: '用户列表', subTitle: '共 128 人', tooltip: '这里是说明' })
    expect(wrapper.find('.pro-page-container__title').text()).toBe('用户列表')
    expect(wrapper.find('.pro-page-container__sub-title').text()).toBe('共 128 人')
    expect(wrapper.find('.pro-page-container__tooltip').exists()).toBe(true)
    expect(wrapper.find('.pro-page-container').classes()).not.toContain('is-ghost')
  })

  it('is transparent with `ghost` and stacks the footer', () => {
    const wrapper = mountContainer({ title: 'A', ghost: true, footer: h('span', { class: 'foot' }, 'footer') })
    expect(wrapper.find('.pro-page-container').classes()).toContain('is-ghost')
    expect(wrapper.find('.pro-page-container__footer .foot').text()).toBe('footer')
  })

  it('renders `extra` from props and from the slot', () => {
    const fromProps = mountContainer({
      title: 'A',
      extra: [h(ElButton, null, { default: () => '新建' }), () => h('span', { class: 'lazy-extra' }, 'lazy')],
    })
    expect(fromProps.findAll('.pro-page-container__extra button').length).toBe(1)
    expect(fromProps.find('.pro-page-container__extra .lazy-extra').text()).toBe('lazy')

    const fromSlot = mountContainer({ title: 'A' }, { extra: () => h('i', { class: 'slot-extra' }) })
    expect(fromSlot.find('.slot-extra').exists()).toBe(true)
  })

  it('renders the content area from prop or slot and keeps children below', () => {
    const wrapper = mountContainer(
      { content: '描述文字' },
      { default: () => h('div', { class: 'page-body' }, 'body') },
    )
    expect(wrapper.find('.pro-page-container__content').text()).toBe('描述文字')
    expect(wrapper.find('.pro-page-container__children .page-body').text()).toBe('body')
  })

  it('drives tabs from `tabList` and emits the change', async () => {
    const onTabChange = vi.fn()
    const wrapper = mountContainer({
      title: 'A',
      tabList: [
        { key: 'basic', tab: '基础' },
        { key: 'advanced', tab: '高级' },
      ],
      tabActiveKey: 'basic',
      onTabChange,
    })
    const tabs = wrapper.findAll('.el-tabs__item')
    expect(tabs.map((tab) => tab.text())).toEqual(['基础', '高级'])
    expect(tabs[0].classes()).toContain('is-active')

    await tabs[1].trigger('click')
    expect(wrapper.emitted('tab-change')?.[0]).toEqual(['advanced'])
    expect(wrapper.emitted('update:tabActiveKey')?.[0]).toEqual(['advanced'])
    expect(onTabChange).toHaveBeenCalledWith('advanced')
  })

  it('supports the newer `tabs` object and its extra content', async () => {
    const onChange = vi.fn()
    const wrapper = mountContainer({
      title: 'A',
      tabs: {
        items: [
          { key: 'a', label: '第一个' },
          { key: 'b', label: '第二个' },
        ],
        activeKey: 'b',
        onChange,
      },
    }, { tabBarExtraContent: () => h('span', { class: 'tab-extra' }, 'extra') })
    expect(wrapper.findAll('.el-tabs__item')[1].classes()).toContain('is-active')
    expect(wrapper.find('.pro-page-container__tab-extra .tab-extra').text()).toBe('extra')

    await wrapper.findAll('.el-tabs__item')[0].trigger('click')
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('draws the header from `header` and the back arrow', async () => {
    const onBack = vi.fn()
    const wrapper = mountContainer({
      header: { title: '详情页', subTitle: '副标题', extra: [h('b', { class: 'head-extra' }, 'x')], onBack },
    })
    expect(wrapper.find('.pro-page-container__title').text()).toBe('详情页')
    expect(wrapper.find('.head-extra').exists()).toBe(true)
    await wrapper.find('.pro-page-container__back').trigger('click')
    expect(onBack).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('back')).toHaveLength(1)

    const hostBack = vi.fn()
    const host = mountContainer({ title: 'A', onBack: hostBack })
    await host.find('.pro-page-container__back').trigger('click')
    expect(hostBack).toHaveBeenCalledTimes(1)
    expect(host.emitted('back')).toHaveLength(1)
  })

  it('lets the header slot replace the whole block', () => {
    const wrapper = mountContainer({ title: 'A' }, { header: () => h('div', { class: 'my-header' }) })
    expect(wrapper.find('.my-header').exists()).toBe(true)
    expect(wrapper.find('.pro-page-container__title').exists()).toBe(false)
  })

  it('accepts an explicit breadcrumb and can drop it entirely', () => {
    const custom = mountContainer({ title: 'A', breadcrumb: [{ title: '首页', path: '/' }, { title: '详情' }] })
    expect(trail(custom)).toEqual(['首页', '详情'])

    const hidden = mountContainer({ title: 'A', breadcrumb: false })
    expect(hidden.find('.pro-page-container__breadcrumb').exists()).toBe(false)
  })

  it('inherits the trail and the page title from ProLayout', async () => {
    const wrapper = mount(
      h(
        ProLayout,
        { menuData, path: '/list/articles/edit', settingsDrawer: false, persistSettings: false },
        { default: () => h(PageContainer, { tabList: undefined }) },
      ),
    )
    await nextTick()
    expect(wrapper.find('.pro-page-container__title').text()).toBe('editArticle')
    expect(trail(wrapper)).toEqual(['list', 'articles', 'editArticle'])
  })

  it('navigates through the layout when a breadcrumb link is clicked', async () => {
    const onMenuClick = vi.fn()
    const wrapper = mount(
      h(
        ProLayout,
        { menuData, path: '/list/articles', settingsDrawer: false, persistSettings: false, onMenuClick },
        { default: () => h(PageContainer, { title: 'x' }) },
      ),
    )
    await nextTick()
    await wrapper.find('.pro-page-container__breadcrumb-link').trigger('click')
    expect(onMenuClick).toHaveBeenCalled()
    expect(onMenuClick.mock.calls[0][0]).toMatchObject({ path: '/list' })
  })

  it('swaps the body for a skeleton while loading', async () => {
    const wrapper = mountContainer({ title: 'A', loading: true }, { default: () => h('div', { class: 'page-body' }) })
    expect(wrapper.find('.pro-skeleton').exists()).toBe(true)
    expect(wrapper.find('.page-body').exists()).toBe(false)
    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.pro-skeleton').exists()).toBe(false)
    expect(wrapper.find('.page-body').exists()).toBe(true)
  })

  it('wraps the page in a watermark', () => {
    // jsdom's canvas stub logs a "not implemented" error; the component itself already guards.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const wrapper = mountContainer({ title: 'A', waterMarkProps: { content: '机密' } })
    expect(wrapper.find('.pro-watermark').exists()).toBe(true)
    expect(wrapper.find('.pro-watermark__layer').attributes('data-watermark')).toBe('机密')
    expect(wrapper.find('.pro-page-container__children').exists()).toBe(true)
  })

  it('marks the sticky header variant', () => {
    const wrapper = mountContainer({ title: 'A', fixedHeader: true, childrenContent: 'narrow' })
    expect(wrapper.find('.pro-page-container').classes()).toContain('is-fixed-header')
    expect(wrapper.find('.pro-page-container__children').classes()).toContain('is-narrow')
  })
})
