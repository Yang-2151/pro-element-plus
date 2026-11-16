# FAQ

## 安装与引入

**Q：`Cannot find module '@yang-labs/pro-element-plus/style.css'`**
产物里的样式文件名固定为 `dist/style.css`，通过 `exports` 映射暴露为 `./style.css`。如果用的是 `< 0.1.0` 的旧包或自己搭的 CDN 版本，请确认文件确实存在；本地开发时先跑 `pnpm build`。

**Q：样式有了但颜色不对 / 组件是裸的**
`@yang-labs/pro-element-plus/style.css` 依赖 Element Plus 的 CSS 变量。必须在 `element-plus/dist/index.css` **之后**引入。

**Q：`element-plus` 能不能不装在 dependencies？**
不能。它是 `peerDependency`，ProElement 不打包它。你的应用必须自己安装并注册（`app.use(ElementPlus)` 或按需引入）。

**Q：需要 SSR（Nuxt）吗？**
组件本身是 SSR 安全的——所有 `document` / `localStorage` 访问都做了探测或延迟到客户端。但 `theme` token 写入 `documentElement`、全屏、列宽拖拽只在浏览器生效，Nuxt 中建议给 Pro 组件加 `<ClientOnly>`。

## 表格

**Q：`request` 每次都要返回 `{ data, success, total }` 吗？**
返回裸数组也可以，`total` 会退化成数组长度；只有需要后端分页时才必须给 `total`。

**Q：改了 `params` 不刷新？**
`params` 需要是**新的对象引用**才会触发（浅比较）。` reactive` 对象请用 `computed` 或展开成新对象：

```ts
const params = computed(() => ({ type: filter.type }))
```

**Q：翻页后选中丢失？**
默认行为。要保持跨页选中，用 `row-selection` 的 `preserveSelectedRowKeys: true`。

**Q：列设置持久化后新增的列不显示？**
`columnsState.persistenceKey` 会记住旧的显隐快照。给持久化状态设 `defaultValue`，或在列定义里用 `order` / `fixed` 明确位置；也可以在 `onColumnsStateChange` 里做迁移。

**Q：`sorter: true` 点了没反应？**
后端排序需要在 `request` 的第二个参数 `sort` 里取；前端排序请自己传 `sortBy`/`sortMethod`，ProElement 不猜测本地排序策略。

## 表单

**Q：`@finish` 不触发？**
Element Plus 校验失败时不会触发 `finish`，会触发 `finishFailed`。检查 `rules` 是否写在了 `formItemProps.rules` 上。

**Q：`valueType: 'select'` 的选项哪来？**
两条路：`valueEnum`（静态）或 schema 上的 `request`（异步，可配 `params`）。两者都给时 `request` 优先。

**Q：区间字段提交给后端是两个字段还是一个数组？**
默认一个数组（`[start, end]`）。想要拆开，用 `search.transform`：

```ts
{
  title: '创建时间',
  dataIndex: 'gmtCreate',
  valueType: 'dateTimeRange',
  search: {
    transform: (value) => ({ startTime: value[0], endTime: value[1] }),
  },
}
```

## valueType

**Q：怎么加一个项目内部的字段类型？**
用 `ProProvider` 的 `valueTypeMap`，见 [valueType 一览](./value-type#定制与扩展)。

**Q：`percent` 为什么提交的是 0.42 不是 42？**
这是它的定义：模型存小数，展示乘 100。要反过来请改用 `digit` + 自定义 `render`。

**Q：为什么我的 `valueEnum` 不生效？**
`dataIndex` 必须能取到值。嵌套字段写成 `['user', 'name']` 或 `'user.name'` 都支持；`valueType` 是选项类时，值类型要和 key 对得上（对象 key 一律按字符串比较）。

## 其它

**Q：产物为什么是一个 CSS 文件而不是按组件拆分？**
`sideEffects` 里已声明 CSS，一次引入即可；按组件拆 CSS 会让 Vite 5 的库模式产物不稳定，收益不抵成本。

**Q：如何只打包用到的组件？**
用具名导入（`import { ProTable } from '@yang-labs/pro-element-plus'`），JS 侧是 ESM + `sideEffects` 声明，能被正常 tree-shake；CSS 目前是整体引入。

**Q：版本策略？**
跟随 semver。`0.x` 期间允许在不 bump major 的情况下调整 schema 细节，每次破坏性变更都会在[更新日志](../changelog)里标注。
