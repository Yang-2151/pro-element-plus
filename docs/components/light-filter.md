# LightFilter 轻量筛选

`LightFilter` 把查询区压成一行可点击的触发器：每个条件是一个 `ElPopover`，标题左边是字段名、右边是当前值的只读渲染（空值显示 locale 的「请选择」），点开才出现控件。它适合条件不多、横向空间紧张的列表，也是 `ProTable` 的 `search: { filterType: 'light' }` 背后那个组件。

核心约定是**草稿**：浮层里的输入只改草稿，点「确定」才写回条件并派发事件，点「重置」直接把该条件删掉，点浮层外部关掉则什么都不改。

### 基础用法

<Demo src="light-filter/basic" title="浮层条件条" desc="只有能筛的列会进条子：textarea、option、index 这类没有筛选数据的 valueType 与 search: false 的列都被丢掉。initial-values 是「改动」基线，与基线不同的条件会在触发器上亮出小圆点。change、submit、reset 给出序列化后的载荷，v-model 拿到的是原值。" />

<<< ../demo/light-filter/basic.vue

### 浮层位置与文案

<Demo src="light-filter/popover" title="placement / popover-width / confirm-text / clear-text" desc="placement 原样透传给 ElPopover，popover-width 是浮层像素宽度，confirm-text、clear-text 覆盖浮层底部的两个按钮，loading 会让所有浮层的确定按钮同时进入载入态。date-formatter 决定日期条件离开筛选条时的格式。" />

<<< ../demo/light-filter/popover.vue

### 追加节点与整体动作

<Demo src="light-filter/label-render" title="label-render 与 default 插槽" desc="label-render 在触发器的值后面追加节点（入参是列 schema 与当前值），常用来标注多选数量。default 插槽渲染在筛选条尾部，作用域里的 submit、reset 直接触发同名事件，clearAll 由组件实例暴露。" />

<<< ../demo/light-filter/label-render.vue

## LightFilter

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 条件 schema。丢掉 `search: false`、`hideInSearch`、没有取值路径的列、`option` / `index` / `formList` 等非筛选 `valueType`，轻量模式还额外丢掉 `textarea`；余下的按 `order` 倒序 | `ProColumns` | - |
| model-value / v-model | 已提交的条件（**未序列化**的原值；不传时组件自己维护一份） | `Record<string, any>` | - |
| initial-values | 「改动」判定基线：与它不同的条件才亮小圆点。它不会被写进当前值，浮层里的重置也不回到它，而是直接删除该条件 | `Record<string, any>` | - |
| loading | 载入态，挂在每个浮层的确定按钮上 | `boolean` | `false` |
| placement | 浮层方位，原样透传给 `ElPopover`（`top` / `bottom` / `left` / `right`，可带 `-start` 后缀；`'auto'` 只是类型里留着，`ElPopover` 并不认） | `string` | `'bottom-start'` |
| clear-text | 浮层里重置按钮的文案 | `string` | locale `global.reset`（重置） |
| confirm-text | 浮层里确定按钮的文案 | `string` | locale `global.confirm`（确定） |
| date-formatter | 日期型条件的出口格式 | `'string' \| 'number' \| 'date' \| 'datetime' \| 'time' \| (value, type) => any` | `'string'` |
| popover-width | 浮层宽度（像素） | `number` | `260` |
| label-render | 在触发器的值之后追加节点 | `(column, value) => VNodeChild` | - |

**事件**：`submit(payload)`、`change(payload)`、`reset(payload)`、`update:modelValue(values)`
**插槽**：`default`（作用域 `{ values, submit, reset }`，追加在筛选条末尾）

组件实例 expose `{ clearAll, formattedPayload, values }`：`clearAll` 一次清空所有条件并派发 `reset` + `change`，`formattedPayload()` 取当前序列化结果，`values` 是那份响应式原值。

每个触发器是一个 `<button class="pro-light-filter__item">`，上面带 `data-path`（字段路径，点换成下划线），有值时加 `is-active`、与基线不同时加 `is-changed` 并渲染 `.pro-light-filter__dot`；浮层容器类名是 `pro-light-filter__popper`，这些都可以直接拿来写样式。

## 一次「确定」的循环

1. 点开浮层时，草稿被赋成该条件的当前值——所以中途关掉再打开，输入不会残留。
2. 浮层内的控件是一个 `mode: 'edit'` 的 `ProField`，`valueType`、`valueEnum`、`fieldProps`（函数形式按当前条件求值）、`request` / `params`、`renderFormItem` 全部照用，和查询表单里的同一个字段没有区别。
3. 点「确定」：草稿为空就把该路径整个删掉，否则写入；然后依次发 `update:modelValue`（原值快照）、`change`、`submit`（后两个是序列化后的载荷）。
4. 点「重置」：删掉该条件并关掉浮层，发 `update:modelValue`、`reset`、`change`。
5. 点浮层外部：只是关掉，不派发任何事件。

载荷的序列化与 `QueryFilter` 同源（spec 的 `transform` → 日期格式化），差别在于这里会**先**套用列上的 `search.transform`：返回值直接写回该字段本身。触发器上那段只读文本走的是同一个转换函数，只是不传 `search.transform`，显示的就是原值格式化后的样子。

## 与 ProTable 的 filterType: 'light'

`ProTable` 有两种写法走到这里：`:search="{ filterType: 'light' }"`，或顶层的 `filter-type="light"`（`:light-filter="true"` 是同义写法）。表格会把自己推导出的查询列（已剔除 `filterable: false` 的 `valueType`）和 `search.initialValues`、当前的 `loading`、`dateFormatter` 交给 `LightFilter`，并把 `submit` / `reset` 接到表格的请求流程上，配置项里只有 `popoverWidth` 会被透传——`span`、`collapseRender`、`labelWidth` 那套是给 `QueryFilter` 的，轻量模式下不生效。

叠加使用时注意一点：`LightFilter` 的 `submit` 载荷已经套过 `search.transform`，而 `ProTable` 在把提交值并进 `request` 参数前还会再套一次（`update:modelValue` 给出的未转换原值不受影响）。因此 `transform` 最好写成可重复执行的纯函数，或者把转换只放在 `ProTable` 侧。表格里的轻量筛选效果见 [ProTable 表格](./table) 的「轻量筛选」示例。

## 相关

- [QueryFilter 查询表单](./query-filter)
- [ProForm 表单](./form)
- [ProField 原子字段](./field) —— 浮层里的编辑器与只读文本
- [ProTable 表格](./table)
- [valueType 一览](../guide/value-type)
