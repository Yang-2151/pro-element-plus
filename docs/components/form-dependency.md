# ProFormDependency 联动

表单里的「跟着别的字段变」有两层：

- **字段级**：列 / 字段自己的 `fieldProps`、`form-item-props` 传函数，或给字段写 `dependencies`。函数入参是整份 model，控件的禁用、必填、占位、选项都由此响应式重算——多数需求到这一层就够了，不需要额外组件。
- **块级**：`ProFormDependency` 把一块内容（字段、结构、普通 DOM）挂在若干依赖上，依赖变了整块重渲染，用来**换字段本身**：选 A 出现两个输入框，选 B 出现一个上传。

它读值走的是当前作用域解析后的路径，所以在 `ProFormList` 的行里写相对路径，每一行只会看到自己那份值。

### 基础用法

<Demo src="form-dependency/basic" title="dependencies / 插槽 scope / values 的两套键" desc="dependencies 里既写 'type' 这样的路径串，也写 ['period', 'range'] 这样的数组。插槽 scope 是 { values, form, satisfied }：values 里每个依赖同时有「末段名」与「整条路径」两个键（range 与 period.range），form 是命令式实例，satisfied 表示所有依赖都已有值。字段该不该出现直接在插槽里 v-if，控件本身仍是普通的 ProFormField，值照常进 model。" />

<<< ../demo/form-dependency/basic.vue

### 行内联动

<Demo src="form-dependency/list" title="ProFormList 行内的依赖作用域" desc="每行的编辑器由本行的 field 决定：依赖数组写相对路径 'field'，在第 0 行解析成 rules.0.field、第 1 行解析成 rules.1.field，所以同一份模板在两行里各读各的。换控件时把 v-if 分支写全，未选监控项时给个占位，避免出现「上一行的值留在下一行」的错觉——值是按路径存的，切换监控项并不会清掉 threshold。" />

<<< ../demo/form-dependency/list.vue

### columns、wait-all 与 render

<Demo src="form-dependency/schema" title="columns 形态 / wait-all / render 函数" desc="给 columns 时这块内容就是生成的字段（等价于 valueType: 'dependency' 的列），此时默认插槽与 render 都不生效；必填、禁用交给列上的 formItemProps / fieldProps 函数，它们拿到的是整份 model。wait-all 要求所有依赖都有值，否则只出一句「请先填写依赖项」。render 是没写插槽时的替代，入参是 (values, form)。" />

<<< ../demo/form-dependency/schema.vue

## ProFormDependency

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| dependencies | 被监听的路径，字符串（`a.b`）或数组片段（`['a','b']`）都行 | `Array<string \| number \| array>` | `[]` |
| columns | 依赖满足后生成的字段；给了它就忽略默认插槽与 `render` | `ProColumns` | - |
| wait-all | 配合 `columns`：所有依赖都有值（非 `null` / `''`）才渲染，否则出占位文案 | `boolean` | `false` |
| render | 无插槽时的内容 `(values, form) => VNodeChild` | `function` | - |

**插槽**：`default`，scope 是 `{ values, form, satisfied }`

## values 里有什么

每个依赖同时挂两个键：**路径末段**与**解析后的完整路径**。`dependencies: ['type', ['period', 'range']]` 在根作用域下得到 `{ type, range, 'period.range' }`；同样的写法放进 `name="rules"` 的 `ProFormList` 第 1 行，得到的是 `{ field, 'rules.1.field' }`。两个键指向同一个值，用哪个取决于你更想要短名还是不受嵌套影响的全路径。

`satisfied` 是「所有依赖都已有值」，判空只认 `null` / `undefined` / `''`——数字 `0` 与 `false` 算已填。`wait-all` 用的就是它。

## schema 写法

```ts
const columns: ProColumns = [
  { title: '活动类型', dataIndex: 'kind', valueType: 'radio', valueEnum: { coupon: '优惠券', cash: '现金券' } },
  {
    valueType: 'dependency',
    dependencies: ['kind'],
    columns: (_schema, config) =>
      config.record.kind === 'cash'
        ? [{ title: '充值档位', dataIndex: 'level', valueType: 'digit' }]
        : [{ title: '券模板', dataIndex: 'template', valueType: 'select', valueEnum: templates }],
  },
]
```

`valueType: 'dependency'` 的列不需要 `dataIndex`；`dependencies` 缺省时退化成这一列自己的路径。子 `columns` 可以是数组，也可以是函数——函数拿到 `(schema, config)`，`config.record` 就是当前 model，因此换哪几个字段完全由依赖值决定。生成出来的 `ProFormDependency` 仍然在同一个表单上下文里，字段值照常进 `getFieldsValue()`，切换分支时**已写入的值不会被清掉**（要清就自己监听 `values-change`）。

## 几种写法的边界

| 需求 | 写法 |
| --- | --- |
| 依赖值决定禁用 / 必填 / 占位 / 选项 | 列上的 `fieldProps`、`formItemProps` 函数，或字段的 `dependencies` prop |
| 依赖值决定字段是否存在 | `ProFormDependency` + 插槽 `v-if`，或 `valueType: 'dependency'` 的函数式 `columns` |
| 依赖没填完就先不出现 | `columns` + `wait-all` |
| 跨行 / 合计类校验 | 字段的 `formItemProps` 函数里读根 model，见 [ProFormList 可增删表单](./form-list) |
| 整块隐藏但值仍要提交 | 外层容器用 `v-show` 保持字段挂载（`hidden` 是整表级别的，见 [ProForm](./form)） |

## 相关

- [ProForm 表单](./form) —— 字段 props 与上下文
- [Schema 驱动表单](./schema-form) —— `columns` 的属性全集与结构类型
- [ProFormList 可增删表单](./form-list) —— 行作用域
- [QueryFilter 查询表单](./query-filter) —— 查询区里的联动（同一份 schema）
