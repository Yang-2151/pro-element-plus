# StepsForm 分步表单

`StepsForm` 把「一条 `ElSteps` 步骤条 + 每步一份独立表单 + 上一步 / 下一步 / 完成」这套流程固化下来。它本身不是表单：每个 `<StepsForm.StepForm>`（组件名 `ProFormStep`）内部都是一份完整的 `ProForm`，拥有自己的 model、校验与实例，`StepsForm` 只负责当前步、值累积和导航。

点「下一步」时只会校验并提交当前这一步：先跑该步 `ElForm` 的校验，再把 `getFieldFormatValue()` 的结果深合并进累积值，然后才调用这一步声明的 `on-finish`；返回 `false` 会停在原地。最后一步点「完成」才触发 `StepsForm` 自己的 `on-finish`，拿到的是所有步骤合并后的对象。

### 步骤配置与累积值

<Demo src="steps-form/basic" title="title / description / columns + 每步 on-finish" desc="每个 StepForm 就是一个 ProForm：title 与 description 进步骤条，columns 是这一步的 schema，插槽字段排在 columns 之前。步内 on-finish 只拿到本步的值，返回 false 就留在本步；@step-finish 的 formData 是到目前为止合并出来的累计值。:submitter=false 关掉这一步自带的 重置/提交，只留底部的导航对。" />

<<< ../demo/steps-form/basic.vue

### 导航对与步骤条重写

<Demo src="steps-form/submitter" title="submitter / steps-render / steps-form-render" desc="submitter 为 false 时整排导航按钮消失；对象形式改 prevText / nextText / submitText，或用 render 完全接管（第一个参数是现成的 prev、next 两个节点，第二个参数等价于点下一步）。steps-render 包住 ElSteps，steps-form-render 包住整个表单——注意它拿到的 form 节点已经含导航对。direction=vertical 走竖排，clickable=false 后点步骤条不再跳步。" />

<<< ../demo/steps-form/submitter.vue

### 受控当前步与命令式跳步

<Demo src="steps-form/controlled" title="v-model:current 与 next / prev / goTo / reset" desc="current 支持 v-model:current；外部直接改写只影响显示，不会补发 change 与 on-steps-change，也不会更新「已访问过」的边界。组件 expose 出 next / prev / goTo / reset：goTo 传步序号或步骤的 name，但往前跳只能跳到已经走过的步，reset 会清空累计值、把每步表单 resetFields 并回到第 0 步。" />

<<< ../demo/steps-form/controlled.vue

## StepsForm

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| current | 当前步序号，支持 `v-model:current`；由外部直接改写时不会补发事件 | `number` | - |
| default-current | 非受控时的初始步号 | `number` | `0` |
| direction | 步骤条排列，同时写进根节点类名 `pro-steps-form--{direction}` | `'horizontal' \| 'vertical'` | `'horizontal'` |
| size | 传给 `ElSteps` 的尺寸，只有 `small` 会生效 | `'small' \| 'default'` | - |
| clickable | 点步骤条头部是否跳步；只能跳到已经走过的步 | `boolean` | `true` |
| submitter | 导航对配置，`false` 整排移除，见下 | `false \| ProFormStepsSubmitter` | `{}` |
| steps-render | 重写步骤条头部 `(dom, { current }) => VNodeChild` | `function` | - |
| steps-form-render | 包住整个表单与动作区 `(form, actions) => VNodeChild`；`form` 里已含导航对 | `function` | - |
| on-finish | 最后一步提交后执行 `(values) => …`，返回 `false` 视为失败（本步不会再前进） | `(values: Record<string, any>) => Promise<boolean \| void> \| boolean \| void` | - |
| on-steps-change | 内部切步（含 `reset()`）后执行 `(current) => void` | `function` | - |
| layout / grid / row-props / col-props / label-width / date-formatter / readonly / disabled | 源码声明了这些「转发给每一步」的表单布局 props，但 `StepsForm` 的 setup 从未读取它们，实际不生效；请写在每个 `ProFormStep` 上 | - | - |

**事件**：`update:current`（内部切步时）、`change`（内部切步后的步号）、`step-finish`（`{ current, values, formData }`）、`validate-error`（本步 `ElForm` 校验失败的原始错误）
**回调 props**：`onFinish`、`onStepsChange`——这两个是声明在 props 上的函数，写成 `:on-finish`、`:on-steps-change` 即可；`emits` 里还列了 `finish`，但源码从未 `emit('finish')`，`@finish` 不会被触发
**插槽**：`default`（只放 `StepsForm.StepForm`；其他节点会被塞进 `.pro-steps-form__body` 里常驻显示）

## ProFormStep（`StepsForm.StepForm`）

组件的 `name` 是 `ProFormStep`，挂在 `StepsForm.StepForm` 上（`src/form/index.ts` 里 `StepsForm = Object.assign(withInstall(...), { StepForm: ProFormStep })`）。它自己不渲染表单结构，而是把 props 转给内部那份 `ProForm`，并注册进外层 `StepsForm`。脱离 `StepsForm` 单独使用时，它退化成一份普通 `ProForm`（始终可见）。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 步骤条标题，缺省显示步序号 | `string` | - |
| description | 标题下的说明行，转给 `ElStep` 的 `description` | `string` | - |
| sub-title | 声明了并透传给 `ElStep`，但 Element Plus 的 `ElStep` 只有 `title` / `icon` / `description` / `status` 四个属性，因此不会渲染出来 | `string` | - |
| status | 强制该步状态，不写时由 `ElSteps` 的 `active` 推导 | `'wait' \| 'process' \| 'finish' \| 'error'` | - |
| name | 步骤的稳定标识，供 `goTo(name)` 使用 | `string` | - |
| columns | 这一步的 schema 字段，契约与 `ProForm columns` 相同 | `ProColumns[]` | - |
| initial-values | 这一步的初始值（也是它 `resetFields` 的基线） | `Record<string, any>` | - |
| layout / grid / row-props / col-props / label-width | 转发给内部 `ProForm` 的布局配置 | 同 `ProForm` | - |
| date-formatter | 转发给内部 `ProForm`，决定日期型值的出口格式 | `'string' \| 'number' \| function` | `'string'` |
| submitter | `false` 关掉这一步自己的 重置/提交 对；导航交给 `StepsForm` 的底部动作 | `false \| ProFormSubmitterProps` | `{}`（会显示） |
| readonly / disabled | 转发给内部 `ProForm` | `boolean` | `false` |
| on-finish | 离开本步（点下一步 / 最后一步点完成）时执行，入参是本步的格式化值；返回 `false` 停在原地 | `(values: Record<string, any>) => …` | - |
| form-ref | 拿到这一步的 `ProFormInstance` | `(instance: ProFormInstance) => void` | - |

**插槽**：`default`（字段，排在 `columns` 生成的字段之前）、`empty`（无内容时）、`submitter`（覆盖本步的 重置/提交 对）、`footer`（本步表单之后）——四个插槽都直接转给内部 `ProForm`。

## submitter（导航对）

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| prevText | 上一步文案 | 语言包 `form.step.prev`（上一步） |
| nextText | 下一步文案 | 语言包 `form.step.next`（下一步） |
| submitText | 最后一步的文案 | 语言包 `form.step.done`（完成） |
| render | `(dom: { prev, next }, onSubmit) => VNodeChild`，完全接管这一排；`onSubmit` 等价于点下一步 | - |

第 0 步不渲染「上一步」节点（`dom.prev` 为 `null`）；最后一步的 `next` 节点就是提交按钮，`loading` 绑定在它身上。

## 命令式句柄

`StepsForm` 通过 `expose` 暴露：

| 方法 / 字段 | 说明 |
| --- | --- |
| `next()` / `submit()` | 校验并提交当前步，通过则前进；最后一个步执行整体 `onFinish` |
| `prev()` | 直接回到上一步，不做校验 |
| `goTo(target)` | 跳到步序号或步骤 `name`；往前跳会被「已访问过的最大步」夹住 |
| `reset()` | 清空累计值与访问记录，逐步 `resetFields()`，回到第 0 步 |
| `current` | 当前步（可写，写入走内部 `setCurrent`，会发事件） |
| `formData` | 到当前为止合并出来的累计值 |
| `steps` | 注册表，每项是 `{ props, form }`，`form` 是该步的 `ShallowRef<ProFormInstance>` |

`steps` 的顺序就是子组件的注册顺序，动态增删步骤会让其余步骤的下标跟着移动；非当前步只是加 `is-hidden` 类隐藏，组件不卸载，所以值不会丢。

## 值是怎么累积的

1. 点下一步 → 当前步 `ElForm.validate()`，失败发 `validate-error` 并停下。
2. 取 `getFieldFormatValue()`（受该步 `date-formatter`、字段 `ignore` 影响），与已有累计值 `mergeDeep` 合并。
3. 调该步 `on-finish(values)`；返回 `false` 立刻中止，累计值已经写入但不会前进。
4. 发 `step-finish({ current, values, formData })`。
5. 不是最后一步 → `setCurrent(current + 1)`，发 `change` 与 `on-steps-change`；是最后一步 → 用累计值调 `StepsForm` 的 `on-finish`，返回 `false` 只是中止，界面仍停在最后一步。

累计值是深合并的：不同步骤写不同字段时互不覆盖，同名字段后一步会盖掉前一步。

## 相关

- [ProForm 表单](./form)
- [Schema 驱动表单](./schema-form)
- [ModalForm / DrawerForm](./modal-form)
- [ProFormList 可增删表单](./form-list)
- [ProFormDependency 联动](./form-dependency)
- [valueType 一览](../guide/value-type)
