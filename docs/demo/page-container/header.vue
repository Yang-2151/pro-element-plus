<script setup lang="ts">
import { computed, ref } from 'vue'
import { PageContainer } from '@yang-labs/pro-element-plus'
import type { BreadcrumbItem } from '@yang-labs/pro-element-plus'

const loading = ref(true)
const breadcrumbSource = ref<'default' | 'custom' | 'off'>('custom')
const lastAction = ref('')

setTimeout(() => (loading.value = false), 1200)

const customBreadcrumb: BreadcrumbItem[] = [
  { title: '首页', path: '/' },
  { title: '会员管理', path: '/member' },
  { title: '编辑资料' },
]

/** `header` 里的字段优先级最高，`onBack` 出现即渲染返回箭头。 */
const header = computed(() => ({
  title: '编辑会员资料',
  subTitle: '会员编号 1024',
  tooltip: '修改后次日生效',
  onBack: () => (lastAction.value = '点击了返回箭头'),
}))

const breadcrumb = computed(() =>
  breadcrumbSource.value === 'custom' ? customBreadcrumb : breadcrumbSource.value === 'off' ? false : undefined,
)
</script>

<template>
  <div class="bar">
    <ElSwitch v-model="loading" active-text="loading" />
    <ElRadioGroup v-model="breadcrumbSource">
      <ElRadioButton value="default">未设置面包屑</ElRadioButton>
      <ElRadioButton value="custom">自定义数组</ElRadioButton>
      <ElRadioButton value="off">breadcrumb=false</ElRadioButton>
    </ElRadioGroup>
    <ElText size="small" type="info">{{ lastAction || '点标题左侧的箭头试试' }}</ElText>
  </div>

  <PageContainer :header="header" :breadcrumb="breadcrumb" :loading="loading" children-content="narrow">
    <template #extra>
      <ElButton>取消</ElButton>
      <ElButton type="primary">保存</ElButton>
    </template>

    <ElForm label-width="88px" class="form">
      <ElFormItem label="昵称"><ElInput model-value="张三" /></ElFormItem>
      <ElFormItem label="手机号"><ElInput model-value="138****8888" /></ElFormItem>
      <ElFormItem label="等级">
        <ElSelect model-value="gold">
          <ElOption value="gold" label="黄金" />
          <ElOption value="silver" label="白银" />
        </ElSelect>
      </ElFormItem>
    </ElForm>

    <template #footer>
      <div class="tip">footer 区域固定在正文下方，可放批量操作或提示。</div>
    </template>
  </PageContainer>
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 13px;
}
.form {
  max-width: 420px;
}
.tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
