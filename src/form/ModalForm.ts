import {
  computed,
  defineComponent,
  h,
  ref,
  watch,
  type Component,
  type PropType,
  type VNodeChild,
} from 'vue'
import { ElButton, ElDialog, ElDrawer } from 'element-plus'
import type { ProColumns, ProFormInstance, ProFormLayoutType, ProValueType } from '../core/types'
import { sleep } from '../utils'
import { useLocale } from '../locale'
import { ProForm } from './ProForm'
import { renderFormSubmitter } from './submitter'
import type { ProFormSubmitterProps } from './types'
import type { ProFormDateFormatterInput } from './formatValue'

/** Shared shape of the two overlay forms; the factory below keeps them behaviourally identical. */
export interface OverlayFormProps {
  modelValue?: boolean
  title?: string
  columns?: ProColumns
  onFinish?: (values: Record<string, any>) => Promise<boolean | void> | boolean | void
}

interface OverlayConfig {
  /** Component name, `ProModalForm` / `ProDrawerForm`. */
  name: string
  /** Root class of the wrapper. */
  rootClass: string
  /** Locale prefix of the footer labels: `form.modal` / `form.drawer`. */
  localePrefix: 'form.modal' | 'form.drawer'
  /** The Element Plus overlay component. */
  overlay: Component
  /** Overlay props derived from this component's props. */
  overlayProps: (props: Record<string, any>, visible: boolean) => Record<string, any>
}

/**
 * Builds a `ProForm` wrapped in an overlay with a `trigger`, an `onFinish` that decides whether the
 * overlay may close, and a reset-on-close policy. `ModalForm` and `DrawerForm` are the two
 * instantiations, sharing this contract entirely.
 */
export function createOverlayForm(config: OverlayConfig) {
  return defineComponent({
    name: config.name,
    props: {
      /** `v-model` — visibility of the overlay. */
      modelValue: { type: Boolean, default: false },
      /** Overlay heading. */
      title: { type: String, default: undefined },
      /** Dialog width, e.g. `600` or `'50%'`. */
      width: { type: [String, Number] as PropType<string | number>, default: undefined },
      /** Drawer size, e.g. `'40%'` or `480`. */
      size: { type: [String, Number] as PropType<string | number>, default: undefined },
      /** Drawer edge the panel slides from. */
      direction: { type: String as PropType<'ltr' | 'rtl' | 'ttb' | 'btt'>, default: 'rtl' },
      /** Schema driven fields, same contract as `ProForm columns`. */
      columns: { type: Array as PropType<ProColumns>, default: undefined },
      /** Element that opens the overlay when clicked; the `trigger` slot is the alternative. */
      trigger: { type: [Object, Function] as unknown as PropType<VNodeChild>, default: undefined },
      /** Returning `false` (or a promise resolving to `false`) keeps the overlay open. */
      onFinish: { type: Function as PropType<(values: Record<string, any>) => Promise<boolean | void> | boolean | void>, default: undefined },
      /** Props forwarded to `ElDialog`. */
      modalProps: { type: Object as PropType<Record<string, any>>, default: undefined },
      /** Props forwarded to `ElDrawer`. */
      drawerProps: { type: Object as PropType<Record<string, any>>, default: undefined },
      /** Form layout inside the overlay. */
      layout: { type: String as PropType<ProFormLayoutType>, default: 'horizontal' },
      /** Grid layout for the fields. */
      grid: { type: Boolean, default: false },
      /** `ElRow` props in grid mode. */
      rowProps: { type: Object as PropType<Record<string, any>>, default: undefined },
      /** `ElCol` props in grid mode. */
      colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
      /** Label column width. */
      labelWidth: { type: [String, Number] as PropType<string | number>, default: undefined },
      /** Delay the close by this many ms, so a slow `onFinish` still shows the loading state. */
      submitTimeout: { type: Number, default: undefined },
      /** Remove the footer buttons; the form has to be submitted from inside. */
      hideFooter: { type: Boolean, default: false },
      /** `false` keeps the entered values after closing — the default resets them. */
      preserveValuesOnClose: { type: Boolean, default: false },
      /** Values the form starts from. */
      initialValues: { type: Object as PropType<Record<string, any>>, default: undefined },
      /** Submitter config for the embedded form; `false` also hides the footer. */
      submitter: { type: [Boolean, Object] as PropType<false | ProFormSubmitterProps>, default: undefined },
      /** Read-only rendering of the embedded form. */
      readonly: { type: Boolean, default: false },
      /** Disabled controls in the embedded form. */
      disabled: { type: Boolean, default: false },
      /** Date payload format of the embedded form. */
      dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
      /** `valueType` override applied to every generated field, useful for read-only previews. */
      valueType: { type: [String, Array] as PropType<ProValueType>, default: undefined },
    },
    emits: ['update:modelValue', 'finish', 'open-change', 'valuesChange', 'validate-error'],
    setup(props, { slots, emit, expose }) {
      const t = useLocale()
      const visible = ref(Boolean(props.modelValue))
      const formInstance = ref<ProFormInstance>()
      const submitting = ref(false)
      /** Bumping the key remounts the form, which is how the reset-on-close policy is applied. */
      const formKey = ref(0)

      watch(
        () => props.modelValue,
        (value) => {
          visible.value = Boolean(value)
        },
      )

      watch(visible, (value) => {
        emit('open-change', value)
        if (!value && !props.preserveValuesOnClose) {
          formKey.value += 1
          formInstance.value = undefined
        }
      })

      function setVisible(next: boolean) {
        if (visible.value === next) return
        visible.value = next
        emit('update:modelValue', next)
      }

      async function onFinishHandler(values: Record<string, any>): Promise<boolean | void> {
        submitting.value = true
        try {
          if (props.submitTimeout) await sleep(props.submitTimeout)
          const result = props.onFinish ? await props.onFinish(values) : undefined
          if (result === false) return false
          setVisible(false)
          return result
        } finally {
          submitting.value = false
        }
      }

      function submit() {
        formInstance.value?.submit()
      }

      function reset() {
        formInstance.value?.resetFields()
      }

      expose({
        formInstance,
        submit,
        reset,
        setVisible,
        visible,
      })

      const triggerNode = computed<VNodeChild | null>(() => {
        const node = slots.trigger?.({ open: () => setVisible(true) }) ?? props.trigger
        if (node == null) return null
        return h(
          'span',
          { class: 'pro-overlay-form__trigger', onClick: () => setVisible(true) },
          [node as VNodeChild],
        )
      })

      const form = () =>
        h(
          ProForm,
          {
            key: formKey.value,
            formRef: (instance: ProFormInstance) => {
              formInstance.value = instance
            },
            initialValues: props.initialValues,
            columns: props.columns,
            layout: props.layout,
            grid: props.grid,
            rowProps: props.rowProps,
            colProps: props.colProps,
            labelWidth: props.labelWidth,
            readonly: props.readonly,
            disabled: props.disabled,
            dateFormatter: props.dateFormatter,
            valueType: props.valueType,
            submitter: false,
            onFinish: onFinishHandler,
            onValuesChange: (values: Record<string, any>) => emit('valuesChange', values),
            'onValidate-error': (error: unknown) => emit('validate-error', error),
          } as any,
          { default: slots.default, submitter: undefined, footer: undefined } as any,
        )

      const footer = () => {
        if (props.hideFooter || props.submitter === false) return null
        return renderFormSubmitter({
          config: props.submitter ?? {},
          t: (path, params) => t.value(path, params),
          onSubmit: submit,
          onReset: reset,
          loading: submitting.value,
        })
      }

      return () =>
        h('div', { class: config.rootClass }, [
          triggerNode.value,
          h(
            config.overlay,
            {
              ...config.overlayProps(props, visible.value),
              modelValue: visible.value,
              'onUpdate:modelValue': (value: boolean) => setVisible(value),
            },
            {
              default: () => [form()],
              footer: () => [footer()],
              ...pickSlots(slots, ['header', 'title', 'default']),
            },
          ),
          visible.value
            ? h('span', { class: 'pro-overlay-form__hidden-actions', 'aria-hidden': 'true' }, [
                h(ElButton, { class: 'pro-overlay-form__cancel', onClick: () => setVisible(false) }, () => t.value(`${config.localePrefix}.cancelText`)),
                h(ElButton, { class: 'pro-overlay-form__ok', type: 'primary', loading: submitting.value, onClick: submit }, () => t.value(`${config.localePrefix}.okText`)),
              ])
            : null,
        ])
    },
  })
}

function pickSlots(slots: Record<string, ((...args: any[]) => VNodeChild) | undefined>, names: string[]) {
  const out: Record<string, any> = {}
  for (const name of names) {
    const slot = slots[name]
    if (slot) out[name] = slot
  }
  return out
}

/** `ElDialog` + `ProForm`. */
export const ModalForm = createOverlayForm({
  name: 'ProModalForm',
  rootClass: 'pro-modal-form',
  localePrefix: 'form.modal',
  overlay: ElDialog,
  overlayProps: (props) => ({ title: props.title, width: props.width, appendToBody: true, ...props.modalProps }),
})

/** `ElDrawer` + `ProForm`, same contract as `ModalForm`. */
export const DrawerForm = createOverlayForm({
  name: 'ProDrawerForm',
  rootClass: 'pro-drawer-form',
  localePrefix: 'form.drawer',
  overlay: ElDrawer,
  overlayProps: (props) => ({ title: props.title, size: props.size, direction: props.direction, appendToBody: true, ...props.drawerProps }),
})

export type ModalFormInstance = InstanceType<typeof ModalForm>
export type DrawerFormInstance = InstanceType<typeof DrawerForm>
