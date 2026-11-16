<script setup lang="ts">
import { h, ref, type VNodeChild } from 'vue'
import { ElButton, ElMessage, ElTag } from 'element-plus'
import { StepsForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const basicColumns: ProColumns = [
  { title: '规则名称', dataIndex: 'name', valueType: 'text', formItemProps: { required: true } },
  { title: '负责人', dataIndex: 'owner', valueType: 'text' },
]

const detailColumns: ProColumns = [
  { title: '阈值', dataIndex: 'threshold', valueType: 'digit' },
  { title: '说明', dataIndex: 'memo', valueType: 'textarea' },
]

const current = ref(0)
const drafts = ref<string[]>([])

// 竖排 + 小尺寸：direction / size 直接转给 ElSteps。
const stepsRender = (dom: VNodeChild, info: { current: number }): VNodeChild =>
  h('div', { class: 'steps-head' }, [
    h('div', { class: 'steps-head__label' }, `当前第 ${info.current + 1} 步`),
    h('div', {}, [dom]),
  ])

// 导航对重写：dom 里是现成的 上一步 / 下一步（最后一步是「确认」），第二个参数是「下一步」的动作。
const submitterRender = (dom: { prev: VNodeChild; next: VNodeChild }, onSubmit: () => void): VNodeChild =>
  h('div', { class: 'steps-actions' }, [
    h(ElButton, { onClick: saveDraft }, () => '保存草稿'),
    h('div', { class: 'steps-actions__right' }, [dom.prev, dom.next]),
    // onSubmit 与 next 按钮等价，校验通过后进入下一步。
    h(ElButton, { disabled: current.value === 1, onClick: onSubmit }, () => '跳过本页'),
  ])

// form 节点已经含 head + body + 导航对，这里只在其后追加内容。
const stepsFormRender = (form: VNodeChild, _actions: VNodeChild): VNodeChild =>
  h('div', { class: 'steps-shell' }, [form, h('p', { class: 'steps-tip' }, 'clickable: false 时，点步骤条不会跳步。')])

function saveDraft() {
  drafts.value.unshift(`草稿 ${drafts.value.length + 1}`)
  ElMessage.info('草稿已保存（演示数据）')
}

// 最后一步点「确认」时触发，入参是全部步骤合并后的值。
function submit(values: Record<string, any>) {
  ElMessage.success(`提交：${JSON.stringify(values)}`)
  return true
}
</script>

<template>
  <StepsForm
    v-model:current="current"
    direction="vertical"
    size="small"
    :clickable="false"
    :steps-render="stepsRender"
    :steps-form-render="stepsFormRender"
    :submitter="{
      prevText: '返回上一步',
      nextText: '下一步',
      submitText: '确认',
      render: submitterRender,
    }"
    :on-finish="submit"
  >
    <StepsForm.StepForm title="基本信息" description="名称与负责人" :columns="basicColumns" :submitter="false" />
    <StepsForm.StepForm title="规则明细" description="阈值与说明" :columns="detailColumns" :submitter="false" />
  </StepsForm>

  <div class="hint">
    <div>当前步骤（v-model:current）：<code>{{ current }}</code></div>
    <div class="drafts">
      <ElTag v-for="(item, index) in drafts" :key="index" size="small">{{ item }}</ElTag>
    </div>
  </div>
</template>

<style scoped>
.steps-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 12px;
}
.steps-head__label {
  padding-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.steps-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
}
.steps-actions__right {
  display: flex;
  gap: 8px;
}
.steps-tip {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
.drafts {
  display: flex;
  gap: 6px;
  margin-top: 6px;
}
</style>
