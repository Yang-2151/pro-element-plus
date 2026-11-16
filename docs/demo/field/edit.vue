<script setup lang="ts">
import { reactive } from 'vue'
import { ProField } from '@yang-labs/pro-element-plus'

const form = reactive({
  name: 'ProElement',
  count: 12,
  ratio: 0.36,
  level: 4,
  state: 'running',
  tags: ['vue', 'element-plus'],
  date: '2026-11-10',
  range: ['2026-11-01', '2026-11-10'],
  enabled: true,
})

const stateEnum = {
  running: { text: '运行中', status: 'Processing' },
  success: { text: '成功', status: 'Success' },
  failed: { text: '失败', status: 'Error' },
}

const tagEnum = {
  vue: 'Vue',
  'element-plus': 'Element Plus',
  vite: 'Vite',
  typescript: 'TypeScript',
}
</script>

<template>
  <div class="grid">
    <label>
      <span>文本</span>
      <ProField v-model="form.name" mode="edit" value-type="text" />
    </label>
    <label>
      <span>数字</span>
      <ProField v-model="form.count" mode="edit" value-type="digit" />
    </label>
    <label>
      <span>百分比</span>
      <ProField v-model="form.ratio" mode="edit" value-type="percent" />
    </label>
    <label>
      <span>评分</span>
      <ProField v-model="form.level" mode="edit" value-type="rate" />
    </label>
    <label>
      <span>状态</span>
      <ProField v-model="form.state" mode="edit" value-type="select" :value-enum="stateEnum" />
    </label>
    <label>
      <span>标签</span>
      <ProField v-model="form.tags" mode="edit" value-type="multiSelect" :value-enum="tagEnum" />
    </label>
    <label>
      <span>日期</span>
      <ProField v-model="form.date" mode="edit" value-type="date" />
    </label>
    <label>
      <span>日期区间</span>
      <ProField v-model="form.range" mode="edit" value-type="dateRange" />
    </label>
    <label>
      <span>开关</span>
      <ProField v-model="form.enabled" mode="edit" value-type="switch" />
    </label>
  </div>

  <pre class="dump">{{ JSON.stringify(form, null, 2) }}</pre>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(280px, 1fr));
  gap: 12px 20px;
}
.grid label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.grid label > span {
  flex: none;
  width: 64px;
}
.dump {
  margin-top: 16px;
  padding: 12px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
  font-size: 12px;
  line-height: 1.6;
  overflow: auto;
}
</style>
