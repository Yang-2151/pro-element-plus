import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  type ComputedRef,
  type PropType,
  type ShallowRef,
  type VNodeChild,
} from 'vue'
import { ElButton, ElStep, ElSteps } from 'element-plus'
import type { ProColumns, ProFormInstance, ProFormLayoutType } from '../core/types'
import { clone } from '../utils'
import { mergeDeep } from './useFormContext'
import { useLocale } from '../locale'
import { ProForm } from './ProForm'
import type { ProFormSubmitterProps } from './types'
import type { ProFormDateFormatterInput } from './formatValue'

/** One registered `<StepsForm.StepForm>` child; `props` is Vue's reactive proxy, so it stays live. */
export interface ProFormStepEntry {
  props: Record<string, any>
  form: ShallowRef<ProFormInstance | undefined>
}

interface StepsFormController {
  current: ComputedRef<number>
  steps: ProFormStepEntry[]
}

const STEPS_FORM_KEY = Symbol('pro-steps-form')

function useStepsForm(): StepsFormController | undefined {
  return inject<StepsFormController | undefined>(STEPS_FORM_KEY, undefined)
}

/**
 * A single step: its own `ProForm`, registered with the enclosing `StepsForm`. Standalone it degrades
 * to a plain form, which keeps `StepForm` usable on its own.
 */
export const StepsFormStep = defineComponent({
  name: 'ProFormStep',
  props: {
    /** Step title shown in `ElSteps`. */
    title: { type: String, default: undefined },
    /** Secondary title rendered beside `title`. */
    subTitle: { type: String, default: undefined },
    /** Description line under the title. */
    description: { type: String, default: undefined },
    /** Force the step status; otherwise it follows the active index. */
    status: { type: String as PropType<'wait' | 'process' | 'finish' | 'error'>, default: undefined },
    /** Stable identifier used by `goTo(name)`. */
    name: { type: String, default: undefined },
    /** Schema driven fields, same contract as `ProForm columns`. */
    columns: { type: Array as PropType<ProColumns>, default: undefined },
    /** Values this step starts from. */
    initialValues: { type: Object as PropType<Record<string, any>>, default: undefined },
    layout: { type: String as PropType<ProFormLayoutType>, default: undefined },
    grid: { type: Boolean, default: undefined },
    rowProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    labelWidth: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** `false` removes this step's own submitter pair. */
    submitter: { type: [Boolean, Object] as PropType<false | ProFormSubmitterProps>, default: undefined },
    readonly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
    /** Runs when leaving this step forward; returning `false` keeps the user on it. */
    onFinish: { type: Function as PropType<(values: Record<string, any>) => Promise<boolean | void> | boolean | void>, default: undefined },
    /** Receives this step's imperative instance. */
    formRef: { type: Function as PropType<(instance: ProFormInstance) => void>, default: undefined },
  },
  setup(props, { slots, expose }) {
    const parent = useStepsForm()
    const form = shallowRef<ProFormInstance>()
    const entry: ProFormStepEntry = { props, form }

    let unregister: (() => void) | undefined
    if (parent) {
      parent.steps.push(entry)
      unregister = () => {
        const at = parent.steps.indexOf(entry)
        if (at >= 0) parent.steps.splice(at, 1)
      }
      onBeforeUnmount(unregister)
    }

    // Derived, not captured: a removed step shifts the remaining indices.
    const index = computed(() => (parent ? parent.steps.indexOf(entry) : 0))
    const isActive = computed(() => !parent || parent.current.value === index.value)

    expose({ form, isActive, index })

    return () =>
      h(
        ProForm,
        {
          columns: props.columns,
          initialValues: props.initialValues,
          layout: props.layout,
          grid: props.grid,
          rowProps: props.rowProps,
          colProps: props.colProps,
          labelWidth: props.labelWidth,
          submitter: props.submitter,
          readonly: props.readonly,
          disabled: props.disabled,
          dateFormatter: props.dateFormatter,
          hidden: parent ? !isActive.value : false,
          formRef: (instance: ProFormInstance) => {
            form.value = instance
            props.formRef?.(instance)
          },
        },
        {
          default: () => slots.default?.(),
          empty: () => slots.empty?.(),
          submitter: () => slots.submitter?.(),
          footer: () => slots.footer?.(),
        },
      )
  },
})

/** Navigation pair config; `false` removes it entirely. */
export interface ProFormStepsSubmitter {
  prevText?: string
  nextText?: string
  submitText?: string
  render?: (dom: { prev: VNodeChild; next: VNodeChild }, onSubmit: () => void) => VNodeChild
}

/**
 * `ProComponents`' `StepsForm`: an `ElSteps` head over one `StepForm` per step, a merged value store,
 * and a 上一步 / 下一步 / 提交 pair that validates only the active step.
 */
export const StepsForm = defineComponent({
  name: 'StepsForm',
  props: {
    /** `v-model:current` — the active step index. */
    current: { type: Number, default: undefined },
    /** Initial step when uncontrolled. */
    defaultCurrent: { type: Number, default: 0 },
    /** Step arrangement, matching `ElSteps`' `direction`. */
    direction: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    /** `ElSteps` size. */
    size: { type: String as PropType<'small' | 'default'>, default: undefined },
    /** Allow clicking a step header to jump back to an already visited step. */
    clickable: { type: Boolean, default: true },
    /** Layout forwarded to every step form. */
    layout: { type: String as PropType<ProFormLayoutType>, default: undefined },
    grid: { type: Boolean, default: undefined },
    rowProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    colProps: { type: Object as PropType<Record<string, any>>, default: undefined },
    labelWidth: { type: [String, Number] as PropType<string | number>, default: undefined },
    dateFormatter: { type: [String, Function] as PropType<ProFormDateFormatterInput>, default: 'string' },
    readonly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** `false` removes the navigation pair; an object overrides its labels or render. */
    submitter: { type: [Boolean, Object] as PropType<false | ProFormStepsSubmitter>, default: undefined },
    /** Replace the `ElSteps` head entirely. */
    stepsRender: { type: Function as PropType<(dom: VNodeChild, info: { current: number }) => VNodeChild>, default: undefined },
    /** Wrap the whole form + actions pair. */
    stepsFormRender: { type: Function as PropType<(form: VNodeChild, actions: VNodeChild) => VNodeChild>, default: undefined },
    /** Runs once the last step is submitted; returning `false` keeps the form on that step. */
    onFinish: { type: Function as PropType<(values: Record<string, any>) => Promise<boolean | void> | boolean | void>, default: undefined },
    /** Runs whenever the active step changes. */
    onStepsChange: { type: Function as PropType<(current: number) => void>, default: undefined },
  },
  emits: ['update:current', 'change', 'step-finish', 'finish', 'validate-error'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const internalCurrent = ref(props.current ?? props.defaultCurrent ?? 0)
    const maxVisited = ref(internalCurrent.value)
    /** `shallowReactive` so the `ShallowRef` each child registers stays a ref instead of being unwrapped. */
    const steps = shallowReactive<ProFormStepEntry[]>([])
    const formData = ref<Record<string, any>>({})
    const submitting = ref(false)

    const current = computed({
      get: () => (props.current === undefined ? internalCurrent.value : props.current),
      set: (value: number) => {
        internalCurrent.value = value
        emit('update:current', value)
      },
    })

    const total = computed(() => steps.length)

    provide<StepsFormController>(STEPS_FORM_KEY, { current, steps })

    function setCurrent(value: number) {
      const next = Math.max(0, Math.min(value, Math.max(0, total.value - 1)))
      if (next === current.value) return
      current.value = next
      maxVisited.value = Math.max(maxVisited.value, next)
      emit('change', next)
      props.onStepsChange?.(next)
    }

    async function commitActive(): Promise<boolean> {
      const entry = steps[current.value]
      const form = entry?.form.value
      if (!form) return true
      try {
        await form.validate()
      } catch (error) {
        emit('validate-error', error)
        return false
      }
      const values = form.getFieldFormatValue()
      formData.value = mergeDeep(clone(formData.value), values)
      if (entry.props.onFinish) {
        if ((await entry.props.onFinish(values)) === false) return false
      }
      emit('step-finish', { current: current.value, values, formData: clone(formData.value) })
      return true
    }

    async function next() {
      submitting.value = true
      try {
        if (!(await commitActive())) return
        if (current.value >= total.value - 1) {
          const merged = clone(formData.value)
          if (props.onFinish && (await props.onFinish(merged)) === false) return
          return
        }
        setCurrent(current.value + 1)
      } finally {
        submitting.value = false
      }
    }

    function prev() {
      setCurrent(current.value - 1)
    }

    function goTo(target: number | string) {
      const index = typeof target === 'number' ? target : steps.findIndex((entry) => entry.props.name === target)
      if (index < 0) return
      // Forward jumps have to be earned: only visited steps are reachable by clicking.
      setCurrent(Math.min(index, maxVisited.value))
    }

    function reset() {
      formData.value = {}
      maxVisited.value = 0
      setCurrent(0)
      for (const entry of steps) entry.form.value?.resetFields()
    }

    expose({ next, prev, goTo, reset, current, formData, steps, submit: next })

    function renderHead(): VNodeChild {
      const dom = h(
        ElSteps,
        {
          active: current.value,
          direction: props.direction,
          size: props.size === 'small' ? 'small' : undefined,
          alignCenter: props.direction !== 'vertical',
        },
        () =>
          steps.map((entry, index) =>
            h(ElStep, {
              key: index,
              title: entry.props.title ?? String(index + 1),
              subTitle: entry.props.subTitle,
              description: entry.props.description,
              status: entry.props.status,
              onClick: props.clickable ? () => goTo(index) : undefined,
            }),
          ),
      )
      return props.stepsRender ? props.stepsRender(dom, { current: current.value }) : dom
    }

    function renderActions(): VNodeChild {
      if (props.submitter === false) return null
      const config = props.submitter ?? {}
      const isLast = current.value >= total.value - 1
      const prevDom = current.value === 0 ? null : h(ElButton, { onClick: prev }, () => config.prevText ?? t.value('form.step.prev'))
      const nextDom = h(
        ElButton,
        { type: 'primary', loading: submitting.value, onClick: () => void next() },
        () => (isLast ? config.submitText ?? t.value('form.step.done') : config.nextText ?? t.value('form.step.next')),
      )
      if (config.render) return config.render({ prev: prevDom, next: nextDom }, () => void next())
      return h('div', { class: 'pro-steps-form__actions' }, [prevDom, nextDom])
    }

    return () => {
      const body = h('div', { class: 'pro-steps-form__body' }, slots.default?.())
      const actions = renderActions()
      const form = h('div', { class: ['pro-steps-form', `pro-steps-form--${props.direction}`] }, [renderHead(), body, actions])
      return props.stepsFormRender ? props.stepsFormRender(form, actions) : form
    }
  },
})

;(StepsForm as unknown as Record<string, unknown>).StepForm = StepsFormStep

export type StepsFormComponent = InstanceType<typeof StepsForm>
export type StepsFormStepComponent = InstanceType<typeof StepsFormStep>
