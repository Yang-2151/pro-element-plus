import type { PluginOption, UserConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'

/** Everything the consumer already has: peer deps are never bundled. */
export const externalIds = [
  'vue',
  'element-plus',
  /^element-plus\/.*/,
  '@element-plus/icons-vue',
  /^@element-plus\/icons-vue\/.*/,
  'dayjs',
  /^dayjs\/.*/,
]

export function createBaseConfig(format: 'es' | 'cjs'): UserConfig {
  return {
    logLevel: 'warn',
    plugins: [vue()] satisfies PluginOption[],
    resolve: {
      alias: {
        '@yang-labs/pro-element-plus': fileURLToPath(new URL('../src/index.ts', import.meta.url)),
      },
    },
    build: {
      target: 'es2019',
      outDir: fileURLToPath(new URL('../dist', import.meta.url)),
      emptyOutDir: false,
      cssCodeSplit: false,
      minify: false,
      sourcemap: false,
      reportCompressedSize: false,
      lib: {
        entry: fileURLToPath(new URL('../src/index.ts', import.meta.url)),
        name: 'ProElement',
        formats: [format],
        fileName: (f) => (f === 'cjs' ? 'index.cjs' : 'index.js'),
      },
      rollupOptions: {
        external: externalIds,
        output: format === 'cjs'
          ? { format: 'cjs', exports: 'named', entryFileNames: 'index.cjs', assetFileNames: renameAssets }
          : { format: 'es', entryFileNames: 'index.js', assetFileNames: renameAssets },
      },
    },
  }
}

/** The library build emits one stylesheet; force it to `style.css` regardless of lib name. */
function renameAssets(info: { names?: string[]; name?: string }): string {
  const name = info.names?.[0] ?? info.name ?? 'asset'
  return name.endsWith('.css') ? 'style.css' : '[name][extname]'
}
