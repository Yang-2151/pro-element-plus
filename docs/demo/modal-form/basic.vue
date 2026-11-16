<script setup lang="ts">
import { h, ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { ModalForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '应用名称', dataIndex: 'name', formItemProps: { required: true } },
  { title: '负责人', dataIndex: 'owner', valueType: 'select', valueEnum: { chen: '陈工', li: '李工', wang: '王工' }, fieldProps: { clearable: true } },
  { title: '开放范围', dataIndex: 'scope', valueType: 'radio', initialValue: 'inner', valueEnum: { inner: '仅团队', company: '全公司', public: '公开' } },
  { title: '上线时间', dataIndex: 'launch', valueType: 'dateTime' },
  { title: '应用描述', dataIndex: 'desc', valueType: 'textarea', formItemProps: { extra: '最多两行，展示在应用市场' } },
]

const visible = ref(false)
const saved = ref<Record<string, any> | null>(null)
const opened = ref(false)

// trigger 是一个节点；点它只是把弹窗打开，表单值仍由内部的 ProForm 持有。
const trigger = h(ElButton, { type: 'primary' }, () => '新建应用')

// 返回 true（或 undefined）→ 关闭；返回 false → 停在弹窗里。
async function onFinish(values: Record<string, any>) {
  await new Promise((resolve) => setTimeout(resolve, 400))
  saved.value = values
  ElMessage.success('保存成功，弹窗已关闭')
  return true
}

function onOpenChange(next: boolean) {
  opened.value = next
}
</script>

<template>
  <ModalForm
    v-model="visible"
    title="新建应用"
    width="560"
    :columns="columns"
    :trigger="trigger"
    :on-finish="onFinish"
    :submitter="{ searchConfig: { submitText: '保存', resetText: '清空' } }"
    @open-change="onOpenChange"
  />

  <div class="state">弹窗是否打开（open-change）：{{ opened }}</div>

  <ElDivider content-position="left">onFinish 收到的值</ElDivider>
  <pre class="payload">{{ saved ? JSON.stringify(saved, null, 2) : '尚未提交' }}</pre>
</template>

<style scoped>
.state {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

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
