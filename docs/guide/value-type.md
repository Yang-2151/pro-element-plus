# valueType 一览

`valueType` 是整个库的地基：一个字段类型同时决定 **表格单元格如何展示**、**查询区生成什么控件**、**表单里用什么编辑器**。

```ts
{ title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: STATUS }
```

类型值也可以是**元组**，用来给某个实例传默认控件属性——等价于 React 版的 `valueType={['select', { multiple: true }]}`：

```ts
{ title: '标签', dataIndex: 'tags', valueType: ['multiSelect', { multiple: true }] }
```

## 基础文本

| valueType | 说明 | 查询控件 | 备注 |
| --- | --- | --- | --- |
| `text` | 文本 | `ElInput` | 默认类型 |
| `textarea` | 多行文本 | — | `fieldProps.rows` 控制行数 |
| `password` | 密码 | `ElInput type=password` | 展示时输出掩码 |
| `phone` | 手机号 | `ElInput` | 默认 `maxlength=11` |
| `email` | 邮箱 | `ElInput` | |
| `url` | 链接 | `ElInput` | 展示为可点击新窗口链接 |
| `code` | 代码 | 等宽文本 | `fieldProps.language` |
| `jsonCode` | JSON | 等宽文本 | 展示前尝试 `JSON.stringify` 缩进 |
| `markdown` | Markdown | `ElInput type=textarea` | 展示时做安全转义渲染 |
| `mentions` | 提及 | `ElMention` | |
| `readonly` | 只读文本 | 无 | 不进入查询区 |
| `object` | 对象 | 无 | 配合 `render` 使用 |

## 数字

| valueType | 说明 | 查询控件 | 备注 |
| --- | --- | --- | --- |
| `digit` | 数字 | `ElInputNumber` | 千分位展示 |
| `digitRange` | 数字区间 | 双 `ElInputNumber` | 值为 `[min, max]` |
| `money` | 金额 | `ElInputNumber` | 展示为 `1,234.56 元`，`fieldProps.symbol` 可换 |
| `percent` | 百分比 | `ElInputNumber` | **模型存小数（0.42），展示为 42.00%** |
| `progress` | 进度 | — | 展示为 `ElProgress` 进度条 |
| `rate` | 评分 | `ElRate` | `fieldProps.max` / `allowHalf` |
| `slider` | 滑块 | `ElSlider` | |
| `segmented` | 分段选择 | 分段控件 | 依赖 `valueEnum` |
| `color` | 颜色 | `ElColorPicker` | 展示为色块 + 色值 |
| `second` / `minute` / `hour` | 时长 | 数字输入 | 自动换算成「x 天 x 小时」等 |

::: tip percent 的双向换算
`percent` 是少数「展示值 ≠ 模型值」的类型：表格显示 `42.13%`，而表单模型里是 `0.4213`。查询提交时 `transform` 会保证后端拿到的是同一种表示。
:::

## 选择类

选择类共用 `valueEnum` / `request` 两条数据来源。

| valueType | 说明 | 查询控件 | 备注 |
| --- | --- | --- | --- |
| `select` | 下拉选择 | `ElSelect` | |
| `multiSelect` | 多选下拉 | `ElSelect multiple` | |
| `tagsMode` | 标签输入 | `ElSelect allow-create` | 值为字符串数组 |
| `radio` | 单选 | `ElRadioGroup` | |
| `radioButton` | 单选按钮组 | `ElRadioGroup` | `type=button` |
| `checkbox` | 多选框 | `ElCheckboxGroup` | |
| `switch` | 开关 | `ElSwitch` | |
| `cascader` | 级联 | `ElCascader` | `fieldProps.options` 或 `request` |
| `treeSelect` | 树选择 | `ElTreeSelect` | |
| `transfer` | 穿梭框 | `ElTransfer` | |
| `autoComplete` | 自动补全 | `ElAutocomplete` | |
| `status` | 状态 | `ElSelect` | 展示为**状态点 + 文案** |
| `tag` | 标签 | `ElSelect` | 展示为 `ElTag`，多值渲染成标签组 |
| `option` | 操作列 | 无 | 只渲染操作，不参与查询 |

```ts
const valueEnum = {
  open: { text: '进行中', status: 'Processing' },
  done: { text: '已完成', status: 'Success' },
  bad:  { text: '异常', status: 'Error', tooltip: '请联系值班同学' },
}
```

`status` 支持 `Success` / `Error` / `Warning` / `Processing` / `Default` 以及小写写法，ProComponents 的驼峰拼写可直接复用。Element Plus 没有表格用的 Badge 组件，内部用等价的圆点 + 文案实现，视觉与语义保持一致。

## 日期时间

| valueType | 说明 | 编辑器 |
| --- | --- | --- |
| `date` | 日期 | `ElDatePicker` `date` |
| `dateTime` | 日期时间 | `datetime` |
| `dateWeek` | 周 | `week` |
| `dateMonth` | 月 | `month` |
| `dateQuarter` | 季度 | `quarter` |
| `dateYear` | 年 | `year` |
| `time` | 时间 | `ElTimePicker` |
| `dateRange` | 日期区间 | `daterange` |
| `dateTimeRange` | 日期时间区间 | `datetimerange` |
| `dateWeekRange` / `dateMonthRange` / `dateQuarterRange` / `dateYearRange` | 各粒度区间 | 对应 range 类型 |
| `timeRange` | 时间区间 | 双 `ElTimePicker` |
| `fromNow` | 相对时间 | 展示为「3 天前」 |

区间类型的值是数组，展示时以 locale 的 `rangeSeparator`（默认「至」）连接。`dateFormatter`（`ProTable` 的 prop）控制查询串格式：`string`（默认，ISO 字符串）、`number`（时间戳）或 `false`（保持原对象）。

## 媒体与上传

| valueType | 说明 | 备注 |
| --- | --- | --- |
| `image` | 图片 | `ElImage`，支持 `previewSrcList` |
| `avatar` | 头像 | 圆形，可回退为首字母 |
| `icon` | 图标 | 接受 Element Plus 图标名或自定义渲染 |
| `uploadButton` | 上传按钮 | `ElUpload` 包裹按钮 |
| `uploadDragger` | 拖拽上传 | `ElUpload drag` |
| `captcha` | 验证码 | 输入框 + 倒计时按钮，`fieldProps.onGetCaptcha` |

## 结构类

结构类型自己不产生控件，只决定 `columns` 渲染出的结构：

| valueType | 渲染成 | 是否需要 `dataIndex` |
| --- | --- | --- |
| `divider` | 一条 `ElDivider`，标题取 `title` / `label` | 否 |
| `group` | `ProFormGroup`：一组字段共用一个小标题，路径仍是扁平的 | 否 |
| `object` | `ProFormGroup type="object"`：子字段全部嵌进 `dataIndex` 这一层 | 是 |
| `formList` | `ProFormList`：数组，可增删复制排序 | 是 |
| `formSet` | `ProFormFieldSet`：几个子字段合成一个数组或对象值 | 是 |
| `dependency` | `ProFormDependency`：按 `dependencies` 重渲染子 `columns` | 否（用 `dependencies`） |

`option`、`index`、`indexBorder`、`form`、`lazyLoad` 在表单里不出控件，在查询区里也不出条件；`readonly` 出只读文本，等价于给这个字段单独打开 `readonly`。

## 定制与扩展

### 覆盖某个内置类型

`valueTypeMap` 除了注册新类型，也可以**部分覆盖**已有类型——它和内置 spec 做浅合并：

```ts
import { configProElement } from '@yang-labs/pro-element-plus'
import { zhDate } from './my-formatters'

configProElement({
  valueTypeMap: {
    // 只替换 format，editor / filterable 等仍沿用内置实现
    date: { format: (value) => zhDate(value) },
  },
})
```

### 注册全新的 valueType

```vue
<script setup lang="ts">
import { h } from 'vue'
import { ProProvider } from '@yang-labs/pro-element-plus'
import RateCell from './RateCell.vue'

const valueTypeMap = {
  // 与内置 spec 同构：format / display / editor / usesOptions / isRange / transform
  satisfaction: {
    label: '满意度',
    format: (value) => `${value} / 5`,
    editor: (ctx) => h(RateCell, { modelValue: ctx.value, 'onUpdate:modelValue': ctx.onInput }),
  },
}
</script>

<template>
  <ProProvider :value="{ valueTypeMap }">
    <MyPage />
  </ProProvider>
</template>
```

注册后即可在任何 schema 里写 `valueType: 'satisfaction'`，表格、查询区、表单三处同时生效。

两条解析规则值得记住：

- **spec 解析**：`ProProvider` / `configProElement` 注入的 `valueTypeMap` 覆盖内置注册表中的同名类型（浅合并，可只写 `format`）。
- **fieldProps 合并**：内置 `defaultProps` → schema 的 `fieldProps` → 元组第二项，后者优先级更高。
