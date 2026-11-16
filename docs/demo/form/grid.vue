<script setup lang="ts">
import { ref } from 'vue'
import { ProForm, ProFormDateRange, ProFormSelect, ProFormText, ProFormTextArea } from '@yang-labs/pro-element-plus'

const regions = { hz: '华东', bj: '华北', sz: '华南' }
const owners = [
  { label: '李明', value: 'liming' },
  { label: '王芳', value: 'wangfang' },
]

const form = ref<Record<string, any>>({})
const plain = ref<Record<string, any>>({})
</script>

<template>
  <ProForm v-model="form" grid label-width="96px" :row-props="{ gutter: 24 }" :col-props="{ span: 12 }">
    <ProFormText name="name" label="活动名称" :col-props="{ span: 24 }" :required="true" />
    <ProFormSelect name="region" label="投放区域" :value-enum="regions" />
    <ProFormSelect name="owner" label="负责人" :value-enum="owners" :col-props="{ span: 12, offset: 0 }" />
    <ProFormDateRange name="period" label="投放周期" :col-props="{ span: 12 }" />
    <ProFormText name="budget" label="日预算" :col-props="{ xs: 24, sm: 12, md: 8, span: 6 }" />
    <ProFormTextArea name="note" label="备注" :col-props="{ span: 18 }" />
  </ProForm>

  <ElDivider content-position="left">关闭 grid：col-props 不再生效</ElDivider>

  <ProForm v-model="plain" label-width="96px">
    <ProFormText name="name" label="活动名称" :col-props="{ span: 12 }" />
    <ProFormSelect name="region" label="投放区域" :value-enum="regions" />
  </ProForm>
</template>
