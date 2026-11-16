# StatisticCard 统计卡片

`Statistic` 只渲染一个带千分位的数字，`StatisticCard` 把它装进卡片并加上图表、脚注和分组能力。指标看板通常由 `StatisticCardGroup`（或一张 `:columns="n"` 的 StatisticCard）铺出一排数字卡。

### Statistic 与单卡

<Demo src="statistic-card/basic" title="内置格式化与 formatter" desc="precision 固定小数位，prefix / suffix 补单位，group-separator 控制千分位；formatter 拿到原始 value，返回字符串或 VNode 即完全接管渲染。" />

<<< ../demo/statistic-card/basic.vue

### 分组列布局

<Demo src="statistic-card/group" title="columns 与 StatisticCardGroup" desc="columns 把直接子统计卡片等分成 n 栏；StatisticCardGroup 是同一件事的显式组件，split 决定列间是否画线。" />

<<< ../demo/statistic-card/group.vue

### 图表位置

<Demo src="statistic-card/chart" title="chart 插槽与 chart-placement" desc="图表由外部图表库或纯 SVG 提供，这里用手写折线演示，避免示例引入依赖。chart-placement 支持 left / right / top / bottom。" />

<<< ../demo/statistic-card/chart.vue

## Statistic

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 数字上方的说明 | `string \| VNode \| () => VNodeChild` | - |
| value | 数值，也可以交给 formatter 处理的任意值 | `number \| string` | - |
| precision | 固定小数位 | `number` | - |
| formatter | 接管数值渲染 | `(value) => string \| number \| VNodeChild` | - |
| prefix / suffix | 前后缀，如 `￥` 与 `%` | `string` | - |
| group-separator | 千分位分隔符 | `boolean` | `true` |
| loading | 用一行骨架替代数字 | `boolean` | `false` |
| style / value-style | 数值行与数值文字的行内样式 | `CSSProperties` | - |
| class-name | 数值行的类名 | `string \| object \| array` | - |

**插槽**：`title`、`content`（替换数值节点）

## StatisticCard

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| statistic | 数字区块 `{ title, value, precision, formatter, prefix, suffix, groupSeparator, loading, style, className }` | `ProStatistic` | - |
| chart | 图表节点，`chart` 插槽是 Vue 原生写法 | `VNode \| () => VNodeChild` | - |
| chart-placement | 图表相对数字的位置 | `'left' \| 'right' \| 'top' \| 'bottom'` | `'right'` |
| footer | 固定在正文下方的脚注 | `string \| VNode \| () => VNodeChild` | - |
| columns | 把直接子统计卡片等分成 n 栏 | `number` | - |
| loading | 整卡骨架 | `boolean` | `false` |
| actions | 底栏等分操作，透传给内部卡片 | `ProCardAction[]` | - |
| bordered | 外边框，默认开启（与 ProComponents 一致） | `boolean` | `true` |
| size | 密度 | `'small' \| 'default'` | `'default'` |
| title / sub-title / tooltip / extra | 头部，含义同 ProCard | 同 ProCard | - |
| col-span / hoverable / ghost / type | 网格宽度、悬浮、透明与嵌套样式 | 同 ProCard | - |
| checked / on-checked-change | 可选中统计卡 | `boolean` / `(checked) => void` | - |

**事件**：`checked-change`、`update:checked`
**插槽**：`default`、`chart`、`footer`、`cover`、`header`、`tabsExtra`、`content`

`default` 插槽的内容排在数字下方，与 `statistic` 的数值、`footer` 互不覆盖。

## StatisticCardGroup

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 等分栏数，内部换算成子卡片的 `col-span` | `number` | `2` |
| title / extra | 分组标题与右侧内容 | 同 ProCard | - |
| gutter | 子卡片间距，数组为 `[横向, 纵向]` | `number \| [number, number]` | `0` |
| split | 列间分割线 | `boolean \| 'vertical' \| 'horizontal'` | `'vertical'` |
| bordered | 外边框 | `boolean` | `false` |
| col-span | 分组自身在父网格中的宽度 | `number \| object` | - |
| wrap | 子卡片换行 | `boolean` | `true` |

## 相关

- [ProCard 卡片](./card)
- [ProDescriptions 描述列表](./descriptions)
- [valueType 一览](../guide/value-type)
