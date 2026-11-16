<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElButton, ElMessage, ElTag } from 'element-plus'
import { StepsForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const firstColumns: ProColumns = [{ title: '申请编号', dataIndex: 'code', valueType: 'text', formItemProps: { required: true } }]
const secondColumns: ProColumns = [{ title: '申请人', dataIndex: 'applicant', valueType: 'text', formItemProps: { required: true } }]
const thirdColumns: ProColumns = [{ title: '附件说明', dataIndex: 'note', valueType: 'textarea' }]

// v-model:current 让外部按钮也能直接跳步（绕过「只能跳到走过的步」这条限制）。
const current = ref(0)
const events = reactive<string[]>([])

// 组件 expose 出来的命令式句柄：next / prev / goTo / reset。
interface StepsFormHandle {
  next: () => Promise<void>
  prev: () => void
  goTo: (target: number | string) => void
  reset: () => void
}
const handle = ref<StepsFormHandle>()
function setHandle(el: unknown) {
  handle.value = (el as StepsFormHandle | null) ?? undefined
}

function onChange(next: number) {
  events.unshift(`change → ${next}`)
}

function onStepsChange(next: number) {
  events.unshift(`on-steps-change → ${next}`)
}

function jumpDirectly(step: number) {
  current.value = step
  ElMessage.info(`直接写入 v-model:current = ${step}`)
}
</script>

<template>
  <StepsForm :ref="setHandle" v-model:current="current" :on-steps-change="onStepsChange" @change="onChange">
    <StepsForm.StepForm name="account" title="申请信息" :columns="firstColumns" :submitter="false" />
    <StepsForm.StepForm name="profile" title="申请人" :columns="secondColumns" :submitter="false" />
    <StepsForm.StepForm name="confirm" title="附件" :columns="thirdColumns" :submitter="false" />
  </StepsForm>

  <div class="panel">
    <div class="panel__row">
      <ElButton size="small" @click="handle?.prev()">上一步（next/prev）</ElButton>
      <ElButton size="small" @click="handle?.next()">下一步</ElButton>
      <ElButton size="small" @click="handle?.goTo('profile')">goTo('profile')</ElButton>
      <ElButton size="small" @click="handle?.goTo(2)">goTo(2)</ElButton>
      <ElButton size="small" @click="handle?.reset()">reset()</ElButton>
    </div>
    <div class="panel__row">
      <ElButton size="small" @click="jumpDirectly(0)">current = 0</ElButton>
      <ElButton size="small" @click="jumpDirectly(1)">current = 1</ElButton>
      <ElButton size="small" @click="jumpDirectly(2)">current = 2</ElButton>
    </div>
    <div class="panel__state">
      受控值：<code>{{ current }}</code>
      <ElTag v-for="(item, index) in events.slice(0, 4)" :key="index" size="small" class="event">{{ item }}</ElTag>
    </div>
  </div>
</template>

<style scoped>
.panel {
  margin-top: 16px;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
}
.panel__row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.panel__row + .panel__row {
  margin-top: 8px;
}
.panel__state {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.panel__state code {
  color: var(--el-color-primary);
}
.event {
  margin-left: 4px;
}
</style>
