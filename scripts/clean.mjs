import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const targets = ['dist', 'temp', 'playground/dist', 'docs/.vitepress/dist', 'docs/.vitepress/cache']

for (const target of targets) {
  rmSync(fileURLToPath(new URL(`../${target}`, import.meta.url)), { recursive: true, force: true })
}
