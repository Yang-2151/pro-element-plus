<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { EditableProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const localRows = ref([{ id: 'local-1', name: '本地条目 1', owner: '李明', weight: 8 }])

const remoteRows = ref<Record<string, any>[]>(
  Array.from({ length: 4 }, (_, i) => ({
    id: `seed-${i + 1}`,
    name: `基线条目 ${i + 1}`,
    owner: ['李明', '王芳'][i % 2],
    weight: 10 + i * 5,
  })),
)

const columns: ProColumns = [
  { title: '条目名称', dataIndex: 'name', width: 200, formItemProps: { required: true } },
  {
    title: '负责人',
    dataIndex: 'owner',
    valueType: 'select',
    width: 140,
    valueEnum: { 李明: '李明', 王芳: '王芳', 陈周: '陈周' },
  },
  { title: '权重', dataIndex: 'weight', valueType: 'digit', width: 120 },
]

/** request 模式下数据由表格持有，新增行先以 tmp-* 键进入当前行集合。 */
const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const pageSize = params.pageSize ?? 10
  const current = params.current ?? 1
  return { data: remoteRows.value.slice((current - 1) * pageSize, current * pageSize), success: true, total: remoteRows.value.length }
}

async function onSave(key: string | number, row: Record<string, any>) {
  const list = remoteRows.value
  const index = list.findIndex((item) => item.id === key)
  if (index >= 0) list.splice(index, 1, { ...row, id: key })
  else list.push({ ...row, id: key })
  ElMessage.success(`保存 ${row.name}`)
}

async function onDelete(key: string | number) {
  ElMessage.info(`删除 ${key}`)
}

function onEditableChange(keys: Array<string | number>, list: Record<string, any>[]) {
  ElMessage.info(`编辑中的行：${keys.length ? keys.join('、') : '无'}，共 ${list.length} 条`)
}
</script>

<template>
  <ElDivider content-position="left">纯本地列表 + 顶部新增行 + maxLength</ElDivider>

  <EditableProTable
    v-model:value="localRows"
    row-key="id"
    :columns="columns"
    :editable="{ onSave, onDelete }"
    :record-creator-props="{ position: 'top', creatorButtonText: '新增一条基线', record: () => ({ owner: '李明', weight: 1 }) }"
    :max-length="6"
    :pagination="false"
    :search="false"
    bordered
  />

  <ElDivider content-position="left">request 模式：新行由表格内部持有</ElDivider>

  <EditableProTable
    row-key="id"
    :columns="columns"
    :request="request"
    :editable="{ onSave, onDelete, onChange: onEditableChange }"
    :record-creator-props="{ position: 'bottom' }"
    :pagination="{ pageSize: 4 }"
    :search="false"
  />
</template>
