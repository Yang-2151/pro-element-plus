<script setup lang="ts">
import { h } from 'vue'
import { ElButton, ElMessage, ElMessageBox } from 'element-plus'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const allRows: Record<string, any>[] = Array.from({ length: 32 }, (_, i) => ({
  id: `R${1024 + i}`,
  name: i % 2 === 0 ? '同设备多账号登录' : '异地IP 交易拦截',
  owner: ['李明', '王芳', '陈周'][i % 3],
  status: i % 3 === 0 ? 'closed' : i % 3 === 1 ? 'open' : 'audit',
  hits: 1680 - i * 29,
  rate: 0.03 + (i % 7) / 20,
  updatedAt: `2026-11-${String((i % 28) + 1).padStart(2, '0')} 09:2${i % 10}:00`,
}))

const columns: ProColumns = [
  { title: '规则 ID', dataIndex: 'id', width: 116, copyable: true, fixed: 'left' },
  { title: '规则名称', dataIndex: 'name', minWidth: 160, ellipsis: true },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    width: 110,
    filters: true,
    valueEnum: {
      open: { text: '生效中', status: 'Processing' },
      audit: { text: '审批中', status: 'Warning' },
      closed: { text: '已下线', status: 'Default' },
    },
  },
  { title: '负责人', dataIndex: 'owner', width: 96 },
  { title: '命中量', dataIndex: 'hits', width: 110, align: 'right', sorter: (a, b) => a.hits - b.hits },
  { title: '拦截率', dataIndex: 'rate', valueType: 'percent', width: 100, align: 'right' },
  { title: '更新时间', dataIndex: 'updatedAt', valueType: 'dateTime', width: 170 },
  {
    title: '操作',
    key: 'option',
    valueType: 'option',
    fixed: 'right',
    width: 140,
    render: (_dom, row) => [
      h(ElButton, { link: true, type: 'primary', onClick: () => ElMessage.info(`${row.name} 命中 ${row.hits} 次`) }, () => '详情'),
      h(
        ElButton,
        {
          link: true,
          type: 'danger',
          onClick: () =>
            void ElMessageBox.confirm(`确认下线 ${row.id}？`, '下线规则', { type: 'warning' }).then(() => {
              const index = allRows.findIndex((item) => item.id === row.id)
              if (index >= 0) allRows.splice(index, 1)
            }),
        },
        () => '下线',
      ),
    ],
  },
]

/** request 收到分页 + 搜索值；sort / filter 分别是列排序与列筛选的当前状态。 */
const request: ProTableRequest = async (params, sort, filter) => {
  await new Promise((resolve) => setTimeout(resolve, 200))
  let list = allRows.filter((item) => !params.name || String(item.name).includes(String(params.name)))
  if (Array.isArray(filter.status) && filter.status.length) list = list.filter((item) => filter.status!.includes(item.status))
  const order = Object.entries(sort)[0]
  if (order) {
    const [field, dir] = order
    list = [...list].sort((a, b) => (dir === 'asc' ? 1 : -1) * (Number(a[field]) - Number(b[field])))
  }
  const current = params.current ?? 1
  const pageSize = params.pageSize ?? 10
  return { data: list.slice((current - 1) * pageSize, current * pageSize), success: true, total: list.length }
}
</script>

<template>
  <ProTable
    row-key="id"
    header-title="风控规则"
    :columns="columns"
    :request="request"
    :scroll="{ x: 1080 }"
    :pagination="{ pageSize: 10, showSizeChanger: true }"
    :search="{ labelWidth: 72 }"
    bordered
  />
</template>
