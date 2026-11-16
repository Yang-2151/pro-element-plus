# Schema 驱动表单

`ProForm` 的 `columns` 就是 ProComponents 的 BetaSchemaForm：一份 `ProColumns` 描述生成整棵字段树。真正干活的入口是 `renderSchemaColumns(columns, options)`，`ProForm` 用它渲染 `columns`，`ProFormList` 的每一行、`ProFormGroup` / `ProFormFieldSet` / `ProFormDependency` 的内部也用它——**列上支持的写法，在嵌套层里同样成立**。

生成出来的字段就是 [`ProFormField`](./form#字段-props)，结构类型则生成 `ProFormList` 这类容器，所以 schema 与插槽两种写法可以混排、结果同构：同一个 `valueType` 走同一个控件，同一份 `formItemProps` 规则，同一条出参流水线。优先级是**显式 props > 列上的同名属性**。

### 基础用法

<Demo src="schema-form/basic" title="dataIndex / valueType / valueEnum / colConfig / order / hideInForm" desc="一列一个字段：dataIndex 既是读也是写（支持 a.b 与 list[0].name），valueType 决定控件与出参转换，valueEnum 给选项，initialValue 会进 reset 基准。colConfig 单独指定这一列的 ElCol 栅格；order 大的排前面（备注排到最前）；hideInForm 的列直接不出字段，但 model 里的值还在。列上的 initialValue 与表单的 initial-values 合并后才是 reset 基准。" />

<<< ../demo/schema-form/basic.vue

### 自定义控件与出参

<Demo src="schema-form/custom" title="renderFormItem / render / fieldProps 函数式 / ignore" desc="renderFormItem 拿到 (schema, config, dom)，config.onChange 是把值写回 model 的唯一入口——自己接 ElInputNumber 也照样进 getFieldsValue。fieldProps 与 formItemProps 传函数时拿到整份 model，于是「按其他字段的值决定禁用/必填/extra 文案」不需要额外机制。render 只在只读态生效（列的 render 与表单 readonly 配合使用）。ignore 为真的列渲染但值不进任何出参。ProFormField 可以就地写：schema prop 与 columns 里的写法完全一致。" />

<<< ../demo/schema-form/custom.vue

### 选项：valueEnum 与 request

<Demo src="schema-form/options" title="valueEnum 三种形态 / request + params 缓存" desc="valueEnum 接受对象、数组与返回对象的函数；键是值、值是文案，也支持 { text } 的对象写法。request 只在列上没有静态 valueEnum 时才执行，返回数组或 { data, success } 都行。params 参与缓存 key：这里把 region 放进 params，换区域就重新请求，同一区域复用上一次结果。multiSelect 这类控件的额外行为写在 fieldProps 里。" />

<<< ../demo/schema-form/options.vue

### 结构类型

<Demo src="schema-form/structure" title="divider / group / object / dependency / formList" desc="divider 出一条分割线，标题取 title。group 把若干列并到一个小标题下、路径仍是扁平的；object 同名但要求 dataIndex，子字段整体嵌进这一层。dependency 用 dependencies + columns（函数形式拿到当前 model）实现按字段换控件。formList 是一个数组字段，creatorRecord 可以是对象或工厂。嵌套的 columns 仍然走同一个渲染器，因此这些类型可以再往里套。" />

<<< ../demo/schema-form/structure.vue

## 列上会被表单读取的属性

表格与描述列表用的列属性在表单里没有效果（`width` 例外，它同时是控件宽度）。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| dataIndex / key | 读写路径，支持 `a.b`、`list[0].name`；两者都没有的普通列不会生成字段 | `string \| number \| array` | - |
| title / label | 标签，`label` 优先；可以是字符串、VNode 或 `(schema) => VNodeChild` | `ProSchemaTitle` | - |
| valueType | 控件、只读文本与出参转换的来源；数组元组写法 `['select', { multiple: true }]` 同时给默认 fieldProps | `ProValueType` | `'text'` |
| valueEnum | 选项字典：对象 / 数组 / 函数 | `ProValueEnum \| () => ProValueEnum` | - |
| request / params | 异步选项源；只在没有静态 `valueEnum` 时执行，`params` 参与缓存 key | `ProRequest` / `object` | - |
| fieldProps | 透传控件；函数形式拿到 `(model, config)` | `object \| function` | - |
| formItemProps | 透传 `ElFormItem`，`rules` / `required` / `extra` / `tooltip` / `help` 在这里给 | `object \| function` | - |
| rules | 与 `formItemProps.rules` 二选一，`required` 会自动补一条带 locale 文案的必填规则 | `array \| object` | - |
| render | 只读态渲染钩子，位置参数 `(dom, entity, index, action, schema)` | `Render` | - |
| renderText | 只读态生效：`(value, record, index, schema)` 先改写展示值，再走 `valueType` 格式化与 `render` | `RenderText` | - |
| renderFormItem | 编辑态渲染钩子，返回 `false` 让这一列退出表单 | `RenderFormItem` | - |
| columns / children | 结构类型的子列；函数形式拿到 `(schema, config)`，`config.record` 是当前 model | `ProColumns \| function` | - |
| dependencies | 这些路径变化时重渲染该字段 | `Array<string \| number \| array>` | - |
| colConfig | 该列的 `ElCol` props，压过表单的 `col-props` | `{ span?, xs?…xl? }` | - |
| initialValue | 字段的初始值，同时进 `resetFields()` 的基准 | `any` | - |
| order | 排序权重，大的在前；同权重保持书写顺序 | `number` | `0` |
| width | 控件宽度，数字按 px | `string \| number` | - |
| ignore | 提交出参里没有它（`getFieldsValue()` 仍能看到原值），但字段照常渲染；函数形式按 model 决定 | `boolean \| function` | `false` |
| convertValue | 值进控件前的显示转换，model 与出参里仍是原值 | `(value) => any` | - |
| transform | 出参专用转换，命中后不再走 `valueType` 的 transform 与 `dateFormatter`（日期区间也不再补 `Start` / `End`） | `(value, name, schema) => any` | - |
| hideInForm / hideInRender | 任一为 `true` 都不生成字段 | `boolean` | `false` |
| copyable / ellipsis / tooltip | 只读文本的行为，与表格、描述列表一致 | 见 [ProField](./field) | - |

结构类型（`formList`）另有 `min` / `max` / `creatorButtonProps` / `creatorRecord` / `deleteButtonProps` / `copyButtonProps` / `actionMove` / `actionRender` / `itemContainerRender` / `itemLabel` / `rules` 这些键，含义见 [ProFormList 可增删表单](./form-list)。

## 一列是怎么变成节点的

`renderSchemaColumns` 对每一列依次判断：

1. **排序**：按 `order` 从大到小，同权重保持原顺序。
2. **`divider`**：直接出 `ElDivider`，标题是 `title` / `label`。
3. **结构类型**：`group` / `object` / `formList` / `formSet` / `dependency` 从结构注册表取组件（`getStructuralField`），把 `columns` 交给自己递归渲染。`object` / `formList` / `formSet` 要求 `dataIndex`，缺了就什么都不出。
4. **跳过判定**：`hideInForm` / `hideInRender`、`option` / `index` / `indexBorder` / `form` / `lazyLoad` 这类不产生控件的 `valueType`，以及没有路径的普通列，都不渲染。
5. **其余**：生成 `ProFormField`，把整列当 `schema` 传进去；`grid` 模式下外面套 `ElCol`，栅格取 `colConfig ?? options.colProps`。

`readonly` 这个 `valueType` 比较特别：它照常出字段，但强制只读，等价于给这一列单独打开表单的 `readonly`。

## 结构组件

`columns` 里的结构类型与直接写组件是同一批实现，props 如下。

### ProFormGroup

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 分组小标题，没有就只渲染字段 | `string` | - |
| type | `group` 保持子字段路径扁平，`object` 把子字段嵌进 `name` | `'group' \| 'object'` | `'group'` |
| name | 分组路径，`type="object"` 时必填 | `string \| number \| array` | - |
| columns | 组内字段 | `ProColumns` | - |
| col-props / row-props | 栅格模式下的 `ElCol` / 内层 `ElRow`（默认 `span: 24`） | `object` | - |
| depth | 嵌套层级，由渲染器维护，决定 `--depth{n}` 类名 | `number` | `1` |

默认插槽排在 `columns` 生成的字段之前，插槽内容不受 `type="object"` 的路径前缀影响之外的限制——`ProFormGroup` 只在 `type === 'object'` 且有 `name` 时套一层 `FormScope`。

### ProFormFieldSet

多个字段合成一个值：`type="array"` 时子字段按顺序写进 `[v1, v2]`，`type="object"` 时按各自的 `dataIndex` 写成 `{ key: v }`。整块只有一个 `ElFormItem`，规则校验的是合并后的值。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 合并值的路径 | `string \| number \| array` | 必填 |
| label | 外层 `ElFormItem` 的标签 | `string` | - |
| type | 合成形态 | `'array' \| 'object'` | `'array'` |
| columns | 子字段，每个占合成值的一格 | `ProColumns` | - |
| rules / form-item-props | 外层校验与 `ElFormItem` props | `array \| object` / `object \| function` | - |
| gap | 子控件间距（px） | `number` | `8` |
| col-props / depth | 同 `ProFormGroup` | - | - |

默认插槽 scope 是 `{ values }`（当前合并值），内容追加在子字段之后。

### FormScope

把表单上下文的路径前缀收窄一层：子树里所有字段都写成 `<父前缀>.<prefix>.<name>`。`ProFormList` 的每一行、`object` 分组、`formSet` 的每一项都靠它，值仍然共享同一份 model，所以校验、`getFieldsValue`、`values-change` 都照旧。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| prefix | 这一段作用域贡献的路径片段 | `string \| number \| array` | `[]` |

默认插槽 scope 是 `{ prefix }`（已展开成数组）。

## 导出的渲染工具

```ts
import { renderSchemaColumns, schemaColumnsNode, searchColumnsOf, registerStructuralField, getStructuralField } from '@yang-labs/pro-element-plus'
```

- `renderSchemaColumns(columns, options)` → `VNode[]`，`options` 是 `{ type, model, colProps, extraProps, depth }`；`model` 是给函数式 `fieldProps` / `formItemProps` / `columns` 求值用的当前 model。
- `schemaColumnsNode(columns, options)` 同上，返回值包成 `VNodeChild`，方便直接放进插槽。
- `searchColumnsOf(columns, { light })` 是查询表单的取列规则：拍平列分组，丢掉 `search === false`、`hideInSearch`、无路径的列与 `option` / `index` / `dependency` / `formList` 这类结构类型（`light` 模式再多丢一个 `textarea`），最后按 `order` 排序。
- `registerStructuralField(key, component)` / `getStructuralField(key)`：注册自己的结构类型，让 `valueType` 命中它，从而在不动源码的情况下扩展 `columns` 的能力。

## 相关

- [ProForm 表单](./form) —— 引擎、字段 props 与 `ProFormInstance`
- [ProFormList 可增删表单](./form-list) —— `formList` 的全部行为
- [ProFormDependency 联动](./form-dependency) —— `dependency` 与字段级 `dependencies`
- [QueryFilter 查询表单](./query-filter) —— 同一批列在查询区的取用规则
- [ProTable 表格](./table) / [ProDescriptions 描述列表](./descriptions) —— `columns` 的另外两个消费方
- [valueType 一览](../guide/value-type)
