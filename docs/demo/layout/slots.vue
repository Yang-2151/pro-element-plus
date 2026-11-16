<script setup lang="ts">
import { h, ref, type VNodeChild } from 'vue'
import { ProLayout } from '@yang-labs/pro-element-plus'
import type { MenuDataItem, ProLayoutRenderProps } from '@yang-labs/pro-element-plus'

const menuData: MenuDataItem[] = [
  { path: '/home', name: '工作台', icon: 'HomeFilled' },
  {
    path: '/system',
    name: '系统管理',
    icon: 'Tools',
    children: [{ path: 'user', name: '用户管理' }, { path: 'role', name: '角色管理' }],
  },
]

const path = ref('/home')

/** 渲染函数写法，签名沿用 ProComponents 的 (logo, title, props)。 */
function menuHeaderRender(logo: VNodeChild, title: VNodeChild, props: ProLayoutRenderProps): VNodeChild {
  return h('div', { class: 'brand' }, [logo, title, h('span', { class: 'brand__tag' }, props.layout)])
}
</script>

<template>
  <ProLayout
    title="ProElement"
    :menu-data="menuData"
    :path="path"
    layout="mix"
    :menu-header-render="menuHeaderRender"
    :settings-drawer="false"
    :persist-settings="false"
    @menu-click="(item) => (path = String(item.path ?? '/'))"
  >
    <template #logo><span class="logo-mark">PE</span></template>

    <template #actions>
      <ElButton text><ElIcon class="bell"><Bell /></ElIcon>通知</ElButton>
    </template>

    <template #rightContent><ElInput prefix-icon="Search" placeholder="搜索菜单 / 订单" class="search" /></template>

    <template #headerContentRender="{ pageTitle }">
      <div class="notice">当前页面：<b>{{ pageTitle }}</b> —— headerContentRender 区域适合放公告或二级筛选</div>
    </template>

    <template #menuExtra="{ location }">
      <ElDivider />
      <ElText size="small" type="info">匹配路径：{{ location }}</ElText>
    </template>

    <template #footerRender><div class="footer">ProElement · 基于 Element Plus · MIT License</div></template>

    <div class="page">
      <p>
        插槽与同名渲染函数并存时，插槽产物作为 <code>defaultDom</code> 传给渲染函数；作用域参数就是
        <code>ProLayoutRenderProps</code>。
      </p>
    </div>
  </ProLayout>
</template>

<style scoped>
.logo-mark { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; background: var(--el-color-primary); color: #fff; font-size: 12px; font-weight: 700; }
.notice { padding: 6px 16px; font-size: 12px; color: var(--el-text-color-secondary); background: var(--el-color-primary-light-9); }
.footer { padding: 12px 24px; text-align: center; font-size: 12px; color: var(--el-text-color-secondary); }
.page { padding: 20px; font-size: 13px; line-height: 1.7; }
.search { width: 180px; }
.bell { margin-right: 4px; }
:deep(.brand) { display: flex; align-items: center; gap: 8px; }
:deep(.brand__tag) { padding: 1px 6px; border-radius: 4px; font-size: 11px; background: var(--el-color-primary-light-8); }
</style>
