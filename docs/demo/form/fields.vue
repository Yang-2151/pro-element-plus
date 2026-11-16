<script setup lang="ts">
import { ref } from 'vue'
import { ElSlider } from 'element-plus'
import { ProForm, ProFormField, ProFormItem, ProFormRadioButton, ProFormUploadButton } from '@yang-labs/pro-element-plus'

const kinds = { rule: '规则', model: '模型' }
const channels = { sms: '短信', inbox: '站内信', mail: '邮件' }
const levels = { low: '低', mid: '中', high: '高' }
const tags = ['风控', '营销', '内部']
const cities = [
  { value: 'zj', label: '浙江', children: [{ value: 'hz', label: '杭州' }, { value: 'nb', label: '宁波' }] },
  { value: 'gd', label: '广东', children: [{ value: 'sz', label: '深圳' }] },
]

const form = ref<Record<string, any>>({})
</script>

<template>
  <ProForm v-model="form" label-width="104px" :initial-values="{ kind: 'rule', weight: 40, files: [] }">
    <ProFormField name="name" label="名称" value-type="text" :required="true" placeholder="规则或活动的名称" />
    <ProFormField name="phone" label="联系手机" value-type="text" :rules="[{ pattern: /^1\d{10}$/, message: '请输入 11 位手机号' }]" />
    <ProFormField name="desc" label="说明" value-type="textarea" :field-props="{ autosize: { minRows: 2, maxRows: 5 }, maxlength: 200 }" />
    <ProFormField name="secret" label="密钥" value-type="password" />
    <ProFormField name="kind" label="类型" value-type="radio" :value-enum="kinds" />
    <ProFormField name="channel" label="触达渠道" value-type="select" :value-enum="channels" />
    <ProFormField name="labels" label="标签" value-type="checkbox" :value-enum="tags" />
    <ProFormField name="region" label="投放地区" value-type="cascader" :field-props="{ options: cities }" />
    <ProFormField name="score" label="分值" value-type="digit" :field-props="{ min: 0, max: 100, precision: 0 }" />
    <ProFormField name="rate" label="拦截率" value-type="percent" />
    <ProFormField name="startAt" label="生效日期" value-type="date" :field-props="{ valueFormat: 'YYYY-MM-DD' }" />
    <ProFormField name="period" label="有效区间" value-type="dateRange" />
    <ProFormField name="notify" label="启用通知" value-type="switch" />
    <ProFormRadioButton name="level" label="告警档位" :value-enum="levels" />
    <ProFormUploadButton name="files" label="附件" :field-props="{ action: '/api/upload', autoUpload: false, limit: 2 }" />
    <ProFormItem name="weight" label="权重">
      <template #default="{ value, onChange }">
        <ElSlider :model-value="Number(value ?? 0)" :step="25" :marks="{ 0: '静默', 25: '提醒', 50: '工单', 75: '电话', 100: '熔断' }" @update:model-value="onChange" />
      </template>
    </ProFormItem>
  </ProForm>

  <ElAlert type="info" :closable="false" :title="`model：${JSON.stringify(form)}`" />
</template>
