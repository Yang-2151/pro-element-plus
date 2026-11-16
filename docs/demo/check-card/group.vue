<script setup lang="ts">
import { ref } from 'vue'
import { CheckCard, CheckCardGroup } from '@yang-labs/pro-element-plus'

const region = ref<string | number>('cn-hangzhou')
const tags = ref<Array<string | number>>(['prod'])
const changed = ref('—')

function onChange(value: string | number | Array<string | number>) {
  changed.value = JSON.stringify(value)
}
</script>

<template>
  <ElText size="small">地域（<code>only-one</code>：始终保留一个选中，再点当前项不会清空）</ElText>
  <CheckCardGroup v-model="region" only-one :col-span="8" :gap="12" @change="onChange">
    <CheckCard value="cn-hangzhou" title="华东 1（杭州）" description="默认地域，链路延时最低" />
    <CheckCard value="cn-shanghai" title="华东 2（上海）" description="金融云可用" />
    <CheckCard value="cn-shenzhen" title="华南 1（深圳）" description="成本更低" />
  </CheckCardGroup>

  <ElText size="small" style="display: block; margin-top: 16px">标签（<code>multiple</code>：值是数组）</ElText>
  <CheckCardGroup v-model="tags" multiple :col-span="6" type="pure" size="small" @change="onChange">
    <CheckCard value="prod" title="生产环境" />
    <CheckCard value="gray" title="灰度" />
    <CheckCard value="edge" title="边缘节点" />
    <CheckCard value="offline" title="已下线" disabled />
  </CheckCardGroup>

  <ElText size="small" style="display: block; margin-top: 16px">整组禁用 + 初始值（非受控 <code>default-value</code>）</ElText>
  <CheckCardGroup default-value="a" disabled :col-span="12">
    <CheckCard value="a" title="套餐 A" description="4 核 8 G" />
    <CheckCard value="b" title="套餐 B" description="8 核 16 G" />
  </CheckCardGroup>

  <div class="state">
    <ElSpace spacer="、">
      <ElTag type="primary">region = {{ region }}</ElTag>
      <ElTag type="success">tags = {{ JSON.stringify(tags) }}</ElTag>
      <ElTag type="info">change = {{ changed }}</ElTag>
    </ElSpace>
  </div>
</template>

<style scoped>
.state {
  margin-top: 16px;
}
</style>
