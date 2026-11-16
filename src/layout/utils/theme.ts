import type { ProLayoutSettings, ProLayoutTheme } from '../types'

/**
 * Side effects the settings drawer owns. Element Plus dark mode is a single `dark` class on
 * `<html>` and its primary colour is a family of generated shades, so a colour picker really has
 * to write eleven variables.
 */

export const DARK_CLASS = 'dark'
export const REAL_DARK_CLASS = 'pro-real-dark'

export function canUseDom(): boolean {
  return typeof document !== 'undefined' && !!document.documentElement
}

function hexToRgb(color: string): [number, number, number] | undefined {
  const value = color.trim()
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(value)
  if (short) return [parseInt(short[1], 16) * 17, parseInt(short[2], 16) * 17, parseInt(short[3], 16) * 17]
  const long = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value)
  if (long) return [parseInt(long[1], 16), parseInt(long[2], 16), parseInt(long[3], 16)]
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(value)
  if (rgb) {
    const parts = rgb[1].split(/[\s,]+/).filter(Boolean).map(Number)
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => !Number.isNaN(n))) {
      return [parts[0], parts[1], parts[2]]
    }
  }
  return undefined
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')).join('')}`
}

/** Same maths as Element Plus' own generator: lighten towards white, darken towards black. */
export function mixColor(color: string, weight: number, target = '#ffffff'): string {
  const a = hexToRgb(color)
  const b = hexToRgb(target)
  if (!a || !b) return color
  const p = Math.min(1, Math.max(0, weight / 100))
  return toHex([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p])
}

export function applyPrimaryColor(color?: string) {
  if (!color || !canUseDom()) return
  const style = document.documentElement.style
  style.setProperty('--el-color-primary', color)
  style.setProperty('--pro-color-primary', color)
  for (let level = 1; level <= 9; level++) {
    style.setProperty(`--el-color-primary-light-${level}`, mixColor(color, level * 10))
  }
  style.setProperty('--el-color-primary-dark-2', mixColor(color, 20, '#000000'))
}

/** `dark` and `realDark` both flip Element Plus into dark mode; `realDark` adds a pure-black tier. */
export function applyTheme(theme?: ProLayoutTheme) {
  if (!canUseDom()) return
  const root = document.documentElement
  const dark = theme === 'dark' || theme === 'realDark'
  root.classList[dark ? 'add' : 'remove'](DARK_CLASS)
  root.classList[theme === 'realDark' ? 'add' : 'remove'](REAL_DARK_CLASS)
}

export function applyDocumentLang(lang?: string) {
  if (!lang || !canUseDom()) return
  document.documentElement.setAttribute('lang', lang)
}

/** One entry point so `ProLayout` and `SettingDrawer` never drift apart. */
export function applySettings(settings: ProLayoutSettings | undefined) {
  if (!settings) return
  applyTheme(settings.navTheme)
  applyPrimaryColor(settings.colorPrimary)
  applyDocumentLang(settings.lang)
}

/** Undo what `applySettings` did — used by the drawer on unmount and by tests. */
export function resetSettingsEffects() {
  if (!canUseDom()) return
  const root = document.documentElement
  root.classList.remove(DARK_CLASS, REAL_DARK_CLASS)
  const style = root.style
  for (const property of ['--el-color-primary', '--pro-color-primary', '--el-color-primary-dark-2']) {
    style.removeProperty(property)
  }
  for (let level = 1; level <= 9; level++) style.removeProperty(`--el-color-primary-light-${level}`)
}
