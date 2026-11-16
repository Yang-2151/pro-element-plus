<script setup lang="ts">
import { h, reactive, ref } from 'vue'
import { ElButton, ElTag } from 'element-plus'
import { LightFilter } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProSchema } from '@yang-labs/pro-element-plus'

/** LightFilter expose 出来的三个成员。 */
type LightFilterHandle = {
  clearAll: () => void
  formattedPayload: () => Record<string, any>
}

const columns: ProColumns = [
  { title: '应用', dataIndex: 'app', valueType: 'select', valueEnum: { pay: '支付网关', auth: '鉴权中心', msg: '消息中心' } },
  { title: '指标', dataIndex: 'metric', valueType: 'select', fieldProps: { multiple: true }, valueEnum: { qps: 'QPS', rt: 'RT', err: '错误率' } },
  { title: '时间窗', dataIndex: 'window', valueType: 'select', valueEnum: { '1h': '近 1 小时', '24h': '近 24 小时', '7d': '近 7 天' } },
  { title: '环境', dataIndex: 'env', valueType: 'checkbox', valueEnum: { gray: '灰度', prod: '生产' } },
]

const filterRef = ref<LightFilterHandle | null>(null)
const payload = reactive<Record<string, any>>({})

// labelRender 在触发器的「值」后面追加节点，第一个入参是对应的列 schema，这里忽略它。
function labelRender(_column: ProSchema, value: any) {
  if (value === undefined || value === null || value === '') return null
  const text = Array.isArray(value) ? `${value.length} 项` : String(value)
  return h(ElTag, { size: 'small', type: 'info', effect: 'plain', class: 'suffix' }, () => text)
}

function onChange(next: Record<string, any>) {
  Object.keys(payload).forEach((key) => delete payload[key])
  Object.assign(payload, next)
}
</script>

<template>
  <LightFilter :columns="columns" :label-render="labelRender" @change="onChange">
    <template #default="{ values, submit }">
      <ElButton size="small" @click="filterRef?.clearAll()">清除全部</ElButton>
      <ElButton size="small" type="primary" @click="submit">整体提交</ElButton>
      <span class="count">已填 {{ Object.keys(values).length }} 个条件</span>
    </template>
  </LightFilter>

  <ElDivider content-position="left">最近一次 change 的载荷</ElDivider>
  <pre class="payload">{{ JSON.stringify(payload, null, 2) }}</pre>
</template>

<style scoped>
.suffix {
  margin-left: 4px;
}

.count {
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
