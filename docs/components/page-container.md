# PageContainer 页面容器

`PageContainer` 是页面的头部 + 正文 + 页脚三段式容器，对应 ProComponents 的同名组件。单独用可以只做一个标题栏；放进 `ProLayout` 里，面包屑和页面标题会从外层菜单自动继承，一页代码都不用写。

### 页面头

<Demo src="page-container/basic" title="标题区" desc="title / subTitle / tooltip 组成标题块，extra 放操作按钮，content 放页面说明。" />

<<< ../demo/page-container/basic.vue

### 标签页

<Demo src="page-container/tabs" title="tabList 与 tabs" desc="两种写法分别对应 ProComponents 的经典 tabList 与新版 tabs 对象，正文由 default 插槽按选中项切换。" />

<<< ../demo/page-container/tabs.vue

### 配合 ProLayout

<Demo src="page-container/in-layout" title="继承菜单信息" desc="标题与面包屑都来自外层 ProLayout 的匹配结果；点面包屑会抛 menu-click，跳转仍由宿主处理。" :height="560" />

<<< ../demo/page-container/in-layout.vue

### 返回、面包屑与载入

<Demo src="page-container/header" title="header 配置" desc="header 内的字段优先级最高，带 onBack 即渲染返回箭头；breadcrumb 可传数组覆盖或 false 关闭；loading 会把正文换成骨架屏。" />

<<< ../demo/page-container/header.vue

## PageContainer

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 页面标题，不传时用外层 `ProLayout` 匹配到的菜单名 | `VNodeChild` | - |
| subTitle | 标题右侧的副文案 | `VNodeChild` | - |
| tooltip | 标题后的问号提示 | `string` | - |
| content | 标题下方的说明区，也可用 `#content` 插槽 | `VNodeChild` | - |
| extra | 右上角操作区，数组元素可为节点或返回节点的函数；`#extra` 插槽优先 | `Array<VNodeChild \| (() => VNodeChild)>` | - |
| footer | 底部固定条，`#footer` 插槽优先 | `VNodeChild` | - |
| header | 聚合配置 `{ title, subTitle, tooltip, breadcrumb, extra, onBack }`，优先级高于平铺 props | `PageContainerHeader` | - |
| breadcrumb | 面包屑，数组或 `{ items }` / `{ routes }`；`false` 关闭，不传则继承布局 | `BreadcrumbItem[] \| { items?; routes? } \| false` | 布局继承 |
| tabs | 新版标签配置 `{ items, activeKey, onChange, tabBarExtraContent }` | `PageContainerTabs` | - |
| tabList | 经典标签配置，`{ key, tab }` 里的 `tab` 即文案 | `PageContainerTabItem[]` | - |
| tabActiveKey | 受控选中，支持 `v-model:tab-active-key` | `string \| number` | - |
| onTabChange | 切换回调，也可用 `@tab-change` | `(key: string \| number) => void` | - |
| loading | 正文换成 `ProSkeleton type="DEFAULT"`（3 行） | `boolean` | `false` |
| ghost | 去掉头部卡片背景，适合嵌在 `ProCard` 里 | `boolean` | `false` |
| fixedHeader | 头部 `position: sticky` | `boolean` | `false` |
| childrenContent | 正文容器附加 `is-<value>` class，样式目前只提供了 `narrow`（900px 居中） | `string` | - |
| waterMarkProps | truthy 时整页包进 `WaterMark`（`zIndex` 默认 9） | `WaterMarkProps \| false` | - |
| onBack | 传入即渲染返回箭头，也可用 `@back` | `() => void` | - |

**事件**：`tab-change(key)`、`update:tabActiveKey(key)`、`back`
**插槽**：`header`（整块替换）、`title`、`content`、`extra`、`tabList`（整条替换）、`tabBarExtraContent`、`breadcrumbRender`（作用域 `{ items }`）、`footer`、`default`（正文）

取值优先级：`header.x` > 平铺 prop > 外层布局推导（仅 `title` / `breadcrumb`）；`title`、`content`、`extra`、`footer`、`breadcrumbRender` 这些同名插槽直接短路对应 props。

实例只 expose 了 `onTabChange(key)`，用于外部触发切换。

> **注意**：`back` 与 `tab-change` 编译后落在已声明的 `onBack` / `onTabChange` prop 上，实现里既 `emit` 又显式调用了这个 prop，因此处理函数会被调用两次；`update:tabActiveKey` 只走 emit，是一次。用 `header.onBack` 传回调则只有实现那一次调用。本页示例的处理函数都是幂等赋值。

## 标签与面包屑结构

```ts
interface PageContainerTabItem {
  key: string | number
  tab?: VNodeChild      // tabList 写法
  label?: VNodeChild    // tabs.items 写法
  icon?: ProLayoutIcon  // 走 ElTabs 的 label-icon
  disabled?: boolean
  closable?: boolean
}

interface BreadcrumbItem {
  title: VNodeChild
  path?: string   // 点击时回抛给布局的 menu-click
  href?: string   // 有 href 就保持原生链接，不拦截
}
```

`tabs.activeKey` 与 `tabList` 的 `tabActiveKey` 一样是受控值：不回填就不会切换。两者都不传时组件内部自管，开箱即用。

## 相关

- [ProLayout 布局](./layout) —— 提供面包屑、标题与 `menu-click`
- [ProSkeleton 骨架屏](./skeleton) —— `loading` 的实际渲染者
- [ProCard 卡片](./card) —— 配合 `ghost` 嵌在卡片里
- [数据请求契约](../guide/request)
