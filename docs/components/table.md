# ProTable 表格

`ProTable` 把「查询表单 + 工具条 + 表格 + 分页」这四块中后台固定结构合成一个组件：列定义（`columns`）同时驱动表格渲染、搜索表单生成与列设置面板，数据请求走统一的 `request` 契约。绝大多数列表页只需要一份 `columns` 和一个 `request`。

不传 `request` 时表格进入本地模式：`dataSource` 直接作为行数据，分页、排序、列筛选都在内存里完成。

### 基础用法

<Demo src="table/basic" title="request / 分页 / 排序 / 列筛选" desc="request 的三个参数依次是分页与搜索值、列排序、列筛选。sorter 为本地比较函数，filters 配合 valueEnum 自动出筛选项，操作列用 valueType: option。" />

<<< ../demo/table/basic.vue

### 查询表单

<Demo src="table/search" title="搜索表单由 columns 生成" desc="search: false 的列不进表单，order 决定表单里的先后，initialValue 是初始值与重置基线。search.transform 把表单值换成后端字段，提交结果由 @submit 暴露。" />

<<< ../demo/table/search.vue

### 轻量筛选

<Demo src="table/light-filter" title="filterType: light" desc="把查询区换成 LightFilter：每个条件是一个可点击的浮层，适合条件少、空间紧的列表。popoverWidth 控制浮层宽度。" />

<<< ../demo/table/light-filter.vue

### 工具条

<Demo src="table/toolbar" title="headerTitle / toolBarRender / options" desc="工具条左侧是标题，右侧依次是快速搜索、刷新、密度、列设置、全屏与 toolBarRender 的自定义节点。optionsRender 直接接管整排按钮，toolbar.header 在标题上方插一条自定义内容。" />

<<< ../demo/table/toolbar.vue

### 行选择

<Demo src="table/row-selection" title="rowSelection 与批量操作栏" desc="受控用 selectedRowKeys + onChange，跨页保留用 preserveSelectedRowKeys，单选把 type 设为 radio。选中后自动出现提示条，tableAlertRender / tableAlertOptionRender 定制左侧文案与右侧动作。" />

<<< ../demo/table/row-selection.vue

### 列设置与持久化

<Demo src="table/column-state" title="columnsState" desc="列设置面板编辑的是 { show, fixed, order, disable }。给了 persistenceKey 才会写存储；受控写法直接绑定 columnsState，面板的重置回到 defaultValue。" />

<<< ../demo/table/column-state.vue

### 展开行与树形

<Demo src="table/expand" title="expandable / childrenColumnName" desc="childrenColumnName 让数据自带子集，成为树表；expandable + expand 插槽是展开行，expandedRowKeys 受控、rowExpandable 排除单行、expandRowByClick 整行可点。" />

<<< ../demo/table/expand.vue

## ProTable

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 列定义，同时驱动表格、搜索表单与列设置面板 | `ProColumns[]` | `[]` |
| request | 数据源，签名 `(params, sort, filter, signal)`，返回 `{ data, success, total }` 或裸数组 | `ProTableRequest` | - |
| data-source | 本地模式行数据；不传 `request` 时分页/排序/筛选都在内存做 | `T[]` | - |
| params | 追加进 `request` 的参数，引用变化自动重新请求 | `object` | - |
| row-key | 行标识字段或函数，默认取 `id`，再退化为行号 | `string \| (record, index) => string \| number` | - |
| pagination | 分页配置，`false` 完全关闭 | `false \| ProTablePaginationConfig` | `{}` |
| search | 查询区配置，`false` 关闭 | `false \| ProTableSearchConfig` | `{}` |
| filter-type | 查询区形态；`light` 等价 `search.filterType` | `'query' \| 'light'` | `'query'` |
| light-filter | `filterType: 'light'` 的简写 | `boolean` | `false` |
| form-ref | 查询表单实例（`getFieldsValue` / `setFieldsValue` / `resetFields` / `validate` / `submit` …），可传 `ref` 或回调 | `Ref \| (form) => void` | - |
| action-ref | 命令式句柄，见下方 `actionRef` | `Ref \| (action) => void` | - |
| header-title | 工具条标题 | `string \| VNode` | - |
| tool-bar-render | 追加到右侧按钮区末尾的节点 `(action, rows) => VNodeChild[]` | `function` | - |
| toolbar | 工具条扩展 `{ header, style, cardMultiple, multipleLine }` | `object \| false` | - |
| options | 右侧内置按钮开关，`false` 整排隐藏 | `false \| ProTableOptionConfig` | `{}` |
| options-render | 接管整排按钮 `(dom, action, defaultDoms) => VNodeChild` | `function` | - |
| row-selection | 行选择配置，见下；不传则没有选择列 | `false \| ProTableRowSelectionConfig` | - |
| table-alert-render / table-alert-option-render | 提示条左侧重写与右侧重写 | `(info) => VNodeChild` | - |
| table-layout | 传给 `ElTable` 的布局；有 `scroll.x` 时默认 `fixed` | `'fixed' \| 'auto'` | - |
| size | 密度，`middle` 等同 `default`；工具条的密度菜单会覆盖它 | `'large' \| 'middle' \| 'small' \| 'default'` | `'default'` |
| bordered | 表格与卡片边框 | `boolean` | `false` |
| loading | 受控载入态；不传时由 `request` 自动维护 | `boolean` | - |
| sticky | 表头与分页条吸顶，对象提供 `{ offsetHeader, offsetScroll }` | `boolean \| object` | - |
| scroll | `{ x }` 走外层横向滚动，`{ y }` 变成 `ElTable` 的 `maxHeight` | `object` | - |
| expandable | 展开行配置，见下 | `object` | - |
| expanded-row-render | `expandable.expandedRowRender` 的顶层别名 | `(record, index) => VNodeChild` | - |
| default-expand-all-rows | 树表默认展开全部 | `boolean` | `false` |
| children-column-name | 子集字段名，设置后数据成为树 | `string` | - |
| row-class-name / row-style | 行类名或行内样式，可传函数 | `string \| object \| function` | - |
| on-row | 返回该行的原生属性，`class` / `style` 会并入上面两项 | `(record, index) => object` | - |
| columns-state | 列设置状态，支持 `v-model:columns-state` | `ProTableColumnsStateConfig` | - |
| editable | 行内编辑引擎，`EditableProTable` 就是它的封装 | `ProTableEditableConfig` | - |
| date-formatter | 日期型查询值的出口格式，`false` 原样传出 | `'string' \| 'number' \| false \| function` | `'string'` |
| table-render | 包裹表格与分页的整体节点 `(action, dom, rows) => VNodeChild` | `function` | - |
| card-bordered | 查询区/表格卡片的边框，`{ header, body }` 分开控制 | `boolean \| object` | `false` |
| ghost | 透明卡片，嵌入其他面板时使用 | `boolean` | `false` |
| empty-text | 空数据文案，`empty` 插槽优先 | `string` | 语言包 |
| table-props | 其余需要透传给 `ElTable` 的属性 | `object` | - |
| class-name / style | 根节点类名与样式 | `string \| object \| array` / `CSSProperties` | - |

**事件**：`selection-change`、`page-change`、`sort-change`、`filter-change`、`row-click`、`editable-change`、`values-change`、`update:dataSource`、`update:columnsState`
**回调 props**：`onChange(pagination, filter, sorter, extra)`、`onSubmit`、`onReset`、`onLoadingChange`、`onRequestError`——这几个在 ProComponents 里是事件，本库声明成 props，模板里写 `@change`、`@submit` 同样生效
**插槽**：`headerTitle`（作用域 `{ action, rows }`）、`toolbar`（作用域 `{ action, rows }`）、`expand`（作用域 `{ row, index, action }`）、`empty`、`append`、`<列 key>`（列内容，作用域 `{ dom, entity, index, action, schema }`）

列内容插槽的名字取列的 `key ?? dataIndex`（路径点换成下划线），优先级高于 `column.render`。

## request 契约

```ts
(params, sort, filter, signal) => { data, success, total }
```

- `params`：`{ current, pageSize, total }` 与全部查询值（含 `search.transform` 的结果、`params`、快速搜索的 key）。
- `sort`：`{ [列 key]: 'asc' | 'desc' }`。表头排序始终走 `sortable: 'custom'`，因此有 `request` 时排序由后端完成，本地模式则用列上的 `sorter` 比较函数排当前数据。
- `filter`：`{ [列 key]: 选中值[] }`，列上 `filters` 或 `valueEnum` 提供候选项。
- `signal`：新一轮请求发起时，上一轮会被 `AbortController` 取消，透传给 `fetch` 即可。

## columns 字段

| 字段 | 说明 |
| --- | --- |
| title / label | 表头文字；`label` 是查询表单里更短的标题，缺省用 `title` |
| dataIndex | 取值路径，支持 `'a.b'` 与 `['a', 'b']` |
| key | 列身份，用于插槽名、`columnsState` 与 `sort`/`filter` 的键 |
| valueType / valueEnum / fieldProps | 渲染与编辑器类型，见 [valueType 一览](../guide/value-type) |
| width / min-width / align / fixed | 列宽、对齐与左右锁定 |
| sorter | 有比较函数/`true` 即出现排序按钮。本地模式用它排序，`request` 模式把顺序作为 `sort` 参数交给后端 |
| filters / on-filter / is-filter | 筛选候选（`true` 时从 `valueEnum` 生成）、本地谓词、是否参与筛选 |
| search | `false` 不进查询表单；对象可写 `{ transform, defaultValue }`。表单形态由表格级 `filter-type` 决定 |
| hide-in-table / hide-in-search / hide-in-form / hide-in-descriptions / hide-in-render | 各视图的排除开关，函数形式可按行判断 |
| order / disable | 查询表单排序权重 / 列设置面板里禁止修改 |
| render / render-text / render-form-item | 展示重写、值预处理、编辑器重写 |
| editable / readonly | 行内编辑时该列是否可编辑 |
| copyable / ellipsis / tooltip | 复制按钮、省略号与提示 |
| empty-text / column-empty-text | 该列空值文案，覆盖表格级 `emptyText` |
| initial-value / default-on | 查询表单初值与筛选默认选中 |
| children | 列组表头，子列在其下渲染 |
| span / item-col / col-config | 查询表单里该项的栅格宽度与响应式断点配置 |

## search

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| filterType | `'query'` 用 QueryFilter，`'light'` 用 LightFilter | `'query'` |
| labelWidth | 表单标签宽度，`'auto'` 自适应 | - |
| span | 每项栅格宽度，对象为响应式断点 | `8` |
| defaultCollapsed / collapsed | 折叠态与非受控初始值 | `true` / - |
| collapseRender / showHiddenCount | 折叠按钮重写 / 是否显示隐藏条数 | - |
| searchText / resetText | 按钮文案 | 语言包 |
| collapsable / inline | 是否允许折叠 / 行内布局 | `true` / `false` |
| initialValues | 表单基线，重置时回到这里 | `{}` |
| columns | 覆盖参与生成表单的列 | 由 `columns` 推导 |
| popoverWidth | 轻量筛选浮层宽度 | `260` |
| ignoreRules | 提交时跳过校验 | `false` |
| onCollapsedChange | 折叠状态回调 | - |

## pagination

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| current / page-size / total | 受控分页；`total` 在 `request` 模式下由返回值提供 | - |
| default-current / default-page-size | 非受控初值 | `1` / `10` |
| page-size-options（`page-size-sizes` 同义） | 可选页大小 | `[10, 20, 50, 100]` |
| show-size-changer | 是否显示页大小选择，`false` 时从 `layout` 去掉 `sizes` | `true` |
| show-quick-jumper | 是否显示跳页，`false` 时从 `layout` 去掉 `jumper` | `true` |
| layout | 直接给出 `ElPagination` 的 layout，优先于上面两个开关 | - |
| show-total | 是否在左侧渲染「共 N 条」 | `true` |
| hide-on-single-page | 只有一页时不渲染分页条 | `false` |
| small / background | 紧凑尺寸与背景色 | `false` / `true` |
| position | 分页条位置 | `'bottom'` |

## rowSelection

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| type | `multiple`（复选，默认）/ `radio` / `single` | `'multiple'` |
| selected-row-keys | 受控选中集合 | - |
| default-selected-row-keys | 初始选中集合 | - |
| preserve-selected-row-keys | 翻页、刷新后保留不在当前页的选中 | `false` |
| get-checkbox-props | 逐行返回 `{ disabled, checked }` | - |
| column-width / hide-select-all | 选择列宽度 / 隐藏表头全选 | - |
| onChange / onSelect / onSelectAll | 选中回调 | - |

选中集合还会通过 `selection-change` 事件发出；两者只做其一即可，通常用 `rowSelection.onChange`。

## columnsState

| 字段 | 说明 |
| --- | --- |
| defaultValue | 重置按钮回到这里 |
| value | 受控状态，等价 `v-model:columns-state` |
| onChange | 面板每次改动后回调 |
| persistence-key | 存储键；不设置则完全不持久化 |
| persistence-type | 覆盖全局存储类型（`local` / `session` / `memory`） |
| databases | 追加到存储键后的命名段，便于多张表共用一个键空间 |

优先级：受控 `value` > 本次会话状态 > 存储 > `defaultValue` > 由列生成的默认值。

## expandable

| 字段 | 说明 |
| --- | --- |
| expanded-row-keys / default-expanded-row-keys | 受控 / 初始展开集合 |
| expanded-row-render | 展开内容，`expand` 插槽优先于它 |
| expand-row-by-click | 整行点击即展开 |
| row-expandable | 返回 `false` 的行不渲染展开箭头 |
| onExpand | `(expanded, record, rows) => void` |

## actionRef

`actionRef` 可以是 `ref<ProTableActionType>()`，也可以是接收句柄的函数；组件卸载时会把 ref 清空。

| 方法 / 字段 | 说明 |
| --- | --- |
| `reload(pageInfo?, reset?)` | 重新请求；`reset: true` 先清空分页、筛选与选中 |
| `reloadAndRest()` | 回到第一页、清空选择后重新请求 |
| `reset()` | 清空查询表单并重新请求 |
| `setPageInfo(info)` / `getPageInfo()` / `pageInfo` | 分页读写与快照 |
| `clearSelected()` / `setSelectedRows(rows, keys)` / `getSelectedRows()` / `getSelectedRowKeys()` | 选择控制 |
| `getRows()` | 经过筛选/排序/分页后的当前行 |
| `setRowData(key, data)` | 直接写入某行的缓存 |
| `startEditable` / `endEditable` / `cancelEditable` / `saveEditable` / `deleteRow` / `setEditableValue` / `getEditableValue` | 仅在配置了 `editable`（或来自 `EditableProTable`）时存在 |

## 相关

- [EditableProTable 可编辑表格](./editable-table)
- [ProList 列表](./list)
- [QueryFilter 查询表单](./query-filter)
- [数据请求契约](../guide/request)
- [valueType 一览](../guide/value-type)
