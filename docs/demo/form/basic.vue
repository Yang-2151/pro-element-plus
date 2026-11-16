<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProForm, ProFormField } from '@yang-labs/pro-element-plus'

const levels = { P0: 'P0 阻断', P1: 'P1 严重', P2: 'P2 一般' }
const nameRules = [{ required: true, message: '请输入规则名称' }]

const horizontal = ref<Record<string, any>>({ name: '设备指纹', level: 'P1', quota: 1200 })
const vertical = ref<Record<string, any>>({ name: '', note: '' })
const inline = ref<Record<string, any>>({ owner: '李明', notify: true })
const locked = ref(false)

function onFinish(values: Record<string, any>) {
  ElMessage.success(`已提交 ${JSON.stringify(values)}`)
}
</script>

<template>
  <ElDivider content-position="left">horizontal：label-width + label-align</ElDivider>

  <ProForm v-model="horizontal" label-width="104px" label-align="left" :initial-values="{ quota: 800 }" @finish="onFinish">
    <ProFormField name="name" label="规则名称" value-type="text" :rules="nameRules" />
    <ProFormField name="level" label="风险等级" value-type="select" :value-enum="levels" />
    <ProFormField name="quota" label="命中额度" value-type="digit" :field-props="{ min: 0, max: 9999 }" />
  </ProForm>

  <ElDivider content-position="left">vertical + hide-required-mark</ElDivider>

  <ProForm v-model="vertical" layout="vertical" hide-required-mark @finish="onFinish">
    <ProFormField name="name" label="规则名称" value-type="text" :rules="nameRules" />
    <ProFormField name="note" label="备注" value-type="textarea" :field-props="{ autosize: { minRows: 2, maxRows: 4 }, maxlength: 120 }" />
  </ProForm>

  <ElDivider content-position="left">inline + size + disabled</ElDivider>

  <ElCheckbox v-model="locked" class="lock">整表禁用</ElCheckbox>
  <ProForm v-model="inline" layout="inline" size="small" :disabled="locked" @finish="onFinish">
    <ProFormField name="owner" label="负责人" value-type="text" :rules="nameRules" />
    <ProFormField name="notify" label="通知" value-type="switch" />
  </ProForm>
</template>

<style scoped>
.lock {
  margin-bottom: 12px;
}
</style>
