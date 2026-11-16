<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProCard } from '@yang-labs/pro-element-plus'
import { Connection } from '@element-plus/icons-vue'
import type { ProCardTabItem } from '@yang-labs/pro-element-plus'

const items = ref<ProCardTabItem[]>([
  { key: 'basic', label: '基础信息' },
  { key: 'network', label: '网络配置', icon: Connection },
  { key: 'audit', label: '审计日志', disabled: true },
])
const active = ref<string | number>('basic')

/** 可编辑标签：items 数组保持响应式，新增/删除只要改数组本身。 */
const editItems = ref<ProCardTabItem[]>([
  { key: 'a', label: '报表 A' },
  { key: 'b', label: '报表 B', closable: true },
])
let seq = 0
const tabs = computed(() => ({ items: editItems.value, editable: true, type: 'card' as const }))

function addTab() {
  seq += 1
  editItems.value.push({ key: `new-${seq}`, label: `报表 ${seq}`, closable: true })
}

function removeTab(key: string | number, index: number) {
  editItems.value.splice(index, 1)
  if (active.value === key) active.value = editItems.value[0]?.key ?? ''
}
</script>

<template>
  <ProCard
    title="标签页在头部"
    header-bordered
    bordered
    :tabs="{ items, onChange: (key: string | number) => (active = key) }"
  >
    <ProCard :col-span="24" title="基础信息">
      <p class="text">第 i 个直接子 <code>ProCard</code> 即第 i 个标签面板，非激活的那几个不会渲染。</p>
    </ProCard>
    <ProCard :col-span="24" title="网络配置">
      <p class="text">当前激活 key：<b>{{ active }}</b>，切换由 <code>tabs.onChange</code> 回写，也可用 <code>v-model:active-key</code>。</p>
    </ProCard>
    <ProCard :col-span="24" title="审计日志">
      <p class="text">这一项被 <code>disabled</code> 拦住了，点不动。</p>
    </ProCard>
  </ProCard>

  <ProCard title="可编辑标签" bordered style="margin-top: 16px" :tabs="tabs" @tab-add="addTab" @tab-remove="removeTab">
    <template #tabsExtra>
      <ElButton size="small" text type="primary" @click="addTab">新增</ElButton>
    </template>
    <ProCard v-for="item in editItems" :key="String(item.key)" :col-span="24" :title="String(item.label)">
      <p class="text">面板 <code>{{ item.key }}</code>，关闭按钮由 <code>tabs.editable</code> + <code>closable</code> 决定。</p>
    </ProCard>
  </ProCard>
</template>

<style scoped>
.text {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-regular);
}
</style>
