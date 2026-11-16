<script setup lang="ts">
import { ref } from 'vue'
import { ElButton } from 'element-plus'
import { ProForm, ProFormField, ProFormList } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

// 行内字段仍是一份普通 columns，dataIndex 相对每一行，最终写进 contacts[i].字段。
const rowColumns: ProColumns = [
  { title: '姓名', dataIndex: 'name', valueType: 'text', width: 160, formItemProps: { required: true } },
  { title: '方式', dataIndex: 'channel', valueType: 'select', width: 140, valueEnum: { mail: '邮件', sms: '短信', phone: '电话' } },
  { title: '地址', dataIndex: 'address', valueType: 'text', width: 220 },
]

// 新行模板：对象或函数都行，operation.add(record) 会覆盖它。
function createRow() {
  return { channel: 'mail', address: '' }
}

const initialValues = {
  contacts: [{ name: '李明', channel: 'mail', address: 'liming@example.com' }],
  // 空数组 + 未设 min 时，挂载后会补一行，保证列表至少可见。
  tasks: [],
}

const contacts = ref<Array<Record<string, any>>>(initialValues.contacts)
const taskTitles = ref<string[]>([])

// 手动行：@change / update:value 每次增删都会发出，携带整份行数组。
function onListChange(next: Array<Record<string, any>>) {
  taskTitles.value = next.map((row) => String(row.title ?? ''))
}

function onValuesChange(values: Record<string, any>) {
  contacts.value = (values.contacts as Array<Record<string, any>>) ?? []
}
</script>

<template>
  <ProForm :initial-values="initialValues" @values-change="onValuesChange">
    <ProFormList name="contacts" label="联系人（schema 行）" :columns="rowColumns" :creator-record="createRow" />

    <!-- 手动行：内容自己排，增删复制移动都走插槽里的 operations。 -->
    <ProFormList name="tasks" label="任务（手写行）" :creator-button-props="{ text: '添加任务' }" @change="onListChange">
      <template #default="{ index, operations }">
        <div class="task-row">
          <ProFormField name="title" label="标题" :width="180" />
          <ProFormField name="owner" label="负责人" :width="150" />
          <ElButton size="small" text type="danger" @click="operations.remove(index)">移除</ElButton>
        </div>
      </template>
    </ProFormList>
  </ProForm>

  <div class="hint">
    <div>contacts：<code>{{ JSON.stringify(contacts) }}</code></div>
    <div>任务标题：<code>{{ taskTitles.join(' / ') || '—' }}</code></div>
  </div>
</template>

<style scoped>
.task-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
</style>
