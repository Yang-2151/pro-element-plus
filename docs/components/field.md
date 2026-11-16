# ProField 原子字段

`ProField` 是库里最小的渲染单元。表格单元格、描述列表、表单项、列表项——所有表面最终都是它的排列组合。日常开发中你很少直接使用它，但在**自定义渲染**和**脱离 schema 的场景**（比如把一个状态标签塞进任意页面）时它最趁手。

### 只读展示

<Demo src="field/basic" title="基础类型" desc="同一个组件在不同 valueType 下的只读形态。空值统一回落到 locale 的 global.noData。" />

<<< ../demo/field/basic.vue

### 选项与状态

<Demo src="field/enum" title="valueEnum / status" desc="valueEnum 既支持下拉选项，也支持带状态点的语义色。" />

<<< ../demo/field/enum.vue

### 编辑态

<Demo src="field/edit" title="编辑模式" desc='mode="edit" 时渲染 Element Plus 控件，v-model 直接可用。' />

<<< ../demo/field/edit.vue

## ProField

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| valueType | 字段类型，支持元组传默认控件属性 | `string \| [string, object]` | `'text'` |
| value / modelValue | 当前值，二者等价，`modelValue` 优先 | `any` | - |
| mode | `read` 渲染文本，`edit` 渲染控件 | `'read' \| 'edit'` | `'read'` |
| type | 传给 `fieldProps` 函数的上下文类型 | `'table' \| 'form' \| 'descriptions' \| 'list' \| 'query' \| 'light'` | `'form'` |
| record | 行数据，配合 `dataIndex` 取值 | `object` | - |
| dataIndex / name | 点路径，如 `'user.name'` 或 `['user','name']` | `string \| number \| (string\|number)[]` | - |
| index | 行号，`index` / `indexBorder` 类型需要 | `number` | - |
| fieldProps | 透传给 Element Plus 控件的 props，可传函数 | `object \| (form, config) => object` | - |
| valueEnum | 选项字典 | `object \| array \| () => Promise` | - |
| request / params | 异步选项与依赖参数 | `ProRequest` / `object` | - |
| render | 完全自定义只读渲染 | `(dom, entity, index, action, schema) => VNodeChild` | - |
| renderFormItem | 完全自定义编辑渲染 | `(schema, config, form) => VNodeChild` | - |
| label | 用于生成 placeholder 的标签 | `string` | - |
| placeholder | 占位符（区间类型请用 `fieldProps.startPlaceholder`） | `string` | - |
| disabled | 禁用 | `boolean` | `false` |
| emptyText | 空值文案，`false` 表示渲染空字符串 | `string \| false` | locale `global.noData` |
| copyable | 展示复制按钮，点击写回剪贴板 | `boolean \| { text?: string }` | `false` |
| ellipsis | 单行省略，`{ showTooltip: true }` 悬浮显示全文 | `boolean \| object` | `false` |
| tooltip | 文案或 `ElTooltip` 的 props | `string \| object` | - |
| light | 轻量模式（配合 `LightFilter`） | `boolean` | `false` |
| plain | 纯文本，不套结构节点 | `boolean` | `false` |
| onChange | 值变化回调，也可用 `@change` | `(value) => void` | - |

**事件**：`update:value`、`update:modelValue`、`change`、`blur`
**插槽**：`render`（只读态，作用域 `{ text, record, index, schema }`）、`default`（编辑态，作用域 `{ value, onChange, fieldProps }`）

两个插槽分别短路对应的渲染分支：提供 `render` 插槽时 `render` prop 与内置 spec 都不再执行；提供 `default` 插槽时编辑控件完全由你接管。

## 取值优先级

`modelValue` → `value` → `getValue(record, dataIndex)` → `undefined`。

只读态渲染链路：

```
空值（且 spec 无 display）→ emptyText / locale 的 global.noData
spec.display → 直接产出 VNode（状态点、进度条、图片等），再交给 render 二次加工
   ↓ 没有
spec.format  → 产出文本，renderText 把字符串里的 <strong>/<em>/<a> 等安全转成节点
   ↓ 之后
copyable → ellipsis → tooltip
```

`render` 存在时接管 spec 之后的环节，签名为 `(dom, entity, index, action, schema)`；走 `format` 分支时 `schema.text` 会带上格式化后的文本。

## 相关

- [valueType 一览](../guide/value-type)
- [ProTable](./table) —— 列定义如何映射到 ProField
- [ProDescriptions](./descriptions)
