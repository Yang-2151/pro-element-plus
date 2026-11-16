# 全局配置 Provider

`ProProvider` 是所有全局配置的入口，等价于 ProComponents 的 `<ProConfigProvider>`。它不做任何布局，只通过 `provide/inject` 向下传递一份配置。

```vue
<script setup lang="ts">
import { ProProvider, enUS } from '@yang-labs/pro-element-plus'
import { myValueType } from './my-value-type'
</script>

<template>
  <ProProvider
    :value="{
      locale: enUS,
      valueTypeMap: { satisfaction: myValueType },
      theme: { colorPrimary: '#6d28d9' },
      settings: { persistentStorage: 'sessionStorage', storagePrefix: 'crm' },
    }"
  >
    <App />
  </ProProvider>
</template>
```

## 配置项

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `valueTypeMap` | `Record<string, ProRenderFieldPropsType>` | 注册或覆盖字段类型，见 [valueType 一览](./value-type) |
| `locale` | `ProLocaleMessages` | 文案字典，可与外层合并 |
| `theme` | `ProThemeTokens` | 写入 CSS 变量的主题 token 与类名前缀 |
| `settings.persistentStorage` | `'localStorage' \| 'sessionStorage' \| 'memory' \| 'none'` | `columnsState`、表单持久化使用的存储 |
| `settings.storagePrefix` | `string` | 所有存储键的命名空间，默认 `pro-element` |
| `onLayoutChange` | `(layout) => void` | `ProLayout` 断点变化回调 |

## 命令式配置

不需要模板层级时，用 `configProElement`。它返回配置的 `Ref`，后续修改立即生效：

```ts
const config = configProElement({ locale: zhCN })

// 运行时切语言
config.value = { ...config.value, locale: enUS }
```

::: warning 作用域
`configProElement` 内部调用 `useProProvider`，需要一个 Vue 组件（或 `setup`）上下文——通常在 `App.vue` 的 `setup` 里调用，而不是在模块顶层。若在没有实例的地方调用，Vue 会给出 `inject() can only be used inside setup()` 警告并退回到内置默认配置。
:::

## 嵌套与合并规则

解析顺序为 **内层 Provider 覆盖外层，外层覆盖内置默认**：

- `valueTypeMap`：按 key 浅合并，内层同名 key 胜出
- `locale`：逐层浅合并；`useLocale` 再对未命中的路径回退到内置 zh-CN
- `theme`：浅合并
- `settings` / `prefix`：内层显式提供才覆盖，否则继承外层

## 组合式 API

在自定义组件里读取当前上下文：

```ts
import { useProContext, usePersistence, usePrefixCls } from '@yang-labs/pro-element-plus'

const ctx = useProContext()      // ComputedRef<ResolvedProContext>
const storage = usePersistence() // { get, set, remove }
const cls = usePrefixCls('table')// ComputedRef<'pro-table'>
```

`usePersistence()` 返回的适配器对 **配额超限 / 隐私模式** 做了静默降级——存储不可用时读写直接回落为 `fallback` / no-op，不会抛错打断渲染。

## 何时不该用 Provider

只改一两个字段的外观时，直接在 schema 上写 `fieldProps` / `render` 更清晰。Provider 适合**跨页面一致的默认行为**：语言、类型注册表、存储位置。
