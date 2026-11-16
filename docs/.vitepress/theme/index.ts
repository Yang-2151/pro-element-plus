import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import ElementPlus from 'element-plus'
import * as ElementPlusIcons from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import Demo from './components/Demo.vue'
import './styles/docs.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(ElementPlus)
    for (const [name, component] of Object.entries(ElementPlusIcons)) app.component(name, component)
    app.component('Demo', Demo)
  },
} satisfies Theme
