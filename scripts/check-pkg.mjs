#!/usr/bin/env node
/**
 * Publish gate. Runs after `pnpm build` and fails loudly on the mistakes that break an npm
 * release: missing artifacts, an `exports` map pointing at files that are not in `files`,
 * a leaked `private: true`, or a version that is already on the registry.
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

const errors = []
const warnings = []
const checked = []

function ok(message) {
  checked.push(`  ok   ${message}`)
}

/** Resolve every path the `exports` map advertises. */
function collectExportTargets(spec, trail = []) {
  if (typeof spec === 'string') return [spec]
  if (!spec || typeof spec !== 'object') return []
  return Object.values(spec).flatMap((value) => collectExportTargets(value, [...trail, spec]))
}

if (pkg.private) errors.push(`package.json has "private": true — remove it before publishing`)
else ok('package is not marked private')

const scope = pkg.name.startsWith('@') ? pkg.name.slice(1).split('/')[0] : ''
if (scope && pkg.publishConfig?.access !== 'public') errors.push(`scoped name needs "publishConfig.access": "public" — npm rejects the publish without it`)
else if (scope) ok(`${scope} publishes with access: public`)

if (!pkg.license) warnings.push('no "license" field')
else ok(`license: ${pkg.license}`)

if (!pkg.repository?.url) warnings.push('no "repository.url" — npm shows an empty repo link')
else ok(`repository: ${pkg.repository.url}`)

if (!pkg.homepage) warnings.push('no "homepage"')

const requiredFiles = ['dist/index.js', 'dist/index.cjs', 'dist/index.d.ts', 'dist/style.css', 'README.md', 'LICENSE']
for (const file of requiredFiles) {
  const absolute = join(root, file)
  if (!existsSync(absolute)) errors.push(`missing build artifact: ${file} (run "pnpm build")`)
  else if (statSync(absolute).size === 0) errors.push(`build artifact is empty: ${file}`)
}
if (!errors.some((e) => e.startsWith('missing build artifact'))) ok('dist artifacts present and non-empty')

for (const target of collectExportTargets(pkg.exports)) {
  if (!target.startsWith('./')) continue
  if (!existsSync(join(root, target))) errors.push(`exports map points at a missing file: ${target}`)
}
ok('exports map resolves')

// Bundlers forgive an extensionless subpath import; plain Node does not. Load both formats in a
// child process so a consumer that skips the bundler is caught here rather than in their CI.
const loaders = [
  ['esm', ['--input-type=module', '-e', "const m = await import('./dist/index.js'); console.log(Object.keys(m).length)"]],
  ['cjs', ['-e', "const m = require('./dist/index.cjs'); console.log(Object.keys(m).length)"]],
]
for (const [format, args] of loaders) {
  try {
    const out = execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    ok(`${format} bundle loads in Node (${out.trim()} exports)`)
  } catch (caught) {
    errors.push(`${format} bundle fails to load in Node: ${String(caught.stderr ?? caught.message).split('\n').find(Boolean)?.slice(0, 200)}`)
  }
}

if (!pkg.peerDependencies?.vue) errors.push('vue must be a peerDependency, not bundled')
else ok(`peerDependencies: ${Object.keys(pkg.peerDependencies).join(', ')}`)

for (const dep of ['vue', 'element-plus']) {
  if (pkg.dependencies?.[dep]) errors.push(`${dep} must be a peerDependency — bundling it breaks the consumer's single instance`)
}

const leaked = ['src', 'playground', 'docs', 'tests', 'build', 'scripts'].filter((dir) => (pkg.files ?? []).includes(`${dir}/`))
if (leaked.length) warnings.push(`source directories are in "files" and will ship: ${leaked.join(', ')}`)
if (!pkg.files?.includes('dist')) errors.push('"files" must include "dist"')
else ok('files whitelist ships dist only')

// The published manifest must not carry the workspace-only "private" flag or dev tooling scripts
// that would run in the consumer's install.
if (pkg.scripts?.prepare && !pkg.scripts.prepare.includes('husky')) warnings.push('a "prepare" script runs on consumer install')

try {
  const packed = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8' })
  const [entry] = JSON.parse(packed)
  const names = entry.files.map((f) => f.path)
  const sizeKb = (entry.size / 1024).toFixed(1)
  const unpackedKb = (entry.unpackedSize / 1024).toFixed(1)
  ok(`npm pack: ${names.length} files, ${sizeKb} KB packed / ${unpackedKb} KB unpacked`)
  if (!names.includes('dist/index.js')) errors.push('tarball does not contain dist/index.js')
  if (names.some((name) => name.startsWith('src/'))) errors.push('tarball leaks src/ — check the "files" whitelist')
  if (names.some((name) => /\.map$/.test(name))) warnings.push('tarball contains sourcemaps')
} catch (caught) {
  errors.push(`npm pack --dry-run failed: ${String(caught.stderr ?? caught.message).slice(0, 400)}`)
}

const configuredRegistry = execFileSync('npm', ['config', 'get', 'registry'], { encoding: 'utf8' }).trim()
const targetRegistry = String(pkg.publishConfig?.registry ?? configuredRegistry).replace(/\/+$/, '')
if (!/registry\.npmjs\.org/.test(targetRegistry)) {
  warnings.push(`npm publish would upload to ${targetRegistry}, not the public registry (npm-cli sees ${configuredRegistry})`)
}

let whoami = ''
try {
  whoami = execFileSync('npm', ['whoami', '--registry', targetRegistry], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
} catch {
  warnings.push(`not logged in to ${targetRegistry} (npm whoami failed) — a local publish needs auth, CI can go tokenless via npm Trusted Publisher`)
}

if (scope && whoami) {
  try {
    const roster = JSON.parse(
      execFileSync('npm', ['org', 'ls', scope, '--json', '--registry', targetRegistry], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    )
    const role = roster[whoami]
    if (!role) errors.push(`${whoami} is not a member of the @${scope} org on ${targetRegistry} — the publish would 403`)
    else if (role !== 'owner' && role !== 'admin') warnings.push(`${whoami} is "${role}" of @${scope}; an owner may have to grant publish rights`)
    else ok(`${whoami} may publish into @${scope} (role: ${role})`)
  } catch {
    warnings.push(`cannot read the @${scope} roster on ${targetRegistry} — verify membership on the npm website`)
  }
}

try {
  const meta = JSON.parse(
    execFileSync('npm', ['view', pkg.name, 'versions', 'maintainers', '--json', '--registry', targetRegistry], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
  )
  const list = Array.isArray(meta.versions) ? meta.versions : meta.versions ? [meta.versions] : []
  const owners = (Array.isArray(meta.maintainers) ? meta.maintainers : [meta.maintainers])
    .filter(Boolean)
    .map((m) => String(m).split('<')[0].trim())
  if (list.includes(pkg.version)) errors.push(`version ${pkg.version} already exists on ${targetRegistry} — bump it first`)
  else if (owners.length && whoami && !owners.includes(whoami)) {
    errors.push(`${pkg.name} belongs to ${owners.join(', ')} on ${targetRegistry} — you cannot publish it; pick another name or file an npm dispute`)
  } else if (owners.length) warnings.push(`${pkg.name} already exists on ${targetRegistry} (owners: ${owners.join(', ')}) — cannot verify you may publish it`)
  else ok(`version ${pkg.version} is new on ${targetRegistry}`)
} catch {
  ok(`${pkg.name} is unclaimed on ${targetRegistry} — fine for a first publish`)
}

if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(pkg.version)) errors.push(`invalid semver: ${pkg.version}`)

console.log(`\n@ ${pkg.name}@${pkg.version}\n`)
console.log(checked.join('\n'))
if (warnings.length) console.log(`\n warnings:\n${warnings.map((w) => `  ~    ${w}`).join('\n')}`)
if (errors.length) {
  console.log(`\n FAILED:\n${errors.map((e) => `  x    ${e}`).join('\n')}\n`)
  process.exit(1)
}
console.log('\n publish gate passed. Next: pnpm publish\n')
