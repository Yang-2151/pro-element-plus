import { withInstall } from '../utils'
import { PageContainer as PageContainerBase } from './PageContainer'
import { PageLoading as PageLoadingBase, ProSkeleton as ProSkeletonBase } from './ProSkeleton'
import { ProLayout as ProLayoutBase } from './ProLayout'
import { SettingDrawer as SettingDrawerBase } from './SettingDrawer'
import { WaterMark as WaterMarkBase } from './WaterMark'

import './style/index.scss'

/** `app.use(ProLayout)` registers the shell on its own; the package barrel does it in one go. */
export const ProLayout = withInstall(ProLayoutBase, 'ProLayout')
export const PageContainer = withInstall(PageContainerBase, 'PageContainer')
export const ProSkeleton = withInstall(ProSkeletonBase, 'ProSkeleton')
export const SettingDrawer = withInstall(SettingDrawerBase, 'SettingDrawer')
export const WaterMark = withInstall(WaterMarkBase, 'WaterMark')
export const PageLoading = withInstall(PageLoadingBase, 'PageLoading')

/** Everything the root `app.use()` registers from this module. */
export const layoutComponents = [ProLayout, PageContainer, ProSkeleton, SettingDrawer, WaterMark, PageLoading]

export { ProMenuList } from './MenuList'
export { DEFAULT_LAYOUT_SETTINGS } from './SettingDrawer'
export { PRO_LAYOUT_KEY, type ProLayoutChannel } from './context'
export {
  filterMenuForRender,
  findMenuChain,
  findMenuItem,
  collectMenuKeys,
  getBreadcrumb,
  getMenuChildren,
  getMenuKey,
  getMenuName,
  getMatchMenuKeys,
  getMatchMenus,
  getOpenKeys,
  getRootMenu,
  isPathMatch,
  joinPath,
  normalizePath,
  resolveMenuPaths,
} from './utils/menu'
export { applyPrimaryColor, applySettings, applyTheme, mixColor, resetSettingsEffects } from './utils/theme'
export * from './types'
