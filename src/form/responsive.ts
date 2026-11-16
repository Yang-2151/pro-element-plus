import { computed, onBeforeUnmount, onMounted, ref, type ComputedRef } from 'vue'

/** Element Plus breakpoints, same thresholds `ElCol` uses. */
const BREAKPOINTS = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const MIN_WIDTH: Record<(typeof BREAKPOINTS)[number], number> = { xs: 0, sm: 768, md: 992, lg: 1200, xl: 1920 }

export type ProFormSpanSize = number | { span?: number; xs?: number; sm?: number; md?: number; lg?: number; xl?: number }

/** Active breakpoint for a viewport width. */
export function activeBreakpoint(width: number): (typeof BREAKPOINTS)[number] {
  let current: (typeof BREAKPOINTS)[number] = 'xs'
  for (const name of BREAKPOINTS) if (width >= MIN_WIDTH[name]) current = name
  return current
}

/**
 * Flatten a responsive `span` config to the number of grid columns the field occupies right now.
 * Falls back to the smaller breakpoints, then to `span`, exactly like `ElCol` does.
 */
export function resolveSpanSize(span: ProFormSpanSize | undefined, width: number): number {
  if (span == null) return 8
  if (typeof span === 'number') return span
  const order = BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(activeBreakpoint(width)) + 1)
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const size = span[order[index]]
    if (size != null) return size
  }
  return span.span ?? 8
}

/** Reactive viewport width, `1024` during SSR so server markup matches the `md` layout. */
export function useWindowWidth(): ComputedRef<number> {
  const read = () => (typeof window === 'undefined' ? 1024 : window.innerWidth)
  const width = ref(read())
  const update = () => {
    width.value = read()
  }
  onMounted(() => {
    update()
    window.addEventListener('resize', update, { passive: true })
  })
  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') window.removeEventListener('resize', update)
  })
  return computed(() => width.value)
}
