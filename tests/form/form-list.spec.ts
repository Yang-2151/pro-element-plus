import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { ProForm } from '@src/form/ProForm'
import { ProFormList } from '@src/form/ProFormList'
import type { ProColumns } from '@src/core/types'

function mountList(columns: ProColumns) {
  const wrapper = mount(ProForm, { props: { columns } })
  return { wrapper, vm: wrapper.vm as any }
}

describe('ProFormList', () => {
  it('seeds one row, then writes new rows through `creatorRecord`', async () => {
    const { wrapper, vm } = mountList([
      {
        title: '明细',
        dataIndex: 'items',
        valueType: 'formList',
        creatorRecord: () => ({ sku: 'init', count: 2 }),
        columns: [{ title: 'SKU', dataIndex: 'sku', valueType: 'text' }],
      },
    ])
    await flushPromises()

    expect(vm.getFieldsValue().items).toEqual([{ sku: 'init', count: 2 }])
    const creator = wrapper.find('.pro-form-list__creator')
    expect(creator.text()).toContain('添加')

    await creator.trigger('click')
    await flushPromises()
    expect(vm.getFieldsValue().items).toHaveLength(2)
    expect(wrapper.findAll('.pro-form-list__item-index').map((node) => node.text())).toEqual(['1', '2'])
  })

  it('forwards the schema keys that drive the row chrome', async () => {
    const { wrapper } = mountList([
      {
        title: '明细',
        dataIndex: 'items',
        valueType: 'formList',
        max: 2,
        itemLabel: (_row) => '行',
        copyButtonProps: false,
        actionMove: false,
        creatorRecord: { sku: 'a' },
        columns: [{ title: 'SKU', dataIndex: 'sku', valueType: 'text', fieldProps: { placeholder: 'sku' } }],
      },
    ])
    await flushPromises()

    // `itemLabel` replaces the row number, `copyButtonProps` / `actionMove` drop those actions.
    expect(wrapper.find('.pro-form-list__item-index').text()).toBe('行')
    const labels = wrapper.find('.pro-form-list__item-footer').findAll('.pro-form-list__action-text').map((node) => node.text())
    expect(labels).toEqual(['删除'])

    // The column's own `fieldProps` still reach the generated control.
    expect(wrapper.find('.pro-form-list__item input').attributes('placeholder')).toBe('sku')

    // `max` disables the creator instead of hiding it.
    await wrapper.find('.pro-form-list__creator').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.pro-form-list__item')).toHaveLength(2)
    expect(wrapper.find('.pro-form-list__creator').attributes('disabled')).toBeDefined()
    await wrapper.find('.pro-form-list__creator').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.pro-form-list__item')).toHaveLength(2)
  })

  it('keeps the standalone component usable with the slot form', async () => {
    const wrapper = mount(ProForm, {
      props: { initialValues: { rows: [{ note: 'first' }] } },
      slots: {
        default: () => [
          h(ProFormList, { name: 'rows', label: '备注' }, {
            default: ({ index, operations }: { index: number; operations: { add: () => void } }) =>
              h('button', { class: 'row-add', onClick: () => operations.add() }, `row ${index}`),
          }),
        ],
      },
    })
    await flushPromises()

    expect(wrapper.find('.pro-form-list__title').text()).toBe('备注')
    await wrapper.find('.row-add').trigger('click')
    await flushPromises()
    expect((wrapper.vm as any).getFieldsValue().rows).toHaveLength(2)
  })
})
