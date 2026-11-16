---
layout: home

hero:
  name: ProElement
  text: Element Plus 版 ProComponents
  tagline: 用一份 schema 同时驱动表格、查询表单与详情展示的中后台页面级组件库
  image:
    src: /logo.svg
    alt: ProElement
  actions:
    - theme: brand
      text: 快速上手
      link: /guide/getting-started
    - theme: alt
      text: ProTable
      link: /components/table
    - theme: alt
      text: npm
      link: https://www.npmjs.com/package/@yang-labs/pro-element-plus

features:
  - title: valueType 一处声明
    details: 一个 valueType 同时决定单元格渲染、查询控件和表单项，约 60 种内置类型，可通过 valueTypeMap 扩展。
  - title: 统一的 request 契约
    details: 与 ProComponents 一致的 request(params, sort, filter) => { data, success, total }，自动接管 loading、分页与竞态取消。
  - title: 基于 Element Plus 二次封装
    details: Element Plus 与 vue 均为 peerDependencies，不重复打包，样式复用 el-* CSS 变量，主题跟随原生配置。
  - title: Schema 驱动表单
    details: ProForm / QueryFilter / ModalForm / DrawerForm / StepsForm，声明式 schema 或模板式字段均可。
  - title: 列状态可持久化
    details: columnsState 支持 localStorage / sessionStorage / memory / none 四种适配器，列宽、显隐、排序自动恢复。
  - title: 开箱即用的工程化
    details: ESM + CJS 双产物、完整 .d.ts、VitePress 文档站点、CI 发布校验，npm 安装即用。
---
