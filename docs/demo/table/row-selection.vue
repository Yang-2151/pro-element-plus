<script setup lang="ts">
import { h, ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRowKey, ProTableRequest } from '@yang-labs/pro-element-plus'

type AlertInfo = { selectedRowKeys: ProTableRowKey[]; selectedRows: Record<string, any>[]; onRemoveSelected: () => void }

const allRows = Array.from({ length: 18 }, (_, i) => ({
  id: i + 1,
  name: `任务 ${2000 + i}`,
  owner: ['李明', '王芳', '陈周'][i % 3],
  locked: i % 5 === 0,
}))

const columns: ProColumns = [
  { title: '任务', dataIndex: 'name' },
  { title: '负责人', dataIndex: 'owner' },
]

const mode = ref<'controlled' | 'preserve' | 'radio'>('controlled')
const selectedRowKeys = ref<ProTableRowKey[]>([])

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 120))
  const pageSize = params.pageSize ?? 5
  const current = params.current ?? 1
  return { data: allRows.slice((current - 1) * pageSize, current * pageSize), success: true, total: allRows.length }
}

function batchRun(keys: ProTableRowKey[]) {
  ElMessage.success(`执行 ${keys.length} 个任务`)
  selectedRowKeys.value = []
}

function alertRender({ selectedRowKeys: keys, selectedRows }: AlertInfo) {
  return h('span', {}, `已选 ${keys.length} 项（${selectedRows.map((row) => row.name).join('、')}）`)
}

function alertOptionRender({ selectedRowKeys: keys, onRemoveSelected }: AlertInfo) {
  return [
    h(ElButton, { size: 'small', type: 'primary', plain: true, onClick: () => batchRun(keys) }, () => '批量执行'),
    h(ElButton, { size: 'small', text: true, onClick: onRemoveSelected }, () => '清空选择'),
  ]
}
</script>

<template>
  <ElRadioGroup v-model="mode" size="small" style="margin-bottom: 12px">
    <ElRadioButton value="controlled">受控 selectedRowKeys</ElRadioButton>
    <ElRadioButton value="preserve">跨页保留 + 行禁用</ElRadioButton>
    <ElRadioButton value="radio">单选</ElRadioButton>
  </ElRadioGroup>

  <ProTable
    row-key="id"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 5 }"
    :search="false"
    :row-selection="
      mode === 'controlled'
        ? { selectedRowKeys, onChange: (keys) => (selectedRowKeys = keys) }
        : mode === 'preserve'
          ? { preserveSelectedRowKeys: true, getCheckboxProps: (row) => ({ disabled: row.locked }) }
          : { type: 'radio' }
    "
    :table-alert-render="alertRender"
    :table-alert-option-render="alertOptionRender"
  />
</template>

<style scoped>
:deep(.pro-table__alert) {
  margin-bottom: 8px;
}
</style>
