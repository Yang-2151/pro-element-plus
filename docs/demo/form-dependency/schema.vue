<script setup lang="ts">
import { h, type VNodeChild } from 'vue'
import { ProForm, ProFormDependency, ProFormField } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProFormInstance } from '@yang-labs/pro-element-plus'

// columns 形态：字段是否必填 / 是否可用，交给字段自己的 formItemProps、fieldProps 函数，
// 这两个函数拿到的是整份根 model，因此能读到依赖项。
const advancedColumns: ProColumns = [
  {
    title: '重试次数',
    dataIndex: 'retry',
    valueType: 'digit',
    width: 140,
    formItemProps: (form: Record<string, any>) => ({ required: form.mode === 'advanced' }),
    fieldProps: (form: Record<string, any>) => ({ disabled: form.mode !== 'advanced', min: 0, max: 10 }),
  },
  {
    title: '告警邮箱',
    dataIndex: 'mail',
    valueType: 'email',
    width: 200,
    formItemProps: (form: Record<string, any>) => ({ required: form.mode === 'advanced' }),
    fieldProps: (form: Record<string, any>) => ({ disabled: form.mode !== 'advanced' }),
  },
]

// 给了 columns 时，默认插槽与 render 都会被忽略；wait-all 再把整块压回去。
const gatedColumns: ProColumns = [
  { title: '负责人', dataIndex: 'ownerName', valueType: 'text', width: 160 },
  { title: '交接说明', dataIndex: 'handover', valueType: 'textarea', width: 240 },
]

// render 是无插槽时的替代写法：入参是 (values, form)。
function depRender(values: Record<string, any>, form?: ProFormInstance): VNodeChild {
  const snapshot = form?.getFieldsValue(['mode', 'retry']) ?? {}
  return h('div', { class: 'render-block' }, [
    h('span', {}, `mode = ${String(values.mode ?? '—')}`),
    h('span', {}, `retry = ${String(values.retry ?? '—')}`),
    h('code', {}, JSON.stringify(snapshot)),
  ])
}
</script>

<template>
  <ProForm :initial-values="{ mode: 'basic', name: '', retry: 0 }" :submitter="false">
    <ProFormField name="name" label="任务名称" :width="180" />
    <ProFormField name="mode" label="配置模式" value-type="radio" :value-enum="{ basic: '基础', advanced: '高级' }" />

    <h4 class="title">columns + 依赖驱动的必填</h4>
    <ProFormDependency :dependencies="['mode']" :columns="advancedColumns" />

    <h4 class="title">wait-all：两个依赖都有值才渲染这块 columns</h4>
    <ProFormDependency :dependencies="['name', 'mode']" :columns="gatedColumns" wait-all />

    <h4 class="title">render：不写插槽时的替代</h4>
    <ProFormDependency :dependencies="['mode', 'retry']" :render="depRender" />
  </ProForm>
</template>

<style scoped>
.title {
  margin: 14px 0 6px;
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
:deep(.render-block) {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
:deep(.render-block code) {
  color: var(--el-color-primary);
}
</style>
