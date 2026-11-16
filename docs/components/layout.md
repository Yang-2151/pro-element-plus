# ProLayout 布局

`ProLayout` 是应用外壳：侧边菜单、顶栏、内容区、页脚，外加移动端抽屉与设置抽屉。它**不依赖 vue-router**——选中态、面包屑、页面标题全部由 `path` 与菜单树做最长前缀匹配推导出来，点击菜单只抛出 `menu-click`，跳转交给你自己。推导结果会通过 `provide` 传给内层的 [PageContainer](./page-container)，页面因此不需要写任何面包屑接线。

### 基础用法

<Demo src="layout/basic" title="侧栏布局" desc="菜单树 + path 驱动选中；hideInMenu 的节点仍留在数据里，只是不渲染。" :height="560" />

<<< ../demo/layout/basic.vue

### 布局模式

<Demo src="layout/modes" title="四种模式" desc="side / top / mix / split，以及 contentWidth、fixedHeader、siderWidth 的组合。" :height="640" />

<<< ../demo/layout/modes.vue

`top-menu` 是 `top` 的别名，`split` 是 `mix + splitMenus`。归一化后实际只有三种：`side`、`top`、`mix`，`layout-change` 抛出的就是这个结果。

### 异步菜单

<Demo src="layout/menu" title="menu.request" desc="服务端菜单整体替换静态树；第二个入参是静态树，常用于拼接。切换 params 会重新请求。" :height="560" />

<<< ../demo/layout/menu.vue

### 区域自定义

<Demo src="layout/slots" title="插槽与渲染函数" desc="同名插槽与 render prop 并存，插槽提供默认节点，render prop 拿到它做二次包装。" :height="600" />

<<< ../demo/layout/slots.vue

## ProLayout

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 产品名，渲染在 logo 右侧 | `string` | - |
| logo | logo。**字符串按图片地址处理**，图标请用组件 / VNode / 渲染函数或 `#logo` 插槽 | `string \| Component \| VNode \| () => VNodeChild` | - |
| layout | 布局模式，未传时取 settings | `'side' \| 'top' \| 'top-menu' \| 'mix' \| 'split'` | settings（`'side'`） |
| navTheme | 主题。`dark` / `realDark` 会给 `<html>` 加暗色 class，是全局副作用 | `'light' \| 'dark' \| 'realDark'` | settings（`'light'`） |
| contentWidth | 内容区最大宽度，`Wide` 为 1200px，数字直接作 `max-width` | `'Fluid' \| 'Wide' \| number` | settings（`'Fluid'`） |
| fluid | 内容铺满视口，忽略 `contentWidth` | `boolean` | `false` |
| fixedHeader | 顶栏吸顶 | `boolean` | settings（`false`） |
| fixSiderbar | 侧栏吸顶 | `boolean` | settings（`true`） |
| splitMenus | `mix` 下侧栏只显示当前一级菜单的子树 | `boolean` | `mode === 'mix'` |
| bgLayout | 外壳加一层主题渐变底色 | `boolean` | `false` |
| siderWidth | 侧栏展开宽度，收起后固定 64px | `number` | `208` |
| menuData | 菜单树，等价于 `menu.data` | `MenuDataItem[]` | - |
| menu | 菜单行为配置 | `ProMenuConfig` | `{}` |
| path | 当前路径，决定选中链、面包屑与页面标题 | `string` | `window.location.pathname` |
| location | 路由对象式当前路径，取 `pathname` → `path` → `fullPath` | `string \| { pathname?; path?; fullPath? }` | - |
| matchMenuKeys | 受控选中链，覆盖 `path` 推导 | `string[]` | - |
| selectedKeys | 受控选中项，只取第一项 | `string[]` | - |
| menuProps | 合并进内部 `ElMenu` 的 props | `Record<string, any>` | - |
| collapsed | 受控收起，对应 `v-model:collapsed`；不传时由内部维护 | `boolean` | - |
| defaultCollapsed | 非受控初始是否收起 | `boolean` | `false` |
| onCollapse | 收起回调，`type` 标明来源 | `(collapsed: boolean, type: 'menu' \| 'responsive') => void` | - |
| disableMobile | 永不切换到移动端抽屉（纯桌面后台） | `boolean` | `false` |
| mobileBreakpoint | 移动端判定宽度 | `number` | `768` |
| collapsedButtonRender | 收起按钮，`false` 移除 | `false \| (props, defaultDom) => VNodeChild` | - |
| headerRender | 替换整个头部 | `(props, defaultDom) => VNodeChild` | - |
| menuRender | 替换整个侧栏 | `(props, defaultDom) => VNodeChild` | - |
| footerRender | 页脚，`false` 或返回空则不渲染 | `false \| (props, defaultDom) => VNodeChild` | - |
| menuHeaderRender | 侧栏顶部品牌区，签名 `(logo, title, props)` | `false \| (logo, title, props) => VNodeChild` | - |
| headerTitleRender | 同上，`menuHeaderRender` 未传时生效 | `false \| (logo, title, props) => VNodeChild` | - |
| rightRender | 头部右侧内容区 | `(props, defaultDom) => VNodeChild` | - |
| actionsRender | 头部操作区 | `(props, defaultDom) => VNodeChild` | - |
| headerContentRender | 顶栏下方整条 | `(props, defaultDom) => VNodeChild` | - |
| menuExtraRender | 侧栏菜单下方 | `(props, defaultDom) => VNodeChild` | - |
| breadcrumbRender | 布局级面包屑 | `(props, items: BreadcrumbItem[]) => VNodeChild` | - |
| onMenuClick | 菜单点击回调，也可用 `@menu-click` | `(item: MenuDataItem) => void` | - |
| onMenuTitleClick | 顶栏品牌区点击（无侧栏的模式） | `(item: MenuDataItem \| undefined, props) => void` | - |
| settingsDrawer | 设置抽屉。`false` 关闭；对象目前只读取 `fixed` | `false \| SettingDrawerConfig` | `{}` |
| defaultSettings | 设置兜底值，优先级低于以上几个布局 props | `ProLayoutSettings` | `{}` |
| onSettingsChange | 设置变化回调 | `(settings: ProLayoutSettings) => void` | - |
| persistSettings | 关闭 `layout-setting` 的读写 | `boolean` | `true` |
| waterMarkProps | truthy 时把内容区包进 `WaterMark`，对象字段透传 | `WaterMarkProps \| false` | - |

**事件**：`update:collapsed`、`collapse(collapsed, type)`、`menu-click(item)`、`menu-title-click(item, props)`、`settings-change(settings)`、`layout-change({ layout, collapsed, isMobile })`
**插槽**：`default`、`logo`、`title`、`menuHeaderRender`、`menuExtra`、`actions`、`rightContent`、`headerContentRender`、`footerRender`、`breadcrumbRender`

`emits` 里还声明了 `update:settings`，但实现只把它用作内部消费 `SettingDrawer` 的通道，对外真正抛出的是 `settings-change`。

> **注意**：`menu-click`、`menu-title-click`、`collapse`、`settings-change` 这几个事件名编译后正好落在已声明的 `onXxx` prop 上，而实现里既 `emit` 又显式调用了该 prop，所以**同一个处理函数会被调用两次**（`@menu-click.once` 也只能拦掉 emit 那一次）。`update:collapsed` 与 `layout-change` 只走 emit，是一次。把处理函数写成幂等的赋值即可，本页示例就是这么做的。

除 `logo` / `title` 外，所有插槽的作用域参数都是 `ProLayoutRenderProps`（`{ title, logo, layout, collapsed, isMobile, settings, menuData, matchMenus, matchMenuKeys, pageTitle, location, breadcrumb }`）。插槽与同名渲染函数并存时，插槽产物作为 `defaultDom` 传给渲染函数，由它决定保留还是替换。

**实例方法**（`ref` 拿到的 expose）：`matchMenuKeys`、`matchMenus`、`menuData`、`pageTitle`、`breadcrumb`、`collapsed`、`isMobile`、`settings`、`setCollapsed(next, type?)`、`reloadMenu()`。

## MenuDataItem

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| path | 相对路径会拼上父级（`articles` → `/list/articles`），支持 `:id` / `*` 模板 | `string` |
| name | 菜单文案，locale 开启时按 `menu.<name>` 查词 | `string` |
| key | `ElMenu` 的 index，默认取补全后的 `path` | `string` |
| icon | 图标名（全局注册组件）、组件、VNode 或渲染函数 | `ProLayoutIcon` |
| children / routes | 两种写法都接受，`routes` 是 ProComponents 的拼法 | `MenuDataItem[]` |
| locale | 指定词条 key，`false` 让这一项不参与翻译 | `string \| false` |
| hideInMenu | 不渲染，但仍在数据与匹配链里 | `boolean` |
| hideChildrenInMenu | 自身可点，子树隐藏 | `boolean` |
| flatMenu | 渲染时把子节点提升到父级位置 | `boolean` |
| disabled | 禁用菜单项 | `boolean` |
| target | 外链目标，随 `menu-click` 抛出由你处理 | `string` |
| href | 面包屑该项的链接地址（由 `utils/menu` 识别） | `string` |
| hideInBreadcrumb | 从面包屑里剔除，不影响菜单 | `boolean` |
| 其他字段 | 权限码、角标等业务字段原样保留并随 `menu-click` 抛出 | `any` |

## menu 配置

| 字段 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 静态树，与 `menuData` 等价 | `MenuDataItem[]` | - |
| request | 异步菜单，入参 `(params, 静态树)`；结果整体替换静态树 | `(params, defaultMenuData) => Promise<MenuDataItem[] \| void>` | - |
| params | 依赖参数，变化即重新触发 `request` | `Record<string, any>` | - |
| loading | 外部 loading，与 `request` 自身的状态取或 | `boolean` | `false` |
| locale | 关闭后菜单名不再查 `menu.*` | `boolean` | `true` |
| type | 父级渲染成弹层子菜单还是 `ElMenuItemGroup` 分组标题 | `'sub' \| 'group'` | `'sub'` |
| defaultOpenAll | 首屏展开所有含子节点的菜单 | `boolean` | `false` |
| autoCollapse | 手风琴，映射到 `ElMenu` 的 `unique-opened` | `boolean` | `false` |
| flatMenu | 全局提升所有 `flatMenu` 节点 | `boolean` | `false` |
| ignoreFlatMenu | 忽略一切 `flatMenu`（含节点上的） | `boolean` | `false` |
| onOpenChange | 展开 keys 的回调 | `(openKeys: string[]) => void` | - |

## settings 与持久化

`settings` 的合成顺序是 `DEFAULT_LAYOUT_SETTINGS` < `localStorage` 的 `layout-setting` < `defaultSettings` < 显式布局 props（`navTheme`、`layout`、`contentWidth`、`fixedHeader`、`fixSiderbar`、`splitMenus`）。

| 字段 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| navTheme | 同 `navTheme` prop | `'light' \| 'dark' \| 'realDark'` | `'light'` |
| colorPrimary | 主色，写入 `--el-color-primary` 及其 9 级色阶 | `string` | `'#409eff'` |
| layout | 同 `layout` prop | `ProLayoutMode` | `'side'` |
| contentWidth | 同 `contentWidth` prop | `'Fluid' \| 'Wide' \| number` | `'Fluid'` |
| fixedHeader / fixSiderbar | 吸顶开关 | `boolean` | `false` / `true` |
| splitMenus | 分栏菜单 | `boolean` | `mode === 'mix'` |
| lang | 写进 `<html lang>` | `string` | `'zh-CN'` |
| title | 未传 `title` prop 时的产品名 | `string` | - |

`settingsDrawer` 的 `SettingDrawerConfig` 支持 `fixed`、`width`、`open`、`title`，但 `ProLayout` 目前只把 `fixed` 传下去，其余字段要生效得直接使用 `SettingDrawer` 组件。

`applySettings` 在 `onMounted` 时执行一次，把主色、`dark` / `pro-real-dark` class 与 `<html lang>` 直接写在 `document` 上——这是全局效果，多布局嵌套时以最后挂载的为准，卸载也不会回滚。因此本页示例在深色模式下打开文档时，会把站点拉回浅色：这不是 bug，而是 `navTheme` 的默认值 `light` 生效所致，需要避免时把外壳挂到独立路由而不是内联预览。文档示例里统一关了抽屉（`:settings-drawer="false"`）并加了 `:persist-settings="false"`，避免互相污染。

## 路径与响应式

- 匹配规则：完全相等 > `:param` / `*` 模板（按静态段权重比较）> 前缀。`/list` 会命中 `/list/articles/edit`，但 `/listing` 不会。
- 没传 `path` / `location` 时读取 `window.location.pathname`，并监听 `popstate` 与 `hashchange` 重新推导。
- 移动端判定读的是 `window.innerWidth`，不是容器宽度。窄窗口里预览会切到抽屉模式，这是预期行为；纯桌面后台可用 `disableMobile` 关掉。

## 相关

- [PageContainer 页面容器](./page-container)
- [ProSkeleton 骨架屏](./skeleton)
- [全局配置 Provider](../guide/provider) —— `onLayoutChange` 与菜单词条都在这里配
- [国际化](../guide/i18n)
- [从 ProComponents 迁移](../guide/from-procomponents)
