<script setup lang="ts">
import { h, ref } from 'vue'
import { ElInputNumber, ElSwitch, ElTag } from 'element-plus'
import { ProForm, ProFormDigit, ProFormField } from '@yang-labs/pro-element-plus'
import type { ProColumns, ProSchema } from '@yang-labs/pro-element-plus'

const statusEnum = { draft: '草稿', online: '生效中', offline: '已下线' }

/** 就地渲染的一列：schema 与 columns 里的写法完全一致，组件 props 优先级更高。 */
const statusColumn: ProSchema = {
  title: '状态',
  dataIndex: 'state',
  valueType: 'select',
  valueEnum: statusEnum,
  render: (dom) => h(ElTag, { size: 'small', type: 'primary', class: 'tag' }, () => dom),
}

const columns: ProColumns = [
  {
    title: '活动名称',
    dataIndex: 'name',
    valueType: 'text',
    fieldProps: (model) => ({
      disabled: model.state === 'offline',
      placeholder: model.state === 'offline' ? '已下线，不可修改' : '请输入活动名称',
    }),
  },
  {
    title: '折扣',
    dataIndex: 'discount',
    valueType: 'digit',
    // renderFormItem 拿到 onChange，自己接管控件也照样写回 model
    renderFormItem: (_schema, config) =>
      h(ElInputNumber, {
        modelValue: config.record.discount ?? 0,
        min: 0,
        max: 10,
        disabled: config.record.state === 'offline',
        'onUpdate:modelValue': (value: number | undefined) => config.onChange?.(value),
      }),
  },
  {
    title: '备注',
    dataIndex: 'note',
    valueType: 'text',
    formItemProps: (model) => ({ extra: `已输入 ${String(model.note ?? '').length} 字`, rules: [{ max: 20, message: '备注最多 20 字' }] }),
  },
  { title: '内部追踪', dataIndex: 'trace', valueType: 'text', ignore: true },
]

const form = ref<Record<string, any>>({ state: 'online', trace: 'trace-8891' })
const readonly = ref(false)
const payload = ref('{}')

function onFinish(values: Record<string, any>) {
  payload.value = JSON.stringify(values)
}
</script>

<template>
  <div class="toolbar">
    <ElSwitch v-model="readonly" />
    <span>只读预览（列上的 render 只在只读态生效）</span>
  </div>

  <ProForm v-model="form" label-width="104px" :readonly="readonly" :columns="columns" @finish="onFinish">
    <ProFormField :schema="statusColumn" />
    <ProFormDigit name="limit" label="发放上限" :convert-value="(value: any) => (value == null ? 0 : Number(value))" :field-props="{ min: 0 }" />
  </ProForm>

  <ElAlert type="info" :closable="false" :title="`model：${JSON.stringify(form)}`" />
  <ElAlert class="second" type="success" :closable="false" :title="`finish 值（trace 被 ignore 摘掉）：${payload}`" />
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.tag {
  margin-left: 6px;
}
.second {
  margin-top: 8px;
}
</style>
