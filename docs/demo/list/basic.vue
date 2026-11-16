<script setup lang="ts">
import { h } from 'vue'
import { ElButton, ElMessage, ElTag } from 'element-plus'
import { ProList } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProListToolbarConfig, ProTableRequest } from '@yang-labs/pro-element-plus'

/** 头像字段是字符串时按图片地址渲染，这里用 data URI 生成色块，示例不依赖外链。 */
function chip(letter: string, color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" rx="12" fill="${color}"/><text x="36" y="47" text-anchor="middle" font-size="30" font-family="sans-serif" fill="#ffffff">${letter}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const allRows = [
  { id: 1, name: '站内信推送', category: '消息中心', logo: chip('信', '#409eff'), summary: '每日 08:00 汇总昨日告警，已灰度 20% 接收人。', owner: '国阳', updatedAt: '2026-11-10 09:20:00', priority: 'P0' },
  { id: 2, name: '风控规则同步', category: '风控中心', logo: chip('风', '#e6432d'), summary: '从规则库全量拉取 128 条策略，失败自动重试三次。', owner: '李明', updatedAt: '2026-11-09 21:04:00', priority: 'P1' },
  { id: 3, name: '渠道账单对账', category: '结算平台', logo: chip('账', '#67c23a'), summary: 'T+1 与三方渠道对账，差异超过 0.1% 触发告警。', owner: '陈周', updatedAt: '2026-11-08 02:00:00', priority: 'P2' },
]

const columns: ProColumns = [
  { title: '任务名称', dataIndex: 'name' },
  { title: '所属模块', dataIndex: 'category' },
  { title: '图标', dataIndex: 'logo', valueType: 'avatar' },
  { title: '摘要', dataIndex: 'summary' },
  { title: '负责人', dataIndex: 'owner' },
  { title: '更新时间', dataIndex: 'updatedAt', valueType: 'dateTime' },
  { title: '优先级', dataIndex: 'priority', valueType: 'tag' },
  {
    title: '操作',
    key: 'option',
    valueType: 'option',
    render: (_dom, row) => [
      h(ElButton, { link: true, type: 'primary', onClick: () => ElMessage.info(`打开 ${row.name}`) }, () => '查看'),
      h(ElButton, { link: true, onClick: () => ElMessage.success(`${row.name} 已置顶`) }, () => '置顶'),
    ],
  },
]

/** ProList 复用 ProTable 的请求契约：{ data, success, total }。 */
const request: ProTableRequest = async () => {
  await new Promise((resolve) => setTimeout(resolve, 240))
  return { data: allRows, success: true, total: allRows.length }
}

const toolbar: ProListToolbarConfig = {
  title: '任务中心',
  subTitle: '最近 7 天',
  avatar: chip('T', '#6d28d9'),
  actions: (_rows, action) => [h(ElButton, { size: 'small', text: true, type: 'primary', onClick: () => void action.reload() }, () => '重新载入')],
  header: (rows) => h('div', { style: 'font-size:12px;color:var(--el-text-color-secondary)' }, `头部下方的整行留给 toolbar.header，当前渲染 ${rows.length} 条。`),
}
</script>

<template>
  <ProList
    row-key="id"
    type="list"
    item-layout="vertical"
    :columns="columns"
    :request="request"
    :toolbar="toolbar"
    :search="false"
    :pagination="{ pageSize: 10, hideOnSinglePage: true }"
    item-title="name"
    sub-title="category"
    avatar="logo"
    description="summary"
    extra="priority"
    actions="option"
    @item-click="(row: any, index: number) => ElMessage(`点击第 ${index + 1} 项：${row.name}`)"
  >
    <!-- 动态插槽 field:<key> 按列键命中，dom 是 valueType 渲染好的默认节点 -->
    <template #field:owner="{ dom, entity }">
      <span class="owner">{{ dom }}</span>
      <ElTag size="small" :type="entity.owner === '国阳' ? 'primary' : 'info'">{{ entity.owner === '国阳' ? '我负责' : '协作' }}</ElTag>
    </template>
  </ProList>
</template>

<style scoped>
.owner {
  margin-right: 6px;
}
</style>
