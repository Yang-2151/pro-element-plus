import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { createBaseConfig } from './vite.config.base'

const base = createBaseConfig('es')

export default defineConfig({
  ...base,
  plugins: [
    ...base.plugins!,
    dts({
      tsconfigPath: 'tsconfig.build.json',
      outDir: 'dist',
      cleanVueFileName: true,
    }),
  ],
})
