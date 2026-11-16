<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ProList } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableRequest } from '@yang-labs/pro-element-plus'
import type { VNodeChild } from 'vue'

const allRows = [
  { id: 1, name: '订单中心', desc: '交易主链路，峰值 3.2k QPS。', owner: '国阳', status: 'online', updatedAt: '2026-11-10 10:02:00' },
  { id: 2, name: '营销中台', desc: '券、活动、人群三个域共用一套规则引擎。', owner: '李明', status: 'online', updatedAt: '2026-11-10 08:41:00' },
  { id: 3, name: '风控决策', desc: '同步决策 80ms SLA，降级走本地策略包。', owner: '陈周', status: 'gray', updatedAt: '2026-11-09 19:12:00' },
  { id: 4, name: '数据导出', desc: '离线任务，夜间窗口 02:00 - 06:00。', owner: '王芳', status: 'offline', updatedAt: '2026-11-08 02:00:00' },
  { id: 5, name: '客服工单', desc: '与 IM 共用会话存储，保留 180 天。', owner: '国阳', status: 'online', updatedAt: '2026-11-07 15:30:00' },
  // 末行只做占位：renderItem 命中它时整体替换默认节点。
  { id: 'new', name: '', desc: '', owner: '', status: '', updatedAt: '' },
]

const columns: ProColumns = [
  { title: '服务名', dataIndex: 'name' },
  { title: '说明', dataIndex: 'desc' },
  { title: '负责人', dataIndex: 'owner', search: false },
  { title: '状态', dataIndex: 'status', valueType: 'status', search: false, valueEnum: { online: { text: '在线', status: 'Success' }, gray: { text: '灰度', status: 'Warning' }, offline: { text: '离线', status: 'Default' } } },
  { title: '更新时间', dataIndex: 'updatedAt', valueType: 'dateTime', search: false },
]

const request: ProTableRequest = async () => {
  await new Promise((resolve) => setTimeout(resolve, 200))
  return { data: allRows, success: true, total: allRows.length }
}

/** grid-props 只有 span 参与渲染，断点键需要自己按视口换算。 */
const mode = ref('auto')
const viewportWidth = ref(1280)
function onResize() {
  viewportWidth.value = window.innerWidth
}
onMounted(() => {
  window.addEventListener('resize', onResize)
  onResize()
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const span = computed(() => {
  if (mode.value !== 'auto') return Number(mode.value)
  if (viewportWidth.value < 768) return 24
  if (viewportWidth.value < 1200) return 12
  return 8
})

/** (row, index, defaultNode)：返回 undefined 或原样返回 defaultNode 即保持默认渲染。 */
function renderItem(row: Record<string, any>, _index: number, defaultNode: VNodeChild): VNodeChild {
  if (row.id !== 'new') return defaultNode
  return h(
    'div',
    {
      style: 'display:flex;align-items:center;justify-content:center;gap:6px;min-height:132px;border:1px dashed var(--el-border-color);border-radius:6px;color:var(--el-text-color-secondary);font-size:13px;cursor:pointer',
      onClick: () => ElMessage.info('这里是 renderItem 替换出来的占位卡片'),
    },
    [h('span', { style: 'font-size:18px;line-height:1' }, '+'), '新建服务'],
  )
}
</script>

<template>
  <div class="toolbar">
    <span>每行卡片数</span>
    <ElRadioGroup v-model="mode" size="small">
      <ElRadioButton value="auto">自适应</ElRadioButton>
      <ElRadioButton :value="12">两列</ElRadioButton>
      <ElRadioButton :value="8">三列</ElRadioButton>
    </ElRadioGroup>
    <ElText size="small" type="info">当前 grid-props.span = {{ span }}（视口 {{ viewportWidth }}px）</ElText>
  </div>

  <ProList
    row-key="id"
    type="card"
    grid
    header-title="服务列表"
    :columns="columns"
    :request="request"
    :pagination="false"
    :grid-props="{ span }"
    :item-card-props="{ hoverable: true, bordered: true }"
    :render-item="renderItem"
    item-title="name"
    description="desc"
    @item-click="(row: any) => row.id !== 'new' && ElMessage(`进入 ${row.name}`)"
  />
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
