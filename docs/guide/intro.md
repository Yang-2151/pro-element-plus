# 介绍

**ProElement** 是一个基于 Element Plus 二次封装的 **页面级组件库**，目标是把 [Ant Design ProComponents](https://pro-components.antdigital.dev/) 的开发体验带到 Vue 3 + Element Plus 技术栈。

## 它解决什么问题

中后台页面的重复劳动来自同一个事实：**同一个字段要在三个地方各写一遍**。

```
列表页 = 表格列定义 + 顶部查询表单 + （点开后的）详情/编辑表单
```

ProComponents 的答案是 `valueType`：先声明字段的**类型**，表格单元格、查询控件、表单项都由它生成。ProElement 沿用这个思路，并把底层控件全部换成 Element Plus：

```ts
const columns = [
  { title: '名称', dataIndex: 'name', valueType: 'text' },
  { title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: STATUS },
  { title: '创建时间', dataIndex: 'gmtCreate', valueType: 'dateTimeRange' },
]
```

上面这三行同时得到：

- 表格里 `status` 渲染成带状态点的标签、时间按 `YYYY-MM-DD HH:mm:ss` 格式化；
- 查询区里 `status` 变成 `ElSelect`、`gmtCreate` 变成 `ElDatePicker` 的 `datetime` 区间；
- 表单里同样的字段复用同一个控件与同一套 `fieldProps`。

## 与 ProComponents 的关系

| 维度 | ProComponents | ProElement |
| --- | --- | --- |
| 底层 UI 库 | Ant Design | Element Plus |
| 框架 | React | Vue 3（Composition API + TS） |
| 字段类型系统 | `valueType` | `valueType`（键名保持一致） |
| 数据契约 | `request(params, sort, filter)` | 完全一致 |
| 列状态 | `columnsState` + `persistenceType` | 一致 |
| 全局配置 | `<ProConfigProvider>` | `<ProProvider>` |
| 写法 | JSX / 组件 | Schema（`columns` / `columns` 数组）+ 模板插槽 |

我们刻意保持了 API 名称的一致性：**绝大多数 prop 名、类型键名、返回结构可以直接从 React 版迁移**，差异集中在「JSX 渲染函数 → Vue 插槽 / h() 渲染函数」。详见[从 ProComponents 迁移](./from-procomponents)。

## 包含什么

- **布局**：`ProLayout`、`PageContainer`、`ProCard`、`StatisticCard`、`CheckCard`
- **表格**：`ProTable`、`EditableProTable`、`ProList`
- **表单**：`ProForm`、`QueryFilter`、`LightFilter`、`ModalForm`、`DrawerForm`、`StepsForm`、`ProFormList`、`ProFormDependency`
- **数据展示**：`ProDescriptions`、`ProField`、`ProSkeleton`
- **基础设施**：`valueType` 注册表、`request` 数据契约、`ProProvider` 全局配置、国际化、持久化适配器

## 谁应该用

已经在使用 Element Plus、并且页面以「列表 + 查询 + 表单」为主的中后台项目。如果你要做的是高度定制的营销页或移动端，这个库不会带来收益——它的价值在于**把 CRUD 页面的样板代码压到接近零**。

## 下一步

- [快速上手](./getting-started) —— 安装、引入、第一个 ProTable
- [数据请求契约](./request) —— `request` 的入参与返回
- [valueType 一览](./value-type) —— 所有内置字段类型
