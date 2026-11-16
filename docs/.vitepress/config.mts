import { defineConfig } from 'vitepress'
import { fileURLToPath } from 'node:url'

// GitHub project Pages serves under /<repo>/, so a root-absolute build 404s on every asset.
// The docs job sets GITHUB_PAGES, and `head` links are not prefixed by VitePress itself.
const base = process.env.GITHUB_PAGES === 'true' ? '/pro-element-plus/' : '/'

export default defineConfig({
  base,
  srcDir: '.',
  lang: 'zh-CN',
  title: 'ProElement',
  description: '基于 Element Plus 二次封装的页面级组件库 —— ProComponents 的 Vue 实现',
  head: [['link', { rel: 'icon', href: `${base}favicon.svg` }]],
  lastUpdated: true,
  cleanUrls: true,
  ignoreDeadLinks: [/^https?:\/\/localhost/, /\.local/],
  markdown: {
    lineNumbers: false,
    theme: { light: 'github-light', dark: 'github-dark' },
  },
  vite: {
    resolve: {
      alias: {
        '@yang-labs/pro-element-plus': fileURLToPath(new URL('../../src/index.ts', import.meta.url)),
        '@src': fileURLToPath(new URL('../../src/', import.meta.url)),
      },
    },
    optimizeDeps: {
      include: ['element-plus', '@element-plus/icons-vue'],
    },
    server: {
      // README and the docs promise a fixed port, so dev does not fall back to 5173 silently.
      port: 5200,
    },
  },
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: '指南', link: '/guide/intro', activeMatch: '/guide/' },
      { text: '组件', link: '/components/table', activeMatch: '/components/' },
      { text: '更新日志', link: '/changelog' },
      { text: 'npm', link: 'https://www.npmjs.com/package/@yang-labs/pro-element-plus' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: '基础',
          items: [
            { text: '介绍', link: '/guide/intro' },
            { text: '快速上手', link: '/guide/getting-started' },
            { text: '数据请求契约', link: '/guide/request' },
            { text: 'valueType 一览', link: '/guide/value-type' },
          ],
        },
        {
          text: '进阶',
          items: [
            { text: '主题与样式', link: '/guide/theme' },
            { text: '国际化', link: '/guide/i18n' },
            { text: '全局配置 Provider', link: '/guide/provider' },
            { text: '从 ProComponents 迁移', link: '/guide/from-procomponents' },
            { text: 'FAQ', link: '/guide/faq' },
          ],
        },
      ],
      '/components/': [
        {
          text: '布局',
          items: [
            { text: 'ProLayout 布局', link: '/components/layout' },
            { text: 'PageContainer 页面容器', link: '/components/page-container' },
            { text: 'ProCard 卡片', link: '/components/card' },
            { text: 'StatisticCard 统计卡片', link: '/components/statistic-card' },
            { text: 'CheckCard 可选卡片', link: '/components/check-card' },
          ],
        },
        {
          text: '表格',
          items: [
            { text: 'ProTable 表格', link: '/components/table' },
            { text: 'EditableProTable 可编辑表格', link: '/components/editable-table' },
            { text: 'ProList 列表', link: '/components/list' },
          ],
        },
        {
          text: '表单',
          items: [
            { text: 'ProForm 表单', link: '/components/form' },
            { text: 'Schema 驱动表单', link: '/components/schema-form' },
            { text: 'QueryFilter 查询表单', link: '/components/query-filter' },
            { text: 'LightFilter 轻量筛选', link: '/components/light-filter' },
            { text: 'ModalForm / DrawerForm', link: '/components/modal-form' },
            { text: 'StepsForm 分步表单', link: '/components/steps-form' },
            { text: 'ProFormList 可增删表单', link: '/components/form-list' },
            { text: 'ProFormDependency 联动', link: '/components/form-dependency' },
          ],
        },
        {
          text: '数据展示',
          items: [
            { text: 'ProDescriptions 描述列表', link: '/components/descriptions' },
            { text: 'ProField 原子字段', link: '/components/field' },
            { text: 'ProSkeleton 骨架屏', link: '/components/skeleton' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Yang-2151/pro-element-plus' }],
    editLink: { pattern: 'https://github.com/Yang-2151/pro-element-plus/edit/main/docs/:path', text: '在 GitHub 上编辑此页' },
    search: { provider: 'local' },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026 ProElement',
    },
    outline: { level: [2, 3] },
    docFooter: { prev: '上一页', next: '下一页' },
    darkModeSwitchLabel: '外观',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '返回顶部',
  },
})
