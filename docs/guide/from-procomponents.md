# 从 ProComponents 迁移

这份文档假设你已经熟悉 React 版 ProComponents，只讲**差异**。名称一致的 API（`columns`、`valueType`、`valueEnum`、`request`、`dataSource`、`rowKey`、`pagination`、`toolbar`、`actionRef`、`formRef`、`columnsState`）不再重复。

## 1. 渲染函数 → 插槽 / h()

React 里到处都是返回 JSX 的 prop，Vue 里对应的是**具名插槽**或 `h()`：

```tsx
// React
{ title: '名称', dataIndex: 'name', render: (dom, entity) => <a href={entity.url}>{entity.name}</a> }
```

```vue
<!-- Vue：优先用插槽 -->
<ProTable :columns="columns">
  <template #name="{ dom, entity }">
    <a :href="entity.url">{{ entity.name }}</a>
  </template>
</ProTable>
```

```ts
// Vue：schema 里必须写函数时，用 h()
{ title: '名称', dataIndex: 'name', render: (dom, entity) => h('a', { href: entity.url }, entity.name) }
```

`render` 的签名保持 `(dom, entity, index, action, schema)` 的位置顺序，`renderText`、`renderFormItem` 同理。

## 2. 受控写法：`value` → `modelValue` + `v-model`

| React | Vue |
| --- | --- |
| `onChange` | `@change` |
| `value` / `defaultValue` | `modelValue` / `default-value` |
| `onValuesChange` | `@values-change` |
| `onFinish` | `@finish` |
| `loading={x}` | `v-model:loading="x"` 或 `:loading="x"` |

## 3. `formRef` 拿的是 Element Plus 表单实例

React 版 `formRef.current` 是 antd 的 `FormInstance`；这里 `formRef` 暴露 `ProFormInstance`，内部包裹 `ElForm`：

```ts
formRef.value?.getFieldsValue()
formRef.value?.setFieldsValue({ name: 'x' })
formRef.value?.validate()            // Promise，失败时 reject
formRef.value?.clearValidate(['name'])
formRef.value?.submit()
```

Element Plus 的校验规则与 antd 不同：`rules` 用 `{ required: true, message: '必填', trigger: 'blur' }`，字段名写在 `ElFormItem` 的 `prop` 上，ProElement 会用 schema 的 `dataIndex` 自动填。

## 4. 没有 JSX，`<ProFormText>` 这类包装组件靠 props

React 版的 `ProFormText` 等一堆「带 valueType 的 Form.Item」在这里同样存在，只是必须写成模板标签：

```vue
<ProForm>
  <ProFormText name="name" label="姓名" />
  <ProFormSelect name="type" label="类型" :options="options" />
  <ProFormDateTimeRange name="range" label="日期" />
</ProForm>
```

Schema 写法（`columns` 数组）在 Vue 侧反而更常用，因为它同时喂给表格和表单。

## 5. 样式与主题

| antd | Element Plus |
| --- | --- |
| `ConfigProvider.theme.token.colorPrimary` | `--el-color-primary` |
| `createStyles` / cssinjs | SCSS + CSS 变量（`dist/style.css`） |
| `<StyleProvider>` | 无对应物，改用 CSS 变量 |

antd 的 cssinjs 运行时没有了——ProElement 是 **CSS 文件**，必须显式 `import '@yang-labs/pro-element-plus/style.css'`。这是 React 项目迁移过来最容易漏的一步。

## 6. 图标

`@ant-design/icons` 换成 `@element-plus/icons-vue`。schema 里的 `icon` 接受图标组件、图标名或 `h()` 节点：

```ts
import { PlusOutlined } from '@element-plus/icons-vue'
{ icon: h(PlusOutlined), title: '新建', dataIndex: 'add' }
```

## 7. 差异清单（容易被坑）

| 主题 | 说明 |
| --- | --- |
| **表格 Badge** | Element Plus 没有 `<Badge status>`，`valueEnum.status` 由内置的状态点组件模拟，视觉略有差异但语义一致 |
| **`valueType: 'progress'`** | 只读渲染为 `ElProgress`，编辑态不给滑块（用 `slider` 类型代替） |
| **区间字段的 placeholder** | antd RangePicker 接受数组，Element Plus 用 `startPlaceholder` / `endPlaceholder`，因此 `placeholder` 只接受字符串 |
| **全屏** | `options.fullScreen` 基于原生 Fullscreen API，需要 HTTPS 或 localhost |
| **`dateFormatter`** | 行为一致，但底层日期库是 `dayjs`（而非 `date-fns`），`fieldProps.format` 用 dayjs 的格式串 |
| **列设置持久化** | `columnsState.persistenceKey` 需要 `ProProvider` 的 `settings.persistentStorage` 不是 `'none'` |
| **`locale`** | 默认中文；React 版默认英文，迁移时注意别忘了切 |
| **组件导出** | 具名导出，无默认组件导出；整包注册用 `app.use(ProElement)` |

## 8. 迁移步骤建议

1. 先只迁移**列定义**：`columns` 数组几乎可以原样复制，把 `render` 里的 JSX 换成 `h()` 或插槽。
2. 再迁移 `request`：签名一致，通常不用改。
3. 表单最后迁：`onFinish` → `@finish`、`formRef` API 差异最大。
4. 全局 `ConfigProvider` 换成 `ProProvider` + Element Plus 的 `ConfigProvider`。
5. 检查 `import '@yang-labs/pro-element-plus/style.css'` 是否已在 `element-plus/dist/index.css` 之后。
