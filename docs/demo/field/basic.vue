<script setup lang="ts">
import { ref } from 'vue'
import { ProField } from '@yang-labs/pro-element-plus'

const empty = ref<string | undefined>(undefined)
</script>

<template>
  <div class="grid">
    <div><ProField value-type="text" :value="'ProElement'" /></div>
    <div><ProField value-type="text" :value="empty" /></div>
    <div><ProField value-type="money" :value="123456.789" /></div>
    <div><ProField value-type="percent" :value="0.4213" /></div>
    <div><ProField value-type="progress" :value="72" /></div>
    <div><ProField value-type="rate" :value="4" /></div>
    <div><ProField value-type="digit" :value="1024" /></div>
    <div><ProField value-type="date" :value="'2026-11-10'" /></div>
    <div>
      <ProField value-type="dateTimeRange" :value="['2026-11-01 09:00:00', '2026-11-10 18:30:00']" />
    </div>
    <div><ProField value-type="url" :value="'https://element-plus.org'" /></div>
    <div><ProField value-type="text" :value="'https://github.com'" copyable /></div>
    <div><ProField value-type="color" :value="'#6d28d9'" /></div>
    <div>
      <ProField
        value-type="text"
        :value="'一段很长很长的文案，用来验证单行省略与悬浮提示的效果——省略号在容器宽度不足时出现'"
        :ellipsis="{ showTooltip: true }"
      />
    </div>
    <div><ProField value-type="second" :value="3726" /></div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 24px;
  align-items: center;
}
</style>
