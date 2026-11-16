# 主题与样式

ProElement 的样式策略只有一句话：**不自建一套设计系统**。

组件库的 `dist/style.css` 里几乎不含具体色值，所有视觉变量都落在 `--pro-*` 上，而每个 `--pro-*` 又回退到对应的 Element Plus 变量：

```scss
:root {
  --pro-color-primary: var(--el-color-primary, #409eff);
  --pro-color-text: var(--el-text-color-primary, #303133);
  --pro-color-border: var(--el-border-color, #dcdfe6);
  --pro-radius: var(--el-border-radius-base, 6px);
  --pro-font-size: var(--el-font-size-base, 14px);
}
```

所以：**你已经主题化过 `el-*`，Pro 组件自动就是那个主题**，不需要二次配置。

## 三种改主题的方式

### 1. 改 Element Plus 变量（推荐）

```scss
:root {
  --el-color-primary: #6d28d9;
  --el-border-radius-base: 4px;
}
```

### 2. 只改 Pro 组件

```scss
:root {
  --pro-padding: 20px;
  --pro-header-height: 64px;
  --pro-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
```

### 3. 通过 `ProProvider` 的 theme token

```vue
<ProProvider :value="{ theme: { colorPrimary: '#6d28d9', borderRadius: '4px' } }">
  <App />
</ProProvider>
```

可用 token 与它写入的 CSS 变量对应关系：

| token | CSS 变量 |
| --- | --- |
| `colorPrimary` | `--pro-color-primary` |
| `borderRadius` | `--pro-radius` |
| `borderColor` | `--pro-color-border` |
| `headerBg` | `--pro-color-header-bg` |
| `textColor` | `--pro-color-text` |
| `prefix` | 不写样式，只改类名前缀 |

::: warning token 是全局生效的
`theme` token 被写到 `document.documentElement` 上，而不是包裹层里：嵌套 Provider 时内层覆盖外层，卸载也不会自动还原。需要页面级/局部覆盖时，请直接用 CSS 变量。`configProElement({ theme })` 同理。
:::

## 暗黑模式

跟随 Element Plus 的 `html.dark`：

```ts
import { useDark } from '@vueuse/core'
useDark()   // 切换 html 上的 .dark 类
```

Pro 组件没有硬编码背景色，全部经由 `--el-bg-color` / `--el-fill-color-*` 取值，因此切到暗黑后无需额外覆盖。

## 类名前缀

所有生成类以 `pro-` 开头（BEM 风格）：`pro-table`、`pro-table__toolbar`、`pro-field--edit`。

改成别的命名空间：

```ts
configProElement({ theme: { prefix: 'acme' } })
```

::: danger 前缀只影响 JS 侧生成的类名
`dist/style.css` 里的选择器仍以 `pro-` 书写。改了 `prefix` 需要自行补齐样式，或者保持默认。这个选项用于规避与已有业务样式的类名冲突。
:::

## 样式引入方式

产物只有一个 CSS 文件：

```ts
import '@yang-labs/pro-element-plus/style.css'
```

它不包含 Element Plus 自身的样式，`element-plus/dist/index.css`（或按需引入的样式）需要你自己保证——这也是 `element-plus` 作为 `peerDependency` 的意义。

## 覆盖单个组件的样式

组件把 `class` / `style` 透传到根节点，并用标准 BEM 元素类暴露内部结构：

```vue
<ProTable class="order-table" />

<style>
.order-table .pro-table__toolbar { background: var(--el-color-primary-light-9); }
</style>
```
