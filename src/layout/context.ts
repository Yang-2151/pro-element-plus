import type { ComputedRef, InjectionKey } from 'vue'
import type { BreadcrumbItem, MenuDataItem, ProLayoutSettings } from './types'

/**
 * What `ProLayout` hands down to `PageContainer`. ProComponents passes this implicitly through
 * `useRoute`; we cannot depend on vue-router, so the shell publishes the derived trail instead and
 * the container reads it — a page therefore needs no breadcrumb wiring at all.
 */
export interface ProLayoutChannel {
  /** Root → leaf trail of the matched menu path. */
  breadcrumb: BreadcrumbItem[]
  /** Name of the deepest matched item, already translated. */
  pageTitle: string
  /** Layout-level breadcrumb nodes, kept for hosts that want to rebuild the trail. */
  matchMenus: MenuDataItem[]
  settings: ProLayoutSettings
  layout?: string
  collapsed?: boolean
  isMobile?: boolean
  /** Click handler a `PageContainer` back arrow can reuse. */
  onMenuClick?: (item: MenuDataItem) => void
}

export const PRO_LAYOUT_KEY: InjectionKey<ComputedRef<ProLayoutChannel>> = Symbol('pro-layout')
