# EditableProTable 可编辑表格

`EditableProTable` 是 `ProTable` 的一层封装：行数据可以 `v-model`，表格自动在列尾追加一个「操作」列（编辑态换成 保存 / 取消），编辑器由列的 `valueType` 决定，校验走 `formItemProps.rules`。

它同时把编辑引擎开放给 `ProTable`——`ProTable` 上的 `editable` prop 与这里是同一套配置，区别只在于 `ProTable` 需要你自带操作列，而 `EditableProTable` 帮你生成。

### 行内编辑

<Demo src="editable-table/basic" title="v-model:value 与编辑校验" desc="编辑态下每格换成 ProField 编辑器，草稿与 dataSource 分离；formItemProps 的 rules 在保存前统一校验，onSave 返回 false 会停在编辑态。editable: false 的列保持只读。" />

<<< ../demo/editable-table/basic.vue

### 新增行

<Demo src="editable-table/creator" title="recordCreatorProps / maxLength" desc="默认在底部追加一行「添加一行」，position 可换到顶部，record 给种子数据（新行会先拿到一个 tmp- 前缀的临时键）。maxLength 到值后按钮自动隐藏。" />

<<< ../demo/editable-table/creator.vue

### 受控编辑与自定义操作列

<Demo src="editable-table/controlled" title="editableKeys 受控" desc="把 editableKeys 交给外部，任何按钮都能让某行进入编辑态；type: single 时同时只有一行可编辑。自带 valueType: option 的列会覆盖自动生成的操作列。" />

<<< ../demo/editable-table/controlled.vue

## EditableProTable

继承 `ProTable` 的全部 props（见 [ProTable 表格](./table)），并新增/改写下面这些：

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value / model-value | 行数据，`v-model` 与 `v-model:value` 都可用；不传时退回 `dataSource` | `Record<string, any>[]` | - |
| editable | 编辑引擎配置，见下 | `ProTableEditableConfig` | `{}` |
| record-creator-props | 「添加一行」按钮配置，`false` 关闭 | `false \| ProTableRecordCreatorProps` | `{ position: 'bottom' }` |
| max-length | 行数上限，达到后新增按钮消失 | `number` | - |
| option-title | 自动生成的操作列标题 | `string` | `操作` |
| on-table-change | 表格的 `change`（分页/排序/筛选）在这里挂；写成 `@table-change` 也可以 | `(pagination, filter, sorter, extra) => void` | - |
| pagination | 本地列表默认不分页，给了 `request` 才默认分页 | `false \| object` | 视 `request` |

**事件**：`change`（整份行数据 + 变更行）、`update:value`、`update:modelValue`、`update:dataSource`、`editable-change`（编辑中的 keys 与行）、`values-change`（编辑中的草稿与全部行）
**插槽**：与 `ProTable` 完全一致，包括列内容插槽与 `toolbar`、`headerTitle` 等

## editable

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| type | `multiple` 允许多行同时编辑；`single` 打开新行时关闭旧行 | `'multiple'` |
| editable-keys | 受控的编辑中行集合，也可用 `v-model` 风格的 `onChange` 回写 | - |
| on-save | `(rowKey, row, originRow, index)`；返回 `false` / `null` 中止保存并留在编辑态，返回对象会并入最终值 | - |
| on-cancel | `(rowKey, row, originRow, index)`，草稿丢弃后调用 | - |
| on-delete | `(rowKey, row)`；返回 `false` 阻止删除 | - |
| on-change | 编辑中行集合变化时 `(keys, rows)` | - |
| on-values-change | 编辑单元格里每次输入 `(draftRow, rows)` | - |
| action-render | 替换内置的 编辑 / 保存 / 取消 / 删除 按钮，入参含 `defaults` 四个节点 | - |
| edit-row-by-key | 按 key 定位某行，树形数据时用于穿透子集 | - |

列级控制：`editable: false` 让该列永不进入编辑器（也可传 `(row) => boolean` 按行判断），`readonly: true` 效果相同；`formItemProps.rules` / `required` 参与保存前校验；`valueType` 决定编辑器形态；`fieldProps` 透传给编辑器。

## recordCreatorProps

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| position | 新增按钮在表格上方还是下方 | `'bottom'` |
| record | 新行种子数据，或返回种子的函数；`rowKey` 字段会被写入临时键 | `{}` |
| creator-button-text | 按钮文案 | 语言包 `table.editable.addRow` |
| icon | 按钮图标 | `Plus` |
| new-record-type | `'dataSource'` 把新行并入当前数据；`'tensor'` 只追加编辑态（占位，行为同 `dataSource`） | - |

新增行的键在保存前形如 `tmp-xxxxxxxx`，因此 `onSave` 拿到临时键即可判断这是新增还是更新；保存成功后由调用方负责换成服务端返回的真实 id。

## 保存流程

1. 编辑器写入该行的草稿（`values-change` 可实时观察）。
2. 点击保存 → 对该行的全部可编辑字段执行 `validateField`，未通过则提示并停留在编辑态。
3. 调用 `editable.onSave(key, row, originRow, index)`；返回 `false` / `null` 中止。
4. 结果行并入行集合，触发 `update:dataSource` / `update:value` / `change`，并结束该行编辑态。

删除同理走 `onDelete`，返回 `false` 时行保留；成功后会从行集合与选中集合里移除该键。

## 相关

- [ProTable 表格](./table)
- [ProDescriptions 描述列表](./descriptions)
- [ProForm 表单](./form)
- [数据请求契约](../guide/request)
