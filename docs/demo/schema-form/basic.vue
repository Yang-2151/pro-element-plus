<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const channels = { sms: '短信', inbox: '站内信', mail: '邮件' }

const columns: ProColumns = [
  {
    title: '活动名称',
    dataIndex: 'name',
    valueType: 'text',
    colConfig: { span: 24 },
    formItemProps: { rules: [{ required: true, message: '请输入活动名称' }] },
  },
  { title: '投放渠道', dataIndex: 'channel', valueType: 'select', valueEnum: channels, initialValue: 'sms' },
  { title: '日预算', dataIndex: 'budget', valueType: 'money', formItemProps: { required: true }, fieldProps: { precision: 0 } },
  { title: '投放周期', dataIndex: 'period', valueType: 'dateRange', colConfig: { span: 12 } },
  { title: '审批状态', dataIndex: 'approver', valueType: 'text', initialValue: '待审批', hideInForm: true },
  { title: '备注', dataIndex: 'note', valueType: 'textarea', order: 10, colConfig: { span: 12 }, fieldProps: { autosize: { minRows: 2, maxRows: 4 } } },
]

const form = ref<Record<string, any>>({})

function onFinish(values: Record<string, any>) {
  ElMessage.success(`提交值：${JSON.stringify(values)}`)
}
</script>

<template>
  <ProForm v-model="form" grid label-width="96px" :col-props="{ span: 8 }" :columns="columns" @finish="onFinish" />

  <ElAlert type="info" :closable="false" :title="`model：${JSON.stringify(form)}`" />
</template>
