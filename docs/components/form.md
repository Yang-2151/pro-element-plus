# ProForm 表单

`ProForm` 是整个表单家族的引擎：它持有一份 `ElForm` 的 model、一条 values→payload 的格式化流水线、一份注册表（每个字段挂载时登记自己的路径与 `valueType`），并把这套上下文 `provide` 给所有子字段。`QueryFilter`、`ModalForm`、`StepsForm` 里跑的都是它。

字段有两种写法，可以混排：插槽里手写 `<ProFormField>` / `<ProFormText>` 这类组件，或者传 `columns` 让 schema 生成（见 [Schema 驱动表单](./schema-form)）。两者渲染出的结构完全一致——schema 只是把同一份 props 从列定义搬到字段上，**显式 props 永远压过 schema 带来的那一份**。值只有一个来源：`v-model` 的对象，字段通过上下文读写它，所以 `getFieldsValue()` 与父组件看到的是同一份数据。

### 布局与提交

<Demo src="form/basic" title="layout / label-width / label-align / hide-required-mark / size / disabled" desc="horizontal 走 label 在左，配合 label-width 与 label-align；vertical（等价写法还有 top）把 label 挪到上方并忽略 label-width；inline 直接交给 ElForm 的行内模式。size 与 disabled 整表下发，字段自己传 true/false 可以覆盖 undefined 之外的取值。initial-values 是 reset 的基准，插槽字段排在 columns 之前。" />

<<< ../demo/form/basic.vue

### 字段与 valueType

<Demo src="form/fields" title="ProFormField / 按 valueType 命名的字段组件 / ProFormItem 逃生口" desc="每个可编辑 valueType 都有一个同名组件（ProFormText、ProFormSelect、ProFormDigit、ProFormDateRange、ProFormUploadButton……），它们只是预置了 value-type 的 ProFormField，props 完全一样。value-enum 支持对象、数组与函数；cascader、upload 这类控件的选项与行为写在 field-props 里。最后一项用 ProFormItem 把 ElSlider 接进表单：插槽拿到 value 与 onChange，写回的值照样进 getFieldsValue、照样受 rules 与 date-formatter 管。" />

<<< ../demo/form/fields.vue

### 提交区

<Demo src="form/submitter" title="submitter：searchConfig / align / submit-button-props / render" desc="submitter 缺省时底部是「重置 + 提交」一对按钮，文案取 locale 的 form.reset / form.submit，可用 searchConfig 覆盖并加 tooltip。false 整对移除；render 拿到现成的 submitDom、resetDom 自己重排。提交期间提交按钮进 loading，重复点击不会排队第二次。" />

<<< ../demo/form/submitter.vue

### 网格布局

<Demo src="form/grid" title="grid / row-props / col-props / col-config" desc="grid=true 时字段与提交区一起包进 ElRow，每个字段外面套一层 ElCol：整表默认由 col-props 给（源码默认 span 8），字段自己的 col-props 覆盖它。col-props 也接受 xs / sm / md / lg / xl 断点，按视口宽度取最近的一档，取不到再回落到 span。row-props 直接透传 ElRow，gutter 默认 16。关掉 grid 后这些 col-props 全部不生效。" />

<<< ../demo/form/grid.vue

### 只读与禁用

<Demo src="form/readonly" title="readonly / disabled / hidden / bordered / colon" desc="readonly 只切换渲染形态：字段用 ProField 的只读分支出文本，值仍在 model 里，校验与提交照常，字段传 readonly=false 可以单独留一个编辑口。disabled 是真的禁用控件，hidden 把整表 display:none 收起（字段仍挂载、值仍参与提交），bordered 给整表套一圈卡片边框，colon 控制水平与行内布局 label 后面的冒号。" />

<<< ../demo/form/readonly.vue

### 命令式实例

<Demo src="form/form-ref" title="form-ref 与 ProFormInstance" desc="form-ref 是回调，挂载时把命令式实例交出来（也可以直接 ref 组件实例，方法同名）。get-fields-value 拿原始 model，get-field-format-value 走 dateFormatter 与 ignore 之后那份——提交时用的就是它。add-validator 注册的校验器只在提交流程里跑，返回字符串即失败信息；它的注销函数只在字段卸载时才起作用，reset 与提交失败都不会清空。校验失败会发 validate-error，事件里是 ElForm 的原始错误或是失败项数组。" />

<<< ../demo/form/form-ref.vue

## ProForm

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model / model-value | 表单值对象；与 `initial-values` 深合并后写入内部 model，`model-value` 优先 | `Record<string, any>` | - |
| initial-values | 初始值，同时是 `resetFields()` 回写的基准；改变它会重建基准并覆盖当前值 | `Record<string, any>` | `{}` |
| columns | schema 生成的字段，渲染在默认插槽之后 | `ProColumns` | - |
| layout | 字段排布：`horizontal` 标签在左，`vertical` / `top` 标签在上（此时 `label-width` 不再生效），`inline` 交给 `ElForm` 的行内模式 | `'horizontal' \| 'vertical' \| 'top' \| 'inline'` | `'horizontal'` |
| grid | 字段与提交区一起进 24 栏栅格 | `boolean` | `false` |
| row-props | 透传栅格行（`ElRow`）；`gutter` 默认 16 | `Record<string, any>` | - |
| col-props | 每个字段的默认 `ElCol` props | `Record<string, any>` | `{ span: 8 }` |
| submitter | `false` 移除整对按钮；对象见下 | `false \| ProFormSubmitterProps` | `{}` |
| readonly | 所有字段以只读文本渲染 | `boolean` | `false` |
| disabled | 禁用所有控件 | `boolean` | `false` |
| hidden | `display: none` 收起整表，字段仍挂载、值仍参与提交 | `boolean` | `false` |
| bordered | 给表单套一圈卡片边框 | `boolean` | `false` |
| size | 下发给所有控件的尺寸 | `'large' \| 'default' \| 'small'` | - |
| colon | 水平与行内布局下，label 后补一个冒号（纯样式，`vertical` / `top` 不加） | `boolean` | `true` |
| hide-required-mark | 隐藏必填星号（`ElForm` 的 `hide-required-asterisk`） | `boolean` | `false` |
| label-width | label 列宽，缺省按 `'120px'` 计算 | `string \| number` | `'120px'` |
| label-align | 水平布局的 label 对齐 | `'left' \| 'right'` | `'right'` |
| date-formatter | 日期类值的出参格式：`'string'`、`'number'` 或 `(value, type) => any` | `'string' \| 'number' \| function` | `'string'` |
| sync-to-values-on-change | 每次变更都补发 `update:modelValue`，关掉后父级 model 不再跟随 | `boolean` | `true` |
| omit-nil | 从所有出参里剔除 `null` / `undefined` / `''` / `[]` | `boolean` | `false` |
| form-ref | 挂载时收到命令式实例；卸载时不会被回滚 | `(instance: ProFormInstance) => void` | - |
| form-class | 容器（`QueryFilter` 等）追加到根节点的类名 | `string \| array \| object` | - |

**事件**：`update:modelValue`（`sync-to-values-on-change` 打开时每次变更）、`values-change`（`(values, changed)`，`changed` 里带 `_path` 与 `target`）、`reset`（回到初始值之后）、`validate-error`（`ElForm` 的原始错误，或整表校验器的失败项数组）、`submit`、`finish`
**插槽**：`default`（字段，排在 `columns` 生成的字段之前）、`submitter`（`{ submit, reset, loading }`，优先于 `submitter.render`）、`footer`（表单之后）、`empty`（没有任何字段时的占位）

`submit` 与 `finish` 声明在 `emits` 里，但实际由内部按 vnode props 派发，因此**有返回值**：`submit` 返回 `false` 直接终止，`finish` 返回 `false` 或 reject 视为失败（`ModalForm` / `StepsForm` 据此决定要不要关）。同一次提交里两者都会跑，顺序是 `submit` → `finish`。

## submitter

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| searchConfig | 覆盖文案：`submitText` / `resetText` / `submitTooltip` / `resetTooltip` | `object` | 取 locale |
| align | 按钮对水平对齐，写进 `.pro-form__submitter--{align}` | `'left' \| 'right'` | `'left'` |
| submit-button-props / reset-button-props | 透传给两个 `ElButton` | `Record<string, any>` | - |
| render | 接管整对按钮，参数是现成的 `(submitDom, resetDom, config)` | `function` | - |

## 字段 props

`ProFormField`、`ProFormItem` 与所有按 `valueType` 命名的字段组件共用这一份 props；组件自身的显式值压过 `schema` 列带来的值。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 写入路径，支持点与括号语法（`a.b`、`list[0].name`） | `string \| number \| array` | - |
| label | 标签，缺省读 schema 的 `label` / `title` | `string` | - |
| value-type | 决定控件、只读文本与出参转换；具名组件已预置，仍可覆盖 | `ProValueType` | - |
| value-enum | 选项字典，对象 / 数组 / 返回对象的函数 | `ProValueEnum \| () => ProValueEnum` | - |
| request / params | 异步选项源；`params` 参与缓存 key | `ProRequest` / `Record<string, any>` | - |
| field-props | 透传控件；函数形式拿到当前 model | `object \| (model, config) => object` | - |
| form-item-props | 透传 `ElFormItem`，`rules` 在这里给也行 | `object \| function` | - |
| rules / required | 校验规则；`required` 是单条必填规则的简写 | `array \| object` / `boolean` | - |
| render | 只读态渲染钩子，位置参数与表格列的 `render` 一致 | `Render` | - |
| render-form-item | 编辑态渲染钩子，返回 `false` 让字段退出表单 | `RenderFormItem` | - |
| col-props | 栅格模式下的 `ElCol` | `object` | - |
| dependencies | 这些路径变化时重渲染该字段 | `Array<string \| number \| array>` | - |
| initial-value | 路径仍为空时写入 model，并记进 reset 基准 | `any` | - |
| placeholder | 控件占位文案 | `string` | 按 `valueType` 生成 |
| disabled / readonly | 三态：不传跟随整表，传 `true` / `false` 覆盖 | `boolean` | - |
| ignore | 值不进任何出参，但仍渲染；函数形式按 model 决定 | `boolean \| function` | `false` |
| convert-value | 值进控件前的显示转换 | `(value) => any` | - |
| width | 控件宽度，数字按 px | `string \| number` | - |
| secondary | label 用次级色，与描述列表一致 | `boolean` | `false` |
| control | 自定义控件渲染器，用于注册表没实现的 `valueType` | `(ctx) => VNodeChild` | - |
| schema / index | 由 schema 渲染时内部使用：来源列、所在行号 | `ProSchema` / `number` | - |

`ProFormItem` 只吃 `name` / `label` / `value-type` / `rules` / `form-item-props` / `col-props` / `ignore` / `initial-value` 这几项，控件由默认插槽给出，插槽 scope 是 `{ value, onChange, form, formInstance }`。

## ProFormInstance

`form-ref` 交出的实例，组件自身也 `expose` 了同名方法。

| 方法 | 说明 |
| --- | --- |
| `formEl` | 内部 `ElForm` 实例（getter，不是快照） |
| `getFieldsValue(nameList?)` | 原始 model 的深拷贝；给名字则只取这些路径 |
| `getFieldFormatValue(nameList?, formatter?)` | 走完 `ignore`、列上的 `transform`、`valueType` 的 `transform` 与 `dateFormatter`、`omitNil` 的那份，提交流程用的就是它 |
| `setFieldsValue(values)` | 深合并进 model，并按需补发 `update:modelValue` |
| `resetFields(keys?)` | 回到初始值（可只重置部分路径）并清校验状态 |
| `validate()` / `validateFields(names?)` | 跑 `ElForm` 校验，通过时返回 `getFieldsValue()` 那份原始值 |
| `clearValidate(names?)` / `scrollToField(name)` | 转交 `ElForm` |
| `submit()` | 等同点提交按钮 |
| `getInitialValues()` | 当前的 reset 基准 |
| `addValidator(key, fn)` | 注册整表校验器：`fn(model)` 返回字符串或 `false` 即失败，失败项数组走 `validate-error`；同名 key 覆盖，返回值是注销函数（组合字段在卸载时自己调用）。`resetFields` 不会清空它们 |

## 出参是怎么算出来的

`getFieldFormatValue()` 遍历注册表里的每个字段：`ignore` 为真的路径直接从结果里删掉；其余值按 `valueType` 走格式分支——日期类按 `dateFormatter`（`'string'` 出字符串、`'number'` 出时间戳、函数自己定）。日期区间还会额外补出 `<路径>Start` 与 `<路径>End` 两个键，列上写了 `transform` 时以 `transform` 为准、不再补。最后 `omitNil` 打开时剪掉空值。`getFieldsValue()` 没有这些步骤，它就是 model 本身。

## 相关

- [Schema 驱动表单](./schema-form) —— `columns` 怎么变成字段
- [QueryFilter 查询表单](./query-filter) / [LightFilter 轻量筛选](./light-filter) —— 查询场景的两个包装
- [ModalForm / DrawerForm](./modal-form) —— 弹层里的表单
- [StepsForm 分步表单](./steps-form) —— 多份 ProForm 的串联
- [ProFormList 可增删表单](./form-list) —— 数组字段
- [ProFormDependency 联动](./form-dependency) —— 按其他字段重渲染
- [ProField 原子字段](./field) —— 控件与只读文本的实际渲染者
- [valueType 一览](../guide/value-type)
