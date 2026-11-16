<script setup lang="ts">
import { ref } from 'vue'
import { ProField } from '@yang-labs/pro-element-plus'

const percent = ref(0.42)
const status = ref<'success' | 'error'>('success')

const statusEnum = {
  success: { text: '正常', status: 'success' },
  error: { text: '异常', status: 'error' },
  processing: { text: '处理中', status: 'processing' },
}
</script>

<template>
  <div>
    <h2>ProField 冒烟</h2>
    <el-space direction="vertical" fill :size="12" style="width: 480px">
      <div>text: <ProField value-type="text" value="张三" /></div>
      <div>money: <ProField value-type="money" :value="123456.789" /></div>
      <div>percent: <ProField value-type="percent" :value="0.4213" /></div>
      <div>date: <ProField value-type="date" value="2026-11-10" /></div>
      <div>dateTimeRange: <ProField value-type="dateTimeRange" :value="['2026-11-01 09:00:00', '2026-11-09 18:30:00']" /></div>
      <div>status: <ProField value-type="status" :value="status" :value-enum="statusEnum" /></div>
      <div>progress: <ProField value-type="progress" :value="72" /></div>
      <div>code: <ProField value-type="code" value="npm i @yang-labs/pro-element-plus" /></div>
      <div>empty: <ProField value-type="text" :value="undefined" /></div>
      <div>
        edit percent:
        <ProField v-model="percent" value-type="percent" mode="edit" label="完成率" />
        <span>{{ percent }}</span>
      </div>
      <div>
        edit status:
        <ProField v-model="status" value-type="select" mode="edit" label="状态" :value-enum="statusEnum" />
      </div>
    </el-space>
  </div>
</template>
