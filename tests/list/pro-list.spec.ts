import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProListBase as ProList } from '@src/list/ProList'
import type { ProColumns } from '@src/core/types'

const columns: ProColumns = [
  { title: '名称', dataIndex: 'name', valueType: 'text' },
  { title: '状态', dataIndex: 'status', valueType: 'text' },
  { title: '负责人', dataIndex: 'owner', valueType: 'text' },
]

const dataSource = [
  { id: 1, name: '站内信', status: '运行中', owner: '国阳', avatar: 'https://cdn/a.png' },
  { id: 2, name: '风控中心', status: '已停用', owner: '李明', avatar: 'https://cdn/b.png' },
]

function mountList(props: Record<string, any> = {}, options: { slots?: Record<string, any> } = {}) {
  return mount(ProList, {
    props: { columns, dataSource, rowKey: 'id', ...props },
    slots: options.slots,
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ProList', () => {
  it('renders one item per row with the meta fields wired to columns', async () => {
    const wrapper = mountList({ itemTitle: 'name', description: 'status', avatar: 'avatar' })
    await flushPromises()

    const items = wrapper.findAll('.pro-list__item')
    expect(items).toHaveLength(2)
    expect(items[0].find('.pro-list__item-title').text()).toContain('站内信')
    expect(items[0].find('.pro-list__item-description').text()).toContain('运行中')
    expect(items[0].find('img').attributes('src')).toBe('https://cdn/a.png')
  })

  it('falls back to the first column as the heading and lists the rest as details', async () => {
    const wrapper = mountList()
    await flushPromises()

    expect(wrapper.findAll('.pro-list__item')[0].find('.pro-list__item-title').text()).toContain('站内信')
    // `status` + `owner` were not consumed by the meta props, so they land in the detail row.
    expect(wrapper.findAll('.pro-list__item')[0].findAll('.pro-list__item-field')).toHaveLength(2)
  })

  it('leaves the query up to the parent when `dataSource` is local and still pages it', async () => {
    const rows = Array.from({ length: 25 }, (_, index) => ({ id: index, name: `行 ${index}` }))
    const wrapper = mountList({ dataSource: rows, pagination: { pageSize: 10 } })
    await flushPromises()

    expect(wrapper.findAll('.pro-list__item')).toHaveLength(10)
    expect(wrapper.find('.pro-list__total').text()).toContain('25')

    wrapper.findAll('.el-pager li')[1].trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.pro-list__item')[0].text()).toContain('行 10')
  })

  it('drives rows through `request` and re-fires it with the paging payload', async () => {
    const request = vi.fn(async (params: Record<string, any>) => ({
      data: [{ id: 1, name: `page-${params.current}` }],
      total: 42,
      success: true,
    }))
    const wrapper = mountList({ dataSource: undefined, request })
    await flushPromises()

    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.calls[0][0]).toMatchObject({ current: 1, pageSize: 10 })
    expect(wrapper.find('.pro-list__item-title').text()).toContain('page-1')
    expect(wrapper.find('.pro-list__total').text()).toContain('42')
  })

  it('sends submitted search values to `request`', async () => {
    const request = vi.fn(async (_params: Record<string, any>) => ({ data: dataSource, success: true }))
    const searchable: ProColumns = columns.map((column) => (column.dataIndex === 'owner' ? column : { ...column, search: false }))
    const wrapper = mountList({ dataSource: undefined, request, columns: searchable, search: true })
    await flushPromises()

    const input = wrapper.find('.pro-query-filter input')
    expect(input.exists()).toBe(true)
    await input.setValue('李明')
    await wrapper.find('.pro-query-filter__submit').trigger('click')
    await flushPromises()

    const last = request.mock.calls[request.mock.calls.length - 1][0]
    expect(last).toMatchObject({ owner: '李明' })
  })

  it('selects items and offers a clear action', async () => {
    const onChange = vi.fn()
    const wrapper = mountList({ rowSelection: { onChange } })
    await flushPromises()

    await wrapper.findAll('.pro-list__item-select input')[0].setValue(true)
    expect(onChange).toHaveBeenLastCalledWith([1], [dataSource[0]])
    expect(wrapper.find('.pro-list__alert').exists()).toBe(true)

    await wrapper.find('.pro-list__alert-clear').trigger('click')
    expect(wrapper.findAll('.pro-list__item.is-selected')).toHaveLength(0)
  })

  it('reports item clicks through `onRowClick` exactly once', async () => {
    const onRowClick = vi.fn()
    const wrapper = mountList({ onRowClick })
    await flushPromises()

    await wrapper.findAll('.pro-list__item')[1].trigger('click')
    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick.mock.calls[0][0]).toMatchObject({ id: 2 })
  })

  it('wraps every item in a card in card mode', async () => {
    const wrapper = mountList({ type: 'card', gridProps: { span: 12 } })
    await flushPromises()

    expect(wrapper.findAll('.pro-list__grid-cell')).toHaveLength(2)
    expect(wrapper.findAll('.pro-card')).toHaveLength(2)
  })

  it('sizes grid cells from the active breakpoint of `gridProps`', async () => {
    // jsdom reports a 1024px viewport, which lands on the `md` breakpoint.
    const wrapper = mountList({ grid: true, gridProps: { span: 24, md: { span: 12, offset: 6 } } })
    await flushPromises()

    const cell = wrapper.find('.pro-list__grid-cell')
    expect(cell.attributes('style')).toContain('flex-basis: calc(50% - 6px)')
    expect(cell.attributes('style')).toContain('margin-left: calc(25% + 3px)')

    const fallback = mountList({ grid: true, gridProps: { span: 8 } })
    await flushPromises()
    expect(fallback.find('.pro-list__grid-cell').attributes('style')).toContain('flex-basis: calc(33.3333% - 8px)')
  })

  it('lets `renderItem` replace the default node', async () => {
    const wrapper = mountList({ renderItem: (row: Record<string, any>) => h('div', { class: 'custom-item' }, row.name) })
    await flushPromises()

    expect(wrapper.findAll('.custom-item')).toHaveLength(2)
    expect(wrapper.findAll('.pro-list__item')).toHaveLength(0)
  })

  it('keeps a replaced `dataSource` in sync', async () => {
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findAll('.pro-list__item')).toHaveLength(2)

    await wrapper.setProps({ dataSource: [dataSource[0]] })
    expect(wrapper.findAll('.pro-list__item')).toHaveLength(1)
  })

  it('shows the localized empty text with no rows', async () => {
    const wrapper = mountList({ dataSource: [] })
    await flushPromises()
    expect(wrapper.find('.pro-list__empty').text()).toBe('暂无数据')
  })
})
