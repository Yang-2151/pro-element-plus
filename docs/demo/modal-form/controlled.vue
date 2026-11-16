<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { ModalForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '变更标题', dataIndex: 'title', formItemProps: { required: true } },
  { title: '变更类型', dataIndex: 'kind', valueType: 'select', valueEnum: { config: '配置变更', code: '代码发布', data: '数据订正' } },
  { title: '影响面', dataIndex: 'impact', valueType: 'digit', fieldProps: { min: 0, max: 100 } },
  { title: '审批人', dataIndex: 'approver', valueType: 'select', valueEnum: { sun: '孙总', zhao: '赵总' } },
]

const visible = ref(false)
const drafts = reactive<Record<string, any>>({})
const attempts = ref(0)
const result = ref('')

// 模拟服务端驳回：返回 false 时弹窗停在原地，已填的值不会丢。
async function onFinish(values: Record<string, any>) {
  attempts.value += 1
  if (attempts.value < 3) {
    result.value = `第 ${attempts.value} 次提交被驳回：${values.title ?? '（空标题）'}`
    ElMessage.warning('服务端驳回，弹窗保持打开')
    return false
  }
  result.value = `第 ${attempts.value} 次提交通过，弹窗关闭`
  ElMessage.success('提交通过')
  return true
}

// values-change 发出的是整份表单值（不是差量）。
function onValuesChange(next: Record<string, any>) {
  Object.keys(drafts).forEach((key) => delete drafts[key])
  Object.assign(drafts, next)
}
</script>

<template>
  <ModalForm
    v-model="visible"
    title="提交变更"
    :columns="columns"
    :initial-values="{ kind: 'config', impact: 20 }"
    :on-finish="onFinish"
    :submit-timeout="500"
    :modal-props="{ closeOnClickModal: false }"
    :submitter="{ searchConfig: { submitTooltip: '前两次会被服务端驳回', resetTooltip: '回到 initialValues' } }"
    @values-change="onValuesChange"
  >
    <template #trigger="{ open }">
      <ElButton type="primary" @click="open()">用 trigger 插槽打开</ElButton>
    </template>
  </ModalForm>

  <ElButton size="small" @click="visible = true">用 v-model 直接打开</ElButton>

  <div class="state">{{ result || '尚未提交' }}</div>

  <ElDivider content-position="left">values-change 的最新快照</ElDivider>
  <pre class="payload">{{ JSON.stringify(drafts, null, 2) }}</pre>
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
