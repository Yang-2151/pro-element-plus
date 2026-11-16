<script setup lang="ts">
import { ref } from 'vue'
import { ProCard } from '@yang-labs/pro-element-plus'

const period = ref('7d')
const periods = [
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
  { key: '90d', label: '近 90 天' },
]
</script>

<template>
  <ProCard title="数据总览" sub-title="最近 7 天" tooltip="统计口径：已结算订单，剔除测试店铺" header-bordered bordered hoverable>
    <template #extra>
      <ElRadioGroup v-model="period" size="small">
        <ElRadioButton v-for="item in periods" :key="item.key" :value="item.key">{{ item.label }}</ElRadioButton>
      </ElRadioGroup>
    </template>
    <p class="text">
      卡片标题由 <code>title</code> / <code>sub-title</code> / <code>tooltip</code> 组成，右上角区域交给 <code>extra</code>；
      <code>header-bordered</code> 给头部加底部分割线。
    </p>
  </ProCard>

  <ProCard title="嵌套内层卡片" type="inner" header-bordered="both" bordered>
    <ProCard title="内层默认无边框" size="small" ghost>
      <p class="text"><code>type="inner"</code> 自带浅底；<code>ghost</code> 去掉背景与正文内边距；<code>size="small"</code> 收紧间距。</p>
    </ProCard>
    <ProCard title="居中正文" size="small" layout="center" bordered style="margin-top: 12px">
      <ElEmpty description="暂无明细" :image-size="56" />
    </ProCard>
  </ProCard>
</template>

<style scoped>
.text {
  margin: 0;
  line-height: 1.8;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
