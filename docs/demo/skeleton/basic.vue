<script setup lang="ts">
import { ref } from 'vue'
import { ProSkeleton } from '@yang-labs/pro-element-plus'
import type { ProSkeletonSize } from '@yang-labs/pro-element-plus'

const rows = ref(4)
const columns = ref(4)
const size = ref<ProSkeletonSize>('default')
const active = ref(true)
</script>

<template>
  <div class="bar">
    <span>rows</span>
    <ElInputNumber v-model="rows" :min="1" :max="8" size="small" />
    <span>columns</span>
    <ElInputNumber v-model="columns" :min="2" :max="6" size="small" />
    <ElRadioGroup v-model="size" size="small">
      <ElRadioButton value="small">small</ElRadioButton>
      <ElRadioButton value="default">default</ElRadioButton>
      <ElRadioButton value="large">large</ElRadioButton>
    </ElRadioGroup>
    <ElCheckbox v-model="active">active（闪光）</ElCheckbox>
  </div>

  <ProSkeleton type="TABLE" :rows="rows" :columns="columns" :size="size" :active="active" />
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
