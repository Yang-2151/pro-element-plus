<script setup lang="ts">
import { h, ref, type VNodeChild } from 'vue'
import { ElSwitch, ElTag } from 'element-plus'
import { ProForm, ProFormDate, ProFormDigit, ProFormSelect, ProFormText } from '@yang-labs/pro-element-plus'

const levels = { P0: 'P0 阻断', P1: 'P1 严重', P2: 'P2 一般' }
const profile = ref<Record<string, any>>({ name: '陈周', level: 'P1', quota: 860, joinAt: '2026-03-18' })
const readonly = ref(true)
</script>

<template>
  <div class="toolbar">
    <ElSwitch v-model="readonly" />
    <span>整表只读（readonly）</span>
  </div>

  <ProForm v-model="profile" label-width="104px" :readonly="readonly">
    <ProFormText name="name" label="姓名" :render="(dom: VNodeChild) => [dom, h(ElTag, { size: 'small', type: 'success', class: 'tail' }, () => '已实名')]" />
    <ProFormSelect name="level" label="风险等级" :value-enum="levels" />
    <ProFormDigit name="quota" label="额度" :readonly="false" />
    <ProFormDate name="joinAt" label="入职日期" />
  </ProForm>

  <ElAlert type="info" :closable="false" title="readonly 只切换渲染形态：值仍在 model 里，校验与提交照常；额度一项用显式 false 单独留了编辑口。" />
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.tail {
  margin-left: 8px;
}
</style>
