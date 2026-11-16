import { computed, defineComponent, h, onMounted, ref, watch, type PropType, type VNodeChild } from 'vue'
import { ElColorPicker, ElDrawer, ElIcon, ElRadioButton, ElRadioGroup, ElSelect, ElOption, ElSwitch } from 'element-plus'
import { Setting } from '@element-plus/icons-vue'
import { useLocale } from '../locale'
import { usePersistence } from '../core/provider'
import { classNames, clone, debounce } from '../utils'
import { applySettings } from './utils/theme'
import type { ProLayoutSettings } from './types'

/**
 * The gear in the bottom-right corner. It edits a `ProLayoutSettings` object, mirrors it into
 * `localStorage` under `layout-setting`, and pushes the visual side effects (Element Plus dark
 * class, primary colour ramp, `<html lang>`) at once — so a host that never listens to
 * `onSettingsChange` still gets a working theme switch.
 */

export const DEFAULT_LAYOUT_SETTINGS: ProLayoutSettings = {
  navTheme: 'light',
  colorPrimary: '#409eff',
  layout: 'side',
  contentWidth: 'Fluid',
  fixedHeader: false,
  fixSiderbar: true,
  lang: 'zh-CN',
}

const THEME_OPTIONS: Array<{ value: 'light' | 'dark' | 'realDark'; labelPath: string }> = [
  { value: 'light', labelPath: 'layout.light' },
  { value: 'dark', labelPath: 'layout.dark' },
  { value: 'realDark', labelPath: 'layout.realDark' },
]

const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
]

const PRIMARY_PRESETS = ['#409eff', '#1677ff', '#13c2c2', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#eb2f96']

export const SettingDrawer = defineComponent({
  name: 'SettingDrawer',
  props: {
    /** Controlled settings object; the drawer keeps its own copy and emits every change. */
    settings: { type: Object as PropType<ProLayoutSettings>, default: undefined },
    /** Seed used when nothing has been persisted yet. */
    defaultSettings: { type: Object as PropType<ProLayoutSettings>, default: () => ({}) },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    /** Stick the handle to the viewport edge. */
    fixed: { type: Boolean, default: true },
    width: { type: Number, default: 300 },
    title: { type: String, default: undefined },
    /** Storage key, always namespaced by the provider's `storagePrefix`. */
    persistenceKey: { type: String, default: 'layout-setting' },
    /** Turn persistence off, e.g. for a read-only demo. */
    persist: { type: Boolean, default: true },
    /** Hide the floating handle and drive `open` from the host instead. */
    showHandle: { type: Boolean, default: true },
    onSettingsChange: { type: Function as PropType<(settings: ProLayoutSettings) => void>, default: undefined },
    onOpenChange: { type: Function as PropType<(open: boolean) => void>, default: undefined },
  },
  emits: ['update:open', 'update:settings', 'settings-change', 'open-change'],
  setup(props, { slots, emit, expose }) {
    const t = useLocale()
    const storage = usePersistence()

    const merge = (...sources: Array<ProLayoutSettings | undefined>) =>
      sources.reduce<ProLayoutSettings>((acc, item) => ({ ...acc, ...(item ?? {}) }), { ...DEFAULT_LAYOUT_SETTINGS })

    const restored = ref<ProLayoutSettings>({})
    const innerOpen = ref(props.defaultOpen)
    const isVisible = computed(() => props.open ?? innerOpen.value)

    const local = ref<ProLayoutSettings>(merge(restored.value, props.defaultSettings, props.settings))

    // Debounced: dragging the colour picker fires far more writes than storage should take.
    const writeSoon = debounce((next: ProLayoutSettings) => storage.set(props.persistenceKey, clone(next)), 120)

    function persist(next: ProLayoutSettings) {
      if (!props.persist) return
      writeSoon(next)
    }

    function setOpen(next: boolean) {
      if (props.open === undefined) innerOpen.value = next
      emit('update:open', next)
      emit('open-change', next)
    }

    function update(patch: Partial<ProLayoutSettings>) {
      local.value = { ...local.value, ...patch }
    }

    watch(
      () => props.settings,
      (next) => {
        if (!next) return
        const merged = merge(restored.value, props.defaultSettings, next)
        // Only follow the host when it really differs, or every keystroke would reset the drawer.
        if (JSON.stringify(merged) !== JSON.stringify(local.value)) local.value = merged
      },
      { deep: true },
    )

    watch(
      local,
      (next) => {
        emit('update:settings', clone(next))
        emit('settings-change', clone(next))
        applySettings(next)
        persist(next)
      },
      { deep: true },
    )

    onMounted(() => {
      const stored = props.persist ? storage.get<ProLayoutSettings>(props.persistenceKey) : undefined
      if (stored && typeof stored === 'object') {
        restored.value = stored
        local.value = merge(stored, props.defaultSettings, props.settings)
      }
      applySettings(local.value)
    })

    expose({ open: setOpen, getSettings: () => clone(local.value) })

    const row = (label: string, control: VNodeChild) =>
      h('div', { class: 'pro-setting-drawer__row' }, [
        h('span', { class: 'pro-setting-drawer__label' }, label),
        h('span', { class: 'pro-setting-drawer__control' }, [control]),
      ])

    const section = (key: string, children: VNodeChild[]) =>
      h('div', { class: 'pro-setting-drawer__block', key }, children)

    const renderThemeBlock = () =>
      section('theme', [
        h('div', { class: 'pro-setting-drawer__title' }, t.value('layout.theme')),
        row(
          t.value('layout.theme'),
          h(
            ElRadioGroup,
            {
              modelValue: local.value.navTheme ?? 'light',
              class: 'pro-setting-drawer__themes',
              'onUpdate:modelValue': (value: any) => update({ navTheme: value }),
            },
            {
              default: () =>
                THEME_OPTIONS.map((option) =>
                  h(ElRadioButton, { key: option.value, value: option.value }, { default: () => t.value(option.labelPath) }),
                ),
            },
          ),
        ),
        row(
          t.value('layout.settings'),
          h(ElColorPicker, {
            modelValue: local.value.colorPrimary,
            'predefine': PRIMARY_PRESETS,
            'show-alpha': false,
            'onUpdate:modelValue': (value: any) => update({ colorPrimary: value ?? DEFAULT_LAYOUT_SETTINGS.colorPrimary }),
          }),
        ),
      ])

    const renderLayoutBlock = () =>
      section('layout', [
        h('div', { class: 'pro-setting-drawer__title' }, t.value('layout.contentWidth')),
        row(
          t.value('layout.contentWidth'),
          h(ElSelect, {
            modelValue: local.value.contentWidth ?? 'Fluid',
            class: 'pro-setting-drawer__select',
            'onUpdate:modelValue': (value: any) => update({ contentWidth: value }),
          }, {
            default: () => [
              h(ElOption, { value: 'Fluid', label: 'Fluid' }),
              h(ElOption, { value: 'Wide', label: 'Wide' }),
            ],
          }),
        ),
        row(
          t.value('layout.fixedHeader'),
          h(ElSwitch, {
            modelValue: local.value.fixedHeader ?? false,
            'onUpdate:modelValue': (value: any) => update({ fixedHeader: !!value }),
          }),
        ),
        row(
          t.value('layout.fixSiderbar'),
          h(ElSwitch, {
            modelValue: local.value.fixSiderbar ?? false,
            'onUpdate:modelValue': (value: any) => update({ fixSiderbar: !!value }),
          }),
        ),
      ])

    const renderLanguageBlock = () =>
      section('language', [
        h('div', { class: 'pro-setting-drawer__title' }, t.value('layout.language')),
        row(
          t.value('layout.language'),
          h(ElSelect, {
            modelValue: local.value.lang ?? 'zh-CN',
            class: 'pro-setting-drawer__select',
            'onUpdate:modelValue': (value: any) => update({ lang: value }),
          }, {
            default: () => LANGUAGE_OPTIONS.map((option) => h(ElOption, { key: option.value, value: option.value, label: option.label })),
          }),
        ),
      ])

    return () =>
      h('div', { class: classNames('pro-setting-drawer', props.fixed ? 'is-fixed' : undefined) }, [
        props.showHandle
          ? h(
              'button',
              {
                type: 'button',
                class: 'pro-setting-drawer__handle',
                'aria-label': props.title ?? t.value('layout.settings'),
                onClick: () => setOpen(!isVisible.value),
              },
              [h(ElIcon, null, { default: () => h(Setting) })],
            )
          : null,
        h(
          ElDrawer,
          {
            modelValue: isVisible.value,
            title: props.title ?? t.value('layout.settings'),
            size: props.width,
            direction: 'rtl',
            'append-to-body': false,
            'modal-class': 'pro-setting-drawer__modal',
            'onUpdate:modelValue': (value: boolean) => setOpen(value),
          },
          {
            default: () => [
              h('div', { class: 'pro-setting-drawer__body' }, [
                renderThemeBlock(),
                renderLayoutBlock(),
                renderLanguageBlock(),
                slots.default?.({ settings: local.value, update }),
              ]),
            ],
          },
        ),
      ])
  },
})

export type SettingDrawerInstance = InstanceType<typeof SettingDrawer>
