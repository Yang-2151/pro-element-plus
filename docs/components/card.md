# ProCard 卡片

`ProCard` 是页面分区的骨架：24 栏网格、可选头部、折叠、标签页与底栏操作。它本身不请求数据，只负责"把内容切成块"，所以嵌套、分栏、分组选择这些能力都做成了 props 而不是子组件。

### 头部与外观

<Demo src="card/basic" title="标题、副标题、提示与 extra" desc="头部四件套：title / sub-title / tooltip / extra。header-bordered 画分割线，bordered 画外框，hoverable 悬浮抬升阴影。" />

<<< ../demo/card/basic.vue

### 折叠、载入与底栏操作

<Demo src="card/interactive" title="collapsible / loading / actions" desc="collapsible 支持整块头部点击与仅图标点击两种热区；loading 可切骨架或遮罩；actions 是底栏等分操作。" />

<<< ../demo/card/interactive.vue

### 栅格、分栏与分割线

<Demo src="card/group" title="colSpan / split / ProCardGroup" desc="直接子卡片按父级的 24 栏网格排布：col-span 定宽，split 在兄弟之间画线，gutter 控制横纵间距（数组写法 [横向, 纵向]）。ProCardGroup 把子卡片变成可选项。" />

<<< ../demo/card/group.vue

### 头部标签页

<Demo src="card/tabs" title="tabs 与可编辑标签" desc="tabs.items 描述标签，第 i 个直接子 ProCard 即第 i 个面板，非激活面板不渲染。editable 时由 @tab-add / @tab-remove 回写数组。" />

<<< ../demo/card/tabs.vue

## ProCard

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 主标题 | `string \| VNode \| () => VNodeChild` | - |
| sub-title | 副标题，跟在主标题之后 | 同上 | - |
| tooltip | 标题后的问号提示，对象支持 `{ title, icon, overlayStyle, placement }` | `string \| object` | - |
| extra / header-extra | 头部右侧内容，`header-extra` 是兼容 ProComponents 的别名 | `string \| VNode \| () => VNodeChild` | - |
| actions | 底栏等分操作 `{ title, description, icon, onClick, disabled }` | `ProCardAction[]` | - |
| col-span | 在父级 24 栏网格中的宽度，`0` 直接隐藏；对象为响应式断点 | `number \| { xs, sm, md, lg, xl, xxl }` | - |
| direction | 子卡片排列轴，`'inherit'` 跟随父级 | `'row' \| 'column' \| 'inherit'` | `'inherit'` |
| wrap | 允许子卡片换行到下一网格行 | `boolean` | `false` |
| gutter | 子卡片间距，单值两轴相同，数组为 `[横向, 纵向]` | `number \| [number, number]` | `0` |
| split | 子卡片之间画分割线，`true` 等于 `'vertical'` | `boolean \| 'vertical' \| 'horizontal'` | `false` |
| bordered | 外边框 | `boolean` | `false` |
| header-bordered | 头部分割线，`'both'` 上下都画 | `boolean \| 'header' \| 'both'` | `false` |
| collapsible | `true` 整个头部可点，`'icon'` 仅箭头，`'header'` 仅标题文字 | `boolean \| 'icon' \| 'header'` | `false` |
| collapsed / default-collapsed | 折叠态，配合 `v-model:collapsed`；后者是初始值 | `boolean` | `false` |
| ghost | 透明卡片：无背景、边框、阴影与正文内边距 | `boolean` | `false` |
| hoverable | 悬浮抬升阴影 | `boolean` | `false` |
| loading | `true`/`'Skeleton'` 渲染骨架，`'Spin'` 在原内容上盖遮罩 | `boolean \| 'Skeleton' \| 'Spin'` | `false` |
| checked / on-checked-change | 可选中卡片的状态，配合 `v-model:checked` | `boolean` | - |
| type | `'inner'` 为嵌套样式：着色背景、浅头部、无正文内边距 | `'default' \| 'inner'` | `'default'` |
| size | 密度 | `'small' \| 'default'` | `'default'` |
| layout | `'center'` 让正文水平居中 | `'default' \| 'center'` | `'default'` |
| tabs | 头部标签条 `{ items, activeKey, onChange, editable, addIcon, tabBarExtraContent, type }` | `ProCardTabs` | - |
| active-key | 受控激活标签，`v-model:active-key` | `string \| number` | - |
| cover | 正文上方的封面，字符串按图片地址处理 | `string \| VNode \| () => VNodeChild` | - |
| col-style / header-style / body-style | 分别写入根节点、头部、正文的行内样式 | `CSSProperties` | - |
| header-class / body-class | 分别写入头部、正文的类名 | `string \| object \| array` | - |
| value / disabled | 作为 `ProCardGroup` 选项时的标识与禁用 | `string \| number` / `boolean` | - |

**事件**：`collapse`、`update:collapsed`、`checked-change`、`update:checked`、`tab-change`、`tab-click`、`tab-add`、`tab-remove`、`update:activeKey`、`update:modelValue`
**插槽**：`default`、`title`、`subTitle`、`extra`、`header`（整块替换头部）、`tabsExtra`、`actions`、`loading`（作用域 `{ mode }`）、`cover`

插槽优先级高于同名 prop。`tabs.items` 的 `key` 与子卡片顺序一一对应，`icon` 传组件或图标名字符串，`closable` 只影响单个标签是否带关闭按钮。

## ProCardGroup

外层是一个 `type="inner"` 的 ProCard，内部子卡片变成可选项。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title / sub-title / extra / actions | 透传给外层卡片 | 同 ProCard | - |
| col-span | 外层卡片在父网格中的宽度 | `number \| object` | - |
| type | 外层卡片样式 | `'default' \| 'inner'` | `'inner'` |
| bordered | 外层边框 | `boolean` | `false` |
| direction / wrap / gutter / split | 子卡片排布，默认横向、可换行、间距 12 | 同 ProCard | `'row' / true / 12 / false` |
| selectable | 子卡片是否作为选项参与选择 | `boolean` | `true` |
| multiple | 多选，绑定值变成数组 | `boolean` | `false` |
| value / model-value / default-value | 受控与非受控取值 | `string \| number \| array` | - |
| on-change | 选中回调，等价 `@change` | `(value) => void` | - |

**事件**：`change`、`update:value`、`update:modelValue`

## ProCardDivider

`split` 只画在兄弟卡片之间；需要手工插入一条线时用 `ProCardDivider`。它自身占 1 栏，所以两侧 `col-span` 相加留到 23。

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 线的方向 | `'vertical' \| 'horizontal'` | `'vertical'` |

## 相关

- [StatisticCard 统计卡片](./statistic-card)
- [CheckCard 可选卡片](./check-card)
- [PageContainer 页面容器](./page-container)
- [ProDescriptions 描述列表](./descriptions)
