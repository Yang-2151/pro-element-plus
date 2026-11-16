<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const templates = { T1: '满 100 减 20', T2: '满 200 减 50' }
const kinds = { coupon: '优惠券', cash: '现金券' }

const columns: ProColumns = [
  { valueType: 'divider', title: '基础信息' },
  { title: '活动名称', dataIndex: 'name', valueType: 'text', formItemProps: { required: true } },
  { title: '活动类型', dataIndex: 'kind', valueType: 'radio', valueEnum: kinds, initialValue: 'coupon' },
  {
    valueType: 'dependency',
    dependencies: ['kind'],
    columns: (_schema, config) =>
      config.record.kind === 'cash'
        ? [{ title: '充值档位', dataIndex: 'level', valueType: 'digit', fieldProps: { min: 1, max: 9 } }]
        : [{ title: '券模板', dataIndex: 'template', valueType: 'select', valueEnum: templates }],
  },
  {
    title: '生效时间',
    valueType: 'group',
    columns: [
      { title: '开始', dataIndex: 'startAt', valueType: 'dateTime', fieldProps: { valueFormat: 'YYYY-MM-DD HH:mm:ss' } },
      { title: '结束', dataIndex: 'endAt', valueType: 'dateTime', fieldProps: { valueFormat: 'YYYY-MM-DD HH:mm:ss' } },
    ],
  },
  {
    title: '联系人',
    dataIndex: 'contact',
    valueType: 'object',
    columns: [
      { title: '姓名', dataIndex: 'name', valueType: 'text' },
      { title: '电话', dataIndex: 'phone', valueType: 'text' },
    ],
  },
  {
    title: '发放明细',
    dataIndex: 'items',
    valueType: 'formList',
    creatorRecord: () => ({ sku: '', count: 1 }),
    columns: [
      { title: 'SKU', dataIndex: 'sku', valueType: 'text' },
      { title: '数量', dataIndex: 'count', valueType: 'digit' },
    ],
  },
]

const form = ref<Record<string, any>>({})
</script>

<template>
  <ProForm v-model="form" label-width="96px" :columns="columns" />

  <ElAlert type="info" :closable="false" :title="`model：${JSON.stringify(form)}`" />
</template>

<style scoped>
:deep(.pro-form-list__item) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
}
:deep(.pro-form-group),
:deep(.pro-form-scope) {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}
</style>
