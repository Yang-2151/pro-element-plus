<script setup lang="ts">
import { ref } from 'vue'
import { ProCard, ProCardDivider, ProCardGroup } from '@yang-labs/pro-element-plus'

const spec = ref<string | number>('ecs.g7.large')
const specs = [
  { value: 'ecs.g7.large', title: '通用型 g7', desc: '2 vCPU / 8 GiB', price: '￥0.62/时' },
  { value: 'ecs.c7.large', title: '计算型 c7', desc: '2 vCPU / 4 GiB', price: '￥0.48/时' },
  { value: 'ecs.r7.large', title: '内存型 r7', desc: '2 vCPU / 16 GiB', price: '￥0.79/时' },
]
</script>

<template>
  <ProCard title="左右分栏" :gutter="[16, 16]" split bordered>
    <ProCard title="指标" :col-span="16" bordered>
      <p class="text"><code>col-span</code> 走父卡片的 24 栏网格，<code>split</code> 在兄弟卡片之间画线（<code>true</code> 等价 <code>'vertical'</code>）。</p>
    </ProCard>
    <ProCard title="明细" :col-span="8" bordered>
      <ElDescriptions :column="1" size="small">
        <ElDescriptionsItem label="地域">华东 1</ElDescriptionsItem>
        <ElDescriptionsItem label="可用区">可用区 H</ElDescriptionsItem>
      </ElDescriptions>
    </ProCard>
  </ProCard>

  <ProCard title="手动分割线" :gutter="12" bordered style="margin-top: 16px">
    <ProCard :col-span="11" title="来源" ghost>
      <ElTag type="success">API 网关</ElTag>
    </ProCard>
    <ProCardDivider type="vertical" />
    <!-- 竖线本身占一栏，所以两侧 colSpan 相加留到 23。 -->
    <ProCard :col-span="11" title="去向" ghost>
      <ElTag type="warning">数据仓库</ElTag>
    </ProCard>
  </ProCard>

  <ProCardGroup v-model="spec" title="实例规格" :gutter="[12, 12]" :col-span="24" style="margin-top: 16px">
    <ProCard v-for="item in specs" :key="item.value" :value="item.value" :col-span="8" bordered header-bordered>
      <template #title>{{ item.title }}</template>
      <p class="text">{{ item.desc }}</p>
      <p class="price">{{ item.price }}</p>
    </ProCard>
    <template #extra>
      <ElText size="small" type="info">当前：{{ spec ?? '未选择' }}</ElText>
    </template>
  </ProCardGroup>
</template>

<style scoped>
.text {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-regular);
}
.price {
  margin: 8px 0 0;
  font-weight: 600;
  color: var(--el-color-danger);
}
</style>
