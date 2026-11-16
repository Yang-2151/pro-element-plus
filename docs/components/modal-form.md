# ModalForm / DrawerForm 弹层表单

`ModalForm` 是「`ElDialog` + `ProForm`」，`DrawerForm` 是「`ElDrawer` + `ProForm`」：两者由同一个 `createOverlayForm` 工厂产出，除了承载的浮层组件与各自的尺寸属性外，props、事件、插槽完全一致，所以放在同一页里讲。

它们解决的是同一类问题：入口按钮点开后填一张表，提交成功就把浮层关掉。于是这里多出一条普通表单没有的契约——`on-finish` 的返回值决定浮层是否关闭，而关闭后填过的值默认不保留。

### 基础用法

<Demo src="modal-form/basic" title="trigger / on-finish / submitter" desc="trigger 传一个节点，点它即打开；onFinish 返回非 false 的结果就关闭并同步 v-model。submitter.searchConfig 换掉底部两个按钮的文案，open-change 把显隐状态发出来。" />

<<< ../demo/modal-form/basic.vue

### 受控与驳回

<Demo src="modal-form/controlled" title="v-model / onFinish 返回 false / submitTimeout" desc="外部改 visible 也能开关。onFinish 返回 false 时浮层留在原地、值也不丢；submitTimeout 让关闭动作多等若干毫秒，好让按钮上的载入态看得见。modalProps 里的 closeOnClickModal 被置为 false，点遮罩不会误关。values-change 发的是整份快照。" />

<<< ../demo/modal-form/controlled.vue

### 布局与底部按钮

<Demo src="modal-form/grid" title="layout / grid / col-props / submitter.render" desc="grid 打开后字段落在 ElRow 里，col-props、row-props 控制每格宽度与间距；label-width 只在 horizontal 这类左右布局下生效。readonly、disabled 整体下发给内层表单。submitter.render 收到内置的提交、重置两个按钮，可以直接换一种摆法。" />

<<< ../demo/modal-form/grid.vue

### DrawerForm

<Demo src="modal-form/drawer" title="size / direction / drawer-props" desc="DrawerForm 用 size 控制抽屉宽高、用 direction 选择出边，drawer-props 透传给 ElDrawer，其余契约与 ModalForm 相同。preserve-values-on-close 打开后关闭不再重建表单，填过的值重开还在。" />

<<< ../demo/modal-form/drawer.vue

## ModalForm

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 浮层显隐。这个组件没有 `visible` prop，双向绑定统一走 `v-model` | `boolean` | `false` |
| title | 浮层标题 | `string` | - |
| width | 对话框宽度，`600` 或 `'50%'`（仅 ModalForm） | `string \| number` | - |
| size | 抽屉尺寸，`'40%'` 或 `480`（仅 DrawerForm） | `string \| number` | - |
| direction | 抽屉出边（仅 DrawerForm） | `'ltr' \| 'rtl' \| 'ttb' \| 'btt'` | `'rtl'` |
| columns | schema 驱动的字段，规则与 `ProForm` 的 `columns` 相同 | `ProColumns` | - |
| trigger | 打开浮层的节点。它被包在一个 `span` 里，点这个 `span` 的任意位置都会打开；不想要这层包装就用 `trigger` 插槽 | `VNodeChild` | - |
| on-finish | 提交回调，返回 `false`（或 resolve 出 `false` 的 Promise）时浮层保持打开，其余结果一律关闭 | `(values) => boolean \| void \| Promise<boolean \| void>` | - |
| modal-props | 透传给 `ElDialog` 的属性，在 `title`、`width`、`appendToBody` 之后展开，因此能覆盖它们（仅 ModalForm） | `Record<string, any>` | - |
| drawer-props | 透传给 `ElDrawer` 的属性，展开时机同上（仅 DrawerForm） | `Record<string, any>` | - |
| layout | 表单布局 | `'horizontal' \| 'vertical' \| 'inline' \| 'top'` | `'horizontal'` |
| grid | 字段走 24 栅格 | `boolean` | `false` |
| row-props | 栅格下 `ElRow` 的属性（内置 `gutter: 16`） | `Record<string, any>` | - |
| col-props | 栅格下每个字段的 `ElCol` 属性 | `Record<string, any>` | `{ span: 8 }` |
| label-width | 标签列宽度；`vertical`、`top` 布局下不生效 | `string \| number` | `'120px'` |
| submit-timeout | 调用 `onFinish` 前额外等待的毫秒数，用来让按钮载入态有处可现 | `number` | - |
| hide-footer | 去掉底部按钮，此时只能从表单内部提交 | `boolean` | `false` |
| preserve-values-on-close | `false`（默认）在关闭时重建内层表单，值回到 `initial-values` 与列上的 `initialValue`；`true` 保留填写 | `boolean` | `false` |
| initial-values | 表单初值 | `Record<string, any>` | - |
| submitter | 底部按钮配置，`false` 效果同 `hide-footer` | `false \| ProFormSubmitterProps` | `{}` |
| readonly | 内层表单整体只读 | `boolean` | `false` |
| disabled | 内层表单整体禁用 | `boolean` | `false` |
| date-formatter | `onFinish` 收到的日期值格式 | `'string' \| 'number' \| 'date' \| 'datetime' \| 'time' \| (value, type) => any` | `'string'` |

**事件**：`update:modelValue(visible)`、`open-change(visible)`、`values-change(values)`（整份快照，不是差量）、`validate-error(error)`
**插槽**：`trigger`（作用域 `{ open }`）、`default`（表单内容，栅格模式下直接落在 `ElRow` 里）、`header` / `title`（原样转给 `ElDialog` / `ElDrawer` 的同名插槽）

实例 expose `{ formInstance, submit, reset, setVisible, visible }`：前两个是内层 `ProFormInstance` 与它的快捷提交 / 重置，`setVisible(next)` 等价于改 `v-model`。

浮层打开时组件还会渲染一对带 `pro-overlay-form__cancel` / `pro-overlay-form__ok` 类名的快捷按钮（文案取 locale 的 `form.modal.cancelText` / `okText`，抽屉是 `form.drawer.*`），库内没有为它们准备隐藏样式，需要时按这两个类名自行处理。

## 打开与关闭

`trigger`、`trigger` 插槽、外部改 `v-model`、点浮层自带的关闭按钮，四条路都汇到同一个 `setVisible`：它同时发 `update:modelValue` 与 `open-change`，所以受控与非受控写法都能用。

`onFinish` 只有在整条校验链走完之后才会被调用：

1. `submit()`（底部按钮、`formInstance.submit()` 或表单内的回车）触发内层 `ProForm.handleSubmit`；
2. `validate()` + 瞬时校验器，失败只发 `validate-error`，到此为止；
3. 通过后取 `getFieldFormatValue()` 作为载荷，依次走 `submit`、`finish` 两个钩子，这里由 `onFinishHandler` 接手；
4. `submitTimeout` 有值就先 `sleep`，然后调用 `onFinish(values)`；
5. 结果 `=== false` → 留在浮层里（值还在，可以改完再提）；其余（包括 `undefined`、`true`、Promise resolve 出的任何非 `false` 值）→ 关闭。

关闭之后按 `preserve-values-on-close` 决定要不要把内层表单换 key 重建。`onFinish` 里抛错不会走到关闭，但也不会退回编辑态——按钮的载入态在 `finally` 里清掉。

## submitter

底部这一对按钮复用表单家族的 submitter 配置：

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| searchConfig.submitText / resetText | 两个按钮的文案 | locale `form.submit` / `form.reset` |
| searchConfig.submitTooltip / resetTooltip | 包一层 `ElTooltip` 的提示文案 | - |
| submit-button-props / reset-button-props | 透传给两个 `ElButton` 的属性 | - |
| render | `(submitDom, resetDom, config) => VNodeChild`，拿到现成的两个按钮重新排版 | - |
| align | 只会追加到 `.pro-form__submitter--left/right` 类名上，库内暂无对应样式 | `'left'` |

重置按钮走 `formInstance.resetFields()`，回到的是 `initial-values` 与列上的 `initialValue`；提交按钮走 `formInstance.submit()`，因此每次都会重新校验。`hide-footer` 与 `submitter: false` 都是整块 footer 不渲染（`submitter: false` 时表单内部也不会出现按钮，因为内层 `ProForm` 一直是 `submitter: false`）。

## ModalForm 与 DrawerForm

| 维度 | ModalForm | DrawerForm |
| --- | --- | --- |
| 承载组件 | `ElDialog` | `ElDrawer` |
| 尺寸属性 | `width` | `size` + `direction` |
| 透传属性 | `modal-props` | `drawer-props` |
| 快捷按钮文案 | locale `form.modal.*` | locale `form.drawer.*` |
| 根类名 | `pro-modal-form` | `pro-drawer-form` |

其余（`v-model`、`trigger`、`on-finish`、`grid` / `layout`、`submitter`、`preserve-values-on-close`、事件与插槽、expose 的实例方法）两者逐字相同。需要更多自定义浮层行为时，`createOverlayForm(config)` 就是这个工厂本身，传入另一个 Element Plus 浮层组件即可再造一个。

## 相关

- [ProForm 表单](./form)
- [Schema 驱动表单](./schema-form)
- [StepsForm 分步表单](./steps-form)
- [ProFormList 可增删表单](./form-list)
- [ProFormDependency 联动](./form-dependency)
- [QueryFilter 查询表单](./query-filter)
