<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProLayout } from '@yang-labs/pro-element-plus'
import type { MenuDataItem, ProMenuConfig } from '@yang-labs/pro-element-plus'

/** 静态兜底树：request 返回前先用它渲染，也是 request 的第二个入参。 */
const staticMenu: MenuDataItem[] = [{ path: '/welcome', name: '欢迎', icon: 'HomeFilled' }]

const remoteMenu: Record<string, MenuDataItem[]> = {
  shop: [
    {
      path: '/shop',
      name: '门店运营',
      icon: 'Shop',
      children: [{ path: 'daily', name: '日报' }, { path: 'staff', name: '排班' }],
    },
    { path: '/stock', name: '库存', icon: 'Box' },
  ],
  brand: [
    {
      path: '/brand',
      name: '品牌活动',
      icon: 'Flag',
      children: [{ path: 'campaign', name: '活动列表' }, { path: 'coupon', name: '优惠券' }],
    },
    { path: '/review', name: '复盘', icon: 'DataAnalysis' },
  ],
}

const tenant = ref('shop')
const autoCollapse = ref(true)

function request(params: Record<string, string>, defaults: MenuDataItem[]) {
  return new Promise<MenuDataItem[]>((resolve) => {
    setTimeout(() => resolve([...defaults, ...(remoteMenu[params.tenant] ?? [])]), 400)
  })
}

const menu = computed<ProMenuConfig>(() => ({
  request,
  params: { tenant: tenant.value },
  autoCollapse: autoCollapse.value,
}))

const path = ref('/welcome')
</script>

<template>
  <div class="shell">
    <div class="toolbar">
      <ElRadioGroup v-model="tenant" size="small">
        <ElRadioButton value="shop">门店</ElRadioButton>
        <ElRadioButton value="brand">品牌</ElRadioButton>
      </ElRadioGroup>
      <ElCheckbox v-model="autoCollapse">手风琴 autoCollapse</ElCheckbox>
      <ElText size="small" type="info">params 变化即重新触发 menu.request</ElText>
    </div>

    <div class="frame">
      <ProLayout
        title="ProElement 控制台"
        :menu-data="staticMenu"
        :menu="menu"
        :path="path"
        :settings-drawer="false"
        :persist-settings="false"
        @menu-click="(item) => (path = String(item.path ?? '/'))"
      >
        <template #menuExtra="{ menuData }">
          <ElText size="small">共 {{ menuData.length }} 个一级菜单</ElText>
        </template>
        <div class="page"><p>异步菜单会整体替换静态树，这里用拼接把它加回来；请求期间根节点带 <code>pro-layout--menu-loading</code>。</p></div>
      </ProLayout>
    </div>
  </div>
</template>

<style scoped>
.shell { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.toolbar { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; color: var(--el-text-color-regular); }
.frame { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; }
.page { padding: 20px; font-size: 13px; line-height: 1.7; }
</style>
