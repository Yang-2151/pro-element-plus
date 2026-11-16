import type { Component } from 'vue'

const structural = new Map<string, Component>()

/**
 * Composite fields (`formList`, `group`, `dependency`, `formSet`, `object`) are rendered by the
 * schema engine, but live in their own modules. They register themselves here on import so the
 * schema renderer can resolve them without a circular module graph.
 */
export function registerStructuralField(key: string, component: Component): void {
  structural.set(key, component)
}

export function getStructuralField(key: string): Component | undefined {
  return structural.get(key)
}
