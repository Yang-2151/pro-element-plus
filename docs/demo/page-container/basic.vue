<script setup lang="ts">
import { ref } from 'vue'
import { PageContainer } from '@yang-labs/pro-element-plus'

const table = ref([
  { id: 1024, name: '张三', level: '黄金', amount: 12800 },
  { id: 1025, name: '李四', level: '白银', amount: 4200 },
  { id: 1026, name: '王五', level: '青铜', amount: 860 },
])
</script>

<template>
  <PageContainer
    title="会员列表"
    sub-title="共 3 位会员，最近更新于 10 分钟前"
    tooltip="统计口径为已实名认证的会员，不含冻结账户"
    content="这里是 content 区域，适合放一段页面说明或统计摘要。"
  >
    <template #extra>
      <ElButtonGroup>
        <ElButton>导出</ElButton>
        <ElButton type="primary">新建会员</ElButton>
      </ElButtonGroup>
    </template>

    <ElTable :data="table" border>
      <ElTableColumn prop="id" label="会员编号" />
      <ElTableColumn prop="name" label="姓名" />
      <ElTableColumn prop="level" label="等级" />
      <ElTableColumn prop="amount" label="累计消费" />
    </ElTable>
  </PageContainer>
</template>
