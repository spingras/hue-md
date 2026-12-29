// hue-md on npm: every path in "exports" is in the package. Releases 0.2.8 to
// 0.2.10 came without dist/hue.css, because the release job did not build it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

test('npm pack holds every exported file', () => {
  const cwd = fileURLToPath(new URL('..', import.meta.url))
  const { exports, scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(scripts.prepack, /build:css/)
  const out = execSync('npm pack --dry-run --json', { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const packed = JSON.parse(out.slice(out.search(/^[[{]\s*$/m)))
  const [{ files }] = Object.values(packed)
  const paths = new Set(files.map((f) => f.path))
  for (const target of Object.values(exports)) assert.ok(paths.has(target.replace('./', '')), target)
})
