<script setup lang="ts">
import { reactive, ref } from 'vue'
import { PageContainer } from '@yang-labs/pro-element-plus'
import type { PageContainerTabItem } from '@yang-labs/pro-element-plus'

const tabList: PageContainerTabItem[] = [
  { key: 'basic', tab: '基础信息', icon: 'User' },
  { key: 'trade', tab: '交易记录' },
  { key: 'log', tab: '操作日志', disabled: true },
]

const activeKey = ref<string | number>('basic')

/** 新写法：`tabs.activeKey` 受控，切换时在 `onChange` 里回写。 */
const tabs = reactive<{ items: PageContainerTabItem[]; activeKey: string | number; onChange: (key: string | number) => void }>({
  items: [
    { key: 'detail', label: '账号详情' },
    { key: 'bind', label: '绑定关系' },
    { key: 'risk', label: '风控策略', closable: true },
  ],
  activeKey: 'detail',
  onChange: (key: string | number) => {
    tabs.activeKey = key
  },
})
</script>

<template>
  <PageContainer v-model:tab-active-key="activeKey" title="会员 1024" :tab-list="tabList">
    <div class="panel">
      <b>{{ activeKey }}</b>
      <p>面板内容由 <code>default</code> 插槽渲染，按 activeKey 切换即可。</p>
    </div>
  </PageContainer>

  <ElDivider />

  <PageContainer title="账号安全" ghost :tabs="tabs">
    <template #tabBarExtraContent>
      <ElButton size="small" text>管理标签</ElButton>
    </template>
    <div class="panel">
      <b>{{ tabs.activeKey }}</b>
      <p>这里的选中态由 <code>tabs.activeKey</code> + <code>tabs.onChange</code> 完全受控。</p>
    </div>
  </PageContainer>
</template>

<style scoped>
.panel {
  padding: 16px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 13px;
}
.panel b {
  display: inline-block;
  margin-bottom: 6px;
  color: var(--el-color-primary);
}
.panel p {
  margin: 0;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
