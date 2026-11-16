<script setup lang="ts">
import { h, ref, type VNodeChild } from 'vue'
import { ElButton, ElSwitch, ElTag } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { ProForm, ProFormList } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const rowColumns: ProColumns = [
  { title: '成员', dataIndex: 'name', valueType: 'text', width: 150, formItemProps: { required: true } },
  { title: '角色', dataIndex: 'role', valueType: 'select', width: 150, valueEnum: { owner: '负责人', dev: '研发', qa: '测试' } },
]

const locked = ref(false)
const rows = ref<Array<Record<string, any>>>([{ name: '王芳', role: 'owner' }])

// 整份行数组的校验：value 就是 members 本身。
function uniqueNames(_rule: unknown, value: unknown, callback: (error?: Error) => void) {
  const list = Array.isArray(value) ? (value as Array<Record<string, any>>) : []
  const names = list.map((row) => String(row.name ?? '')).filter((name) => name !== '')
  if (new Set(names).size !== names.length) callback(new Error('成员姓名不能重复'))
  else callback()
}

// 操作列重写：dom 里是现成的 delete / copy / moveUp / moveDown 四个节点。
interface ListOperation {
  add: (record?: Record<string, any>) => void
  remove: (index: number) => void
  copy: (index: number) => void
  move: (index: number, target: number) => void
}
function renderActions(row: { index: number; value: any }, dom: Record<string, VNodeChild>, operation: ListOperation): VNodeChild {
  const nodes = Object.values(dom).filter((node) => node != null)
  return h('div', { class: 'actions' }, [
    ...nodes,
    h(ElButton, { link: true, type: 'primary', disabled: row.index === 0, onClick: () => operation.copy(row.index - 1) }, () => '复制上一行'),
  ])
}

function onRowsChange(next: Array<Record<string, any>>) {
  rows.value = next
}
</script>

<template>
  <ProForm :initial-values="{ members: [{ name: '王芳', role: 'owner' }], owners: [{ name: '陈周' }, { name: '赵敏' }] }" :submitter="false">
    <!-- 到 max 后新增按钮禁用并浮出上限数字；低于 min 时删除按钮禁用。 -->
    <ProFormList
      name="members"
      label="成员（1 ~ 4 行）"
      :columns="rowColumns"
      :min="1"
      :max="4"
      :rules="[{ validator: uniqueNames }]"
      :creator-button-props="{
        text: '添加成员',
        position: 'top',
        icon: h(Plus),
        disabled: locked,
        props: { type: 'success' },
      }"
      @change="onRowsChange"
    />

    <!-- 关掉复制与上下移，用 actionRender 追加自定义动作。 -->
    <ProFormList
      name="owners"
      label="负责人（自定义操作）"
      :columns="rowColumns"
      :copy-button-props="false"
      :action-move="false"
      :delete-button-props="{ props: { type: 'danger' } }"
      :action-render="renderActions"
    />
  </ProForm>

  <div class="toolbar">
    <span class="label">锁定新增按钮</span>
    <ElSwitch v-model="locked" size="small" />
    <ElTag size="small" type="info">当前 {{ rows.length }} 行</ElTag>
    <span class="note">删除按钮在 {{ rows.length <= 1 ? 'min 边界，已禁用' : '可用状态' }}</span>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.label {
  color: var(--el-text-color-regular);
}
.note {
  color: var(--el-color-primary);
}
:deep(.actions) {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
