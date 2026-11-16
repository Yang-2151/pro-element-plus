<script setup lang="ts">
import { h, ref } from 'vue'
import { ElButton, ElMessage, ElSpace } from 'element-plus'
import { ProForm, ProFormText } from '@yang-labs/pro-element-plus'
import type { ProFormSubmitterProps } from '@yang-labs/pro-element-plus'

const form = ref<Record<string, any>>({})
const busy = ref(false)

const labels: ProFormSubmitterProps = {
  searchConfig: { submitText: '保存草稿', resetText: '清空', submitTooltip: '校验通过后提交', resetTooltip: '回到 initial-values' },
  resetButtonProps: { plain: true },
}

const withRender: ProFormSubmitterProps = {
  render: (submitDom, resetDom) =>
    h(ElSpace, null, () => [
      resetDom,
      h(ElButton, { type: 'warning', onClick: () => ElMessage.info('已存入本地草稿') }, () => '存草稿'),
      submitDom,
    ]),
}

async function onFinish() {
  busy.value = true
  await new Promise((resolve) => setTimeout(resolve, 600))
  busy.value = false
  ElMessage.success('提交完成')
}
</script>

<template>
  <ElDivider content-position="left">searchConfig / resetButtonProps</ElDivider>

  <ProForm v-model="form" label-width="88px" :submitter="labels" @finish="onFinish">
    <ProFormText name="name" label="名称" :required="true" />
  </ProForm>

  <ElDivider content-position="left">submitButtonProps.disabled</ElDivider>

  <ProForm
    v-model="form"
    label-width="88px"
    :submitter="{ submitButtonProps: { disabled: !form.name, type: 'success' }, searchConfig: { submitText: '发布' } }"
    @finish="onFinish"
  >
    <ProFormText name="name" label="名称" />
  </ProForm>

  <ElDivider content-position="left">render 接管整排按钮</ElDivider>

  <ProForm v-model="form" label-width="88px" :submitter="withRender" @finish="onFinish">
    <ProFormText name="name" label="名称" />
  </ProForm>

  <ElDivider content-position="left">submitter 插槽（优先级高于 render）</ElDivider>

  <ProForm v-model="form" label-width="88px" :submitter="withRender" @finish="onFinish">
    <ProFormText name="name" label="名称" />
    <template #submitter="{ submit, reset, loading }">
      <ElSpace>
        <ElButton @click="reset">重置</ElButton>
        <ElButton type="primary" :loading="loading" @click="submit">插槽提交</ElButton>
      </ElSpace>
    </template>
  </ProForm>

  <ElDivider content-position="left">submitter: false</ElDivider>

  <ProForm v-model="form" label-width="88px" :submitter="false">
    <ProFormText name="name" label="名称" />
    <ElButton type="primary" :loading="busy" @click="onFinish()">外部提交</ElButton>
  </ProForm>
</template>
