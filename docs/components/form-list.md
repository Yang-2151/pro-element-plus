# ProFormList 可增删表单

`ProFormList` 管的是「一个数组字段」：值写在 `name` 这一层，第 `i` 行就是 `<name>[i]`，行内字段的路径再往前拼一段行号，于是 `ElFormItem` 的 `prop` 变成 `users.0.name`——每一行独立校验，`getFieldsValue()` 拿到的仍是干净的对象数组。

每一行外面都套了一层 [`FormScope`](./schema-form#formscope)：它只把上下文的路径前缀改成 `<name>[i]`，model、校验、`values-change` 全部沿用同一份表单。所以行里可以照常写 `columns`、手写 `<ProFormField name="title">`、甚至再套一个 `ProFormList`。

### 基本用法

<Demo src="form-list/basic" title="columns 行 / 手写行 / creator-record / operations" desc="给了 columns 就是一行一组生成的字段，dataIndex 相对每一行；不写 columns 就用默认插槽自己排行，插槽 scope 是 { index, value, operations }，operations 有 add / remove / copy / move 四个方法。creator-record 是新行模板，对象或函数都行，operations.add(record) 可以现场覆盖它。列表值变化会发 change（整份行数组），同时表单的 values-change 也会带上。路径上原本不是数组时挂载后补一行；已经是空数组则看 min（min 为 0 就保持空）。" />

<<< ../demo/form-list/basic.vue

### 行内联动与整表校验

<Demo src="form-list/dependency" title="跨行比较 / 列表级 rules / item-container-render" desc="列上的 fieldProps 与 form-item-props 函数拿到的是整份根 model，不是单行值，因此「这一行的负责人在别的行已经填过」这种跨行规则写在行内列上就行。列表级的规则挂在 ProFormList 的 form-item-props（或 rules）上，校验到的 value 是整个数组，跨行的合计校验就写在这里。item-container-render 第一个参数是 [行内容, 操作区]，第二个参数把它们拆成 { children, footer } 重排。" />

<<< ../demo/form-list/dependency.vue

### 边界与操作区

<Demo src="form-list/limits" title="min / max / creator-button-props / copy-button-props / action-move / action-render" desc="到 max 后新增按钮变禁用并浮出上限数字，低于 min 时删除按钮禁用。creator-button-props 覆盖文案、图标、按钮 props，position 可以是 top 或 bottom（默认 bottom），disabled / hidden 单独控制它。copy-button-props 与 action-move 传 false 关掉对应动作，delete-button-props 的对象形式覆盖按钮 props。action-render 拿到 (row, dom, operation)：dom 里是现成的 delete / copy / moveUp / moveDown 四个节点（关掉的为 null），返回的内容替换整条操作区。" />

<<< ../demo/form-list/limits.vue

## ProFormList

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 数组路径，支持 `a.b` 与嵌套前缀 | `string \| number \| array` | 必填 |
| label | 列表上方的小标题 | `string` | - |
| columns | 行内字段；不写就用默认插槽自己排 | `ProColumns` | - |
| creator-record | 新行模板，对象或工厂函数；`operations.add(record)` 优先用传入的那份 | `object \| () => object` | `{}` |
| min / max | 行数上下限：低于 `min` 禁用删除，达到 `max` 禁用新增 | `number` | - |
| creator-button-props | `false` 移除新增按钮；对象见下表 | `false \| object` | - |
| delete-button-props / copy-button-props | `false` 移除对应按钮；对象可给 `text` / `icon` / `props` / `hidden` | `false \| object` | - |
| action-move | `false` 移除每行的上移 / 下移按钮 | `boolean` | `true` |
| action-render | 接管整条操作区 `(row, dom, operation) => VNodeChild` | `function` | - |
| item-container-render | 包住「行内容 + 操作区」`(doms, defaultDoms) => VNodeChild` | `function` | - |
| item-label | 行首的标记，缺省是行号；函数形式拿到 `{ index, value }` | `string \| function` | 行号 |
| rules | 校验整份行数组的规则 | `array \| object` | - |
| form-item-props | 外层 `ElFormItem` 的 props；函数形式拿到根 model | `object \| function` | - |
| field-props | 追加给每个生成字段的控件 props（与列自身的 `fieldProps` 浅合并，这里的优先） | `object` | - |
| disabled | 禁用列表里的所有控件 | `boolean` | 跟随表单 |
| col-props | 栅格模式下的 `ElCol`（默认 `span: 24`） | `object` | - |
| depth | 嵌套层级，由渲染器维护，决定 `--depth{n}` 类名 | `number` | `1` |

**事件**：`change` / `update:value`（两者同一时机发出，参数都是增删后的整份行数组）
**插槽**：`default`，scope 是 `{ index, value, operations }`——`operations` 是 `{ add(record?), remove(index), copy(index), move(index, target) }`，`copy` 把副本插在下一行，`move` 越界直接忽略

## creator-button-props

| 属性 | 说明 | 类型 |
| --- | --- | --- |
| text | 按钮文案，缺省取 locale 的 `form.list.addRow` | `string` |
| icon | 按钮图标 | `VNodeChild` |
| props | 透传给 `ElButton` | `Record<string, any>` |
| disabled / hidden | 只关掉这一个按钮（`hidden` 是不渲染） | `boolean` |
| position | 按钮在行尾还是行首 | `'bottom' \| 'top'` |

`delete-button-props`、`copy-button-props` 用同一张表，只是没有 `position`。删除按钮的文案取 `form.list.removeRow`，复制取 `global.copy`，上移 / 下移只有图标（带 `aria-label`）。

## 值与校验

- 行是纯数组下标：`name="items"` + 第二行姓名列 → 路径 `items.1.name`，`ElFormItem.prop` 也是这个串，所以 `validateField(['items.1.name'])` 能单独跑一行。
- `rules` / `form-item-props.rules` 校验的是**整个数组**（`ElFormItem` 的 `prop` 指向 `name`），跨行的合计、去重类规则写这里；单行的必填写在列的 `formItemProps` 上。
- 列上的 `fieldProps` / `formItemProps` 传函数时，入参是**根 model**，不是当前行——这就是跨行联动不需要额外 API 的原因。要读自己那一行，字段本身就在行作用域内，按 `name` 正常读写即可。
- 挂载时若 `name` 上不是数组，会写入一行 `creatorRecord`；是空数组时按 `min` 决定（`min` 为 `0` 保持空列表，渲染 `.pro-form-list__empty` 占位）。
- `getFieldsValue()` 直接给到数组本身；`getFieldFormatValue()` 会逐字段套用行内列的 `transform` / `dateFormatter` / `ignore`。

## schema 写法

`valueType: 'formList'` 的列会生成 `ProFormList`，`columns` 就是行内字段：

```ts
const columns: ProColumns = [
  {
    title: '发放明细',
    dataIndex: 'items',
    valueType: 'formList',
    min: 1,
    max: 5,
    creatorRecord: () => ({ sku: '', count: 1 }),
    itemLabel: (row) => `第 ${row.index + 1} 项`,
    columns: [
      { title: 'SKU', dataIndex: 'sku', valueType: 'text' },
      { title: '数量', dataIndex: 'count', valueType: 'digit' },
    ],
  },
]
```

渲染器把 `min` / `max` / `creatorButtonProps` / `creatorRecord` / `deleteButtonProps` / `copyButtonProps` / `actionMove` / `actionRender` / `itemContainerRender` / `itemLabel` 原样搬到组件上，`rules` 取 `formItemProps.rules` 或列的 `rules`。缺 `dataIndex` 的结构列不会渲染任何东西。

## 相关

- [ProForm 表单](./form) —— 上下文、`ProFormInstance` 与出参流水线
- [Schema 驱动表单](./schema-form) —— `FormScope` / `ProFormGroup` / `ProFormFieldSet` 与列属性全集
- [ProFormDependency 联动](./form-dependency) —— 行内按其他字段换控件
- [ProField 原子字段](./field)
