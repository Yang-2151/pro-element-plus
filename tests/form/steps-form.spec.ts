import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { StepsForm, StepsFormStep } from '@src/form/StepsForm'

function mountSteps(options: { onFinish?: (values: Record<string, any>) => any } = {}) {
  const onFinish = options.onFinish ?? vi.fn()
  const wrapper = mount(StepsForm, {
    props: { onFinish },
    slots: {
      default: () => [
        h(StepsFormStep, {
          title: '账号',
          columns: [{ title: '名称', dataIndex: 'name', valueType: 'text', formItemProps: { required: true } }],
        }),
        h(StepsFormStep, {
          title: '资料',
          columns: [{ title: '年龄', dataIndex: 'age', valueType: 'number' }],
        }),
      ],
    },
  })
  return { wrapper, vm: wrapper.vm as any, onFinish }
}

describe('StepsForm', () => {
  it('registers every step and keeps an imperative handle per step', async () => {
    const { vm } = mountSteps()
    await flushPromises()

    expect(vm.steps).toHaveLength(2)
    // The registry stores a `ShallowRef` per step; a deep reactive array would unwrap it and lose the instance.
    expect(vm.steps[0].form.value).toBeTruthy()
    expect(typeof vm.steps[0].form.value.getFieldFormatValue).toBe('function')
    expect(vm.steps[1].form.value).toBeTruthy()
  })

  it('shows only the active step', async () => {
    const { wrapper } = mountSteps()
    await flushPromises()

    const forms = wrapper.findAll('.pro-form')
    expect(forms).toHaveLength(2)
    expect(forms[0].classes()).not.toContain('is-hidden')
    expect(forms[1].classes()).toContain('is-hidden')
  })

  it('refuses to advance while the active step is invalid', async () => {
    const { vm } = mountSteps()
    await flushPromises()

    await vm.next()
    expect(vm.current).toBe(0)

    vm.steps[0].form.value.setFieldsValue({ name: 'pro-element' })
    await vm.next()
    await flushPromises()
    expect(vm.current).toBe(1)
  })

  it('merges every step into one payload before onFinish', async () => {
    const onFinish = vi.fn()
    const { vm } = mountSteps({ onFinish })
    await flushPromises()

    vm.steps[0].form.value.setFieldsValue({ name: 'pro-element' })
    await vm.next()
    await flushPromises()
    vm.steps[1].form.value.setFieldsValue({ age: 3 })
    await vm.next()
    await flushPromises()

    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish.mock.calls[0][0]).toMatchObject({ name: 'pro-element', age: 3 })
  })

  it('renders a navigation pair and steps back', async () => {
    const { wrapper, vm } = mountSteps()
    await flushPromises()

    expect(wrapper.find('.pro-steps-form__actions').exists()).toBe(true)

    vm.steps[0].form.value.setFieldsValue({ name: 'pro-element' })
    await vm.next()
    await flushPromises()
    vm.prev()
    expect(vm.current).toBe(0)
  })

  it('stays on the last step when onFinish returns false', async () => {
    const { vm } = mountSteps({ onFinish: () => false })
    await flushPromises()

    vm.steps[0].form.value.setFieldsValue({ name: 'pro-element' })
    await vm.next()
    await flushPromises()
    await vm.next()
    await flushPromises()

    expect(vm.current).toBe(1)
  })
})
