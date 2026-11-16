<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { LightFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '名称', dataIndex: 'name' },
  { title: '类型', dataIndex: 'kind', valueType: 'select', valueEnum: { job: '定时任务', mq: '消息消费', web: 'Web 服务' } },
  { title: '集群', dataIndex: 'cluster', valueType: 'select', valueEnum: { hz: '杭州', sh: '上海', sz: '深圳', bj: '北京', us: '海外' } },
  { title: '最近运行', dataIndex: 'lastRun', valueType: 'dateTime' },
]

type Placement = 'top' | 'bottom' | 'left' | 'right' | 'bottom-start' | 'top-start'

const placements: Placement[] = ['bottom-start', 'bottom', 'top-start', 'top', 'left', 'right']
const placement = ref<Placement>('bottom-start')
const popoverWidth = ref(260)
const loading = ref(false)
const payload = reactive<Record<string, any>>({})

// date-formatter 决定日期型条件离开筛选条时的样子。
function onChange(next: Record<string, any>) {
  Object.keys(payload).forEach((key) => delete payload[key])
  Object.assign(payload, next)
}

function submitWithLoading(next: Record<string, any>) {
  onChange(next)
  loading.value = true
  setTimeout(() => {
    loading.value = false
    ElMessage.success('已刷新')
  }, 700)
}
</script>

<template>
  <div class="controls">
    <span>placement</span>
    <ElButton
      v-for="item in placements"
      :key="item"
      size="small"
      :type="item === placement ? 'primary' : 'info'"
      @click="placement = item"
    >
      {{ item }}
    </ElButton>
    <ElButton size="small" :type="popoverWidth === 360 ? 'primary' : 'info'" @click="popoverWidth = popoverWidth === 360 ? 260 : 360">
      popover-width {{ popoverWidth }}
    </ElButton>
  </div>

  <LightFilter
    :columns="columns"
    :placement="placement"
    :popover-width="popoverWidth"
    confirm-text="应用"
    clear-text="不筛"
    date-formatter="string"
    :loading="loading"
    @change="onChange"
    @submit="submitWithLoading"
  />

  <ElDivider content-position="left">change 事件的值</ElDivider>
  <pre class="payload">{{ JSON.stringify(payload, null, 2) }}</pre>
</template>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.payload {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
