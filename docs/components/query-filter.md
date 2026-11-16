# QueryFilter 查询表单

`QueryFilter` 是列表页顶部那条查询区：把 24 栅格、查询 / 重置 按钮、展开收起开关合成一个组件。它自己不实现表单引擎——内部就是一个 `submitter: false` 的 `ProForm`，条件由 `columns`（和 `ProTable` 完全同一份 schema）生成，动作格固定在最后一行的右端。

它只关心「把格式化后的条件交出去」：`submit` / `reset` / `change` 三个事件给出的都是 `getFieldFormatValue()` 的结果，而不是控件里的原始值。`ProTable` 的查询区就是它，因此 `submit`、`reset`、`change`、`update:modelValue`、`toggleCollapsed` 这几个名字是固定契约。

### 响应式栅格

<Demo src="query-filter/basic" title="span / search-text / reset-text" desc="span 支持数字与断点对象，每行能放几项决定了折叠时留几项。search-text、reset-text 换掉查询与重置的文案，loading 挂在查询按钮上。submit、reset、change 拿到的都是序列化后的条件。" />

<<< ../demo/query-filter/basic.vue

### 折叠与动作格

<Demo src="query-filter/collapse" title="collapsed / collapsable / collapse-render" desc="default-collapsed 管首屏，collapsed（即 v-model:collapsed）是受控写法。条件数超过每行可放数量时才会出现折叠按钮，show-hidden-count 决定徽标数字。collapse-render 直接接管整个折叠节点，入参是折叠态与被藏掉的条件数。" />

<<< ../demo/query-filter/collapse.vue

### 行内布局与校验

<Demo src="query-filter/inline" title="inline / ignore-rules / submitter 插槽" desc="inline 会关掉栅格并让表单走行内排布。ignore-rules 默认 true，即条件不全也照样提交；置为 false 后校验失败只发 validate-error，不会发 submit。submitter 插槽整体替换右侧动作格，作用域里有 collapsed 与 hiddenCount。" />

<<< ../demo/query-filter/inline.vue

### 驱动 ProTable

<Demo src="query-filter/table-request" title="外部 QueryFilter + params" desc="把 ProTable 的 search 置为 false，用外部 QueryFilter 的 submit 结果去更新 params：params 引用一变，表格就重新请求。区间日期会同时给出 xxxStart 与 xxxEnd 两个键。" />

<<< ../demo/query-filter/table-request.vue

## QueryFilter

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 生成条件的 schema。`search: false`、`hideInSearch`、没有取值路径的列，以及 `option` / `index` / `formList` 这类不带筛选数据的 `valueType` 会被丢掉，剩下的按 `order` 倒序排 | `ProColumns` | - |
| model-value / v-model | 查询值的双向绑定，父组件拿到的是**未序列化**的原值 | `Record<string, any>` | - |
| initial-values | 重置回落的基线，同时作为表单初值 | `Record<string, any>` | - |
| loading | 查询按钮的载入态 | `boolean` | `false` |
| default-collapsed | 首屏是否处于折叠态 | `boolean` | `true` |
| collapsed / v-model:collapsed | 受控折叠态；给了它 `default-collapsed` 只作初值 | `boolean` | - |
| span | 每个条件的栅格宽度：数字或断点对象 | `number \| { xs? sm? md? lg? xl? span? }` | `{ xs: 24, sm: 24, md: 12, lg: 12, xl: 8 }` |
| label-width | 标签列宽度 | `string \| number` | `'auto'` |
| search-text | 查询按钮文案 | `string` | locale `form.query`（查询） |
| reset-text | 重置按钮文案 | `string` | locale `form.rest`（重置） |
| collapse-render | 完全接管折叠节点，入参是 `(collapsed, hiddenCount)`。只要给了它，内置的按钮、徽标与「条件够不够才显示」的判断都会被跳过 | `(collapsed, hiddenCount) => VNodeChild` | - |
| show-hidden-count | 是否在折叠按钮上显示被藏起的条件数 | `boolean` | `true` |
| ignore-rules | 提交前是否跳过校验 | `boolean` | `true` |
| inline | 行内布局：关掉栅格（`grid: false`、`layout: 'inline'`），动作格也不再占一个 `ElCol` | `boolean` | `false` |
| date-formatter | 日期型条件的出口格式 | `'string' \| 'number' \| 'date' \| 'datetime' \| 'time' \| (value, type) => any` | `'string'` |
| collapsable | `false` 时永久展开，不渲染折叠按钮 | `boolean` | `true` |

**事件**：`submit(values)`、`reset(values)`、`change(values)`、`update:modelValue(values)`、`update:collapsed(collapsed)`、`validate-error(error)`
**插槽**：`default`（作用域 `{ columns, toggleCollapsed, submit, reset }`，渲染在生成的条件之后，手写字段也归同一个表单管）、`submitter`（作用域 `{ collapsed, hiddenCount }`，替换整个动作格）

`@submit`、`:on-submit` 两种写法都能挂上——后者是 Vue 把它当成 `submit` 事件的监听器，`ProTable` 内部就是用 `onSubmit` / `onReset` 传的。

组件实例通过 `expose` 交出 `{ formInstance, submit, reset, toggleCollapsed, collapsed }`：`formInstance` 是内层 `ProForm` 的 `ProFormInstance`（`getFieldsValue` / `setFieldsValue` / `resetFields` / `validate`…），`ProTable` 的 `form-ref` 拿到的就是它。

## 栅格与断点

`span` 是断点对象时，按当前视口宽度取该断点的值，取不到就往下一个更小的断点回退，最后落到 `span`，都没有则用 `8`。断点阈值与 `ElCol` 一致：

| 断点 | 视口宽度 | 默认 `span` | 每行条件数 | 折叠时可见 |
| --- | --- | --- | --- | --- |
| xs | < 768px | 24 | 1 | 1 |
| sm | ≥ 768px | 24 | 1 | 1 |
| md | ≥ 992px | 12 | 2 | 1 |
| lg | ≥ 1200px | 12 | 2 | 1 |
| xl | ≥ 1920px | 8 | 3 | 2 |

- 每行条件数 = `floor(24 / span)`，折叠时显示 `max(1, 每行数 - 1)` 个条件，为动作格留出一格。
- 条件数不超过「每行数 - 1」时，内置的折叠按钮根本不渲染，`default-collapsed` 也就没有可观察的效果。
- 动作格用 `ElCol` 的 `offset` 顶到最后一行的右端，这个偏移只按条件**个数**算；列上的 `col-config` 能改单项宽度，但不会挪动动作格。
- SSR 下视口宽度按 `1024` 计算，即 `md` 档。

## 提交、重置与载荷

`submit` 的流程是：`ignoreRules` 为 `false` 时先 `validate()`，失败就只发 `validate-error` 并中止；通过后取 `getFieldFormatValue()`，**同时**发 `submit` 与 `change`。`reset` 走 `resetFields()` 回到 `initial-values`（以及列上的 `initialValue`），再发 `reset` 与 `change`。

载荷相比控件值做了这几件事：

1. 按 `valueType` 的 spec 做一次 `transform`；
2. 日期型值过 `date-formatter`：`'string'`（默认）与 `'date'` 都是 `YYYY-MM-DD`，`'datetime'` 带时分秒，`'number'` 给时间戳，函数形式自己决定；
3. 区间日期（`dateRange`、`dateTimeRange`、`timeRange` 等）除自身键外再拆出 `xxxStart` / `xxxEnd` 两个同级键。

列上的 `search.transform` 不在 QueryFilter 里应用——它是 `ProTable` 在把条件并入 `request` 参数前套的一层（见 [ProTable 表格](./table)）。脱离表格单独用时，把转换写进 `submit` 的处理函数更直接。

## 与 ProTable 的查询区

`ProTable` 的 `search` 配置就是往这里透传，字段一一对应：

| `search` 字段 | QueryFilter 属性 |
| --- | --- |
| labelWidth | label-width |
| span | span |
| defaultCollapsed / collapsed | default-collapsed / collapsed |
| collapseRender / showHiddenCount | collapse-render / show-hidden-count |
| searchText / resetText | search-text / reset-text |
| collapsable / inline | collapsable / inline |
| ignoreRules | ignore-rules |
| initialValues | initial-values |
| columns | 覆盖参与生成条件的列 |
| onCollapsedChange | 监听 `update:collapsed` |

`search.filterType` 为 `'light'` 时换的是另一个组件——`LightFilter`，此时上面这些字段大多不再被读取，见 [LightFilter 轻量筛选](./light-filter)。

## 相关

- [ProForm 表单](./form) —— 内部的表单引擎
- [Schema 驱动表单](./schema-form) —— `columns` 到字段的生成规则
- [LightFilter 轻量筛选](./light-filter)
- [ProTable 表格](./table)
- [valueType 一览](../guide/value-type)
- [数据请求契约](../guide/request)
