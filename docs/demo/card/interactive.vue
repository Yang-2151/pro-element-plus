<script setup lang="ts">
import { ref } from 'vue'
import { ProCard } from '@yang-labs/pro-element-plus'
import { Bell, Download, Share } from '@element-plus/icons-vue'

const collapsed = ref(false)
const loading = ref<false | 'Skeleton' | 'Spin'>('Skeleton')
const checked = ref(true)
const log = ref('—')
const checkedLog = ref('已选中')

const actions = [
  { title: '导出报表', description: 'CSV / XLSX', icon: Download, onClick: () => (log.value = '导出报表') },
  { title: '订阅更新', icon: Bell, onClick: () => (log.value = '订阅更新') },
  { title: '分享', icon: Share, disabled: true, onClick: () => (log.value = '分享') },
]

function onCollapse(next: boolean) {
  log.value = next ? '折叠' : '展开'
}

function onCheckedChange(next: boolean) {
  checkedLog.value = next ? '已选中' : '已取消'
}
</script>

<template>
  <ProCard
    v-model:collapsed="collapsed"
    title="整块头部可折叠"
    sub-title="collapsible = true"
    collapsible
    bordered
    header-bordered
    @collapse="onCollapse"
  >
    <p class="text">折叠后根节点带上 <code>pro-card--collapsed</code>，头部保留、正文与底栏一起不渲染；箭头随状态旋转。</p>
  </ProCard>

  <ProCard title="仅图标折叠" collapsible="icon" default-collapsed ghost style="margin-top: 16px">
    <p class="text"><code>collapsible="icon"</code> 时只有右侧箭头响应点击，点标题不再误触折叠；<code>default-collapsed</code> 决定初始状态。</p>
  </ProCard>

  <ProCard title="载入与底部操作" bordered style="margin-top: 16px" :loading="loading" :actions="actions">
    <template #extra>
      <ElRadioGroup v-model="loading" size="small">
        <ElRadioButton :value="false">关闭</ElRadioButton>
        <ElRadioButton value="Skeleton">骨架</ElRadioButton>
        <ElRadioButton value="Spin">遮罩</ElRadioButton>
      </ElRadioGroup>
    </template>
    <p class="text">最近一次点击：<b>{{ log }}</b>；<code>Skeleton</code> 用 <code>ElSkeleton</code> 顶掉正文，<code>Spin</code> 保留正文并叠加转圈。</p>
  </ProCard>

  <ProCard
    v-model:checked="checked"
    title="可选中卡片"
    sub-title="checked"
    bordered
    hoverable
    style="margin-top: 16px"
    @checked-change="onCheckedChange"
  >
    <p class="text">点击卡片任意处切换选中：<b>{{ checked ? '选中' : '未选中' }}</b>，回调收到 <code>{{ checkedLog }}</code>。</p>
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
