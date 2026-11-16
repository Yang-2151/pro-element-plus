#!/usr/bin/env node
/**
 * Version + publish. Deliberately does NOT publish without an explicit `--publish`, because an
 * npm publish is irreversible for a version number.
 *
 *   node scripts/release.mjs patch
 *   node scripts/release.mjs --prerelease beta
 *   node scripts/release.mjs minor --publish
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const manifest = join(root, 'package.json')
const pkg = JSON.parse(readFileSync(manifest, 'utf8'))

const args = process.argv.slice(2)
const publish = args.includes('--publish')
const dryRun = args.includes('--dry-run')
const prereleaseIndex = args.indexOf('--prerelease')
const prerelease = prereleaseIndex >= 0 ? args[prereleaseIndex + 1] : undefined
const bump = args.find((arg) => ['major', 'minor', 'patch'].includes(arg))

if (!bump && !prerelease) {
  console.error('usage: release.mjs <major|minor|patch> [--prerelease <tag>] [--publish] [--dry-run]')
  process.exit(1)
}

const [major, minor, patch] = pkg.version.split(/[-+]/)[0].split('.')
const base = { major: [Number(major) + 1, 0, 0], minor: [Number(major), Number(minor) + 1, 0], patch: [Number(major), Number(minor), Number(patch) + 1] }

let next
if (prerelease) {
  const currentTag = pkg.version.split('-')[1]
  const currentNumber = Number(pkg.version.match(/\.(\d+)-/)?.[1] ?? -1)
  if (currentTag === prerelease && !bump) next = `${major}.${minor}.${patch}-${prerelease}.${currentNumber + 1}`
  else {
    const [a, b, c] = base[bump ?? 'patch']
    next = `${a}.${b}.${c}-${prerelease}.0`
  }
} else {
  const [a, b, c] = base[bump]
  next = `${a}.${b}.${c}`
}

console.log(`\n${pkg.name}: ${pkg.version} -> ${next}`)
if (dryRun) {
  console.log('dry run, nothing written')
  process.exit(0)
}

function run(command, args = [], options = {}) {
  console.log(`\n$ ${command} ${args.join(' ')}`)
  return execFileSync(command, args, { cwd: root, stdio: 'inherit', ...options })
}

pkg.version = next
// The repo is a workspace during development; a published tarball must not inherit that.
delete pkg.private
writeFileSync(manifest, `${JSON.stringify(pkg, null, 2)}\n`)

run('pnpm', ['build'])
run('node', ['scripts/check-pkg.mjs'])

const tag = `v${next}`
try {
  run('git', ['rev-parse', '--is-inside-work-tree'], { stdio: 'ignore' })
  const git = (args) => run('git', args, { stdio: 'ignore' })
  git(['add', 'package.json'])
  git(['commit', '-m', `chore(release): ${next}`])
  git(['tag', '-a', tag, '-m', `release ${next}`])
  console.log(`\ngit: committed and tagged ${tag}`)
} catch {
  console.log('\ngit: not a repository (or git unavailable) — version written to package.json only')
}

const distTag = prerelease ? `beta` : 'latest'
if (publish) {
  run('npm', ['publish', '--tag', distTag])
  console.log(`\npublished ${pkg.name}@${next} on the "${distTag}" tag`)
} else {
  console.log(`\nnot published. When ready:\n  npm publish --tag ${distTag}`)
}
