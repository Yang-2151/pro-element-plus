<script setup lang="ts">
import { ref } from 'vue'
import { CheckCard } from '@yang-labs/pro-element-plus'

const storage = ref(true)
const pure = ref(false)
const changeLog = ref('—')

function onChange(next: boolean) {
  changeLog.value = next ? '开启' : '关闭'
}
</script>

<template>
  <div class="grid">
    <CheckCard
      v-model:checked="storage"
      title="标准存储"
      description="热数据，按容量与请求计费"
      bordered
      checked-color="#409eff"
      @change="onChange"
    >
      <template #avatar>
        <ElIcon><Coin /></ElIcon>
      </template>
      <template #extra>
        <ElTag size="small" type="success">推荐</ElTag>
      </template>
      <p class="text">正文来自 default 插槽，最近一次变化：{{ changeLog }}。</p>
      <template #footer>
        <ElText size="small" type="info">￥0.118 / GB / 月</ElText>
      </template>
    </CheckCard>

    <CheckCard title="归档存储" description="冷数据，取回需要等待分钟级" :checked="false" disabled>
      <template #extra>
        <ElText size="small" type="info">不可选</ElText>
      </template>
    </CheckCard>

    <CheckCard title="载入中" loading>
      <template #avatar>
        <ElIcon><Box /></ElIcon>
      </template>
    </CheckCard>

    <CheckCard v-model:checked="pure" title="纯边框样式" description="type=&quot;pure&quot; 只描边，适合塞进设置面板" type="pure" size="small" />
  </div>

  <div class="state">
    <ElText size="small">标准存储 = <b>{{ storage }}</b>，纯边框卡片 = <b>{{ pure }}</b></ElText>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}
.text {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}
.state {
  margin-top: 12px;
}
</style>
