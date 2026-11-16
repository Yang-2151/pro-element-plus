<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { ProForm, ProFormDependency, ProFormField } from '@yang-labs/pro-element-plus'
import type { ProFormInstance } from '@yang-labs/pro-element-plus'

const keys = ref<string[]>([])

// 插槽拿到 { values, form, satisfied }：values 里每个依赖同时有「末段名」和「整条路径」两个键。
function onSlot(values: Record<string, any>, form?: ProFormInstance) {
  keys.value = Object.keys(values)
  ElMessage.info(JSON.stringify(form?.getFieldsValue(['type', 'period'])))
}
</script>

<template>
  <ProForm :initial-values="{ type: 'personal', period: { range: [] } }" :submitter="false">
    <ProFormField name="type" label="主体类型" value-type="radio" :value-enum="{ personal: '个人', company: '企业' }" />
    <ProFormField name="period.range" label="生效区间" value-type="dateRange" />

    <!-- 依赖数组同时接受 'type' 这样的路径串与 ['period', 'range'] 这样的数组。 -->
    <ProFormDependency v-slot="{ values, form, satisfied }" :dependencies="['type', ['period', 'range']]">
      <div class="block">
        <ProFormField
          v-if="values.type === 'company'"
          name="taxId"
          label="纳税人识别号"
          :width="240"
          :rules="[{ required: true, message: '企业主体必须填写税号' }]"
        />
        <ProFormField
          v-if="values.type === 'personal'"
          name="idCard"
          label="身份证号"
          :width="240"
          :rules="values['period.range'] ? [{ required: true, message: '已选生效区间，请补身份证号' }] : []"
        />

        <div class="meta">
          <div>values 的键：<code>{{ Object.keys(values).join(' | ') }}</code></div>
          <div>
            values：<code>{{ JSON.stringify(values) }}</code>
          </div>
          <div>satisfied（全部依赖都有值）：<code>{{ satisfied }}</code></div>
          <ElButton size="small" @click="onSlot(values, form)">读取 form.getFieldsValue</ElButton>
        </div>
      </div>
    </ProFormDependency>
  </ProForm>

  <div class="hint">最后一次读取的键：<code>{{ keys.join(' | ') || '—' }}</code></div>
</template>

<style scoped>
.block {
  padding: 10px 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
}
.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.meta code {
  color: var(--el-color-primary);
}
.hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint code {
  color: var(--el-color-primary);
}
</style>
