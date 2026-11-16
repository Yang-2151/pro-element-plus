# 数据请求契约

`request` 是 ProElement 里唯一的数据入口。`ProTable`、`ProList`、`ProDescriptions`、`QueryFilter` 的选项加载都走同一个签名，因此**一次学会，处处可用**。

## 签名

```ts
type ProRequest<T> = (
  params: Record<string, any>,   // 分页 + 查询表单 + 外部 params 合并后的查询条件
  sort: ProRequestSorter,        // { [dataIndex]: 'asc' | 'desc' }
  filter: Record<string, any>,   // { [dataIndex]: (string|number)[] } 表头筛选
  signal?: AbortSignal,          // 被后续请求取消时中止
) => Promise<ProRequestResult<T> | T[] | undefined> | ProRequestResult<T> | T[] | undefined

interface ProRequestResult<T> {
  data: T[]
  success?: boolean
  total?: number
}
```

这与 ProComponents 完全一致：**位置参数**，不是单个对象。

## 三个入参分别从哪来

| 入参 | 来源 | 典型用途 |
| --- | --- | --- |
| `params.current` / `params.pageSize` | 内置分页 | 后端分页 |
| `params`（其余键） | 查询表单 + 组件 `params` prop | 查询条件 |
| `sort` | 列 `sorter: true` 触发的排序 | `ORDER BY` |
| `filter` | 列 `filters` 触发的表头筛选 | `WHERE IN` |

`params` prop 变化时会自动重新请求，并与查询表单的值**浅合并**（外部 `params` 优先级更低，查询表单会覆盖同名键）。

## 返回值容错

下面三种写法都能被接受，不必强行包装：

```ts
// 1) 标准
async () => ({ data: rows, success: true, total: 128 })

// 2) 直接返回数组 —— total 取数组长度，分页退化为「无更多」
async () => rows

// 3) 返回 undefined / 抛错 —— 视为失败，保留上一次数据并置 error
async () => { throw new Error('boom') }
```

`success: false` 时**不会**清空已有数据，方便你在后端异常时继续展示旧列表；同时 `onRequestError` 会被调用。

## 竞态与取消

`useProRequest` 内部为每次请求分配递增序号，并持有 `AbortController`：

- 用户连续输入触发多次请求时，只有**最后一次**的结果会落到表格上，先返回的过期响应被丢弃；
- 组件卸载时自动 `abort()`，`signal` 会传递给你的 `fetch` / `axios`。

::: warning
`axios` 默认不识别 `AbortSignal`（1.x 用 `cancelToken`）。要用取消能力，请传 `signal`：

```ts
fetch('/api/list?new', { signal })
axios.get('/api/list', { signal })   // axios >= 0.22
```
:::

## 手动驱动

通过 `actionRef` 可以命令式地刷新：

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ProTable, type ProTableActionType } from '@yang-labs/pro-element-plus'

const actionRef = ref<ProTableActionType>()
onMounted(() => actionRef.value?.reload({ page: 1 }))
</script>

<template>
  <ProTable ref="actionRef" :columns="columns" :request="request" />
</template>
```

可用方法：`reload(partial?)`、`reloadAndRest()`、`reset()`、`clearSelected()`、`setPageInfo(info)`、`startEditable(key)`、`cancelEditable(key)`。

## 静态数据

不传 `request`、只传 `dataSource` 时组件进入纯受控模式，不发起任何请求，分页与排序在本地完成——适合小数据量或已经在父组件取好数的场景。

## 缓存

同一份 `request` 函数 + 同一份 `params` 可以被多个字段共享（例如表格列和表单下拉都要拉一次「部门列表」）。在应用根部提供缓存容器即可合并：

```vue
<script setup lang="ts">
import { provideRequestCache } from '@yang-labs/pro-element-plus'
provideRequestCache()
</script>
```

选项类请求（`ProField` / 表单字段的 `request`）在此基础上再按 `fn + params` 键缓存结果，避免展开下拉框时反复打接口。
