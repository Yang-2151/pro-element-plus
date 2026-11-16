<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProList } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableActionType, ProTableRequest, ProTableRowKey, ProTableRowSelectionConfig } from '@yang-labs/pro-element-plus'

const allRows = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: `服务 ${String(1000 + i)}`,
  owner: ['国阳', '李明', '陈周'][i % 3],
  status: i % 4 === 0 ? 'error' : i % 3 === 0 ? 'gray' : 'online',
  updatedAt: `2026-11-${String((i % 28) + 1).padStart(2, '0')} 1${i % 10}:30:00`,
}))

const columns: ProColumns = [
  { title: '服务名', dataIndex: 'name', order: 9, fieldProps: { placeholder: '支持模糊匹配', clearable: true } },
  { title: '状态', dataIndex: 'status', valueType: 'select', order: 8, valueEnum: { online: { text: '在线', status: 'Success' }, gray: { text: '灰度', status: 'Warning' }, error: { text: '异常', status: 'Error' } } },
  { title: '负责人', dataIndex: 'owner', order: 7 },
  // 只有这一列排除在搜索表单之外；未用于 meta 字段的列会落进条目详情行。
  { title: '更新时间', dataIndex: 'updatedAt', valueType: 'dateTime', search: false },
]

const request: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const list = allRows.filter((row) => {
    if (params.name && !String(row.name).includes(String(params.name))) return false
    if (params.status && row.status !== params.status) return false
    if (params.owner && row.owner !== params.owner) return false
    return true
  })
  const current = params.current ?? 1
  const pageSize = params.pageSize ?? 5
  return { data: list.slice((current - 1) * pageSize, current * pageSize), success: true, total: list.length }
}

const selectedKeys = ref<ProTableRowKey[]>([])
const lastCall = ref('尚未触发选择回调')
const emitLog = ref('尚未触发 selection-change')
const listAction = ref<ProTableActionType>()

const rowSelection: ProTableRowSelectionConfig = {
  type: 'multiple',
  onChange: (keys, rows) => {
    selectedKeys.value = keys
    lastCall.value = `onChange：${keys.length} 项（${rows.map((row) => row.name).join('、') || '空'}）`
  },
  onSelect: (row, isSelected) => {
    lastCall.value = `onSelect：${row.name} ${isSelected ? '选中' : '取消'}`
  },
  onSelectAll: (isSelected, rows) => {
    lastCall.value = `onSelectAll：${isSelected ? '全选' : '取消全选'}，本页 ${rows.length} 项`
  },
  // 异常行的复选框禁用，交给 getCheckboxProps 决定。
  getCheckboxProps: (row) => ({ disabled: row.status === 'error' }),
}

/* ---------------------------------------------------------------- 加载更多 */

/** loadMore 只是一个渲染在分页下方的节点，翻页与否完全由调用方决定。 */
const shown = ref(6)
const loadTotal = ref(0)
const loadMoreRequest: ProTableRequest = async (params) => {
  await new Promise((resolve) => setTimeout(resolve, 160))
  const list = allRows.filter((row) => !params.owner || row.owner === params.owner)
  loadTotal.value = list.length
  return { data: list.slice(0, shown.value), success: true, total: list.length }
}

function onSubmitted(values: Record<string, any>) {
  ElMessage.info(`已提交查询：${JSON.stringify(values)}`)
}
</script>

<template>
  <ProList
    row-key="id"
    item-title="name"
    sub-title="status"
    description="owner"
    :columns="columns"
    :request="request"
    :search="{ labelWidth: 68, defaultCollapsed: false, span: 8, searchText: '查询', resetText: '重置' }"
    :pagination="{ pageSize: 5, pageSizeOptions: [5, 10, 20] }"
    :row-selection="rowSelection"
    :action-ref="(value: ProTableActionType) => (listAction = value)"
    bordered
    @submit="onSubmitted"
    @reset="ElMessage.info('搜索条件已重置')"
    @page-change="(page: any) => (lastCall = `page-change：第 ${page.current} 页 / 每页 ${page.pageSize} 条`)"
    @selection-change="(keys: ProTableRowKey[]) => (emitLog = `selection-change：${keys.join('、') || '空'}`)"
  >
    <template #toolbar>
      <ElButton size="small" :disabled="!selectedKeys.length" @click="listAction?.clearSelected()">
        清空选择（{{ selectedKeys.length }}）
      </ElButton>
    </template>
  </ProList>

  <div class="state">
    <div>{{ lastCall }}</div>
    <div>{{ emitLog }}</div>
  </div>

  <ElDivider content-position="left">loadMore：把「加载更多」交给调用方</ElDivider>

  <ProList
    row-key="id"
    item-title="name"
    description="owner"
    :columns="columns"
    :request="loadMoreRequest"
    :params="{ owner: '国阳', shown }"
    :pagination="false"
  >
    <template #loadMore="{ rows }">
      <div class="more">
        <ElButton v-if="rows.length < loadTotal" text type="primary" @click="shown += 6">
          加载更多（已显示 {{ rows.length }}/{{ loadTotal }}）
        </ElButton>
        <ElText v-else size="small" type="info">已全部加载 {{ loadTotal }} 条</ElText>
      </div>
    </template>
  </ProList>
</template>

<style scoped>
.state {
  margin-top: 12px;
  padding: 8px 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.more {
  padding-top: 8px;
  text-align: center;
}
</style>
