<script setup lang="ts">
import { ref } from 'vue'
import { ProDescriptions } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProCoreActionType, ProDescriptionsRequest } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '实例', dataIndex: 'name', copyable: true },
  { title: '环境', dataIndex: 'env', valueType: 'tag' },
  { title: '规格', dataIndex: 'spec' },
  { title: '创建时间', dataIndex: 'createdAt', valueType: 'dateTime' },
  { title: '健康检查', dataIndex: 'health', valueType: 'status', valueEnum: { ok: { text: '正常', status: 'Success' }, warn: { text: '抖动', status: 'Warning' } } },
  { title: '备注', dataIndex: 'remark', span: 3, search: false },
]

const env = ref<'prod' | 'gray'>('prod')

/** 列表 dataSource 会为每条记录渲染一个块，请求返回单对象或数组都可以。 */
const request: ProDescriptionsRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 240))
  const list =
    params.env === 'gray'
      ? [{ id: 'g-1', name: 'app-gray-01', env: '灰度', spec: '4 核 8 G', createdAt: '2026-11-09 10:12:00', health: 'warn', remark: '承接 5% 流量' }]
      : [
          { id: 'p-1', name: 'app-prod-01', env: '生产', spec: '8 核 16 G', createdAt: '2026-11-01 09:00:00', health: 'ok', remark: '主链路' },
          { id: 'p-2', name: 'app-prod-02', env: '生产', spec: '8 核 16 G', createdAt: '2026-11-02 09:30:00', health: 'ok', remark: '同可用区备用' },
        ]
  return { data: list, success: true }
}

const descriptionsAction = ref<ProCoreActionType>()
</script>

<template>
  <ElRadioGroup v-model="env" size="small" style="margin-bottom: 12px">
    <ElRadioButton value="prod">生产环境</ElRadioButton>
    <ElRadioButton value="gray">灰度环境</ElRadioButton>
  </ElRadioGroup>

  <ProDescriptions
    title="实例清单"
    :columns="columns"
    :request="request"
    :params="{ env }"
    :column="3"
    row-key="id"
    :action-ref="(value) => (descriptionsAction = value)"
    bordered
  >
    <template #extra>
      <ElButton size="small" text type="primary" @click="descriptionsAction?.reload?.()">重新载入</ElButton>
    </template>
  </ProDescriptions>
</template>
