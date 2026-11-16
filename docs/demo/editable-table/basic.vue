<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { EditableProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const rows = ref([
  { id: 1, name: '同设备多账号', level: 'P0', threshold: 5, owner: '李明', createdAt: '2026-10-11 09:00:00' },
  { id: 2, name: '异地IP 交易', level: 'P1', threshold: 20, owner: '王芳', createdAt: '2026-10-12 09:00:00' },
  { id: 3, name: '高频领券', level: 'P2', threshold: 50, owner: '陈周', createdAt: '2026-10-13 09:00:00' },
])

const columns: ProColumns = [
  { title: '规则名称', dataIndex: 'name', width: 180, formItemProps: { rules: [{ required: true, message: '规则名称必填' }] } },
  {
    title: '等级',
    dataIndex: 'level',
    valueType: 'select',
    width: 120,
    valueEnum: { P0: 'P0', P1: 'P1', P2: 'P2' },
    fieldProps: { style: { width: '100%' } },
  },
  {
    title: '阈值',
    dataIndex: 'threshold',
    valueType: 'digit',
    width: 140,
    fieldProps: { min: 0, max: 999, controlsPosition: 'right' },
  },
  // editable: false 的列在编辑态仍是只读文本。
  { title: '负责人', dataIndex: 'owner', width: 110, editable: false },
  { title: '创建时间', dataIndex: 'createdAt', valueType: 'dateTime', width: 170, editable: false },
]

async function onSave(_key: string | number, row: Record<string, any>, originRow: Record<string, any>) {
  await new Promise((resolve) => setTimeout(resolve, 200))
  if (Number(row.threshold) > 100) {
    // 返回 false 会让该行停在编辑态，校验与草稿都不丢。
    ElMessage.error('阈值不能超过 100')
    return false
  }
  ElMessage.success(`${originRow.name} → ${row.name} 已保存`)
}

async function onDelete(key: string | number) {
  ElMessage.info(`删除 ${key}`)
}

function onValuesChange(changed: Record<string, any>) {
  if (changed.name === '') ElMessage.warning('名称不能为空')
}
</script>

<template>
  <EditableProTable
    v-model:value="rows"
    row-key="id"
    header-title="规则编辑"
    :columns="columns"
    :record-creator-props="false"
    :editable="{ onSave, onDelete, onValuesChange }"
    :pagination="false"
    :search="false"
    bordered
  />

  <div class="hint">当前数据：<code>{{ JSON.stringify(rows) }}</code></div>
</template>

<style scoped>
.hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
</style>
