<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProForm, ProFormDateRange, ProFormText } from '@yang-labs/pro-element-plus'
import type { ProFormInstance } from '@yang-labs/pro-element-plus'

const formRef = ref<ProFormInstance>()
const output = ref('{}')

const initialValues = { name: '夜间对账', period: ['2026-11-01', '2026-11-05'] }

/** form-ref 是回调：挂载时把命令式实例交出来。 */
function onFormRef(instance: ProFormInstance) {
  formRef.value = instance
  instance.addValidator?.('name-length', (model) => (String(model.name ?? '').length <= 12 ? true : '规则名称最多 12 个字符'))
}

function onFinish(values: Record<string, any>) {
  output.value = JSON.stringify(values)
  ElMessage.success('提交完成，结果见下方')
}

function onValidateError(error: unknown) {
  output.value = JSON.stringify(error)
  ElMessage.error('校验未通过')
}

function read(key: 'raw' | 'format') {
  const form = formRef.value
  if (!form) return
  output.value = JSON.stringify(key === 'raw' ? form.getFieldsValue() : form.getFieldFormatValue(['name', 'period'], 'date'))
}

function write() {
  formRef.value?.setFieldsValue({ name: '大促熔断', period: ['2026-12-01', '2026-12-31'] })
}

async function check() {
  try {
    output.value = JSON.stringify(await formRef.value!.validate())
    ElMessage.success('整表校验通过')
  } catch (error) {
    ElMessage.error(`未通过：${Object.keys((error ?? {}) as Record<string, any>).join(' / ')}`)
  }
}
</script>

<template>
  <ProForm
    label-width="104px"
    :initial-values="initialValues"
    :form-ref="onFormRef"
    @finish="onFinish"
    @validate-error="onValidateError"
  >
    <ProFormText name="name" label="规则名称" :rules="[{ required: true, message: '请输入规则名称' }]" />
    <ProFormText name="owner" label="负责人" :initial-value="'李明'" />
    <ProFormDateRange name="period" label="生效区间" />
  </ProForm>

  <ElSpace class="actions" wrap>
    <ElButton @click="read('raw')">getFieldsValue</ElButton>
    <ElButton @click="read('format')">getFieldFormatValue</ElButton>
    <ElButton @click="write">setFieldsValue</ElButton>
    <ElButton @click="formRef?.resetFields()">resetFields</ElButton>
    <ElButton @click="formRef?.validateFields('owner')">validateFields</ElButton>
    <ElButton @click="formRef?.clearValidate()">clearValidate</ElButton>
    <ElButton @click="formRef?.scrollToField('period')">scrollToField</ElButton>
    <ElButton @click="check">validate</ElButton>
    <ElButton type="primary" @click="formRef?.submit()">submit</ElButton>
  </ElSpace>

  <ElAlert type="info" :closable="false" :title="`执行结果：${output}`" />
</template>

<style scoped>
.actions {
  margin: 12px 0;
}
</style>
