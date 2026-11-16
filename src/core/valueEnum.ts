import type { ProNormalizedOption, ProValueEnum, ProValueEnumItem } from './types'

/** ProComponents spells statuses `Processing`/`Success`; every colour and class table here is lowercase. */
function normalizeStatus(status?: string): string | undefined {
  return status?.toLowerCase()
}

function toItem(raw: ProValueEnumItem | string | number | boolean, key: string): ProNormalizedOption {
  if (raw == null) {
    return { value: key, label: String(key), raw: {} }
  }
  if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
    return { value: key, label: String(raw), raw: { text: String(raw) } }
  }
  const entity = raw as ProValueEnumItem
  const label = String(entity.label ?? entity.text ?? key)
  return {
    value: entity.value ?? key,
    label,
    disabled: entity.disabled,
    status: normalizeStatus(entity.status),
    color: entity.color,
    icon: entity.icon,
    raw: entity,
  }
}

/**
 * `valueEnum` accepts an object map (ProComponents style) or an array (Element Plus style).
 * Normalising once here means cell renderers, filter widgets and select options all read the
 * same shape.
 */
export function normalizeValueEnum(valueEnum?: ProValueEnum | (() => ProValueEnum)): ProNormalizedOption[] {
  if (!valueEnum) return []
  const source = typeof valueEnum === 'function' ? valueEnum() : valueEnum
  if (!source) return []
  if (Array.isArray(source)) {
    return source.map((item, index) => {
      if (typeof item === 'string' || typeof item === 'number') {
        return { value: item, label: String(item), raw: { text: String(item) } }
      }
      const entity = item as ProValueEnumItem
      return {
        value: entity.value ?? index,
        label: String(entity.label ?? entity.text ?? entity.value ?? index),
        disabled: entity.disabled,
        status: normalizeStatus(entity.status),
        color: entity.color,
        icon: entity.icon,
        raw: entity,
      }
    })
  }
  return Object.keys(source).map((key) => toItem((source as Record<string, any>)[key], key))
}

export function findOption(
  options: ProNormalizedOption[],
  value: unknown,
): ProNormalizedOption | undefined {
  if (value == null) return undefined
  return options.find((option) => {
    if (option.value === value) return true
    // Server payloads commonly send numbers as strings; match loosely on the scalar forms.
    return typeof option.value !== 'boolean' && String(option.value) === String(value)
  })
}

/** `status` in a valueEnum maps onto Element Plus tag types, same table ProComponents uses. */
export const STATUS_TAG_TYPE: Record<string, string> = {
  Success: 'success',
  success: 'success',
  Error: 'danger',
  error: 'danger',
  Warning: 'warning',
  warning: 'warning',
  Processing: 'primary',
  processing: 'primary',
  Default: 'info',
  default: 'info',
  Disabled: 'info',
  disabled: 'info',
}

export const STATUS_TEXT: Record<string, string> = {
  success: '正常',
  error: '异常',
  warning: '警告',
  processing: '进行中',
  default: '默认',
  disabled: '禁用',
}

export function optionsToValueEnum(options: ProNormalizedOption[]): Record<string, ProValueEnumItem> {
  const result: Record<string, ProValueEnumItem> = {}
  for (const option of options) result[String(option.value)] = option.raw
  return result
}
