# ProList 列表

`ProList` 是 `ProTable` 的另一种呈现：同一套 `columns` + `request` 契约，把行渲染成条目而不是表格单元格。请求、搜索、分页、选择这些引擎与表格完全共用，条目的样子则由几个 meta 字段拼出来——`avatar` 在左、`item-title` / `sub-title` / `description` 居中、`extra` 在右上、`actions` 在右。

不传 meta 字段时，第一条列就是标题，剩下的列自动排成一条详情行；`type="card"` 时每条被包进一张 ProCard，并按 24 栏网格排布。

### 基础用法

<Demo src="list/basic" title="type=list / item-layout / toolbar" desc="条目各部位都由 columns 里的列驱动，request 返回 { data, success, total }。toolbar 是头部条：title / subTitle / avatar / actions 一行，header 单独占一行。item-layout 的纵向类名见文末说明。" />

<<< ../demo/list/basic.vue

### 卡片列表

<Demo src="list/card" title="type=card / grid / grid-props / renderItem" desc="卡片模式固定走网格布局，grid-props.span 按 24 栏决定每行几条；item-card-props 透传给每条外层 ProCard；renderItem 拿到默认节点，可以整条替换成自定义内容。" />

<<< ../demo/list/card.vue

### 搜索、分页与选择

<Demo src="list/search" title="search / pagination / row-selection / loadMore" desc="搜索表单由 columns 生成，search: false 的列不进表单；分页与选择沿用表格配置。loadMore 只是分页下方的一个节点，加载更多要靠 params 自己驱动。" />

<<< ../demo/list/search.vue

## ProList

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 字段字典：条目从它取值，没被 meta 字段用掉的列排成详情行 | `ProColumns` | `[]` |
| request | 异步数据源，返回 `{ data, success, total }` 或直接返回数组 | `(params, sort, filter) => Promise` | - |
| data-source | 本地行；没有 `request` 时用它，并在前端切片分页 | `Record[]` | - |
| params | 追加进 `request` 的参数，值变化会自动重新请求 | `object` | - |
| row-key | 行标识字段或函数，选择与 `action-ref` 都以它为键；缺省取 `id`，再退化成行号 | `string \| (row, index) => string \| number` | - |
| pagination | 分页配置，`false` 关闭整块分页与总数文案 | `false \| ProTablePaginationConfig` | 开启 |
| search | 搜索表单配置，`false` 关闭；字段来自 `columns`，只要还有可搜索列就会默认渲染出来 | `false \| ProTableSearchConfig` | 开启 |
| light-filter | `search: { filterType: 'light' }` 的简写 | `boolean` | `false` |
| filter-type | `'query'` 渲染 QueryFilter，`'light'` 渲染 LightFilter | `'query' \| 'light'` | `'query'` |
| form-ref | 搜索表单实例的句柄 | `Ref \| (instance) => void` | - |
| action-ref | 命令式句柄，见下 | `Ref \| (action) => void` | - |
| tool-bar-render | 追加到头部右侧的节点，参数是 `(action, rows)` | `(action, rows) => VNodeChild[]` | - |
| toolbar | 头部条配置，见下；`false` 等同不配 | `ProListToolbarConfig \| false` | - |
| options | 只消费 `reload` 一项，控制头部的刷新按钮；`density` / `setting` / `fullScreen` 在本组件不渲染 | `false \| { reload?: boolean }` | 显示 |
| header-title | 头部标题，优先级低于 `headerTitle` 插槽、高于 `toolbar.title` | `string \| VNode` | - |
| date-formatter | 搜索表单里日期字段的序列化方式 | `'string' \| 'number' \| false \| (value, type) => any` | `'string'` |
| loading | 覆盖内置加载态，缺省时跟随 `request` | `boolean` | - |
| on-request-error | `request` 抛错时调用 | `(error) => void` | - |
| on-loading-change | 加载态变化时调用 | `(loading) => void` | - |
| on-submit / on-reset | 搜索提交 / 重置，参数是清洗后的表单值，也可写成 `@submit` / `@reset` | `(values) => void` | - |
| type | `list` 一条一行，`card` 每条装进 ProCard 并排成网格 | `'list' \| 'card'` | `'list'` |
| show-header | 关掉整条头部，即使有标题也不渲染 | `boolean` | `true` |
| item-title | 条目标题；不传时取第一条未被占用的列 | `ProListField` | - |
| sub-title | 跟在标题后的浅色补充 | `ProListField` | - |
| avatar | 条目左侧头像，字符串与 `text` 值会渲染成 `ElAvatar`（列表 36px、卡片 40px） | `ProListField` | - |
| description | 标题下方的说明行 | `ProListField` | - |
| content | 条目主体；不传时由未被占用的列自动排成详情行 | `ProListField` | - |
| actions | 右侧操作区，通常指向一个 `valueType: 'option'` 的列 | `ProListField` | - |
| extra | 条目右上角 | `ProListField` | - |
| item-layout | 在条目节点上标记横排还是竖排（详见下方说明） | `'horizontal' \| 'vertical'` | `'horizontal'` |
| grid | 条目按 24 栏网格排布；`type="card"` 时始终开启 | `boolean` | `false` |
| grid-props | 24 栏配置：`span` / `offset` 是默认值，`xs` ~ `xl` 按视口断点覆盖（写成数字或 `{ span, offset }`），换算成每条目的 `flex-basis` | `ProListGridConfig` | `{ span: 8 }` |
| item-card-props | 透传给每条外层 ProCard 的属性，如 `hoverable` / `bordered` / `size` | `object` | - |
| render-item | 整体替换条目节点，第三个参数是默认节点 | `(row, index, defaultNode) => VNodeChild` | - |
| row-selection | 选择配置，`false` 关闭 | `false \| ProTableRowSelectionConfig` | - |
| row-class-name | 追加到条目节点 `.pro-list__item` 上的类名 | `string \| (row, index) => string` | - |
| on-row-click | 条目点击回调，与 `@item-click` 同一次触发 | `(row, index) => void` | - |
| load-more | 渲染在分页下方的节点；组件自身不做无限加载 | `VNodeChild \| (rows, action) => VNodeChild` | - |
| bordered | 外层描边 | `boolean` | `false` |
| ghost | 透明背景，便于嵌进别的面板 | `boolean` | `false` |
| class-name | 根节点 `.pro-list` 的类名 | `string \| array \| object` | - |
| style | 写入正文容器 `.pro-list__body` 的行内样式，不是根节点 | `CSSProperties` | - |
| empty-text | 空数据文案，缺省用语言包 `global.noData` | `string` | - |

**事件**：`item-click`（`(row, index)`）、`selection-change`（`(selectedRowKeys, selectedRows)`）、`page-change`（`{ current, pageSize, total }`）

**插槽**：`headerTitle`（作用域 `{ action, rows }`）、`toolbar`（同上，排在刷新按钮左侧）、`item`（`{ row, index, defaultNode }`）、`title` / `subTitle` / `avatar` / `description` / `content` / `actions` / `extra`（均为 `{ row, index }`）、`empty`（无作用域）、`loadMore`（`{ rows, action }`）、动态插槽 `field:<列键>`（`{ dom, entity, index, schema }`）

插槽名按驼峰读取，写成 `#load-more` 不会命中。`avatar` / `actions` / `extra` / `title` 插槽不看列是否存在，单独就能用；`subTitle` 与 `description` 的外层容器要同名 prop 指到列才渲染，只给插槽不给 prop 会被跳过。`content` 插槽接管的是主体区块，而主体为空时（列全被 meta 字段占用、又没给 `content` prop）整块不渲染，此时插槽也随之落空。`render-item` 与 `item` 插槽同时使用时，插槽拿到的 `defaultNode` 是 `render-item` 的产物。动态插槽 `field:<列键>` 对任何走 `columns` 渲染的部位生效，列键取 `key ?? dataIndex`，静态写法 `#field:owner` 与动态写法 `#["field:owner"]` 等价。

## 字段取值：`ProListField`

`item-title` / `sub-title` / `avatar` / `description` / `content` / `actions` / `extra` 共用一个类型，三种写法：

| 写法 | 解析结果 |
| --- | --- |
| 字符串 | 在 `columns` 里按 `key` 或 `dataIndex` 找列；找不到就用这列名合成一个 `valueType: 'text'` 的列 |
| 对象 | 直接当作内联列 schema，不必出现在 `columns` 里 |
| 函数 | `(row, index, defaultDom) => VNodeChild`，`defaultDom` 是默认渲染的节点；字符串写法找不到列、或对象没有取值路径时为 `null` |

标题与详情行走的是同一套列解析：`item-title` 未指定时取第一条 `hideInTable !== true` 的列，其余没被 meta 字段占用的列（`valueType: 'option'` 除外）排进 `.pro-list__item-content`。

## toolbar

| 字段 | 说明 |
| --- | --- |
| title / subTitle | 头部标题与副标题；`title` 的优先级低于 `header-title` prop |
| avatar | 字符串按图片地址，对象按 `ElAvatar` 属性（`{ src, ... }`） |
| actions | 头部右侧节点数组，排在刷新按钮之前；也可以写成 `(rows, action) => VNodeChild[]` |
| header | 头部下方独立一行，如筛选 chip；节点或 `(rows, action) => VNodeChild` |

## columns 中与本组件相关的字段

| 字段 | 说明 |
| --- | --- |
| title / label | 标题文字；详情行里不显示标签，只渲染值 |
| dataIndex / key | 取值路径（支持 `'a.b'` 与 `['a', 'b']`）与列标识，meta 字段按名找列 |
| valueType / valueEnum / fieldProps / request | 交给 ProField 以 `type: 'list'` 渲染，`request` 可远程取枚举 |
| render / renderText | `renderText` 先执行并决定展示值，`render` 接管节点，参数是 `(dom, row, index, action, schema)` |
| search / hideInSearch | `false` 的列不进搜索表单；`'light'` 在轻过滤下渲染对应控件 |
| order | 搜索表单排序权重，越大越靠前 |
| hideInTable | 从标题候选与详情行里排除；函数形式一律按可见处理 |
| copyable / ellipsis / tooltip | 与表格中语义一致 |
| valueType: 'option' | 永不进详情行，通常配给 `actions` |
| width / fixed / sorter / filters | 表格专属，列表不消费 |

## pagination / row-selection / action-ref

`pagination` 在这里被读取的字段：`current` / `default-current` / `page-size` / `default-page-size` 决定初始分页态，`page-size-options`（别名 `page-size-sizes`，默认 `[10, 20, 50, 100]`）交给尺寸选择器，`layout`（默认 `'sizes, prev, pager, next'`）、`small`、`background`、`show-total`（默认出「共 N 条」）、`hide-on-single-page`、`position`（只写 `.is-center` / `.is-top` 类做对齐）。`total` 由数据决定：`request` 返回值里的 `total` 优先，本地 `data-source` 用数组长度。

`row-selection` 支持 `type`（`'multiple'` / `'checkbox'` 出复选框，`'radio'` / `'single'` 出单选并隐藏全选行）、`selected-row-keys` / `default-selected-row-keys`、`preserve-selected-row-keys`、`get-checkbox-props`、`hide-select-all` 与 `on-change` / `on-select` / `on-select-all`。`column-width` 是表格选列宽度，这里不生效。选中后条目加 `is-selected` 类，并在正文上方出「已选 N / 清空」提示条；全选框在提示条之外单独一行。

`action-ref` 拿到的是表格同款句柄：`pageInfo`、`reload(pageInfo?, resetFirst?)`、`reloadAndRest()`、`reset()`、`setPageInfo()`、`getPageInfo()`、`clearSelected()`、`setSelectedRows(rows, keys)`、`getSelectedRows()`、`getSelectedRowKeys()`、`getRows()`、`setRowData(key, data)`。行内编辑相关的 `startEditable` 等方法在 ProList 上不存在。组件实例也 `expose` 了 `action` 与其中大部分方法。传函数形式的 `action-ref` 时注意：它在每次渲染都会被调用一次，只在首次渲染里做外部写入的写法请改传 `ref`。

`load-more` 只负责渲染，不触发任何请求：想要「加载更多」就把它写成节点或函数，用 `params` 承载已加载条数（`params` 变化会重新走 `request`），或干脆关掉 `pagination` 自己切片。

## item-layout

`.pro-list__item` 的头像与正文横向并排，`item-layout="vertical"` 给条目节点写入 `.pro-list__item--vertical`，内置样式据此把 `.pro-list__item-main`（标题、subTitle、描述、内容）改成纵向堆叠，头像在上、正文在下。开关只改排布，不改结构，也不影响 `grid` 模式下条目之间的栅格位置。

## grid

网格容器是 `display: flex` 加 12px 间距，`grid-props` 按 24 栏给每条目算 `flex-basis`（并扣掉它应摊的间距，所以 `span: 8` 就是一行三条）。断点键 `xs / sm / md / lg / xl` 沿用 `ElCol` 的阈值（768 / 992 / 1200 / 1920），命中当前视口的那个优先于 `span`，值可以写成数字，也可以写成 `{ span, offset }`；`offset` 换成条目左侧的 `margin-left`。视口宽度由组件内部监听 `resize` 得到，SSR 首屏按 1024（`md`）渲染。

## 相关

- [ProTable 表格](./table) —— 同一套 request / search / pagination / rowSelection
- [ProCard 卡片](./card) —— `type="card"` 每条外层的那张卡
- [ProDescriptions 描述列表](./descriptions) —— 详情行的近亲，共用 `columns`
- [ProField 原子字段](./field) —— meta 字段的实际渲染者
- [数据请求契约](../guide/request)
- [valueType 一览](../guide/value-type)
