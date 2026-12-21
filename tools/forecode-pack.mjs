#!/usr/bin/env node
// Packs the open forecode packages from the sibling checkout (../forecode) into vendor/forecode,
// as npm would publish them. The root package.json overrides @forecode/* with these tarballs until
// the version the platform needs is published; then the overrides go and the versions are pinned.
import { execFileSync } from 'node:child_process'
import { readdirSync, renameSync, rmSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const forecode = resolve(process.env.FORECODE_DIR ?? '../forecode')
const out = resolve('vendor/forecode')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
execFileSync('pnpm', ['build'], { cwd: forecode, stdio: 'inherit' })
for (const name of readdirSync(`${forecode}/packages`)) {
  execFileSync('pnpm', ['pack', '--pack-destination', out], { cwd: `${forecode}/packages/${name}`, stdio: 'ignore' })
}
// Stable names, so the overrides need no version: forecode-core-2.0.0-alpha.1.tgz → forecode-core.tgz
for (const name of readdirSync(out)) renameSync(`${out}/${name}`, `${out}/${name.replace(/-\d+\.\d+\.\d+.*\.tgz$/, '.tgz')}`)
console.log('packed', readdirSync(out).join(', '))
