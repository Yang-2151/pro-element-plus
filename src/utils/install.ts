import type { App, Component, Plugin } from 'vue'

export type WithInstall<T> = T & {
  install: (app: App) => void
}

/** Attach a component to the app under its own name and the `ProXxx` alias. */
export function withInstall<T extends Component>(component: T, name?: string): WithInstall<T> {
  const comp = component as WithInstall<T>
  const shortName = name ?? getComponentName(comp)
  comp.install = (app: App) => {
    if (shortName) {
      app.component(shortName, comp)
      const stripped = shortName.replace(/^Pro/, '')
      if (stripped && stripped !== shortName) {
        app.component(stripped, comp)
      }
    }
  }
  return comp
}

export function getComponentName(component: unknown): string | undefined {
  if (!component || typeof component !== 'object') return undefined
  const record = component as { name?: string; __name?: string }
  return record.name ?? record.__name
}

/** Element Plus exposes `ElTable`; consumers often want `ProTable` too. */
export function namesFromPrefix(name: string, prefix: string): string[] {
  return [name, name.replace(new RegExp(`^${prefix}`), '')].filter((n, i, all) => all.indexOf(n) === i)
}

export function isPlugin(target: unknown): target is Plugin {
  return !!target && typeof target === 'object' && 'install' in target && typeof (target as Plugin).install === 'function'
}
