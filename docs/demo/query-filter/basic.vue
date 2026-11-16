<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { QueryFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

// order 越大越靠前；valueType 决定表单里的控件，也决定提交值的序列化方式。
const columns: ProColumns = [
  { title: '用户名', dataIndex: 'name', order: 9, fieldProps: { placeholder: '支持模糊匹配', clearable: true } },
  { title: '账号状态', dataIndex: 'status', valueType: 'select', order: 8, valueEnum: { active: '正常', frozen: '已冻结', locked: '锁定中' } },
  { title: '所属部门', dataIndex: 'dept', valueType: 'select', order: 7, valueEnum: { dev: '研发中心', sale: '销售部', ops: '运维部' } },
  { title: '入职时间', dataIndex: 'entry', valueType: 'dateRange', order: 6 },
  { title: '职级', dataIndex: 'level', valueType: 'select', order: 5, valueEnum: { p4: 'P4', p5: 'P5', p6: 'P6' } },
  { title: '管理员', dataIndex: 'admin', valueType: 'switch', order: 4 },
  { title: '工号', dataIndex: 'workId', order: 3 },
  { title: '办公地点', dataIndex: 'city', valueType: 'select', order: 2, valueEnum: { hz: '杭州', sz: '深圳', bj: '北京' } },
  { title: '邮箱', dataIndex: 'email', valueType: 'email', order: 1 },
]

const values = ref<Record<string, any>>({})
const submitted = reactive<Record<string, any>>({})
const loading = ref(false)
const log = reactive<string[]>([])

function pushLog(name: string, payload: Record<string, any>) {
  log.unshift(`${name} · ${JSON.stringify(payload)}`)
  if (log.length > 4) log.length = 4
}

function onSubmit(next: Record<string, any>) {
  Object.keys(submitted).forEach((key) => delete submitted[key])
  Object.assign(submitted, next)
  pushLog('submit', next)
  loading.value = true
  setTimeout(() => {
    loading.value = false
    ElMessage.success(`已按 ${Object.keys(next).length} 个条件查询`)
  }, 500)
}

function onReset(next: Record<string, any>) {
  Object.keys(submitted).forEach((key) => delete submitted[key])
  pushLog('reset', next)
}

function onChange(next: Record<string, any>) {
  pushLog('change', next)
}
</script>

<template>
  <QueryFilter
    v-model="values"
    :columns="columns"
    :loading="loading"
    :span="{ xs: 24, sm: 12, md: 8, lg: 8, xl: 6 }"
    search-text="搜索"
    reset-text="清空"
    @submit="onSubmit"
    @reset="onReset"
    @change="onChange"
  />

  <ElDivider content-position="left">submit 拿到的条件</ElDivider>
  <pre class="payload">{{ JSON.stringify(submitted, null, 2) }}</pre>
  <div class="log">
    <div v-for="(line, index) in log" :key="index" class="log__line">{{ line }}</div>
  </div>
</template>

<style scoped>
.payload {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}

.log {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log__line {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
