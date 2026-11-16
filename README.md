# ProElement

> 基于 Element Plus 二次封装的**页面级组件库** —— Ant Design ProComponents 的 Vue 3 实现。

一份 schema 同时驱动**表格单元格、查询控件、表单项**：声明 `valueType`，其余交给组件。

```bash
pnpm add @yang-labs/pro-element-plus element-plus @element-plus/icons-vue
```

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import ProElement from '@yang-labs/pro-element-plus'
import '@yang-labs/pro-element-plus/style.css'

createApp(App).use(ElementPlus).use(ProElement).mount('#app')
```

## 组件

| 分组 | 组件 |
| --- | --- |
| 布局 | `ProLayout`、`PageContainer`、`ProCard`、`StatisticCard`、`CheckCard` |
| 表格 | `ProTable`、`EditableProTable`、`ProList` |
| 表单 | `ProForm`、`QueryFilter`、`LightFilter`、`ModalForm`、`DrawerForm`、`StepsForm`、`ProFormList`、`ProFormDependency` |
| 数据展示 | `ProDescriptions`、`ProField`、`ProSkeleton` |

## 30 秒上手

```vue
<script setup lang="ts">
import { ProTable, type ProSchema } from '@yang-labs/pro-element-plus'

const columns: ProSchema[] = [
  { title: '编号', dataIndex: 'no', copyable: true },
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
]

// 与 ProComponents 完全一致的签名：(params, sort, filter, signal)
const request = async (params, sort, filter) => {
  const { data, total } = await api.list({ ...params, sort, filter })
  return { data, success: true, total }
}
</script>

<template>
  <ProTable :columns="columns" :request="request" row-key="no" :pagination="{ pageSize: 10 }" />
</template>
```

上面的 `columns` 同时生成了表格列、顶部查询表单（`status` 变成 `ElSelect`，`progress` 因 `search: false` 被排除）以及排序 / 筛选参数。

## 核心概念

- **`valueType`** —— 约 60 种内置字段类型，一个类型决定三个表面的渲染。可通过 `ProProvider` 的 `valueTypeMap` 注册自定义类型或覆盖内置实现。
- **`request(params, sort, filter, signal)`** —— 统一数据契约。内置竞态丢弃、`AbortController` 取消、请求缓存。
- **`actionRef` / `formRef`** —— 命令式入口：`reload`、`reset`、`clearSelected`、`startEditable`；表单侧 `getFieldsValue`、`setFieldsValue`、`validate`。
- **`columnsState`** —— 列显隐 / 排序 / 锁定的持久化，支持 `localStorage` / `sessionStorage` / `memory` / `none`。
- **`ProProvider`** —— 全局配置：语言、类型注册表、主题 token、存储命名空间。

## 主题

样式全部走 CSS 变量，且每个 `--pro-*` 都回退到对应的 Element Plus 变量——**你已经主题化过 `el-*`，Pro 组件自动跟随**。

```scss
:root {
  --el-color-primary: #6d28d9;   // Pro 组件一起变
}
```

## 文档

文档站源码在 `docs/`，本地预览：`pnpm docs:dev`（默认 127.0.0.1:5200）。

- 指南：`docs/guide/`（介绍、快速上手、数据请求契约、valueType 一览、主题、国际化、Provider、迁移、FAQ）
- 组件：`docs/components/`
- 从 ProComponents 迁移：`docs/guide/from-procomponents.md`
- 更新日志：`docs/changelog.md`

## 开发

```bash
pnpm install
pnpm dev            # playground 组件调试台（127.0.0.1:5199）
pnpm docs:dev       # 文档站点（127.0.0.1:5200）
pnpm test           # vitest
pnpm typecheck      # vue-tsc
pnpm build          # dist/{index.js,index.cjs,index.d.ts,style.css}
pnpm release:check  # 发布前校验（产物、exports、peerDependencies、tarball）
```

`element-plus`、`@element-plus/icons-vue`、`vue` 都是 `peerDependencies`，不会被打进产物。

## 版本与发布

遵循 semver。`pnpm release patch` 会升版本、构建、跑校验并打 tag；只有显式 `pnpm release patch --publish` 才会执行 `npm publish`。

## 许可

[MIT](./LICENSE)
