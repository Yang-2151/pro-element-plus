<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProForm } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProRequest } from '@yang-labs/pro-element-plus'

const regions = { hz: '华东', bj: '华北', sz: '华南' }
const staff = [
  { id: 'u-1', name: '李明', region: 'hz' },
  { id: 'u-2', name: '王芳', region: 'hz' },
  { id: 'u-3', name: '陈周', region: 'bj' },
  { id: 'u-4', name: '孙倩', region: 'sz' },
]

/** 只有静态 valueEnum 缺省时 request 才会执行；params 参与缓存 key，同 key 复用上一次结果。 */
const loadOwners: ProRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 300))
  const list = staff.filter((item) => item.region === params.region)
  return { data: list.map((item) => ({ label: item.name, value: item.id })), success: true }
}

const form = ref<Record<string, any>>({ region: 'hz' })

const columns = computed<ProColumns>(() => [
  { title: '区域', dataIndex: 'region', valueType: 'select', valueEnum: regions },
  { title: '负责人', dataIndex: 'owner', valueType: 'select', request: loadOwners, params: { region: form.value.region } },
  { title: '备份负责人', dataIndex: 'backup', valueType: 'multiSelect', request: loadOwners, params: { region: form.value.region }, fieldProps: { max: 2 } },
  { title: '优先级', dataIndex: 'priority', valueType: 'select', valueEnum: () => ({ high: '高', low: '低' }) },
])
</script>

<template>
  <ProForm v-model="form" label-width="112px" :columns="columns" />

  <ElAlert type="info" :closable="false" :title="`model：${JSON.stringify(form)}`" />
</template>
