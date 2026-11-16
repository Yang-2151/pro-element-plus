<script setup lang="ts">
import { h, ref } from 'vue'
import { ElButton, ElMessage, ElSpace } from 'element-plus'
import { EditableProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableActionType, ProTableRowKey } from '@yang-labs/pro-element-plus'

const rows = ref([
  { id: 1, name: '登录设备指纹', owner: '李明', limit: 3 },
  { id: 2, name: '优惠券领取频次', owner: '王芳', limit: 5 },
  { id: 3, name: '提现二次校验', owner: '陈周', limit: 1 },
])

/** 受控：编辑权由外部持有，表格只负责渲染编辑器。 */
const editableKeys = ref<ProTableRowKey[]>([])

const actionRef = ref<ProTableActionType>()

const columns: ProColumns = [
  { title: '规则', dataIndex: 'name', width: 180, formItemProps: { required: true } },
  { title: '负责人', dataIndex: 'owner', width: 140 },
  { title: '阈值', dataIndex: 'limit', valueType: 'digit', width: 120 },
  {
    title: '操作',
    key: 'option',
    valueType: 'option',
    width: 200,
    // 自带列已能满足大多数场景；这里演示 actionRender 完全接管按钮。
    render: (_dom, row) => {
      const key = row.id as ProTableRowKey
      const editing = editableKeys.value.some((item) => String(item) === String(key))
      return h(ElSpace, {}, () =>
        editing
          ? [
              h(ElButton, { link: true, type: 'primary', onClick: () => void actionRef.value?.saveEditable?.(key) }, () => '自定义保存'),
              h(ElButton, { link: true, onClick: () => (editableKeys.value = []) }, () => '取消'),
            ]
          : [h(ElButton, { link: true, type: 'primary', onClick: () => (editableKeys.value = [key]) }, () => '自定义编辑')],
      )
    },
  },
]

async function onSave(key: string | number, row: Record<string, any>) {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const index = rows.value.findIndex((item) => item.id === key)
  if (index >= 0) rows.value.splice(index, 1, { ...rows.value[index], ...row })
  editableKeys.value = []
  ElMessage.success('已保存')
}
</script>

<template>
  <EditableProTable
    v-model:value="rows"
    row-key="id"
    header-title="单行受控编辑"
    :columns="columns"
    :action-ref="(value: ProTableActionType) => (actionRef = value)"
    :record-creator-props="false"
    :pagination="false"
    :search="false"
    :editable="{ type: 'single', editableKeys, onSave, onCancel: () => (editableKeys = []) }"
  />

  <div class="hint">editableKeys：<code>{{ editableKeys.join(', ') || '（空）' }}</code> 外部按钮也可以直接改这个数组进入编辑态。</div>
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
