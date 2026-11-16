<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { QueryFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

type QueryFilterHandle = {
  submit: () => void
  reset: () => void
}

// 校验规则写在 formItemProps 上，只有 ignore-rules 为 false 时才会拦下查询。
const columns: ProColumns = [
  { title: '服务名', dataIndex: 'service', formItemProps: { required: true } },
  {
    title: '端口',
    dataIndex: 'port',
    valueType: 'digit',
    formItemProps: { rules: [{ pattern: /^(6553[0-5]|655[0-2]\d|65[0-4]\d\d|6[0-4]\d{3}|[1-5]\d{4}|\d{1,4})$/, message: '端口需为 1-65535' }] },
  },
  { title: '环境', dataIndex: 'env', valueType: 'select', valueEnum: { daily: '日常', pre: '预发', prod: '生产' } },
  { title: '分组', dataIndex: 'group', valueType: 'select', valueEnum: { a: 'A 组', b: 'B 组' } },
  { title: '机房', dataIndex: 'room', valueType: 'select', valueEnum: { eu6: 'EU6', su18: 'SU18' } },
]

const filterRef = ref<QueryFilterHandle | null>(null)
const inline = ref(true)
const ignoreRules = ref(false)
const submitted = reactive<Record<string, any>>({})
const errors = ref('')

function onSubmit(values: Record<string, any>) {
  Object.keys(submitted).forEach((key) => delete submitted[key])
  Object.assign(submitted, values)
  errors.value = ''
  ElMessage.success('校验通过，已提交')
}

function onValidateError(error: unknown) {
  const first = Array.isArray(error) ? error[0] : error
  errors.value = `validate-error：${JSON.stringify(first ?? error)}`
}
</script>

<template>
  <div class="switches">
    <span>inline</span>
    <ElButton size="small" @click="inline = !inline">{{ inline ? '行内' : '栅格' }}</ElButton>
    <span>ignore-rules</span>
    <ElButton size="small" @click="ignoreRules = !ignoreRules">{{ ignoreRules ? '跳过校验' : '校验后再提交' }}</ElButton>
  </div>

  <QueryFilter
    ref="filterRef"
    :columns="columns"
    :inline="inline"
    :ignore-rules="ignoreRules"
    :span="8"
    @submit="onSubmit"
    @validate-error="onValidateError"
  >
    <template #submitter="{ hiddenCount }">
      <div class="actions">
        <ElButton @click="filterRef?.reset()">重置</ElButton>
        <ElButton type="primary" @click="filterRef?.submit()">执行查询</ElButton>
        <span class="hint">当前隐藏 {{ hiddenCount }} 项</span>
      </div>
    </template>
  </QueryFilter>

  <div v-if="errors" class="error">{{ errors }}</div>
  <pre class="payload">{{ JSON.stringify(submitted, null, 2) }}</pre>
</template>

<style scoped>
.switches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.error {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-color-danger);
}

.payload {
  margin: 12px 0 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
