// The skills-only Claude plugin (packages/claude-skill-hue) must teach the same syntax as the
// full plugin, and pin the CLI to this release. Rebuild it with: npm run build:claude
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (p) => readFileSync(join(root, p), 'utf8')
const version = JSON.parse(read('package.json')).version

test('skills-only plugin: the skill equals the full skill up to "## Tools"', () => {
  const head = (s) => s.slice(0, s.indexOf('\n## Tools\n'))
  assert.equal(head(read('packages/claude-skill-hue/skills/write/SKILL.md')), head(read('packages/claude-code-hue/skills/write/SKILL.md')))
})

test('skills-only plugin: npx runs the CLI of this release', () => {
  const skill = read('packages/claude-skill-hue/skills/write/SKILL.md')
  const pins = [...skill.matchAll(/npx hue-md@(\S+)/g)].map((m) => m[1])
  assert.ok(pins.length > 0)
  for (const v of pins) assert.equal(v, version)
  assert.equal(JSON.parse(read('packages/claude-skill-hue/.claude-plugin/plugin.json')).version, version)
})

test('skills-only plugin: only text files and the icon, so the directory accepts it', () => {
  const allowed = /\.(md|json|png)$|^LICENSE$/
  const walk = (dir) => readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : [n]
  })
  for (const name of walk(join(root, 'packages/claude-skill-hue'))) assert.match(name, allowed)
})
