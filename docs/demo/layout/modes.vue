<script setup lang="ts">
import { ref } from 'vue'
import { ProLayout } from '@yang-labs/pro-element-plus'
import type { MenuDataItem, ProContentWidth, ProLayoutMode } from '@yang-labs/pro-element-plus'

const menuData: MenuDataItem[] = [
  {
    path: '/order',
    name: '订单中心',
    icon: 'List',
    children: [{ path: 'list', name: '订单列表' }, { path: 'refund', name: '退款管理' }],
  },
  {
    path: '/goods',
    name: '商品管理',
    icon: 'Goods',
    children: [{ path: 'list', name: '商品列表' }, { path: 'category', name: '分类标签' }],
  },
  { path: '/member', name: '会员', icon: 'User' },
]

const layout = ref<ProLayoutMode>('mix')
const splitMenus = ref(true)
const fixedHeader = ref(true)
const contentWidth = ref<ProContentWidth>('Fluid')
const siderWidth = ref(208)
const collapsed = ref(false)
const path = ref('/order/list')
</script>

<template>
  <div class="shell">
    <ElRadioGroup v-model="layout" class="bar">
      <ElRadioButton value="side">side</ElRadioButton>
      <ElRadioButton value="top">top</ElRadioButton>
      <ElRadioButton value="mix">mix</ElRadioButton>
      <ElRadioButton value="split">split</ElRadioButton>
    </ElRadioGroup>
    <div class="bar">
      <span>splitMenus</span><ElSwitch v-model="splitMenus" />
      <span>fixedHeader</span><ElSwitch v-model="fixedHeader" />
      <span>contentWidth</span>
      <ElSelect v-model="contentWidth" class="bar__select">
        <ElOption value="Fluid" label="Fluid" />
        <ElOption value="Wide" label="Wide" />
      </ElSelect>
      <span>siderWidth</span><ElInputNumber v-model="siderWidth" size="small" :min="160" :max="288" :step="16" />
      <span>collapsed</span><ElSwitch v-model="collapsed" />
    </div>

    <div class="frame">
      <ProLayout
        v-model:collapsed="collapsed"
        title="ProElement"
        :menu-data="menuData"
        :path="path"
        :layout="layout"
        :split-menus="splitMenus"
        :fixed-header="fixedHeader"
        :content-width="contentWidth"
        :sider-width="siderWidth"
        :settings-drawer="false"
        :persist-settings="false"
        @menu-click="(item) => (path = String(item.path ?? '/'))"
      >
        <div class="page">
          <p>
            <code>split</code> 等价于 <code>mix + splitMenus</code>，<code>top-menu</code> 等价于
            <code>top</code>；侧栏收起后固定 64px，展开宽度即 <code>siderWidth</code>。
          </p>
        </div>
      </ProLayout>
    </div>
  </div>
</template>

<style scoped>
.shell { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.bar { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: var(--el-text-color-regular); }
.bar__select { width: 104px; }
.frame { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; }
.page { padding: 20px; font-size: 13px; line-height: 1.7; }
</style>
