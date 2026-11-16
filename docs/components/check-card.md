# CheckCard 可选卡片

`CheckCard` 是"能被选中的卡片"：单选、多选、仅一个、整组禁用都由 `CheckCardGroup` 统一管。`ProCard` 的 `selectable` 走的是同一套上下文，样式则与卡片列表、规格选择器共用。

### 单卡

<Demo src="check-card/basic" title="选中态与受控 v-model" desc="v-model:checked 或 model-value 都能受控；checked-color 换选中描边与角标色；type=&quot;pure&quot; 只描边、不画盒子。" />

<<< ../demo/check-card/basic.vue

### 分组选择

<Demo src="check-card/group" title="only-one / multiple / disabled" desc="only-one 始终保留一个选中，再点当前项不清空；multiple 的绑定值是数组；disabled 让整组失效，default-value 提供非受控初始值。" />

<<< ../demo/check-card/group.vue

### 数据驱动

<Demo src="check-card/options" title="options 数组" desc="不写子组件时由 options 渲染，字段与卡片 props 同名；avatar / extra / content 接受字符串、VNode 或返回节点的函数。" />

<<< ../demo/check-card/options.vue

## CheckCard

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 上报给分组的标识，缺省用卡片在分组里的序号 | `string \| number` | - |
| checked / model-value | 选中态，`v-model:checked` 或 `v-model` | `boolean` | - |
| disabled | 不可选 | `boolean` | `false` |
| loading | 正文换成骨架 | `boolean` | `false` |
| bordered | 外边框，默认开启 | `boolean` | `true` |
| cover | 头部上方的封面图或节点 | `string \| VNode \| () => VNodeChild` | - |
| header | 整块替换由 avatar + title 生成的头部 | 同上 | - |
| avatar | 头部左侧头像，字符串按图片地址 | 同上 | - |
| title / description | 标题与副文案 | 同上 | - |
| extra | 头部右侧内容 | 同上 | - |
| content | 正文，`default` 插槽的替代写法 | 同上 | - |
| checked-color | 选中时的描边与角标色 | `string` | 主题主色 |
| type | `'card'` 画盒子，`'pure'` 只染边框 | `'card' \| 'pure'` | 继承分组 `'card'` |
| size | 密度 | `'small' \| 'default' \| 'large'` | 继承分组 |
| col-span | 在分组 24 栏网格中占几栏 | `number` | 继承分组 |
| on-click / on-change | 点击与选中变化，也可用 `@click` / `@change` | `(e) => void` / `(checked) => void` | - |

**事件**：`change`、`click`、`update:checked`、`update:modelValue`
**插槽**：`default`、`header`、`avatar`、`title`、`description`、`extra`、`content`、`footer`、`cover`

## CheckCardGroup

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value / model-value / default-value | 受控与非受控取值；`multiple` 时为数组 | `string \| number \| array` | - |
| multiple | 允许多选 | `boolean` | `false` |
| only-one | 单选且不可清空，优先级高于 `multiple` | `boolean` | `false` |
| options | 用数据渲染卡片，替代默认插槽 | `ProCheckCardOption[]` | - |
| type | 下发给每个子卡片 | `'card' \| 'pure'` | `'card'` |
| size | 下发给每个子卡片 | `'small' \| 'default' \| 'large'` | `'default'` |
| bordered | 下发给每个子卡片 | `boolean` | `true` |
| disabled | 整组失效 | `boolean` | `false` |
| col-span | 每张卡片占的栏数 | `number` | - |
| gap | 卡片间距，支持数字、字符串或 `[横向, 纵向]` | `number \| string \| array` | `12` |
| on-change | 选中回调，等价 `@change` | `(value) => void` | - |

**事件**：`change`、`update:value`、`update:modelValue`

`ProCardGroup` 是同一交互的另一套实现：它把直接子 `ProCard` 变成选项（`selectable`），带完整的卡片外观但没有选中角标；需要在表单里做"卡片式单选/多选"时，`CheckCardGroup` 配 `valueType="radio"` / `"checkbox"` 的字段更接近 ProComponents。

## 相关

- [ProCard 卡片](./card)
- [ProForm 表单](./form)
- [valueType 一览](../guide/value-type)
