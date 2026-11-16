# ProDescriptions 描述列表

`ProDescriptions` 把一组"标签 + 内容"排成网格。它复用 `ProTable` 的 `columns` 定义与数据请求契约，所以同一份列配置既能喂表格也能喂描述列表；区别在于它只负责展示，不渲染分页、不渲染搜索区（`search={false}` 在这里是保持 API 一致的占位）。

单条记录渲染成一个块，传入数组则为每条记录渲染一个块——行内编辑时，操作链接会跟着记录走。

### 基础用法

<Demo src="descriptions/basic" title="columns / dataSource / span" desc="dataIndex 支持数组路径，valueType 决定内容渲染方式，span 让某一项跨多列。bordered 画单元格网格，hideInDescriptions 把列从视图中排除。" />

<<< ../demo/descriptions/basic.vue

### 数据请求

<Demo src="descriptions/request" title="request / params / actionRef" desc="request 支持单对象、数组与 { data, success, total } 三种返回；params 变化自动重新请求，actionRef 拿到 reload 句柄。列表 dataSource 每条记录独占一个块。" />

<<< ../demo/descriptions/request.vue

### 行内编辑

<Demo src="descriptions/editable" title="editable 行内编辑" desc="editable 打开后每条记录自带编辑链接，进入编辑态的内容单元格变成 ProField 编辑器。单条记录时操作链接在头部，多条记录时每块追加一行「操作」。" />

<<< ../demo/descriptions/editable.vue

## ProDescriptions

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 列定义，与 ProTable 共用 `ProColumns`；`hideInDescriptions` / `hideInRender` 为 `true` 时该项不渲染 | `ProColumns[]` | `[]` |
| data-source | 记录对象或记录数组，数组会为每条记录渲染一个块 | `Record \| Record[]` | - |
| request | 异步数据源，返回单对象、数组或 `{ data, success, total }` | `(params, sort, filter) => Promise` | - |
| params | 追加进 `request` 的参数，引用变化会重新请求 | `object` | - |
| loading | 正文换成骨架屏 | `boolean` | `false` |
| title | 块标题，也可用 `title` 插槽 | `string \| VNode \| () => VNodeChild` | - |
| extra | 头部右对齐内容，也可用 `extra` 插槽 | `string \| VNode \| () => VNodeChild` | - |
| tooltip | 标题后的问号提示，对象形式 `{ title, overlayStyle }` | `string \| object` | - |
| column | 每行项目数，所有 `span` 都以它为基准计数 | `number` | `3` |
| bordered | 画出单元格边框网格 | `boolean` | `false` |
| layout | `horizontal` 标签在内容左侧，`vertical` 标签在内容上方 | `'horizontal' \| 'vertical'` | `'horizontal'` |
| colon | 标签尾部冒号；`bordered` 或 `vertical` 时不绘制 | `boolean` | `true` |
| size | 单元格内边距 | `'large' \| 'default' \| 'small'` | `'default'` |
| label-style / content-style | 分别写入每个标签单元格 / 内容单元格的行内样式 | `CSSProperties` | - |
| hide-none | 值为 `null` / `undefined` 的项整条跳过，而不是渲染空格 | `boolean` | `false` |
| empty-text | 空值占位文案；`false` 渲染空白单元格。列上的 `emptyText` / `columnEmptyText` 优先级更高 | `string \| false` | 语言包 `global.noData` |
| row-key | 记录标识字段或函数，默认取 `id`，再退化为行号；行内编辑与 `actionRef` 都以它为键 | `string \| (record, index) => string \| number` | - |
| editable | 行内编辑配置，见下 | `ProDescriptionsEditableConfig` | - |
| on-row | 返回合并到该记录每行 `<tr>` 的属性 | `(record, index) => object` | - |
| action-ref | setup 阶段收到命令式句柄 `{ reload, startEditable, saveEditable, cancelEditable, setEditableValue, setRowData, setPageInfo, ... }` | `(action) => void` | - |
| search | 与 ProTable 保持 API 一致的占位，本组件从不渲染搜索区 | `false` | - |

**事件**：`change`、`update:dataSource`、`update:editableKeys`、`reload`
**插槽**：`header`（整块替换头部）、`title`、`extra`、`toolbar`、`default`（正文下方）、`content_<key>`、`label_<key>`

`content_` / `label_` 后缀由 `key ?? dataIndex` 经路径打点转换而来（`['owner','name']` → `owner_name`），无键时退回列下标。`content_<key>` 作用域为 `{ value, record, index, column }`，`label_<key>` 为 `{ col, record, index }`；编辑态下 `content_` 插槽让位于编辑器。

## columns 中与本组件相关的字段

| 字段 | 说明 |
| --- | --- |
| title / label | 标签文字，字符串以外的值按 VNode 渲染 |
| dataIndex | 支持 `'a.b'` 与 `['a', 'b']` 路径取值 |
| valueType / valueEnum / fieldProps / request | 交给 ProField 渲染内容，`request` 可选项远程加载 |
| span / colSpan | 该项占据的列数，超出 `column` 会被截断 |
| render / renderText | `renderText` 先执行且决定展示值，`render` 只负责内容节点 |
| tooltip / copyable / ellipsis / emptyText | 与表格中语义一致 |
| editable `false` / readonly `true` | 编辑态下该项仍为只读文本 |
| hideInDescriptions / hideInRender | 从描述列表中排除该列 |
| search | 仅影响表格的搜索区，这里不起作用 |

## editable

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| editableKeys | 受控的编辑中记录集合 | `Array<string \| number>` |
| default-editable-keys | 初始进入编辑态的记录 | `Array<string \| number>` |
| on-save | 保存回调，参数为 `key`、合并后的行与未改动的原始行 | `(key, row, originRow) => unknown` |
| on-cancel | 放弃编辑、草稿被丢弃后调用 | `(key, row) => unknown` |
| on-delete | 删除回调；返回后记录被移除。不传则不渲染删除链接 | `(key, row) => unknown` |
| editable-keys-sync | 非受控用法下同步内部编辑集合 | `(keys) => void` |
| action-render | 重排或替换内置操作链接，`dom` 为 `{ edit, save, cancel, delete }` | `(row, config, dom, index) => VNodeChild` |
| form-props | 合并进内容单元格的编辑容器属性 | `object` |
| form-item-props | 校验规则等，由调用方逐项施加到编辑器上 | `object` |
| text | 四个操作链接的文案，默认 编辑 / 保存 / 取消 / 删除 | `{ editText, saveText, cancelText, deleteText }` |

行内编辑的草稿写在与 `dataSource` 分离的副本里：`onSave` 之前外部数据不变，保存成功由调用方回写 `dataSource`（或直接使用 `v-model:dataSource`）。`valueType: 'option'` 的列永远不会变成编辑器。

## 相关

- [ProField 原子字段](./field)
- [ProCard 卡片](./card)
- [PageContainer 页面容器](./page-container)
