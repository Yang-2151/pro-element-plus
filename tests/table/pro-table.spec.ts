import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ProTableBase as ProTable } from '@src/table/ProTable'
import { EditableProTableBase as EditableProTable } from '@src/table/EditableProTable'
import type { ProColumns } from '@src/core/types'

const columns: ProColumns = [
  { title: '名称', dataIndex: 'name', valueType: 'text' },
  { title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: { open: { text: '进行中', status: 'Processing' }, closed: { text: '已关闭', status: 'Default' } } },
  { title: '进度', dataIndex: 'progress', valueType: 'progress' },
]

const dataSource = [
  { id: 1, name: '站内信', status: 'open', progress: 42 },
  { id: 2, name: '风控中心', status: 'closed', progress: 8 },
]

function mountTable(props: Record<string, any> = {}) {
  return mount(ProTable, { props: { columns, dataSource, rowKey: 'id', ...props } })
}

describe('ProTable', () => {
  it('renders a header per column and a row per record', async () => {
    const wrapper = mountTable()
    await flushPromises()

    const headers = wrapper.findAll('.el-table thead th').map((cell) => cell.text())
    expect(headers).toEqual(expect.arrayContaining(['名称', '状态', '进度']))
    expect(wrapper.findAll('.el-table__body tbody tr')).toHaveLength(2)
    expect(wrapper.text()).toContain('站内信')
    expect(wrapper.text()).toContain('进行中')
  })

  it('builds the search form from the schema and forwards submitted values to `request`', async () => {
    const request = vi.fn(async (_params: Record<string, any>) => ({ data: dataSource, success: true }))
    const searchable: ProColumns = [{ title: '名称', dataIndex: 'name', valueType: 'text', search: false }, { title: '状态', dataIndex: 'status', valueType: 'text' }]
    const wrapper = mountTable({ columns: searchable, dataSource: undefined, request, search: true, headerTitle: '规则列表' })
    await flushPromises()

    expect(wrapper.find('.pro-table__search').exists()).toBe(true)
    expect(wrapper.find('.pro-table-toolbar__title').text()).toBe('规则列表')

    await wrapper.find('.pro-query-filter input').setValue('风控')
    await wrapper.find('.pro-query-filter__submit').trigger('click')
    await flushPromises()

    const last = request.mock.calls[request.mock.calls.length - 1][0]
    expect(last).toMatchObject({ status: '风控', current: 1 })
  })

  it('leaves the body alone when `search` is off', async () => {
    const wrapper = mountTable({ search: false })
    await flushPromises()
    expect(wrapper.find('.pro-table__search').exists()).toBe(false)
  })

  it('re-fires `request` from the toolbar reload button', async () => {
    const request = vi.fn(async () => ({ data: dataSource, success: true }))
    const wrapper = mountTable({ dataSource: undefined, request })
    await flushPromises()
    expect(request).toHaveBeenCalledTimes(1)

    await wrapper.find('.pro-table-toolbar__reload').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('pages local rows and reports the total', async () => {
    const rows = Array.from({ length: 30 }, (_, index) => ({ id: index, name: `行 ${index}` }))
    const wrapper = mountTable({ dataSource: rows, pagination: { pageSize: 10 } })
    await flushPromises()

    expect(wrapper.findAll('.el-table__body tbody tr')).toHaveLength(10)
    expect(wrapper.find('.pro-table__total').text()).toContain('30')
  })

  it('offsets the sticky header and pager with `sticky`', async () => {
    const wrapper = mountTable({ pagination: { pageSize: 10 }, sticky: { offsetHeader: 64, offsetScroll: 8 } })
    await flushPromises()

    expect(wrapper.find('.pro-table__table').classes()).toContain('is-sticky')
    expect(wrapper.find('.pro-table__scroll').attributes('style')).toContain('--pro-table-sticky-header: 64px')
    expect(wrapper.find('.pro-table__pagination').attributes('style')).toContain('--pro-table-sticky-scroll: 8px')

    const plain = mountTable({ pagination: { pageSize: 10 } })
    expect(plain.find('.pro-table__pagination').classes()).not.toContain('is-sticky')
  })

  it('builds the pager layout from showSizeChanger / showQuickJumper', async () => {
    const rows30 = Array.from({ length: 30 }, (_, index) => ({ id: index, name: `行 ${index}` }))
    const mounted = (pagination: Record<string, any>) => mountTable({ dataSource: rows30, pagination })

    expect(mounted({ pageSize: 10 }).find('.el-pagination__sizes').exists()).toBe(true)
    expect(mounted({ pageSize: 10 }).find('.el-pagination__jump').exists()).toBe(true)
    expect(mounted({ pageSize: 10, showSizeChanger: false, showQuickJumper: false }).find('.el-pagination__sizes').exists()).toBe(false)
    expect(mounted({ pageSize: 10, showSizeChanger: false, showQuickJumper: false }).find('.el-pagination__jump').exists()).toBe(false)
    expect(mounted({ pageSize: 10, layout: 'prev, pager, next' }).find('.el-pagination__sizes').exists()).toBe(false)
  })

  it('surfaces the selected rows through the alert bar', async () => {
    const onChange = vi.fn()
    const wrapper = mountTable({ rowSelection: { onChange } })
    await flushPromises()

    // jsdom: ElTable's header select-all checkbox ignores synthetic `change`, so tick rows one by one.
    const boxes = wrapper.findAll('tbody .el-checkbox input')
    await boxes[0].setValue(true)
    await boxes[1].setValue(true)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[1][0]).toEqual([1, 2])
    expect(wrapper.find('.pro-table__alert').exists()).toBe(true)
  })
})

describe('EditableProTable', () => {
  const editableColumns: ProColumns = [
    { title: '名称', dataIndex: 'name', valueType: 'text' },
    { title: '状态', dataIndex: 'status', valueType: 'text' },
  ]

  function mountEditable(props: Record<string, any> = {}) {
    return mount(EditableProTable, {
      props: { columns: editableColumns, rowKey: 'id', value: dataSource.map((row) => ({ ...row })), search: false, options: false, ...props },
    })
  }

  it('appends an 操作 column and starts a row editing on demand', async () => {
    const wrapper = mountEditable()
    await flushPromises()

    expect(wrapper.findAll('.el-table thead th').map((cell) => cell.text())).toContain('操作')
    await wrapper.findAll('.pro-editable-table__edit')[0].trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.pro-table__editor')).toHaveLength(2)
    expect(wrapper.find('.pro-editable-table__save').exists()).toBe(true)
  })

  it('commits the draft through `editable.onSave` and leaves edit mode', async () => {
    const onSave = vi.fn(async (_key: any, row: Record<string, any>) => row)
    const wrapper = mountEditable({ editable: { onSave } })
    await flushPromises()

    await wrapper.findAll('.pro-editable-table__edit')[0].trigger('click')
    await flushPromises()
    await wrapper.find('.pro-table__editor input').setValue('改名')
    await wrapper.find('.pro-editable-table__save').trigger('click')
    await flushPromises()

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject({ name: '改名' })
    expect(wrapper.findAll('.pro-editable-table__edit')).toHaveLength(2)
  })

  it('adds a draft row through the creator button', async () => {
    const wrapper = mountEditable({ recordCreatorProps: { record: { name: '新行', status: '' } } })
    await flushPromises()

    await wrapper.find('.pro-editable-table__creator').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.el-table__body tbody tr')).toHaveLength(3)
    expect(wrapper.findAll('.pro-table__editor').length).toBeGreaterThan(0)
  })
})
