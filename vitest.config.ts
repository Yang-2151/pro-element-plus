import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@yang-labs/pro-element-plus': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      '@src': fileURLToPath(new URL('./src/', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.spec.ts'],
    setupFiles: ['tests/setup.ts'],
    // Must stay anchored to node_modules: an unanchored /element-plus/ also matches a checkout
    // path like `.../pro-element-plus/...` (GitHub Actions), inlining every dependency there is,
    // Vitest's own runtime included, which silently breaks suite registration.
    server: { deps: { inline: [/node_modules\/element-plus/] } },
    css: false,
  },
})
