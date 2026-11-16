<script setup lang="ts">
import { h, ref, type VNode } from 'vue'
import { ElButton } from 'element-plus'
import { ModalForm } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProFormLayoutType, ProFormSubmitterProps } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '商品名称', dataIndex: 'name' },
  { title: '品类', dataIndex: 'category', valueType: 'select', valueEnum: { food: '食品', digital: '数码', clothes: '服饰' } },
  { title: '售价', dataIndex: 'price', valueType: 'money' },
  { title: '库存', dataIndex: 'stock', valueType: 'digit' },
  { title: '上架状态', dataIndex: 'online', valueType: 'switch' },
  { title: '卖点', dataIndex: 'brief', valueType: 'textarea' },
]

const layout = ref<ProFormLayoutType>('horizontal')
const grid = ref(true)
const readonly = ref(false)
const disabled = ref(false)
const customSubmitter = ref(false)

// render 收到的两个节点就是内置的「提交 / 重置」按钮，可以直接换个摆法。
function renderSubmitter(submitDom: VNode, resetDom: VNode) {
  return h('div', { class: 'custom-footer' }, [
    h('span', { class: 'custom-footer__hint' }, '自定义 submitter.render'),
    resetDom,
    submitDom,
  ])
}

const submitter = ref<ProFormSubmitterProps>({ searchConfig: { submitText: '保存', resetText: '重置' } })
</script>

<template>
  <div class="controls">
    <ElButton size="small" :type="layout === 'horizontal' ? 'primary' : 'info'" @click="layout = 'horizontal'">horizontal</ElButton>
    <ElButton size="small" :type="layout === 'vertical' ? 'primary' : 'info'" @click="layout = 'vertical'">vertical</ElButton>
    <ElButton size="small" :type="layout === 'inline' ? 'primary' : 'info'" @click="layout = 'inline'">inline</ElButton>
    <ElButton size="small" :type="grid ? 'primary' : 'info'" @click="grid = !grid">grid</ElButton>
    <ElButton size="small" :type="readonly ? 'primary' : 'info'" @click="readonly = !readonly">readonly</ElButton>
    <ElButton size="small" :type="disabled ? 'primary' : 'info'" @click="disabled = !disabled">disabled</ElButton>
    <ElButton size="small" :type="customSubmitter ? 'primary' : 'info'" @click="customSubmitter = !customSubmitter">submitter.render</ElButton>
  </div>

  <ModalForm
    title="编辑商品"
    width="720"
    :columns="columns"
    :initial-values="{ name: '冷萃咖啡液 30 条装', category: 'food', price: 8900, stock: 120, online: true }"
    :layout="layout"
    :grid="grid"
    :row-props="{ gutter: 16 }"
    :col-props="{ span: 12 }"
    label-width="96px"
    :readonly="readonly"
    :disabled="disabled"
    :submitter="customSubmitter ? { render: renderSubmitter } : submitter"
    :on-finish="() => true"
  >
    <template #trigger="{ open }">
      <ElButton type="primary" @click="open()">编辑商品</ElButton>
    </template>
  </ModalForm>
</template>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

:deep(.custom-footer) {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

:deep(.custom-footer__hint) {
  margin-right: auto;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
