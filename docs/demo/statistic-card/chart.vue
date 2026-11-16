<script setup lang="ts">
import { computed } from 'vue'
import { StatisticCard } from '@yang-labs/pro-element-plus'

const series = [12, 18, 9, 24, 30, 22, 38, 34, 46, 41]

/** 纯手写折线，避免示例依赖图表库。 */
const points = computed(() => {
  const max = Math.max(...series)
  return series.map((value, index) => `${(index / (series.length - 1)) * 120},${34 - (value / max) * 30}`).join(' ')
})

const bars = [42, 68, 30, 86, 54, 72]
</script>

<template>
  <div class="grid">
    <StatisticCard title="活跃设备" bordered :statistic="{ value: 41208, suffix: '台' }" chart-placement="right" :footer="'较上周 ↑ 8.2%'">
      <template #chart>
        <svg class="spark" viewBox="0 0 120 36" role="img" aria-label="近 10 天走势">
          <polyline :points="points" fill="none" stroke="var(--el-color-primary)" stroke-width="2" stroke-linejoin="round" />
        </svg>
      </template>
    </StatisticCard>

    <StatisticCard title="接口成功率" bordered :statistic="{ value: 99.36, precision: 2, suffix: '%' }" chart-placement="left" :footer="'P99 延迟 312 ms'">
      <template #chart>
        <ElProgress type="dashboard" :percentage="99" :width="72" :stroke-width="8" />
      </template>
    </StatisticCard>

    <StatisticCard title="各渠道下单" bordered :statistic="{ value: 8642, prefix: '￥' }" chart-placement="bottom" :footer="'周五为峰值'">
      <template #chart>
        <div class="bars">
          <span v-for="(item, index) in bars" :key="index" class="bars__item" :style="{ height: `${item}%` }" />
        </div>
      </template>
    </StatisticCard>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}
.spark {
  width: 120px;
  height: 36px;
}
.bars {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  height: 48px;
}
.bars__item {
  flex: 1;
  border-radius: 2px;
  background: var(--el-color-primary-light-5);
}
</style>
