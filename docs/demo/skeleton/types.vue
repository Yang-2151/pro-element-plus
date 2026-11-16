<script setup lang="ts">
import { ProSkeleton } from '@yang-labs/pro-element-plus'
import type { ProSkeletonType } from '@yang-labs/pro-element-plus'

const groups: Array<{ type: ProSkeletonType; label: string; rows: number; columns: number }> = [
  { type: 'LIST', label: 'LIST —— 头像 + 两行文字 + 操作位', rows: 3, columns: 4 },
  { type: 'DESCRIBED', label: 'DESCRIBED —— 标签/值成对，列数上限 3', rows: 3, columns: 3 },
  { type: 'CARD_LIST', label: 'CARD_LIST —— 卡片墙', rows: 2, columns: 3 },
  { type: 'DEFAULT', label: 'DEFAULT —— 标题 + 段落（rows 至少 2）', rows: 2, columns: 4 },
]
</script>

<template>
  <div class="wrap">
    <section v-for="group in groups" :key="group.type" class="block">
      <h4 class="label">{{ group.label }}</h4>
      <ProSkeleton :type="group.type" :rows="group.rows" :columns="group.columns" />
    </section>
  </div>
</template>

<style scoped>
.wrap {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}
.block {
  min-width: 0;
}
.label {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
}
@media (max-width: 768px) {
  .wrap {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
