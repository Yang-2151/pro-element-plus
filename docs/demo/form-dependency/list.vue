<script setup lang="ts">
import { ProForm, ProFormDependency, ProFormField, ProFormList } from '@yang-labs/pro-element-plus'

type RuleKind = 'number' | 'text' | 'time'

// 每行的编辑器由「本行的 field」决定：dependencies 走当前行作用域，相对路径即可。
const kindMap: Record<string, RuleKind> = { cpu: 'number', mem: 'number', log: 'text', cron: 'time' }

function kindOf(value: unknown): RuleKind | undefined {
  return kindMap[String(value)]
}
</script>

<template>
  <ProForm :initial-values="{ rules: [{ field: 'cpu' }, { field: 'log' }] }" :submitter="false">
    <ProFormList name="rules" label="告警规则" :creator-record="{ field: 'cpu' }">
      <template #default="{ index }">
        <div class="row">
          <span class="row__index">第 {{ index + 1 }} 行</span>
          <ProFormField name="field" label="监控项" value-type="select" :width="180" :value-enum="{ cpu: 'CPU（数值）', mem: '内存（数值）', log: '日志（文本）', cron: '定时（时间）' }" />

          <ProFormDependency v-slot="{ values }" :dependencies="['field']">
            <div class="dep">
              <template v-if="kindOf(values.field) === 'number'">
                <ProFormField name="threshold" label="阈值" value-type="digit" :width="140" :rules="[{ required: true, message: '数值型监控项要填阈值' }]" />
              </template>
              <template v-else-if="kindOf(values.field) === 'text'">
                <ProFormField name="keyword" label="关键字" value-type="text" :width="160" :rules="[{ required: true, message: '文本型监控项要填关键字' }]" />
              </template>
              <template v-else-if="kindOf(values.field) === 'time'">
                <ProFormField name="at" label="触发时间" value-type="time" :width="140" :rules="[{ required: true, message: '定时型监控项要选时间' }]" />
              </template>
              <span v-else class="empty">未选择监控项</span>

              <code class="path">{{ JSON.stringify(Object.keys(values)) }}</code>
            </div>
          </ProFormDependency>
        </div>
      </template>
    </ProFormList>
  </ProForm>

  <div class="hint">
    同一份 <code>dependencies=&quot;['field']&quot;</code> 在两行里分别解析成 <code>rules.0.field</code> 与
    <code>rules.1.field</code>，所以每行只会读到自己那份值。
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.row__index {
  padding-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.dep {
  display: flex;
  align-items: center;
  gap: 8px;
}
.empty {
  padding-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
.path {
  padding-top: 8px;
  font-size: 12px;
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
