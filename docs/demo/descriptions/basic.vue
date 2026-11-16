<script setup lang="ts">
import { ProDescriptions } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '名称', dataIndex: 'name' },
  { title: '负责人', dataIndex: ['owner', 'name'] },
  { title: '状态', dataIndex: 'status', valueType: 'status', valueEnum: { open: { text: '进行中', status: 'Processing' }, closed: { text: '已关闭', status: 'Default' } } },
  { title: '预算', dataIndex: 'budget', valueType: 'money', hideInDescriptions: true },
  { title: '更新时间', dataIndex: 'updatedAt', valueType: 'dateTime' },
  { title: '标签', dataIndex: 'tags', valueType: 'tag', span: 2 },
  { title: '说明', dataIndex: 'desc', span: 3 },
]

const record = {
  name: '风控中心',
  owner: { name: '李明' },
  status: 'open',
  budget: 1284356.28,
  updatedAt: '2026-11-10 18:30:00',
  tags: ['核心链路', 'P0', '灰度中'],
  desc: '承接交易、营销两条业务线的实时风控决策，日均调用 1.2 亿次。',
}
</script>

<template>
  <ProDescriptions
    title="应用详情"
    tooltip="数据来源：CMDB 每日快照"
    :columns="columns"
    :data-source="record"
    :column="3"
    bordered
  >
    <template #extra>
      <ElButton size="small" text type="primary">编辑</ElButton>
    </template>
  </ProDescriptions>

  <ProDescriptions title="无框排列" :columns="columns" :data-source="record" :column="3" style="margin-top: 16px" />
</template>
