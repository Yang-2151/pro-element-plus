import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { ProSkeleton, PageLoading } from '@src/layout/ProSkeleton'
import type { ProSkeletonType } from '@src/layout/types'

describe('ProSkeleton', () => {
  it('loads by default and mirrors the ProTable shape for `TABLE`', () => {
    const wrapper = mount(ProSkeleton)
    expect(wrapper.find('.pro-skeleton').classes()).toContain('pro-skeleton--table')
    expect(wrapper.find('.pro-skeleton__query').exists()).toBe(true)
    expect(wrapper.find('.pro-skeleton__toolbar').exists()).toBe(true)
    // 4 columns × 4 rows plus the header row
    expect(wrapper.findAll('.pro-skeleton__cell').length).toBe(20)
    expect(wrapper.findAll('.el-skeleton__item').length).toBeGreaterThan(20)
    expect(wrapper.find('.el-skeleton.is-animated').exists()).toBe(true)
  })

  it('respects rows, columns and size', () => {
    const wrapper = mount(ProSkeleton, { props: { rows: 2, columns: 3, size: 'small', active: false } })
    // one header row plus `rows` body rows, `columns` wide
    expect(wrapper.findAll('.pro-skeleton__cell').length).toBe(9)
    expect(wrapper.find('.pro-skeleton').classes()).toContain('pro-skeleton--small')
    expect(wrapper.find('.el-skeleton.is-animated').exists()).toBe(false)
    expect(wrapper.find('.pro-skeleton__grid').attributes('style')).toContain('repeat(3, minmax(0, 1fr))')
  })

  it.each([['LIST', '.pro-skeleton__list-item'], ['DESCRIBED', '.pro-skeleton__described-row'], ['CARD_LIST', '.pro-skeleton__card']] as Array<[ProSkeletonType, string]>)(
    'renders the %s variant',
    (type, selector) => {
      const wrapper = mount(ProSkeleton, { props: { type, rows: 3 } })
      expect(wrapper.find('.pro-skeleton').classes()).toContain(`pro-skeleton--${type.toLowerCase()}`)
      expect(wrapper.findAll(selector).length).toBe(3)
    },
  )

  it('falls back to a paragraph layout for DEFAULT', () => {
    const wrapper = mount(ProSkeleton, { props: { type: 'DEFAULT', rows: 2 } })
    expect(wrapper.findAll('.pro-skeleton__paragraph').length).toBe(2)
    expect(wrapper.find('.pro-skeleton__query').exists()).toBe(false)
  })

  it('swaps itself for the slot content once loading is done', async () => {
    const wrapper = mount(ProSkeleton, {
      props: { loading: true },
      slots: { default: () => h('div', { class: 'real-content' }) },
    })
    expect(wrapper.find('.real-content').exists()).toBe(false)
    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.pro-skeleton').exists()).toBe(false)
    expect(wrapper.find('.real-content').text()).toBe('')
    expect(wrapper.find('.real-content').exists()).toBe(true)
  })
})

describe('PageLoading', () => {
  it('shows a spinner while loading and the content afterwards', async () => {
    const wrapper = mount(PageLoading, { props: { tip: '载入中' }, slots: { default: () => h('b', { class: 'done' }) } })
    expect(wrapper.find('.pro-page-loading').exists()).toBe(true)
    expect(wrapper.find('.pro-page-loading__tip').text()).toBe('载入中')
    expect(wrapper.find('.pro-page-loading__icon svg').exists()).toBe(true)
    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.pro-page-loading').exists()).toBe(false)
    expect(wrapper.find('.done').exists()).toBe(true)
  })
})
