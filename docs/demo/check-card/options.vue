<script setup lang="ts">
import { h, ref } from 'vue'
import { CheckCardGroup } from '@yang-labs/pro-element-plus'
import type { ProCheckCardOption } from '@yang-labs/pro-element-plus'

/** avatar / extra / content 允许字符串、VNode 或返回节点的函数；这里用函数避免外链图片。 */
function chip(text: string, color: string) {
  return () =>
    h(
      'span',
      { style: { display: 'grid', placeItems: 'center', width: '100%', height: '100%', borderRadius: '50%', background: color, color: '#fff', fontSize: '12px' } },
      text,
    )
}

const options: ProCheckCardOption[] = [
  { value: 'mysql', title: 'RDS MySQL 8.0', description: '高可用版，双节点热备', avatar: chip('SQL', '#409eff'), content: '4 核 8 G / 200 G', extra: '￥1.86/时' },
  { value: 'pg', title: 'RDS PostgreSQL 16', description: '含 PostGIS 插件', avatar: chip('PG', '#6d28d9'), content: '4 核 16 G / 500 G', extra: '￥2.40/时' },
  { value: 'redis', title: 'Redis 7 集群版', description: '分片可横向扩展', avatar: chip('RD', '#e6432d'), content: '8 G × 3 分片', extra: '￥1.02/时' },
  { value: 'mongo', title: 'MongoDB 7', description: '暂不可选', disabled: true },
  { value: 'es', title: 'Elasticsearch', loading: true },
]

const selected = ref<Array<string | number>>(['mysql'])
</script>

<template>
  <CheckCardGroup v-model="selected" multiple :options="options" :col-span="8" :gap="[12, 12]" />
  <div class="state">
    <ElText size="small">已选：<b>{{ selected.length ? selected.join('、') : '空' }}</b></ElText>
    <ElButton size="small" text type="primary" @click="selected = ['mysql']">重置</ElButton>
  </div>
</template>

<style scoped>
.state {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}
</style>
