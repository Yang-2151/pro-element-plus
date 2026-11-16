<script setup lang="ts">
import { computed, h, ref, type VNodeChild } from 'vue'
import { ProForm, ProFormField, ProFormList } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const quota = ref<number>(100)
const items = ref<Array<Record<string, any>>>([{ owner: '李明', amount: 40 }])

// 行内的 formItemProps 函数拿到的是「整份根 model」，不是单行值，因此可以跨行比较。
const itemColumns: ProColumns = [
  {
    title: '负责人',
    dataIndex: 'owner',
    valueType: 'text',
    width: 160,
    formItemProps: (form: Record<string, any>) => ({
      rules: [
        {
          validator: (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
            const list = (form.items as Array<Record<string, any>>) ?? []
            const same = list.filter((row) => String(row?.owner ?? '') === String(value ?? ''))
            if (value && same.length > 1) callback(new Error('该负责人在其他行已经分配过'))
            else callback()
          },
        },
      ],
    }),
  },
  {
    title: '金额',
    dataIndex: 'amount',
    valueType: 'digit',
    width: 140,
    fieldProps: { min: 0, controlsPosition: 'right' },
  },
]

// 列表级规则也走 formItemProps 函数：value 是整个 items 数组，quota 从根 model 取。
function listFormItemProps(form: Record<string, any>) {
  return {
    rules: [
      {
        validator: (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
          const list = Array.isArray(value) ? (value as Array<Record<string, any>>) : []
          const used = list.reduce((sum, row) => sum + Number(row?.amount ?? 0), 0)
          if (used > Number(form.quota ?? 0)) callback(new Error(`已分配 ${used}，超出总预算 ${form.quota}`))
          else callback()
        },
      },
    ],
  }
}

// 包一层行容器：第一个参数是 [行内容, 操作区]，第二个参数把它们拆开给出。
function containerRender(doms: VNodeChild[], defaultDoms: { children: VNodeChild[]; footer: VNodeChild }): VNodeChild {
  return h('div', { class: 'row-card' }, [...doms, defaultDoms.footer])
}

const used = computed(() => items.value.reduce((sum, row) => sum + Number(row.amount ?? 0), 0))

function onItemsChange(next: Array<Record<string, any>>) {
  items.value = next
}

function onQuotaChange(values: Record<string, any>) {
  quota.value = Number(values.quota ?? 0)
}
</script>

<template>
  <ProForm :initial-values="{ quota: 100, items: [{ owner: '李明', amount: 40 }] }" @values-change="onQuotaChange">
    <ProFormField name="quota" label="总预算" value-type="digit" :width="160" :field-props="{ min: 0, controlsPosition: 'right' }" />

    <ProFormList
      name="items"
      label="分配明细"
      :columns="itemColumns"
      :form-item-props="listFormItemProps"
      :item-container-render="containerRender"
      :creator-record="{ owner: '', amount: 0 }"
      @change="onItemsChange"
    />
  </ProForm>

  <div class="hint">
    已分配 <code>{{ used }}</code> / 总预算 <code>{{ quota }}</code>
    <span :class="used > quota ? 'over' : ''">（{{ used > quota ? '超出预算，提交校验会失败' : '未超预算' }}）</span>
  </div>
</template>

<style scoped>
:deep(.row-card) {
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-extra-light);
}
.hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
.over {
  color: var(--el-color-danger);
}
</style>
