// spec/spec.json and spec/tokens.json must match the spec files and the parser.
// After a change to spec/spec.md, spec/acc/ACC.md or src/, run: npm run build:spec
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { specJson, allSpecExamples } from '../spec/parse-spec.js'
import { tokensJson } from '../spec/build-tokens.js'

const read = (name) => readFileSync(new URL(`../spec/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('spec/spec.json is up to date (npm run build:spec)', () => {
  assert.equal(read('spec.json'), specJson())
})

test('spec/tokens.json is up to date (npm run build:spec)', () => {
  assert.equal(read('tokens.json'), tokensJson())
})

test('spec.json holds every example of spec.md and ACC.md, in CommonMark form', () => {
  const all = JSON.parse(read('spec.json'))
  assert.deepEqual(all, allSpecExamples())
  for (const ex of all) {
    for (const key of ['markdown', 'html', 'section', 'line']) assert.ok(key in ex, `example ${ex.example} has ${key}`)
  }
  assert.ok(all.some((e) => e.file === 'spec/acc/ACC.md'))
})

// The README states each port's count from its known-differences file.
const PORTS = [
  ['GitHub content script', 'packages/github-hue/test/spec-fixture.known.json'],
  ['Neovim', 'packages/nvim-hue/test/spec-fixture.known.json'],
  ['Notepad++', 'packages/notepadpp-hue/test/spec-fixture.known.json'],
  ['VS Code TextMate grammar', 'packages/vscode-hue/test/spec-fixture.known.json'],
  ['Emacs', 'packages/emacs-hue/spec-fixture.known.json']
]

test('README states the spec fixture count of every port', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const total = JSON.parse(read('spec.json')).length
  for (const [name, file] of PORTS) {
    const known = JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
    assert.equal(known.total, total, `${file} is for ${known.total} examples; run the port's test with HUE_UPDATE_KNOWN=1`)
    assert.ok(readme.includes(`${name} ${known.passed}/${known.total}`), `README: "${name} ${known.passed}/${known.total}"`)
  }
})

test('tokens.json covers every kind of Hue construct', () => {
  const kinds = new Set(JSON.parse(read('tokens.json')).flatMap((e) => e.tokens.map((t) => t.kind)))
  for (const k of ['span', 'diff-add', 'diff-del', 'kbd', 'progress', 'task', 'box-top', 'box-bottom', 'box-side']) assert.ok(kinds.has(k), k)
})
