# ProSkeleton 骨架屏

`ProSkeleton` 描述的是**一块界面**，而不是一段文字：表格的骨架是筛选行 + 工具条 + 网格，描述列表的骨架是成对的标签/值。底层闪光的色块仍由 `ElSkeleton` 提供，形状由这里的网格模板决定——这正是 ProComponents 的 `ProSkeleton` 一眼可辨的原因。

### 表格骨架

<Demo src="skeleton/basic" title="TABLE" desc="默认类型，模拟 ProTable 请求中的样子。rows 控制表体行数，columns 同时决定筛选区与列数。" />

<<< ../demo/skeleton/basic.vue

### 其他形态

<Demo src="skeleton/types" title="LIST / DESCRIBED / CARD_LIST / DEFAULT" desc="按表面挑选形态，列数在 DESCRIBED 下最多 3，DEFAULT 至少 2 段。" />

<<< ../demo/skeleton/types.vue

### 载入完成后的替换

<Demo src="skeleton/loading" title="loading 与 PageLoading" desc="loading=false 时渲染 default 插槽；PageLoading 适合路由 chunk 这类不知道内容高度的场景，height 用来占位防跳动。" />

<<< ../demo/skeleton/loading.vue

## ProSkeleton

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 表面形态 | `'TABLE' \| 'LIST' \| 'DESCRIBED' \| 'CARD_LIST' \| 'DEFAULT'` | `'TABLE'` |
| loading | `false` 时渲染 `default` 插槽（没有插槽就什么都不渲染） | `boolean` | `true` |
| active | 是否闪光，透传给 `ElSkeleton` 的 `animated` | `boolean` | `true` |
| rows | 表体行数 / 列表条数 / 卡片数 / 段落数 | `number` | `4` |
| columns | 表格列数与网格列数，`TABLE` 的筛选区会被夹到 2–4 | `number` | `4` |
| size | 只改间距 token，与 ProTable 的 `size` 同一套词汇 | `'large' \| 'default' \| 'small'` | `'default'` |

**插槽**：`default`（仅 `loading` 为 `false` 时渲染）

各 `type` 下 `rows` / `columns` 的实际含义：

| type | 结构 | rows | columns |
| --- | --- | --- | --- |
| `TABLE` | 筛选行 + 工具条 + 表头 + 表体 | 表体行数（网格单元为 `columns × (rows + 1)`） | 网格列数，同时决定筛选区个数（夹到 2–4） |
| `LIST` | 头像 + 标题 + 摘要 + 操作位 | 条目数，最少 1 | 不使用 |
| `DESCRIBED` | 标签/值成对 | 行数，最少 1 | 每行对数，上限 3 |
| `CARD_LIST` | 封面 + 标题 + 两行文字 | 卡片数，最少 1 | 每行卡片数 |
| `DEFAULT` | 标题 + 若干段落 | 段落数，最少 2 | 不使用 |

## PageLoading

全页转圈，对应 ProComponents 的 `PageLoading`，适合懒加载路由或首个慢请求。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| loading | `false` 时渲染 `default` 插槽 | `boolean` | `true` |
| tip | 文案，也可用 `tip` 插槽 | `string` | - |
| height | 占位高度，避免内容落地时页面跳动；数字按 px 处理 | `number \| string` | `'auto'` |

**插槽**：`default`、`tip`

## 与组件的关系

`PageContainer` 的 `loading` 内部就是 `<ProSkeleton type="DEFAULT" :rows="3" />`；`ProLayout` 在 `menu.request` 期间给根节点加 `pro-layout--menu-loading` class，本身不渲染骨架。要整页级别的占位，用 `PageLoading` 包在路由出口外面即可。

## 相关

- [PageContainer 页面容器](./page-container)
- [ProLayout 布局](./layout)
- [ProTable 表格](./table)
- [数据请求契约](../guide/request)
