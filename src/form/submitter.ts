import { h, type VNode, type VNodeChild } from 'vue'
import { ElButton, ElCol, ElTooltip } from 'element-plus'
import type { ProFormSubmitterProps } from './types'

export interface SubmitterRenderOptions {
  /** Resolved submitter config; `false` renders nothing. */
  config: false | ProFormSubmitterProps
  /** Localised label lookup. */
  t: (path: string, params?: Record<string, any>) => string
  /** Click handler for 提交. */
  onSubmit: () => void
  /** Click handler for 重置. */
  onReset: () => void
  /** Loading state of the submit button. */
  loading?: boolean
  /** Reset button loading state. */
  resetLoading?: boolean
  /** Custom submitter slot content, wins over `config.render`. */
  slot?: VNodeChild
  /** Wrap the pair in an `ElCol` so it participates in a grid row. */
  grid?: boolean
  /** `ElCol` props used in grid mode. */
  colProps?: Record<string, any>
  /** Extra classes on the wrapper. */
  class?: string
}

/**
 * The 重置 / 提交 pair every ProComponents form ends with. Labels default to `form.reset` /
 * `form.submit` and can be overridden with `submitter.searchConfig`.
 */
export function renderFormSubmitter(options: SubmitterRenderOptions): VNodeChild {
  if (options.config === false) return null
  const config = options.config ?? {}
  if (options.slot != null) return options.slot

  const submitText = config.searchConfig?.submitText ?? options.t('form.submit')
  const resetText = config.searchConfig?.resetText ?? options.t('form.reset')

  const submitDom = h(
    ElButton,
    {
      type: 'primary',
      loading: options.loading,
      ...config.submitButtonProps,
      onClick: () => options.onSubmit(),
    },
    () => submitText,
  )
  const resetDom = h(
    ElButton,
    {
      loading: options.resetLoading,
      ...config.resetButtonProps,
      onClick: () => options.onReset(),
    },
    () => resetText,
  )

  const withTooltip = (node: VNode, title?: string) =>
    title ? h(ElTooltip, { content: title, placement: 'top' }, { default: () => [node] }) : node

  const pair = h('div', { class: ['pro-form__submitter', `pro-form__submitter--${config.align ?? 'left'}`, options.class] }, [
    withTooltip(resetDom, config.searchConfig?.resetTooltip),
    withTooltip(submitDom, config.searchConfig?.submitTooltip),
  ])

  if (config.render) return h('div', { class: ['pro-form__submitter', options.class] }, [config.render(submitDom, resetDom, config)])
  if (options.grid) return h(ElCol, { span: 24, ...options.colProps, class: 'pro-form__submitter-col' }, { default: () => [pair] })
  return pair
}
