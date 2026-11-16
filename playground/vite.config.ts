import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [vue()],
  resolve: {
    alias: {
      '@yang-labs/pro-element-plus': fileURLToPath(new URL('../src/index.ts', import.meta.url)),
      '@src': fileURLToPath(new URL('../src/', import.meta.url)),
    },
  },
  server: {
    port: 5199,
    host: '127.0.0.1',
  },
})
