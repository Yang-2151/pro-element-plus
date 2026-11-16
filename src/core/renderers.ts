import { h, type VNode, type VNodeChild } from 'vue'
import { ElTag, ElTooltip } from 'element-plus'
import type { ProNormalizedOption, ProSchema } from './types'

const STATUS_COLOR: Record<string, string> = {
  success: '#52c41a',
  error: '#ff4d4f',
  warning: '#faad14',
  processing: '#1677ff',
  default: '#d9d9d9',
  disabled: '#bfbfbf',
}

/** `valueEnum.status` → Element Plus tag type, the mapping ProComponents does with Badge status. */
export const STATUS_TO_TAG_TYPE: Record<string, 'success' | 'danger' | 'warning' | 'primary' | 'info'> = {
  success: 'success',
  error: 'danger',
  warning: 'warning',
  processing: 'primary',
  default: 'info',
  disabled: 'info',
}

export function renderText(value: unknown): VNodeChild {
  if (value == null || value === '') return ''
  if (typeof value === 'object') return value as VNodeChild
  return h('span', { class: 'pro-text' }, String(value))
}

/**
 * ProComponents renders a `status` valueEnum as `<Badge status /> + text`. Element Plus has no
 * table-facing Badge idiom, so this is a coloured dot plus label — it reads the same and themes
 * off `--el-color-*`.
 */
export function renderStatusTag(option: ProNormalizedOption): VNode {
  const status = option.status ?? 'default'
  const label = option.label ?? String(option.value)
  if (status === 'default' || status === 'disabled') {
    return h('span', { class: ['pro-status', `pro-status--${status}`] }, [label])
  }
  return h('span', { class: ['pro-status', `pro-status--${status}`, 'is-badge'] }, [
    h('i', {
      class: ['pro-status-dot', status === 'processing' ? 'pro-status-dot--pulse' : ''],
      style: { background: option.color ?? STATUS_COLOR[status] ?? STATUS_COLOR.default },
    }),
    h('span', { class: 'pro-status-text' }, label),
  ])
}

export function renderTagList(
  options: Array<Partial<ProNormalizedOption> | undefined | null>,
  type: 'success' | 'danger' | 'warning' | 'info' | 'primary' = 'primary',
): VNode {
  const children = options
    .filter((option): option is Partial<ProNormalizedOption> => !!option)
    .map((option, index) => {
      const tagType = (option.status ? STATUS_TO_TAG_TYPE[option.status] : undefined) ?? type
      const icon = option.icon
      return h(
        ElTag,
        {
          key: `${String(option.value)}-${index}`,
          type: tagType as any,
          effect: 'light',
          size: 'small',
        },
        () => [
          icon ? h('span', { class: 'pro-tag-icon' }, [normalizeIcon(icon)]) : null,
          h('span', null, String(option.label ?? '')),
        ] as any,
      )
    })
  return h('span', { class: 'pro-tag-list' }, children as any)
}

function normalizeIcon(icon: unknown): VNodeChild {
  if (typeof icon === 'function') return (icon as () => VNodeChild)()
  if (typeof icon === 'string') return icon
  return icon as VNodeChild
}

export function renderEllipsis(content: VNodeChild, ellipsis?: ProSchema['ellipsis'], tooltipText = ''): VNodeChild {
  const node = h('span', { class: 'pro-ellipsis' }, [content] as any)
  const showTooltip = ellipsis === true || (typeof ellipsis === 'object' && ellipsis.showTooltip !== false)
  if (!showTooltip || !tooltipText) return node
  return h(ElTooltip, { content: tooltipText, placement: 'top', effect: 'dark' }, { default: () => [node] })
}

export function renderTooltipTitle(title: VNodeChild, tooltip: unknown): VNodeChild {
  if (!tooltip) return title
  const config = typeof tooltip === 'string' ? { content: tooltip } : ((tooltip as Record<string, any>) ?? {})
  const content = config.content ?? config.title ?? config.text
  if (!content) return title
  return h(
    ElTooltip,
    { placement: 'top', effect: 'dark', ...config, content },
    { default: () => [h('span', { class: 'pro-tooltip-title' }, [title]) as any] },
  )
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (globalThis.navigator?.clipboard?.writeText) {
    return globalThis.navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    )
  }
  // Non-secure contexts have no async clipboard; the textarea trick still works there.
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'absolute'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return Promise.resolve(ok)
  } catch {
    return Promise.resolve(false)
  }
}
