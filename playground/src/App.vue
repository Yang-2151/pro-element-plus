<script setup lang="ts">
import { computed, markRaw, ref, watchEffect } from 'vue'

/** Every `demos/<group>/<name>.vue` becomes a nav entry automatically. */
const modules = import.meta.glob('./demos/**/*.vue', { eager: true }) as Record<string, { default: object }>

const groups = computed(() => {
  const tree = new Map<string, Array<{ name: string; path: string; component: unknown }>>()
  for (const [path, mod] of Object.entries(modules)) {
    const match = path.match(/\.\/demos\/([^/]+)\/([^/]+)\.vue$/)
    if (!match) continue
    const [, group, name] = match
    if (!tree.has(group)) tree.set(group, [])
    tree.get(group)!.push({ name, path, component: markRaw(mod.default) })
  }
  return [...tree.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, items]) => ({ group, items: items.sort((a, b) => a.name.localeCompare(b.name)) }))
})

const active = ref<{ name: string; component: unknown } | null>(null)

watchEffect(() => {
  if (!active.value && groups.value.length > 0) {
    const first = groups.value[0].items[0]
    if (first) active.value = { name: first.name, component: first.component }
  }
})
</script>

<template>
  <div class="playground">
    <aside class="playground__nav">
      <div class="playground__title">ProElement</div>
      <div v-for="group in groups" :key="group.group" class="playground__group">
        <div class="playground__group-name">{{ group.group }}</div>
        <a
          v-for="item in group.items"
          :key="item.path"
          class="playground__item"
          :class="{ 'is-active': active?.name === item.name }"
          @click="active = { name: item.name, component: item.component }"
        >
          {{ item.name }}
        </a>
      </div>
    </aside>
    <main class="playground__content">
      <component :is="active?.component" v-if="active" :key="active.name" />
      <el-empty v-else description="No demos yet — add files under playground/src/demos/" />
    </main>
  </div>
</template>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: #f5f7fa;
}
.playground {
  display: flex;
  height: 100%;
}
.playground__nav {
  width: 220px;
  flex: none;
  overflow: auto;
  padding: 12px 0;
  background: #fff;
  border-right: 1px solid #e4e7ed;
}
.playground__title {
  padding: 8px 16px 16px;
  font-weight: 600;
  font-size: 16px;
}
.playground__group-name {
  padding: 8px 16px 4px;
  font-size: 12px;
  color: #909399;
}
.playground__item {
  display: block;
  padding: 6px 16px 6px 28px;
  font-size: 13px;
  color: #303133;
  cursor: pointer;
}
.playground__item:hover {
  color: #409eff;
}
.playground__item.is-active {
  color: #409eff;
  background: #ecf5ff;
}
.playground__content {
  flex: 1;
  overflow: auto;
  padding: 20px;
}
</style>
