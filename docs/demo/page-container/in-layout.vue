<script setup lang="ts">
import { ref } from 'vue'
import { PageContainer, ProLayout } from '@yang-labs/pro-element-plus'
import type { MenuDataItem } from '@yang-labs/pro-element-plus'

const menuData: MenuDataItem[] = [
  { path: '/welcome', name: '欢迎', icon: 'HomeFilled' },
  {
    path: '/member',
    name: '会员管理',
    icon: 'User',
    children: [
      { path: 'list', name: '会员列表', children: [{ path: 'detail', name: '会员详情' }] },
      { path: 'level', name: '等级配置' },
    ],
  },
  { path: '/setting', name: '系统设置', icon: 'Setting' },
]

const path = ref('/member/list/detail')

function onMenuClick(item: MenuDataItem) {
  path.value = String(item.path ?? '/')
}
</script>

<template>
  <div class="shell">
    <div class="bar">
      <ElText size="small">模拟路由</ElText>
      <ElTag type="primary" effect="plain">{{ path }}</ElTag>
      <ElText size="small" type="info">点面包屑同样抛出 menu-click，由这里回写 path</ElText>
    </div>

    <div class="frame">
      <ProLayout
        title="ProElement 控制台"
        :menu-data="menuData"
        :path="path"
        :settings-drawer="false"
        :persist-settings="false"
        @menu-click="onMenuClick"
      >
        <PageContainer sub-title="最近 7 天注册">
          <template #extra>
            <ElButton size="small">返回列表</ElButton>
            <ElButton size="small" type="primary">编辑资料</ElButton>
          </template>
          <div class="body">
            <p>
              标题与面包屑都没有写在 <code>PageContainer</code> 上——它们从外层
              <code>ProLayout</code> 的匹配结果继承而来。
            </p>
          </div>
        </PageContainer>
      </ProLayout>
    </div>
  </div>
</template>

<style scoped>
.shell { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.bar { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
.frame { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; }
.body { padding: 16px; font-size: 13px; line-height: 1.7; color: var(--el-text-color-regular); }
</style>
