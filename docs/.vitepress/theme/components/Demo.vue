<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, type Component } from 'vue'

const props = defineProps<{
  /** Path under `docs/demo/`, without the `.vue` suffix, e.g. `table/basic`. */
  src: string
  title?: string
  desc?: string
  /** Fixed height for the preview frame; omitted means the demo sizes itself. */
  height?: number
}>()

/** Eager glob so a demo path typo fails at build time rather than rendering blank. */
const modules = import.meta.glob('../../../demo/**/*.vue') as Record<string, () => Promise<Component>>

const loader = computed(() => {
  const key = `../../../demo/${props.src}.vue`
  const found = modules[key]
  if (!found) {
    const available = Object.keys(modules)
      .map((path) => path.replace('../../../demo/', '').replace('.vue', ''))
      .join(', ')
    throw new Error(`[Demo] no demo at "${props.src}". Available: ${available}`)
  }
  return found
})

const component = computed(() => defineAsyncComponent(loader.value))

// Demos touch `document` (fullscreen, column resize, clipboard), so they only mount on the client.
const ready = ref(false)
onMounted(() => {
  ready.value = true
})
</script>

<template>
  <section class="pro-doc-demo">
    <header v-if="title || desc" class="pro-doc-demo__head">
      <div v-if="title" class="pro-doc-demo__title">{{ title }}</div>
      <div v-if="desc" class="pro-doc-demo__desc">{{ desc }}</div>
    </header>
    <div v-if="ready" class="pro-doc-demo__body" :style="props.height ? { height: `${props.height}px` } : undefined">
      <component :is="component" />
    </div>
    <div v-else class="pro-doc-demo__body pro-doc-demo__body--pending">载入中…</div>
  </section>
</template>
