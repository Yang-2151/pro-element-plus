<script setup lang="ts">
import { StatisticCard, StatisticCardGroup } from '@yang-labs/pro-element-plus'

const overview = [
  { title: '总订单', value: 20481, suffix: '单' },
  { title: '成交金额', value: 1284356.28, prefix: '￥', precision: 2 },
  { title: '支付转化率', value: 3.82, suffix: '%', precision: 2 },
  { title: '客单价', value: 62.7, prefix: '￥', precision: 2 },
]

const channels = [
  { title: 'App', value: 1284 },
  { title: '小程序', value: 942 },
  { title: 'H5', value: 318 },
]
</script>

<template>
  <StatisticCardGroup title="核心指标" :columns="4" split="vertical">
    <StatisticCard
      v-for="item in overview"
      :key="item.title"
      :bordered="false"
      :statistic="{ title: item.title, value: item.value, prefix: item.prefix, suffix: item.suffix, precision: item.precision }"
    />
  </StatisticCardGroup>

  <StatisticCard
    title="渠道分布"
    sub-title="近 24 小时"
    bordered
    :columns="3"
    style="margin-top: 16px"
    :footer="'全部渠道合计 2,544 单，App 占比 50.5%'"
  >
    <StatisticCard
      v-for="item in channels"
      :key="item.title"
      :bordered="false"
      :statistic="{ title: item.title, value: item.value, suffix: '单' }"
    />
  </StatisticCard>

  <StatisticCard
    title="异常告警"
    tooltip="只统计未闭环的 P0 / P1"
    bordered
    hoverable
    style="margin-top: 16px"
    :statistic="{ title: 'P0 未闭环', value: 3, suffix: '条' }"
    :footer="'最近一次：12 分钟前'"
  >
    <ElTag type="danger" size="small">需要立即处理</ElTag>
  </StatisticCard>
</template>
