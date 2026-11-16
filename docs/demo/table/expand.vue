<script setup lang="ts">
import { ref } from 'vue'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '部门 / 任务', dataIndex: 'name', width: 180 },
  { title: '负责人', dataIndex: 'owner', width: 120 },
  { title: '在编 / 步骤', dataIndex: 'count', width: 120, align: 'right' },
  { title: '达成率', dataIndex: 'rate', valueType: 'percent', width: 120, align: 'right' },
]

const treeRows = [
  {
    id: 'd-1',
    name: '风控中心',
    owner: '李明',
    count: 24,
    rate: 0.97,
    children: [
      { id: 'd-1-1', name: '策略组', owner: '王芳', count: 9, rate: 0.99 },
      { id: 'd-1-2', name: '工程组', owner: '陈周', count: 15, rate: 0.95 },
    ],
  },
  {
    id: 'd-2',
    name: '增长中心',
    owner: '赵磊',
    count: 18,
    rate: 0.91,
    children: [{ id: 'd-2-1', name: '活动组', owner: '孙倩', count: 18, rate: 0.91 }],
  },
]

const flatRows = Array.from({ length: 6 }, (_, i) => ({
  id: `job-${i + 1}`,
  name: `夜间对账 ${i + 1}`,
  owner: ['李明', '王芳', '陈周'][i % 3],
  count: 3 + i,
  rate: 0.8 + i / 20,
  empty: i === 4,
  logs: Array.from({ length: 3 }, (_, k) => `2026-11-0${k + 1} 02:0${i} 执行成功`),
}))

const expandedRowKeys = ref<string[]>(['job-2'])

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 100))
  const pageSize = params.pageSize ?? 3
  const current = params.current ?? 1
  return { data: flatRows.slice((current - 1) * pageSize, current * pageSize), success: true, total: flatRows.length }
}

function onExpand(expanded: boolean, row: Record<string, any>) {
  const keys = new Set(expandedRowKeys.value.map(String))
  if (expanded) keys.add(String(row.id))
  else keys.delete(String(row.id))
  expandedRowKeys.value = [...keys]
}
</script>

<template>
  <ElDivider content-position="left">树形：childrenColumnName 指向子数组</ElDivider>

  <ProTable
    row-key="id"
    :columns="columns"
    :data-source="treeRows"
    children-column-name="children"
    :pagination="false"
    :search="false"
    default-expand-all-rows
  />

  <ElDivider content-position="left">展开行：expand 插槽 + 受控 expandedRowKeys</ElDivider>

  <ProTable
    row-key="id"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 3 }"
    :search="false"
    :expandable="{
      expandedRowKeys,
      expandRowByClick: true,
      rowExpandable: (row) => !row.empty,
      onExpand,
    }"
  >
    <template #expand="{ row }">
      <ul class="logs">
        <li v-for="line in row.logs" :key="line">{{ line }}</li>
      </ul>
    </template>
  </ProTable>

  <div class="keys">当前展开：<b>{{ expandedRowKeys.join(', ') || '（无）' }}</b>（第 6 行由 rowExpandable 排除）</div>
</template>

<style scoped>
.logs {
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  line-height: 1.9;
  color: var(--el-text-color-regular);
}
.keys {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.keys b {
  color: var(--el-color-primary);
}
</style>
