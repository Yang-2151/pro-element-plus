# 快速上手

::: tip
ProElement 要求 **Vue >= 3.4**、**Element Plus >= 2.7**。`vue` 与 `element-plus` 都是 `peerDependencies`，需要你自己在应用中安装。
:::

## 1. 安装

::: code-group

```bash [pnpm]
pnpm add @yang-labs/pro-element-plus element-plus @element-plus/icons-vue
```

```bash [npm]
npm i @yang-labs/pro-element-plus element-plus @element-plus/icons-vue
```

```bash [yarn]
yarn add @yang-labs/pro-element-plus element-plus @element-plus/icons-vue
```

:::

## 2. 引入样式

组件库样式已打包为单个 `dist/style.css`，在入口一次性引入即可：

```ts
// main.ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import ProElement from '@yang-labs/pro-element-plus'
import '@yang-labs/pro-element-plus/style.css'
import App from './App.vue'

createApp(App).use(ElementPlus).use(ProElement).mount('#app')
```

`app.use(ProElement)` 会全局注册所有组件。如果你更希望保留 tree-shaking，按需引入具名导出即可，不注册插件也完全可用：

```ts
import { ProTable, ProProvider } from '@yang-labs/pro-element-plus'
```

::: warning 样式引入顺序
`@yang-labs/pro-element-plus/style.css` 依赖 Element Plus 的 CSS 变量（如 `--el-color-primary`），请在 `element-plus/dist/index.css` **之后**引入。
:::

## 3. 第一个 ProTable

下面是一个可以直接跑起来的列表页——查询区、分页、工具栏、状态标签都由 schema 生成：

```vue
<script setup lang="ts">
import { ProTable, type ProSchema } from '@yang-labs/pro-element-plus'

const columns: ProSchema[] = [
  { title: '编号', dataIndex: 'no', valueType: 'text', copyable: true },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: {
      running: { text: '运行中', status: 'Processing' },
      success: { text: '成功', status: 'Success' },
      failed: { text: '失败', status: 'Error' },
    },
  },
  { title: '进度', dataIndex: 'progress', valueType: 'progress', search: false },
  { title: '创建时间', dataIndex: 'gmtCreate', valueType: 'dateTime', sorter: true },
  { title: '耗时', dataIndex: 'cost', valueType: 'second', hideInTable: true },
]

async function request(params, sort, filter) {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...params, sort, filter }),
  })
  const { data, total } = await res.json()
  return { data, success: true, total }
}
</script>

<template>
  <ProTable
    :columns="columns"
    :request="request"
    row-key="no"
    :pagination="{ pageSize: 10 }"
    header-title="任务列表"
  />
</template>
```

跑起来之后你会得到：一个自动生成的查询表单（`name` / `status` / `gmtCreate` 可搜，`progress` 因 `search: false` 不出现）、右上方的刷新 / 密度 / 列设置按钮，以及带分页的表格。

## 4. 表单：schema 或模板两种写法

Schema 写法适合服务端下发配置：

```vue
<script setup lang="ts">
import { ProForm, type ProSchema } from '@yang-labs/pro-element-plus'

const columns: ProSchema[] = [
  { title: '姓名', dataIndex: 'name', valueType: 'text', formItemProps: { rules: [{ required: true, message: '必填' }] } },
  { title: '角色', dataIndex: 'role', valueType: 'radio', valueEnum: { admin: '管理员', user: '普通用户' } },
  { title: '备注', dataIndex: 'memo', valueType: 'textarea' },
]
</script>

<template>
  <ProForm :columns="columns" @finish="(values) => console.log(values)" />
</template>
```

模板写法适合复杂交互——字段组件本身仍由 `valueType` 驱动：

```vue
<template>
  <ProForm @finish="onFinish">
    <ProFormText name="name" label="姓名" :rules="[{ required: true }]" />
    <ProFormSelect name="role" label="角色" :options="roleOptions" />
    <ProFormDependency :name="['role']">
      <ProFormText v-if="role === 'admin'" name="permission" label="权限串" />
    </ProFormDependency>
  </ProForm>
</template>
```

## 5. 全局配置（可选）

`ProProvider` 用来一次性配置语言、自定义 `valueType`、持久化方式等：

```vue
<script setup lang="ts">
import { ProProvider, enUS } from '@yang-labs/pro-element-plus'
</script>

<template>
  <ProProvider :value="{ locale: enUS, settings: { persistentStorage: 'localStorage' } }">
    <RouterView />
  </ProProvider>
</template>
```

## 下一步

- 想搞清楚 `request` 的边界情况：[数据请求契约](./request)
- 想知道哪些字段类型可用：[valueType 一览](./value-type)
- 准备接入现有项目：[从 ProComponents 迁移](./from-procomponents)
