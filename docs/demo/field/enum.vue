<script setup lang="ts">
import { ProField, type ProValueEnum } from '@yang-labs/pro-element-plus'

const statusEnum: ProValueEnum = {
  running: { text: '运行中', status: 'Processing' },
  success: { text: '成功', status: 'Success' },
  warning: { text: '有风险', status: 'Warning' },
  failed: { text: '失败', status: 'Error' },
  archived: { text: '已归档', status: 'Default' },
  offline: { text: '已下线', status: 'disabled' },
}

const roleEnum = {
  admin: '管理员',
  dev: '开发',
  qa: '测试',
}
</script>

<template>
  <div class="row">
    <ProField value-type="status" :value-enum="statusEnum" :value="'running'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'success'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'warning'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'failed'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'archived'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'offline'" />
  </div>

  <div class="row">
    <ProField value-type="select" :value-enum="roleEnum" :value="'dev'" />
    <ProField value-type="tag" :value-enum="roleEnum" :value="'admin'" />
    <ProField value-type="tag" :value-enum="roleEnum" :value="['admin', 'qa']" />
    <ProField value-type="radio" :value-enum="roleEnum" :value="'qa'" />
    <ProField value-type="status" :value-enum="statusEnum" :value="'unknown'" />
  </div>

  <div class="row">
    <ProField
      value-type="tag"
      :value="[
        { text: '灰度', status: 'default' },
        { text: '重要', status: 'error' },
      ]"
    />
    <ProField
      value-type="select" :value-enum="[
        { label: '按创建时间', value: 'gmtCreate' },
        { label: '按更新时间', value: 'gmtModified' },
      ]" :value="'gmtModified'"
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-bottom: 16px;
}
.row:last-child {
  margin-bottom: 0;
}
</style>
