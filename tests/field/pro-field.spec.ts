import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { ProField } from '@src/field/ProField'

describe('ProField', () => {
  it('renders read-only text and falls back to the locale empty text', () => {
    const wrapper = mount(ProField, { props: { valueType: 'text', value: 'ProElement' } })
    expect(wrapper.text()).toBe('ProElement')

    const empty = mount(ProField, { props: { valueType: 'text', value: undefined } })
    expect(empty.text()).toBe('暂无数据')

    const custom = mount(ProField, { props: { valueType: 'text', value: '', emptyText: '暂无' } })
    expect(custom.text()).toBe('暂无')
  })

  it('formats by valueType', () => {
    const money = mount(ProField, { props: { valueType: 'money', value: 1234.5 } })
    expect(money.text()).toContain('1,234.50')

    const percent = mount(ProField, { props: { valueType: 'percent', value: 0.4213 } })
    expect(percent.text()).toContain('42.13')

    const date = mount(ProField, { props: { valueType: 'date', value: '2026-11-10' } })
    expect(date.text()).toBe('2026-11-10')
  })

  it('turns valueEnum into a status dot or a plain label', () => {
    const dot = mount(ProField, {
      props: { valueType: 'status', value: 'open', valueEnum: { open: { text: '进行中', status: 'Processing' } } },
    })
    expect(dot.text()).toContain('进行中')
    expect(dot.find('.pro-status-dot--pulse').exists()).toBe(true)

    const plain = mount(ProField, {
      props: { valueType: 'select', value: 'open', valueEnum: { open: { text: '进行中', status: 'Processing' } } },
    })
    expect(plain.text()).toBe('进行中')
    expect(plain.find('.pro-status-dot').exists()).toBe(false)
  })

  it('renders an Element Plus control in edit mode and reports the change once', async () => {
    const onChange = vi.fn()
    const value = ref('abc')
    const wrapper = mount(ProField, { props: { valueType: 'text', mode: 'edit', modelValue: value, onChange } })
    expect(wrapper.find('input').exists()).toBe(true)

    await wrapper.find('input').setValue('changed')
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('changed')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['changed'])
  })

  it('lets the default slot take over the edit control', async () => {
    const wrapper = mount(ProField, {
      props: { valueType: 'text', mode: 'edit', value: 'x' },
      slots: { default: ({ value, onChange }: any) => h('button', { class: 'my-control', onClick: () => onChange('from-slot') }, value) },
    })
    expect(wrapper.find('input').exists()).toBe(false)

    await wrapper.find('.my-control').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('change')?.[0]).toEqual(['from-slot'])
  })

  it('short-circuits read rendering through the render slot and prop', () => {
    const fromSlot = mount(ProField, {
      props: { valueType: 'text', value: 'x' },
      slots: { render: () => h('i', { class: 'slot-read' }, 'slot') },
    })
    expect(fromSlot.find('.slot-read').exists()).toBe(true)
    expect(fromSlot.text()).toBe('slot')

    const fromProp = mount(ProField, {
      props: { valueType: 'text', value: 'x', render: () => h('b', { class: 'prop-read' }, 'prop') },
    })
    expect(fromProp.find('.prop-read').text()).toBe('prop')
  })

  it('adds a copy trigger without touching the value text', async () => {
    const wrapper = mount(ProField, { props: { valueType: 'text', value: 'copy me', copyable: true } })
    expect(wrapper.find('.pro-copyable').exists()).toBe(true)
    expect(wrapper.find('.pro-copy-trigger').text()).toBe('复制')

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async () => {}) } })
    await wrapper.find('.pro-copy-trigger').trigger('click')
    await flushPromises()
    expect(navigator.clipboard?.writeText).toHaveBeenCalledWith('copy me')
  })
})
