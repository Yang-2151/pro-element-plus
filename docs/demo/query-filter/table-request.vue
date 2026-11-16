<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ProTable, QueryFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'

const allRows = Array.from({ length: 46 }, (_, i) => ({
  id: i + 1,
  name: `order-${2300 + i}`,
  customer: ['北辰科技', '临海物流', '云栖传媒', '中原制造'][i % 4],
  status: i % 3 === 0 ? 'paid' : i % 3 === 1 ? 'pending' : 'canceled',
  amount: 1200 + ((i * 137) % 8800),
  createdAt: `2026-${String((i % 9) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
}))

const filterColumns: ProColumns = [
  { title: '单号', dataIndex: 'name', order: 4, fieldProps: { clearable: true } },
  { title: '客户', dataIndex: 'customer', valueType: 'select', order: 3, valueEnum: { 北辰科技: '北辰科技', 临海物流: '临海物流', 云栖传媒: '云栖传媒', 中原制造: '中原制造' } },
  { title: '状态', dataIndex: 'status', valueType: 'select', order: 2, valueEnum: { paid: '已支付', pending: '待支付', canceled: '已取消' } },
  // 区间类型会额外给出 createdAtStart / createdAtEnd 两个键，后端两种形状都能接。
  { title: '下单日期', dataIndex: 'createdAt', valueType: 'dateRange', order: 1 },
]

// 表格列：search: false 表示它只是展示列，查询条件全部来自上面那份 filterColumns。
const tableColumns: ProColumns = [
  { title: '单号', dataIndex: 'name', width: 120 },
  { title: '客户', dataIndex: 'customer' },
  { title: '状态', dataIndex: 'status', valueEnum: { paid: { text: '已支付', status: 'Success' }, pending: { text: '待支付', status: 'Warning' }, canceled: { text: '已取消', status: 'Default' } }, search: false },
  { title: '金额', dataIndex: 'amount', valueType: 'money', search: false },
  { title: '下单日期', dataIndex: 'createdAt', search: false },
]

const query = reactive<Record<string, any>>({})
const applied = ref<Record<string, any>>({})

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 160))
  const list = allRows.filter((row) => {
    if (params.name && !String(row.name).includes(String(params.name))) return false
    if (params.customer && row.customer !== params.customer) return false
    if (params.status && row.status !== params.status) return false
    if (params.createdAtStart && String(row.createdAt) < String(params.createdAtStart)) return false
    if (params.createdAtEnd && String(row.createdAt) > String(params.createdAtEnd)) return false
    return true
  })
  applied.value = { ...params }
  const pageSize = params.pageSize ?? 10
  const current = params.current ?? 1
  return { data: list.slice((current - 1) * pageSize, current * pageSize), success: true, total: list.length }
}

// QueryFilter 的 submit / reset 都只负责把条件写进 params，引用变化后表格自动重新请求。
function applyValues(values: Record<string, any>) {
  Object.keys(query).forEach((key) => delete query[key])
  Object.assign(query, values)
}
</script>

<template>
  <QueryFilter :columns="filterColumns" :span="{ xs: 24, sm: 12, md: 8 }" @submit="applyValues" @reset="applyValues" />

  <ProTable
    row-key="id"
    header-title="订单列表"
    :columns="tableColumns"
    :request="request"
    :params="query"
    :search="false"
    :pagination="{ pageSize: 10, small: true }"
    bordered
  />

  <ElDivider content-position="left">request 收到的参数</ElDivider>
  <pre class="payload">{{ JSON.stringify(applied, null, 2) }}</pre>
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
