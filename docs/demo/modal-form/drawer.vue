<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElMessage, ElSwitch } from 'element-plus'
import { DrawerForm } from '@yang-labs/pro-element-plus'
import type { ProColumns } from '@yang-labs/pro-element-plus'

const columns: ProColumns = [
  { title: '规则名称', dataIndex: 'name', formItemProps: { required: true } },
  { title: '触发方式', dataIndex: 'trigger', valueType: 'radio', initialValue: 'cron', valueEnum: { cron: '定时', event: '事件' } },
  { title: '表达式', dataIndex: 'expr', fieldProps: { placeholder: '0 0/5 * * * ?' } },
  { title: '通知渠道', dataIndex: 'channel', valueType: 'checkbox', valueEnum: { mail: '邮件', sms: '短信', hook: '机器人' } },
  { title: '生效开关', dataIndex: 'enabled', valueType: 'switch' },
]

type Direction = 'ltr' | 'rtl' | 'ttb' | 'btt'
const directions: Direction[] = ['rtl', 'ltr', 'ttb', 'btt']

const direction = ref<Direction>('rtl')
const preserve = ref(false)
const saved = ref('')

async function onFinish(values: Record<string, any>) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  saved.value = JSON.stringify(values, null, 2)
  ElMessage.success('已保存，抽屉关闭')
  return true
}
</script>

<template>
  <div class="controls">
    <span>direction</span>
    <ElButton
      v-for="item in directions"
      :key="item"
      size="small"
      :type="item === direction ? 'primary' : 'info'"
      @click="direction = item"
    >
      {{ item }}
    </ElButton>
    <span>preserve-values-on-close</span>
    <ElSwitch v-model="preserve" size="small" />
  </div>

  <DrawerForm
    title="新建告警规则"
    :columns="columns"
    size="420px"
    :direction="direction"
    layout="vertical"
    :preserve-values-on-close="preserve"
    :drawer-props="{ closeOnClickModal: false }"
    :on-finish="onFinish"
  >
    <template #trigger="{ open }">
      <ElButton type="primary" @click="open()">新建规则</ElButton>
    </template>
  </DrawerForm>

  <p class="tip">
    关闭后是否保留填写：{{ preserve ? '保留（preserve-values-on-close）' : '不保留，重开回到 initialValue' }}
  </p>

  <ElDivider content-position="left">最近一次保存</ElDivider>
  <pre class="payload">{{ saved || '尚未保存' }}</pre>
</template>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.tip {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.payload {
  margin: 0;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
