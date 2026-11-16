<script setup lang="ts">
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const allRows = Array.from({ length: 26 }, (_, i) => ({
  id: i + 1,
  name: `user_${100 + i}`,
  phone: `138****${String(1000 + i)}`,
  level: i % 2 === 0 ? 'vip' : 'normal',
  status: i % 3 === 0 ? 'frozen' : 'active',
  createdAt: `2026-${String((i % 11) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')} 08:00:00`,
}))

const columns: ProColumns = [
  // order 越大越靠前；search: false 的列不进表单。
  { title: '用户名', dataIndex: 'name', order: 9, fieldProps: { placeholder: '支持模糊匹配', clearable: true } },
  { title: '账号状态', dataIndex: 'status', valueType: 'select', order: 8, initialValue: 'active', valueEnum: { active: '正常', frozen: '已冻结' } },
  { title: '用户等级', dataIndex: 'level', valueType: 'radio', order: 7, valueEnum: { vip: 'VIP', normal: '普通' } },
  {
    title: '注册时间',
    dataIndex: 'createdAt',
    valueType: 'dateRange',
    order: 6,
    // transform 把 [起, 止] 换成后端字段；返回对象会整体并入请求参数。
    search: { transform: (value: any) => ({ startTime: value?.[0], endTime: value?.[1] }) },
  },
  { title: '用户名', dataIndex: 'name' },
  { title: '用户等级', dataIndex: 'level', search: false, valueEnum: { vip: 'VIP', normal: '普通' } },
  { title: '账号状态', dataIndex: 'status', search: false, valueEnum: { active: { text: '正常', status: 'Success' }, frozen: { text: '已冻结', status: 'Error' } } },
  { title: '手机号', dataIndex: 'phone', search: false, width: 140 },
  { title: '注册时间', dataIndex: 'createdAt', valueType: 'dateTime', search: false, width: 180 },
]

const submitted = reactive<Record<string, any>>({})

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 160))
  const list = allRows.filter((row) => {
    if (params.name && !String(row.name).includes(String(params.name))) return false
    if (params.status && row.status !== params.status) return false
    if (params.level && row.level !== params.level) return false
    if (params.startTime && String(row.createdAt) < String(params.startTime)) return false
    if (params.endTime && String(row.createdAt) > String(`${params.endTime} 23:59:59`)) return false
    return true
  })
  const current = params.current ?? 1
  const pageSize = params.pageSize ?? 5
  return { data: list.slice((current - 1) * pageSize, current * pageSize), success: true, total: list.length }
}

function onSubmit(values: Record<string, any>) {
  Object.keys(submitted).forEach((key) => delete submitted[key])
  Object.assign(submitted, values)
}
</script>

<template>
  <ProTable
    row-key="id"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 5 }"
    :search="{ labelWidth: 72, defaultCollapsed: false, span: 8, searchText: '查询', resetText: '重置' }"
    bordered
    @submit="onSubmit"
    @reset="ElMessage.info('搜索条件已重置')"
  />

  <ElDivider content-position="left">transform 之后真正发给 request 的参数</ElDivider>
  <pre class="payload">{{ JSON.stringify(submitted, null, 2) || '（尚未提交查询）' }}</pre>
</template>

<style scoped>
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
