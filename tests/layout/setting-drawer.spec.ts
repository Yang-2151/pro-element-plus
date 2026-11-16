import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ElColorPicker, ElSelect, ElSwitch } from 'element-plus'
import { ProProvider } from '@src/core/ProProvider'
import { DEFAULT_LAYOUT_SETTINGS, SettingDrawer } from '@src/layout/SettingDrawer'
import { resetSettingsEffects } from '@src/layout/utils/theme'
import type { ProLayoutSettings } from '@src/layout/types'

/** What `usePersistence()` writes with the default `pro-element` prefix. */
const KEY = 'pro-element:layout-setting'
const readStored = (): ProLayoutSettings | undefined => {
  const raw = localStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as ProLayoutSettings) : undefined
}

/** The debounce is 120ms; every storage assertion waits past it. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

const drawer = (wrapper: ReturnType<typeof mount>) => wrapper.findComponent({ name: 'SettingDrawer' })
const settings = (wrapper: ReturnType<typeof mount>) => drawer(wrapper).vm.getSettings() as ProLayoutSettings

/** `ElDrawer` renders its body lazily, so a mount is only useful after a tick. */
async function mountDrawer(props: Record<string, any> = {}, slots: Record<string, any> = {}) {
  const wrapper = mount(SettingDrawer, { props: { defaultOpen: true, ...props }, slots })
  await flushPromises()
  return wrapper
}

/** Mounted under a provider, which is the only way to move the storage prefix. */
async function mountWithProvider(props: Record<string, any>, providerConfig: Record<string, any>) {
  const wrapper = mount({
    render: () =>
      h(ProProvider, { value: providerConfig }, { default: () => h(SettingDrawer, { defaultOpen: true, ...props }) }),
  })
  await flushPromises()
  return wrapper
}

const themeInputs = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('input.el-radio-button__original-radio')
const root = () => document.documentElement

beforeEach(async () => {
  // Let a debounce scheduled by the previous test land before we look at storage.
  await settle()
  localStorage.clear()
  resetSettingsEffects()
  root().removeAttribute('lang')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('SettingDrawer', () => {
  it('opens from the floating handle with the provider wording', async () => {
    const wrapper = await mountDrawer({ defaultOpen: false })
    expect(wrapper.find('.pro-setting-drawer__body').exists()).toBe(false)

    await wrapper.find('.pro-setting-drawer__handle').trigger('click')
    expect(wrapper.find('.pro-setting-drawer__body').exists()).toBe(true)
    expect(wrapper.find('.el-drawer__title').text()).toBe('设置')
    expect(wrapper.findAll('.pro-setting-drawer__themes .el-radio-button__inner').map((node) => node.text()))
      .toEqual(['明亮', '暗黑', '极暗'])
    expect(wrapper.findAll('.pro-setting-drawer__title').map((node) => node.text()))
      .toEqual(['主题', '内容区域宽度', '语言'])
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    expect(wrapper.emitted('open-change')?.[0]).toEqual([true])
  })

  it('lets the host drive `open` and hide the handle', async () => {
    const onOpenChange = vi.fn()
    const wrapper = await mountDrawer({ open: false, showHandle: false, onOpenChange })
    expect(wrapper.find('.pro-setting-drawer__handle').exists()).toBe(false)

    // The exposed command only reports intent: the prop decides what is rendered.
    drawer(wrapper).vm.open(true)
    await nextTick()
    expect(wrapper.find('.pro-setting-drawer__body').exists()).toBe(false)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenLastCalledWith(true)

    await wrapper.setProps({ open: true })
    expect(wrapper.find('.pro-setting-drawer__body').exists()).toBe(true)
  })

  it('switches the theme and mirrors it into the document', async () => {
    const wrapper = await mountDrawer()
    await themeInputs(wrapper)[1].setValue(true)

    expect(settings(wrapper).navTheme).toBe('dark')
    expect(root().classList.contains('dark')).toBe(true)
    expect(wrapper.emitted('settings-change')?.[0]?.[0]).toMatchObject({ navTheme: 'dark' })
    expect(wrapper.emitted('update:settings')).toBeTruthy()

    await themeInputs(wrapper)[0].setValue(true)
    expect(root().classList.contains('dark')).toBe(false)
    expect(settings(wrapper).navTheme).toBe('light')
  })

  it('keeps the whole settings object, not just the edited key', async () => {
    const wrapper = await mountDrawer({ defaultSettings: { colorPrimary: '#13c2c2', fixSiderbar: false } })
    expect(settings(wrapper)).toEqual({ ...DEFAULT_LAYOUT_SETTINGS, colorPrimary: '#13c2c2', fixSiderbar: false })
  })

  it('follows a controlled `settings` prop when it really changes', async () => {
    const wrapper = await mountDrawer({ settings: { navTheme: 'light', contentWidth: 'Fluid' } })
    await wrapper.setProps({ settings: { navTheme: 'realDark', contentWidth: 'Wide' } })
    expect(settings(wrapper).navTheme).toBe('realDark')
    expect(settings(wrapper).contentWidth).toBe('Wide')
    expect(root().classList.contains('pro-real-dark')).toBe(true)
  })

  it('writes the primary colour ramp, the way Element Plus expects it', async () => {
    const wrapper = await mountDrawer()
    await wrapper.findComponent(ElColorPicker).vm.$emit('update:modelValue', '#13c2c2')
    expect(settings(wrapper).colorPrimary).toBe('#13c2c2')
    expect(root().style.getPropertyValue('--el-color-primary')).toBe('#13c2c2')
    // Three levels lighter than #13c2c2, mixed towards white.
    expect(root().style.getPropertyValue('--el-color-primary-light-3')).toBe('#5ad4d4')
  })

  it('sets `<html lang>` from the language select', async () => {
    const wrapper = await mountDrawer()
    await wrapper.findAllComponents(ElSelect)[1].vm.$emit('update:modelValue', 'en-US')
    expect(settings(wrapper).lang).toBe('en-US')
    expect(root().getAttribute('lang')).toBe('en-US')
  })

  it('applies the content width and the two switches', async () => {
    const wrapper = await mountDrawer()
    await wrapper.findAllComponents(ElSelect)[0].vm.$emit('update:modelValue', 'Wide')
    const switches = wrapper.findAllComponents(ElSwitch)
    await switches[0].vm.$emit('update:modelValue', true)
    await switches[1].vm.$emit('update:modelValue', false)
    expect(settings(wrapper)).toMatchObject({ contentWidth: 'Wide', fixedHeader: true, fixSiderbar: false })
  })

  it('debounces the storage write so a drag fires once', async () => {
    const wrapper = await mountDrawer()
    // Fake clock only from here on: the drawer itself needs the real one to render.
    vi.useFakeTimers()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const switches = wrapper.findAllComponents(ElSwitch)
    await switches[0].vm.$emit('update:modelValue', true)
    await switches[0].vm.$emit('update:modelValue', false)
    await switches[0].vm.$emit('update:modelValue', true)
    await nextTick()

    expect(settings(wrapper).fixedHeader).toBe(true)
    expect(setItem).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    // The adapter probes storage with a throwaway key before it writes, hence the filter.
    expect(setItem.mock.calls.filter((call) => call[0] === KEY)).toHaveLength(1)
    expect(readStored()).toMatchObject({ fixedHeader: true })
  })

  it('restores a persisted theme before the host asks for it', async () => {
    localStorage.setItem(KEY, JSON.stringify({ navTheme: 'realDark', contentWidth: 'Wide' }))
    const onSettingsChange = vi.fn()
    const wrapper = await mountDrawer({ onSettingsChange })

    expect(settings(wrapper)).toMatchObject({ navTheme: 'realDark', contentWidth: 'Wide' })
    expect(root().classList.contains('pro-real-dark')).toBe(true)
    expect(onSettingsChange).toHaveBeenCalledWith(expect.objectContaining({ navTheme: 'realDark' }))
  })

  it('orders host input above what is in storage', async () => {
    localStorage.setItem(KEY, JSON.stringify({ navTheme: 'realDark', contentWidth: 'Wide' }))
    const seeded = await mountDrawer({ defaultSettings: { contentWidth: 'Fluid' } })
    expect(settings(seeded).navTheme).toBe('realDark')
    expect(settings(seeded).contentWidth).toBe('Fluid')

    const controlled = await mountDrawer({ settings: { navTheme: 'light', contentWidth: 'Fluid' } })
    expect(settings(controlled).navTheme).toBe('light')
  })

  it('persist = false neither reads nor writes', async () => {
    localStorage.setItem(KEY, JSON.stringify({ navTheme: 'realDark' }))
    const wrapper = await mountDrawer({ persist: false })
    expect(settings(wrapper).navTheme).toBe('light')

    await themeInputs(wrapper)[1].setValue(true)
    await settle()
    expect(readStored()).toMatchObject({ navTheme: 'realDark' })
  })

  it('honours the provider storage prefix and a custom key', async () => {
    const wrapper = await mountWithProvider({}, { settings: { storagePrefix: 'acme' } })
    await themeInputs(wrapper)[1].setValue(true)
    await settle()
    expect(JSON.parse(localStorage.getItem('acme:layout-setting') ?? '{}')).toMatchObject({ navTheme: 'dark' })
    expect(localStorage.getItem(KEY)).toBe(null)

    const keyed = await mountDrawer({ persistenceKey: 'shell-setting' })
    await themeInputs(keyed)[2].setValue(true)
    await settle()
    expect(JSON.parse(localStorage.getItem('pro-element:shell-setting') ?? '{}')).toMatchObject({ navTheme: 'realDark' })
  })

  it('hands extra controls to the default slot', async () => {
    const wrapper = await mountDrawer(
      {},
      {
        default: ({ settings: current, update }: any) =>
          h('button', { class: 'slot-extra', onClick: () => update({ layout: 'top' }) }, current.layout),
      },
    )
    expect(wrapper.find('.slot-extra').text()).toBe('side')
    await wrapper.find('.slot-extra').trigger('click')
    expect(settings(wrapper).layout).toBe('top')
  })
})
