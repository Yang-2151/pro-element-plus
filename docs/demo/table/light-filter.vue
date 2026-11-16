<script setup lang="ts">
import { reactive } from 'vue'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const allRows = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  name: `设备 SN-${4200 + i}`,
  group: i % 4 === 0 ? '华东' : i % 4 === 1 ? '华南' : i % 4 === 2 ? '华北' : '海外',
  online: i % 3 !== 0,
  battery: 20 + ((i * 7) % 80),
  updatedAt: `2026-11-0${(i % 9) + 1} 14:2${i % 10}:00`,
}))

const columns: ProColumns = [
  { title: '设备', dataIndex: 'name', render: (_dom, row) => `${row.name}（${row.group}）` },
  { title: '分组', dataIndex: 'group', valueType: 'select', valueEnum: { 华东: '华东', 华南: '华南', 华北: '华北', 海外: '海外' } },
  { title: '在线', dataIndex: 'online', valueType: 'switch', render: (_dom, row) => (row.online ? '在线' : '离线') },
  { title: '电量', dataIndex: 'battery', valueType: 'slider', fieldProps: { showStops: true }, search: false },
  { title: '最近上报', dataIndex: 'updatedAt', valueType: 'dateTime', render: (_dom, row) => row.updatedAt },
]

const applied = reactive<Record<string, any>>({})

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 140))
  const list = allRows.filter((row) => {
    if (params.name && !String(row.name).includes(String(params.name))) return false
    if (params.group && row.group !== params.group) return false
    if (params.online !== undefined && params.online !== '' && params.online !== null && Boolean(row.online) !== Boolean(params.online)) return false
    return true
  })
  Object.keys(applied).forEach((key) => delete applied[key])
  Object.assign(applied, params)
  const pageSize = params.pageSize ?? 8
  const current = params.current ?? 1
  return { data: list.slice((current - 1) * pageSize, current * pageSize), success: true, total: list.length }
}
</script>

<template>
  <ProTable
    row-key="id"
    header-title="设备列表"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 8, small: true }"
    :search="{ filterType: 'light', popoverWidth: 300 }"
    :options="{ density: false, setting: false }"
    bordered
  />

  <ElDivider content-position="left">request 收到的参数</ElDivider>
  <pre class="payload">{{ JSON.stringify(applied, null, 2) }}</pre>
</template>

<style scoped>
.payload {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
