<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProDescriptions } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '服务名', dataIndex: 'name', valueType: 'text' },
  { title: '负责人', dataIndex: 'owner', valueType: 'text' },
  { title: '等级', dataIndex: 'level', valueType: 'select', valueEnum: { P0: 'P0', P1: 'P1', P2: 'P2' } },
  { title: 'QPS', dataIndex: 'qps', valueType: 'digit' },
]

const rows = ref([
  { id: 1, name: 'order-service', owner: '李明', level: 'P0', qps: 1280 },
  { id: 2, name: 'coupon-service', owner: '王芳', level: 'P1', qps: 340 },
])

const single = ref({ ...rows.value[0] })

async function onSave(key: string | number, row: Record<string, any>) {
  const index = rows.value.findIndex((item) => item.id === key)
  if (index >= 0) rows.value.splice(index, 1, { ...rows.value[index], ...row })
  ElMessage.success(`${row.name} 已保存`)
}

async function onDelete(key: string | number) {
  rows.value = rows.value.filter((item) => item.id !== key)
}

/** 单条记录时编辑链接在头部，保存后由调用方自己回写 dataSource。 */
async function onSaveSingle(_key: string | number, row: Record<string, any>) {
  single.value = { ...single.value, ...row }
  ElMessage.success('当前服务已更新')
}
</script>

<template>
  <ProDescriptions
    title="服务列表"
    :columns="columns"
    :data-source="rows"
    :column="2"
    row-key="id"
    bordered
    :editable="{ onSave, onDelete, text: { editText: '修改', saveText: '提交', cancelText: '放弃', deleteText: '下线' } }"
  />

  <ElDivider content-position="left">单条记录</ElDivider>

  <ProDescriptions
    title="当前服务"
    :columns="columns"
    :data-source="single"
    :column="2"
    row-key="id"
    :editable="{ onSave: onSaveSingle }"
  />
</template>
