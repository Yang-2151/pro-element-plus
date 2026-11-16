<script setup lang="ts">
import { ref } from 'vue'
import { ProLayout } from '@yang-labs/pro-element-plus'
import type { MenuDataItem } from '@yang-labs/pro-element-plus'

const menuData: MenuDataItem[] = [
  { path: '/welcome', name: '欢迎', icon: 'HomeFilled' },
  {
    path: '/member',
    name: '会员管理',
    icon: 'User',
    children: [
      { path: 'list', name: '会员列表' },
      { path: 'levels', name: '等级配置' },
      { path: 'detail', name: '会员详情', hideInMenu: true },
    ],
  },
  {
    path: '/analysis',
    name: '数据分析',
    icon: 'TrendCharts',
    children: [
      { path: 'report', name: '报表中心' },
      { path: 'export', name: '导出任务' },
    ],
  },
  { path: '/setting', name: '系统设置', icon: 'Setting' },
]

const path = ref('/member/list')

function onMenuClick(item: MenuDataItem) {
  path.value = String(item.path ?? '/')
}
</script>

<template>
  <ProLayout
    title="ProElement 控制台"
    :menu-data="menuData"
    :path="path"
    bg-layout
    fixed-header
    :settings-drawer="false"
    :persist-settings="false"
    @menu-click="onMenuClick"
  >
    <template #actions>
      <ElButton text>使用文档</ElButton>
    </template>
    <template #rightContent>
      <ElAvatar :size="28">管</ElAvatar>
    </template>

    <div class="page">
      <h3 class="page__title">当前路由：{{ path }}</h3>
      <p class="page__text">
        选中态、面包屑与页面标题都由 <code>path</code> 做最长前缀匹配推导，点击菜单只抛出
        <code>menu-click</code>，组件本身不依赖 vue-router。
      </p>
      <ElAlert type="info" :closable="false" show-icon title="hideInMenu 的「会员详情」仍留在菜单数据里，只是不渲染。" />
    </div>
  </ProLayout>
</template>

<style scoped>
.page {
  padding: 24px;
}
.page__title {
  margin: 0 0 8px;
  font-size: 18px;
}
.page__text {
  margin: 0 0 16px;
  line-height: 1.7;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
