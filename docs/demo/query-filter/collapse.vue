<script setup lang="ts">
import { h, reactive, ref } from 'vue'
import { ElButton, ElSwitch } from 'element-plus'
import { QueryFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

/** QueryFilter 通过 expose 交出这四个成员。 */
type QueryFilterHandle = {
  toggleCollapsed: (next?: boolean) => void
  submit: () => void
  reset: () => void
}

const columns: ProColumns = [
  { title: '任务名称', dataIndex: 'title', order: 8 },
  { title: '负责人', dataIndex: 'owner', valueType: 'select', order: 7, valueEnum: { chen: '陈工', li: '李工', wang: '王工' } },
  { title: '优先级', dataIndex: 'level', valueType: 'radio', order: 6, valueEnum: { high: '高', middle: '中', low: '低' } },
  { title: '标签', dataIndex: 'tags', valueType: 'select', order: 5, fieldProps: { multiple: true }, valueEnum: { core: '核心', ops: '运维', front: '前端' } },
  { title: '开始时间', dataIndex: 'start', valueType: 'dateRange', order: 4 },
  { title: '截止时间', dataIndex: 'deadline', valueType: 'date', order: 3 },
  { title: '是否阻塞', dataIndex: 'blocked', valueType: 'switch', order: 2 },
  { title: '迭代', dataIndex: 'sprint', valueType: 'select', order: 1, valueEnum: { s12: 'S12', s13: 'S13' } },
]

const filterRef = ref<QueryFilterHandle | null>(null)
const collapsed = ref(true)
const collapsable = ref(true)
const showHiddenCount = ref(true)
const customRender = ref(false)
const submitted = reactive<Record<string, any>>({})

/** 第一入参是当前折叠态，第二入参是被折叠掉的条件数。 */
function collapseRender(next: boolean, hiddenCount: number) {
  return h(
    ElButton,
    { link: true, type: 'primary', onClick: () => filterRef.value?.toggleCollapsed() },
    () => (next ? `展开（还有 ${hiddenCount} 项）` : '收起筛选项'),
  )
}

function onSubmit(values: Record<string, any>) {
  Object.keys(submitted).forEach((key) => delete submitted[key])
  Object.assign(submitted, values)
}
</script>

<template>
  <div class="switches">
    <span>折叠态（v-model:collapsed）</span>
    <ElSwitch v-model="collapsed" size="small" />
    <span>collapsable</span>
    <ElSwitch v-model="collapsable" size="small" />
    <span>show-hidden-count</span>
    <ElSwitch v-model="showHiddenCount" size="small" />
    <span>collapse-render</span>
    <ElSwitch v-model="customRender" size="small" />
    <ElButton size="small" @click="filterRef?.toggleCollapsed()">切换折叠</ElButton>
  </div>

  <QueryFilter
    ref="filterRef"
    v-model:collapsed="collapsed"
    :columns="columns"
    :span="{ xs: 24, sm: 12, md: 8 }"
    :collapsable="collapsable"
    :show-hidden-count="showHiddenCount"
    :collapse-render="customRender ? collapseRender : undefined"
    @submit="onSubmit"
  />

  <pre class="payload">{{ JSON.stringify(submitted, null, 2) }}</pre>
</template>

<style scoped>
.switches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.payload {
  margin: 12px 0 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
