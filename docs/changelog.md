# 更新日志

## 0.1.0

首个公开版本，对齐 ProComponents 的核心页面级能力，底层为 Element Plus。

**组件**

- `ProTable`：schema 列定义、自动查询区、工具栏（刷新 / 密度 / 列设置 / 全屏）、后端分页、行选择与 alert、行内编辑（`EditableProTable`）
- `ProForm` 家族：`ProForm`、`QueryFilter`、`LightFilter`、`ModalForm`、`DrawerForm`、`StepsForm`、`ProFormList`、`ProFormDependency`
- `ProDescriptions`：schema 驱动的描述列表，支持行内编辑
- `ProCard` / `StatisticCard` / `CheckCard`：分栏卡片与统计卡片
- `ProList`：复用表格契约的列表视图
- `ProLayout` / `PageContainer`：菜单数据、响应式布局、设置抽屉
- `ProField`：所有表面的原子渲染单元
- `ProSkeleton`：布局骨架屏

**基础设施**

- 约 60 个内置 `valueType`，一个类型同时驱动表格 / 查询 / 表单
- `request(params, sort, filter, signal)` 数据契约，含竞态丢弃与 `AbortSignal` 取消
- `ProProvider` / `configProElement` 全局配置：`valueTypeMap`、`locale`、`theme`、`settings`
- 中 / 英文案，字典可按路径部分覆盖
- `localStorage` / `sessionStorage` / `memory` / `none` 四种持久化适配器，存储不可用时静默降级

**工程化**

- ESM（`dist/index.js`）+ CJS（`dist/index.cjs`）+ 完整 `.d.ts` + 单一 `dist/style.css`
- `vue` / `element-plus` / `@element-plus/icons-vue` 为 peerDependencies，不参与打包
- VitePress 文档站（可运行 demo + API 表格）
- CI：类型检查、Lint、单测、构建、发布校验、tarball 消费端冒烟测试
