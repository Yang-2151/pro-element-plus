<script setup lang="ts">
import { ref } from 'vue'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableColumnsState, ProTableRequest } from '@yang-labs/pro-element-plus'

const allRows = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: `订单 ${8800 + i}`,
  amount: 320 + i * 45,
  status: i % 2 ? 'paid' : 'unpaid',
  owner: ['李明', '王芳'][i % 2],
  channel: i % 3 === 0 ? '小程序' : 'H5',
  createdAt: `2026-11-${String((i % 9) + 1).padStart(2, '0')} 12:00:00`,
}))

const columns: ProColumns = [
  // fixed: 'left' + disable: true：列设置面板里这一列的开关与锁定都是灰的。
  { title: '订单号', dataIndex: 'id', fixed: 'left', disable: true, width: 100 },
  { title: '客户', dataIndex: 'name', width: 120 },
  { title: '金额', dataIndex: 'amount', valueType: 'money', width: 120, order: 3 },
  {
    title: '状态',
    dataIndex: 'status',
    valueEnum: { paid: { text: '已支付', status: 'Success' }, unpaid: { text: '待支付', status: 'Warning' } },
    width: 110,
    order: 2,
  },
  { title: '渠道', dataIndex: 'channel', width: 90 },
  { title: '负责人', dataIndex: 'owner', width: 96 },
  { title: '创建时间', dataIndex: 'createdAt', valueType: 'dateTime', fixed: 'right', width: 170 },
]

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 120))
  const pageSize = params.pageSize ?? 5
  const current = params.current ?? 1
  return { data: allRows.slice((current - 1) * pageSize, current * pageSize), success: true, total: allRows.length }
}

const mode = ref<'persist' | 'controlled'>('persist')

/** 受控示例：面板改动直接写回本地状态，刷新页面即丢失。 */
const controlled = ref<ProTableColumnsState>({
  channel: { show: false },
  owner: { fixed: 'left', order: 4 },
})

const summary = ref('（暂无）')

function onStateChange(state: ProTableColumnsState) {
  const keys = Object.entries(state)
    .filter(([, value]) => value && (value.show === false || value.order !== undefined || value.fixed))
    .map(([key]) => key)
  summary.value = keys.join('、') || '（暂无）'
}
</script>

<template>
  <ElRadioGroup v-model="mode" size="small" style="margin-bottom: 12px">
    <ElRadioButton value="persist">persistenceKey 持久化</ElRadioButton>
    <ElRadioButton value="controlled">受控 value</ElRadioButton>
  </ElRadioGroup>

  <ProTable
    v-if="mode === 'persist'"
    key="persist"
    row-key="id"
    header-title="本地保存列设置"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 5 }"
    :search="false"
    :columns-state="{ persistenceKey: 'pro-element-docs-orders', defaultValue: { channel: { show: false } }, onChange: onStateChange }"
    :options="{ density: false }"
  />
  <ProTable
    v-else
    key="controlled"
    v-model:columns-state="controlled"
    row-key="id"
    header-title="受控列设置"
    :columns="columns"
    :request="request"
    :pagination="{ pageSize: 5 }"
    :search="false"
    :options="{ density: false }"
  />

  <ElAlert type="info" :closable="false" style="margin-top: 12px" title="面板改动">
    <div class="state-line">持久化示例改过的列：<b>{{ summary }}</b></div>
    <div class="state-line">受控示例的 columnsState：<b>{{ JSON.stringify(controlled) }}</b></div>
  </ElAlert>
</template>

<style scoped>
.state-line {
  font-size: 12px;
  line-height: 1.8;
}
.state-line b {
  color: var(--el-color-primary);
}
</style>
