<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProFormField, StepsForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

// 第一步：schema 驱动，columns 与 ProForm 的 columns 是同一份契约。
const accountColumns: ProColumns = [
  { title: '用户名', dataIndex: 'account', valueType: 'text', formItemProps: { required: true } },
  { title: '昵称', dataIndex: 'nickname', valueType: 'text' },
  {
    title: '注册渠道',
    dataIndex: 'channel',
    valueType: 'select',
    valueEnum: { web: '网页', app: 'App', openapi: '开放接口' },
  },
]

// 第二步：slot 字段排在 columns 字段之前（ProForm 先渲染默认插槽）。
const profileColumns: ProColumns = [
  {
    title: '角色',
    dataIndex: 'role',
    valueType: 'radio',
    valueEnum: { admin: '管理员', member: '成员' },
    formItemProps: { required: true },
  },
]

const confirmColumns: ProColumns = [{ title: '备注', dataIndex: 'remark', valueType: 'textarea' }]

// 累计值：每步完成后 StepsForm 会把该步的格式化值 merge 进来。
const accumulated = ref<Record<string, any>>({})
const logs = ref<string[]>([])

// 步内 onFinish：入参只有这一步自己的值，返回 false 会留在本步。
function checkAccount(values: Record<string, any>) {
  if (values.account === 'admin') {
    ElMessage.error('admin 是保留账号，请换一个')
    return false
  }
  return true
}

function onStepFinish(info: { current: number; values: Record<string, any>; formData: Record<string, any> }) {
  accumulated.value = info.formData
  logs.value.unshift(`第 ${info.current + 1} 步 → ${JSON.stringify(info.values)}`)
}

// 整体 onFinish：只在最后一步点「完成」时触发，拿到的是全部步骤合并后的值。
async function submitAll(values: Record<string, any>) {
  await new Promise((resolve) => setTimeout(resolve, 200))
  ElMessage.success(`已提交：${JSON.stringify(values)}`)
  return true
}
</script>

<template>
  <StepsForm :on-finish="submitAll" @step-finish="onStepFinish">
    <StepsForm.StepForm
      title="账号"
      description="第 1 / 3 步：填写登录用的账号信息"
      :columns="accountColumns"
      :initial-values="{ channel: 'web' }"
      :on-finish="checkAccount"
      :submitter="false"
    />

    <StepsForm.StepForm title="资料" description="第 2 / 3 步：角色决定可见范围" :columns="profileColumns" :submitter="false">
      <ProFormField name="department" label="所属部门" width="240" />
    </StepsForm.StepForm>

    <StepsForm.StepForm
      title="确认"
      description="第 3 / 3 步：最后补充备注"
      :columns="confirmColumns"
      :submitter="false"
    />
  </StepsForm>

  <div class="hint">
    <div>累计值：<code>{{ JSON.stringify(accumulated) }}</code></div>
    <ul class="logs">
      <li v-for="item in logs" :key="item">{{ item }}</li>
    </ul>
  </div>
</template>

<style scoped>
.hint {
  margin-top: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
.logs {
  margin: 6px 0 0;
  padding-left: 18px;
}
</style>
