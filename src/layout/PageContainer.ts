import { computed, defineComponent, h, inject, ref, type PropType, type VNodeChild } from 'vue'
import { ElBreadcrumb, ElBreadcrumbItem, ElIcon, ElTabPane, ElTabs, ElTooltip } from 'element-plus'
import { ArrowLeft, QuestionFilled } from '@element-plus/icons-vue'
import { classNames } from '../utils'
import { PRO_LAYOUT_KEY, type ProLayoutChannel } from './context'
import { ProSkeleton } from './ProSkeleton'
import { WaterMark } from './WaterMark'
import { normalizeNode, normalizeNodes, renderIcon } from './utils/render'
import type { BreadcrumbItem, MenuDataItem, PageContainerTabItem } from './types'

/**
 * The page header ProComponents ships as `PageContainer`: breadcrumb, title block, action area,
 * optional tab strip and a ghosted body.
 *
 * Breadcrumbs are inherited from the surrounding `ProLayout` (it knows the matched menu trail) and
 * can always be overridden per page.
 */
export const PageContainer = defineComponent({
  name: 'PageContainer',
  props: {
    title: { type: [String, Number, Object, Function] as PropType<VNodeChild>, default: undefined },
    subTitle: { type: [String, Number, Object, Function] as PropType<VNodeChild>, default: undefined },
    tooltip: { type: String, default: undefined },
    /** `{ items, activeKey, onChange }` — the newer ProComponents shape. */
    tabs: { type: Object as PropType<{ items: PageContainerTabItem[]; activeKey?: string | number; onChange?: (key: any) => void; tabBarExtraContent?: VNodeChild }>, default: undefined },
    /** `{ tab, key }[]` — the classic ProComponents shape. */
    tabList: { type: Array as PropType<PageContainerTabItem[]>, default: undefined },
    tabActiveKey: { type: [String, Number] as PropType<string | number>, default: undefined },
    onTabChange: { type: Function as PropType<(key: string | number) => void>, default: undefined },
    header: { type: Object as PropType<Record<string, any>>, default: undefined },
    /** `false` opts out of the inherited layout breadcrumb. */
    breadcrumb: { type: [Object, Array, Boolean] as PropType<{ items?: BreadcrumbItem[]; routes?: Array<{ path?: string; title?: VNodeChild }> } | BreadcrumbItem[] | false>, default: undefined },
    content: { type: [String, Number, Object, Function] as PropType<VNodeChild>, default: undefined },
    extra: { type: Array as PropType<Array<VNodeChild | (() => VNodeChild)>>, default: undefined },
    footer: { type: [String, Number, Object, Array, Function] as PropType<VNodeChild>, default: undefined },
    ghost: { type: Boolean, default: false },
    fixedHeader: { type: Boolean, default: false },
    /** Extra class on the body wrapper, e.g. ProComponents' `childrenContent="wide"`. */
    childrenContent: { type: String, default: undefined },
    waterMarkProps: { type: [Object, Boolean] as PropType<Record<string, any> | false>, default: undefined },
    loading: { type: Boolean, default: false },
    onBack: { type: Function as PropType<() => void>, default: undefined },
  },
  emits: ['tab-change', 'update:tabActiveKey', 'back'],
  setup(props, { slots, emit, expose }) {
    const layout = inject(PRO_LAYOUT_KEY, undefined)
    const channel = computed<ProLayoutChannel | undefined>(() => (layout ? layout.value : undefined))

    /** `header.*` wins over the flat props, which wins over what the layout derived. */
    const headerValue = <T,>(key: string, fallback: T): T => {
      const fromHeader = props.header?.[key]
      return fromHeader === undefined ? fallback : (fromHeader as T)
    }

    const title = computed<VNodeChild>(() => {
      if (slots.title) return slots.title()
      return headerValue('title', props.title ?? channel.value?.pageTitle)
    })
    const subTitle = computed<VNodeChild>(() => headerValue('subTitle', props.subTitle))
    const tooltip = computed(() => headerValue<string | undefined>('tooltip', props.tooltip))

    const back = computed(() => headerValue<(() => void) | undefined>('onBack', props.onBack))

    const breadcrumbItems = computed<BreadcrumbItem[]>(() => {
      const fromHeader = headerValue<Record<string, any> | BreadcrumbItem[] | undefined | false>('breadcrumb', undefined)
      const source = fromHeader !== undefined ? fromHeader : props.breadcrumb
      if (source === false) return []
      if (Array.isArray(source)) return source
      if (source && typeof source === 'object') {
        const items = source.items ?? source.routes
        if (Array.isArray(items)) {
          return items.map((item: any) => ({ title: item?.title ?? item?.name ?? '', path: item?.path, href: item?.href }))
        }
      }
      return channel.value?.breadcrumb ?? []
    })

    const extraNodes = computed<VNodeChild[]>(() => {
      if (slots.extra) return normalizeNodes(slots.extra())
      const source = headerValue<unknown[]>('extra', props.extra ?? [])
      return normalizeNodes(source)
    })

    const contentNode = computed<VNodeChild>(() => {
      if (slots.content) return slots.content()
      return normalizeNode(headerValue('content', props.content))
    })

    const tabItems = computed<PageContainerTabItem[]>(() => {
      const items = props.tabs?.items ?? props.tabList ?? []
      return items.map((item) => ({ ...item, label: item.label ?? (item as any).tab }))
    })

    const activeTab = ref<string | number | undefined>(props.tabActiveKey ?? props.tabs?.activeKey)
    const currentTab = computed(() => props.tabActiveKey ?? props.tabs?.activeKey ?? activeTab.value)

    function onTabChange(key: string | number) {
      activeTab.value = key
      emit('update:tabActiveKey', key)
      emit('tab-change', key)
      props.tabs?.onChange?.(key)
    }

    function fireBack() {
      // `emit('back')` reaches a host `@back`; the direct call is only for a `header.onBack` override.
      if (back.value !== props.onBack) back.value?.()
      emit('back')
    }

    function onBreadcrumbClick(item: BreadcrumbItem) {
      if (!item.path) return
      // No router dependency: hand the trail node back to the shell, which knows how to navigate.
      const matched = channel.value?.matchMenus?.find((entry: MenuDataItem) => entry.path === item.path)
      channel.value?.onMenuClick?.(matched ?? ({ path: item.path, name: String(item.title ?? '') } as MenuDataItem))
    }

    expose({ onTabChange })

    const renderBreadcrumb = () => {
      if (!breadcrumbItems.value.length) return null
      const defaultDom = h(
        ElBreadcrumb,
        { class: 'pro-page-container__breadcrumb', separator: '/' },
        {
          default: () =>
            breadcrumbItems.value.map((item, index) =>
              h(
                ElBreadcrumbItem,
                {
                  key: `${index}-${String(item.title)}`,
                  class: classNames('pro-page-container__breadcrumb-item', index === breadcrumbItems.value.length - 1 && 'is-current'),
                },
                {
                  default: () =>
                    item.href || item.path
                      ? h(
                          'a',
                          {
                            class: 'pro-page-container__breadcrumb-link',
                            href: item.href ?? item.path,
                            onClick: (e: MouseEvent) => {
                              if (!item.href) {
                                e.preventDefault()
                                onBreadcrumbClick(item)
                              }
                            },
                          },
                          [normalizeNode(item.title)],
                        )
                      : h('span', { class: 'pro-page-container__breadcrumb-text' }, [normalizeNode(item.title)]),
                },
              ),
            ),
        },
      )
      const overridden = slots.breadcrumbRender?.({ items: breadcrumbItems.value }) ?? normalizeNode((props.header as any)?.breadcrumbRender)
      return h('div', { class: 'pro-page-container__breadcrumb-row' }, [overridden ?? defaultDom])
    }

    const renderTitle = () => {
      const node = normalizeNode(title.value)
      if (!node && !slots.title) return null
      return h('div', { class: 'pro-page-container__title-block' }, [
        back.value
          ? h(
              'span',
              {
                class: 'pro-page-container__back',
                role: 'button',
                tabindex: 0,
                // `emit('back')` already reaches a host `@back`; the direct call is only for the
                // header override, which would otherwise never run.
                onClick: () => fireBack(),
                onKeydown: (e: KeyboardEvent) => {
                  if (e.key === 'Enter') fireBack()
                },
              },
              [h(ElIcon, null, { default: () => h(ArrowLeft) })],
            )
          : null,
        h('h1', { class: 'pro-page-container__title' }, [
          node,
          tooltip.value
            ? h(ElTooltip, { content: tooltip.value, placement: 'top' }, {
                default: () => h(ElIcon, { class: 'pro-page-container__tooltip' }, { default: () => h(QuestionFilled) }),
              })
            : null,
        ]),
        subTitle.value ? h('span', { class: 'pro-page-container__sub-title' }, [normalizeNode(subTitle.value)]) : null,
      ])
    }

    const renderTabs = () => {
      if (slots.tabList) return h('div', { class: 'pro-page-container__tabs' }, slots.tabList())
      if (!tabItems.value.length) return null
      const extra = slots.tabBarExtraContent?.() ?? props.tabs?.tabBarExtraContent
      return h('div', { class: 'pro-page-container__tab-row' }, [
        h(
          ElTabs,
          {
            class: 'pro-page-container__tabs',
            modelValue: currentTab.value,
            'onUpdate:modelValue': (value: any) => onTabChange(value),
          },
          {
            default: () =>
              tabItems.value.map((tab) =>
                h(ElTabPane, {
                  key: String(tab.key),
                  label: String(tab.label ?? tab.tab ?? tab.key),
                  name: tab.key,
                  disabled: tab.disabled,
                  closable: tab.closable,
                }, {
                  ...(tab.icon ? { 'label-icon': () => renderIcon(tab.icon) } : {}),
                  default: () => null,
                }),
              ),
          },
        ),
        extra ? h('div', { class: 'pro-page-container__tab-extra' }, [normalizeNode(extra)]) : null,
      ])
    }

    const renderHeader = () => {
      if (slots.header) return h('div', { class: 'pro-page-container__header' }, slots.header())
      const children = [renderBreadcrumb(), renderTitle(), contentNode.value ? h('div', { class: 'pro-page-container__content' }, [contentNode.value]) : null]
      if (!children.some(Boolean) && !extraNodes.value.length) return null
      return h('div', { class: 'pro-page-container__header' }, [
        h('div', { class: 'pro-page-container__heading' }, [
          h('div', { class: 'pro-page-container__heading-main' }, children.slice(0, 2)),
          extraNodes.value.length ? h('div', { class: 'pro-page-container__extra' }, extraNodes.value) : null,
        ]),
        children[2],
      ])
    }

    const renderBody = () => {
      const content = props.loading ? h(ProSkeleton, { type: 'DEFAULT', rows: 3 }) : slots.default?.()
      return h('div', { class: classNames('pro-page-container__children', props.childrenContent && `is-${props.childrenContent}`) }, [content])
    }

    const renderFooter = () => {
      const node = slots.footer?.() ?? normalizeNode(props.footer)
      if (!node) return null
      return h('div', { class: 'pro-page-container__footer' }, [normalizeNode(node)])
    }

    return () => {
      const body = h(
        'div',
        {
          class: classNames('pro-page-container', {
            'is-ghost': props.ghost,
            'is-fixed-header': props.fixedHeader,
          }),
        },
        [h('div', { class: 'pro-page-container__head' }, [renderHeader(), renderTabs()]), renderBody(), renderFooter()],
      )

      if (props.waterMarkProps) {
        return h(WaterMark, { zIndex: 9, ...(typeof props.waterMarkProps === 'object' ? props.waterMarkProps : {}) }, { default: () => body })
      }
      return body
    }
  },
})

export type PageContainerInstance = InstanceType<typeof PageContainer>
