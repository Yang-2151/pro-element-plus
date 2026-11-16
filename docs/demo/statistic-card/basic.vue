<script setup lang="ts">
import { ref } from 'vue'
import { Statistic, StatisticCard } from '@yang-labs/pro-element-plus'

const precision = ref(2)
const loading = ref(false)

/** formatter 拿到原始 value，返回字符串或 VNode，会完全接管内置格式化。 */
function scoreFormatter(value: number | string | undefined) {
  return `${value ?? '-'} 分`
}
</script>

<template>
  <div class="grid">
    <Statistic title="访问量（千分位）" :value="1283921" />
    <Statistic title="固定小数位" :value="3.14159" :precision="precision" suffix="%" />
    <Statistic title="收入" prefix="￥" :value="90215.4" :precision="2" />
    <Statistic title="关闭分隔符" :value="1234567" :group-separator="false" />
    <Statistic title="空值回落" :value="undefined" />
    <Statistic title="接管渲染" :value="92" :formatter="scoreFormatter" />
    <Statistic title="骨架" :value="100" :loading="loading" />
  </div>

  <div class="bar">
    <ElSwitch v-model="loading" size="small" />
    <ElText size="small" type="info">loading 只把数字换成一行骨架，标题保留</ElText>
  </div>

  <ElDivider content-position="left">StatisticCard</ElDivider>

  <StatisticCard
    title="今日成交"
    tooltip="以支付成功时间为准"
    bordered
    hoverable
    :statistic="{ value: 128435, precision: 0, prefix: '￥' }"
    :footer="'较昨日 ↑ 12.4%'"
  >
    <ElText size="small" type="info">default 插槽的内容排在数字下方，作为 <code>extra-content</code> 渲染。</ElText>
  </StatisticCard>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px 24px;
}
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
}
</style>
