<script setup lang="ts">
import { ref } from 'vue'
import { PageLoading, ProSkeleton } from '@yang-labs/pro-element-plus'

const rows = [
  { name: '双十一大促', owner: '张三', status: '进行中' },
  { name: '会员日签到', owner: '李四', status: '已下线' },
]

const listLoading = ref(false)
const pageLoading = ref(false)

function reload() {
  listLoading.value = true
  pageLoading.value = true
  setTimeout(() => {
    listLoading.value = false
    pageLoading.value = false
  }, 900)
}
</script>

<template>
  <div class="bar">
    <ElButton type="primary" plain @click="reload">重新载入</ElButton>
    <ElText size="small" type="info">loading 为 false 时渲染 default 插槽，页面不会二次跳动</ElText>
  </div>

  <ProSkeleton type="LIST" :rows="2" :loading="listLoading">
    <ElTable :data="rows" border>
      <ElTableColumn prop="name" label="活动" />
      <ElTableColumn prop="owner" label="负责人" />
      <ElTableColumn prop="status" label="状态" />
    </ElTable>
  </ProSkeleton>

  <ElDivider content-position="left">PageLoading</ElDivider>

  <div class="page-loading">
    <PageLoading :loading="pageLoading" :height="96" tip="路由 chunk 加载中…">
      <ElAlert type="success" :closable="false" show-icon title="占位高度由 height 决定，内容落地后接管这段空间。" />
    </PageLoading>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.page-loading {
  padding: 16px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
}
</style>
