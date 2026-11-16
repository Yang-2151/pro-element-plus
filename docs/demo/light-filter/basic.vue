<script setup lang="ts">
import { reactive, ref } from 'vue'
import { LightFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

// 只有「能筛」的列会进轻量条：textarea / option / index 这类被 searchColumnsOf 直接丢掉。
const columns: ProColumns = [
  { title: '关键字', dataIndex: 'keyword' },
  { title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: { open: '进行中', done: '已完成', closed: '已关闭' } },
  { title: '负责人', dataIndex: 'owner', valueType: 'select', valueEnum: { chen: '陈工', li: '李工', wang: '王工' } },
  { title: '优先级', dataIndex: 'priority', valueType: 'radio', valueEnum: { high: '高', middle: '中', low: '低' } },
  { title: '上线日期', dataIndex: 'launch', valueType: 'date' },
  { title: '是否灰度', dataIndex: 'gray', valueType: 'switch' },
  { title: '需求描述', dataIndex: 'detail', valueType: 'textarea' },
  { title: '内部备注', dataIndex: 'note', search: false },
]

const values = ref<Record<string, any>>({ status: 'open' })
// initialValues 只当「改动基线」用：与基线不同的条件才会亮出小圆点。
const initial: Record<string, any> = { status: 'open' }
const committed = reactive<Record<string, any>>({})
const log = reactive<string[]>([])

function pushLog(name: string, payload: Record<string, any>) {
  log.unshift(`${name} · ${JSON.stringify(payload)}`)
  if (log.length > 4) log.length = 4
}

function onChange(next: Record<string, any>) {
  Object.keys(committed).forEach((key) => delete committed[key])
  Object.assign(committed, next)
  pushLog('change', next)
}

function onReset(next: Record<string, any>) {
  pushLog('reset', next)
}

function onSubmit(next: Record<string, any>) {
  pushLog('submit', next)
}
</script>

<template>
  <LightFilter
    v-model="values"
    :columns="columns"
    :initial-values="initial"
    @change="onChange"
    @reset="onReset"
    @submit="onSubmit"
  />

  <ElDivider content-position="left">浮层里点「确定」之后的事件</ElDivider>
  <pre class="payload">{{ JSON.stringify(committed, null, 2) }}</pre>
  <div class="log">
    <div v-for="(line, index) in log" :key="index" class="log__line">{{ line }}</div>
  </div>
</template>

<style scoped>
.payload {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}

.log {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log__line {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
