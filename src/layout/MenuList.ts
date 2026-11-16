import { defineComponent, h, type PropType, type VNodeChild } from 'vue'
import { ElMenuItem, ElMenuItemGroup, ElSubMenu } from 'element-plus'
import { getMenuKey, getMenuName, getMenuChildren } from './utils/menu'
import { renderIcon } from './utils/render'
import type { MenuDataItem } from './types'

/**
 * Recursive `ElMenu` body. Kept separate from `ProLayout` because three surfaces use it — the
 * inline sider, the horizontal header strip and the mobile drawer — and each needs the same
 * `hideInMenu` / `flatMenu` / locale treatment.
 *
 * It renders *items only*: the caller owns the `ElMenu` wrapper, so selection, collapse and open
 * keys stay in one place.
 */
export const ProMenuList = defineComponent({
  name: 'ProMenuList',
  props: {
    items: { type: Array as PropType<MenuDataItem[]>, default: () => [] },
    /** `group` renders parents as `ElMenuItemGroup` headings instead of collapsible sub-menus. */
    type: { type: String as PropType<'sub' | 'group'>, default: 'sub' },
    /** Translate item names through `menu.<key>`. */
    locale: { type: Boolean, default: true },
    messages: { type: Object as PropType<Record<string, any>>, default: undefined },
    level: { type: Number, default: 0 },
  },
  setup(props) {
    const label = (item: MenuDataItem) => getMenuName(item, { locale: props.locale, messages: props.messages })

    const titleOf = (item: MenuDataItem): VNodeChild[] => [
      renderIcon(item.icon),
      h('span', { class: 'pro-layout__menu-text' }, label(item)),
    ]

    const renderChildren = (children: MenuDataItem[]): VNodeChild =>
      h(ProMenuList, {
        items: children,
        type: props.type,
        locale: props.locale,
        messages: props.messages,
        level: props.level + 1,
      })

    const renderItem = (item: MenuDataItem): VNodeChild => {
      const index = getMenuKey(item)
      const children = getMenuChildren(item)
      const attrs = {
        'data-menu-key': index,
        'data-menu-path': item.path ?? '',
        ...(item.target ? { 'data-menu-target': item.target } : {}),
      }

      if (children.length && props.type === 'group') {
        return h(ElMenuItemGroup, { key: index, title: label(item) }, {
          default: () => [
            ...children.filter((child) => !child.hideInMenu).map((child) => renderItem(child)),
          ],
        })
      }

      if (children.length) {
        return h(ElSubMenu, { key: index, index, disabled: item.disabled, ...attrs }, {
          title: () => titleOf(item),
          default: () => [renderChildren(children)],
        })
      }

      return h(ElMenuItem, { key: index, index, disabled: item.disabled, ...attrs }, {
        default: () => titleOf(item),
      })
    }

    return () => props.items.filter((entry) => !entry.hideInMenu).map((entry) => renderItem(entry))
  },
})

export default ProMenuList
