<script setup lang="ts">
import { h, ref } from 'vue'
import { ElButton, ElIcon, ElMessage, ElTag } from 'element-plus'
import { Download, Plus } from '@element-plus/icons-vue'
import { ProTable } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProTableActionType } from '@yang-labs/pro-element-plus'

const rows = ref(
  Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    name: i % 2 ? '优惠券限领' : '设备指纹',
    owner: ['李明', '王芳'][i % 2],
    enabled: i % 3 !== 0,
  })),
)

const columns: ProColumns = [
  { title: '名称', dataIndex: 'name' },
  { title: '负责人', dataIndex: 'owner', search: false },
  {
    title: '状态',
    dataIndex: 'enabled',
    search: false,
    valueEnum: { true: { text: '启用', status: 'Success' }, false: { text: '停用', status: 'Default' } },
  },
]

const actionRef = ref<ProTableActionType>()
</script>

<template>
  <ProTable
    v-model:data-source="rows"
    row-key="id"
    header-title="规则清单"
    :columns="columns"
    :action-ref="(value) => (actionRef = value)"
    :search="false"
    :options="{ reload: true, density: true, setting: true, fullScreen: true, search: { name: 'name', placeholder: '按名称搜索' } }"
    :toolbar="{ multipleLine: true, header: () => h('div', { class: 'stat' }, [
      h(ElTag, { type: 'success', size: 'small' }, () => `启用 ${rows.filter((row) => row.enabled).length}`),
      h(ElTag, { type: 'info', size: 'small' }, () => `停用 ${rows.filter((row) => !row.enabled).length}`),
    ]) }"
    :tool-bar-render="() => [
      h(ElButton, { icon: Download, onClick: () => ElMessage.success(`导出 ${rows.length} 条`) }, () => '导出'),
      h(ElButton, { type: 'primary', plain: true, onClick: () => actionRef?.reload() }, () => '重算'),
    ]"
  />

  <ElDivider content-position="left">optionsRender 只保留列设置</ElDivider>

  <ProTable
    :data-source="rows"
    row-key="id"
    header-title="精简工具条"
    :columns="columns"
    :search="false"
    :options="{ density: false, reload: false }"
    :options-render="(_dom, _action, defaultDoms) => [h(ElIcon, { class: 'tip-icon' }, () => h(Plus)), defaultDoms.setting]"
  />
</template>

<style scoped>
.stat {
  display: flex;
  gap: 8px;
  padding: 4px 0;
  font-size: 12px;
}
.tip-icon {
  color: var(--el-color-warning);
}
</style>
