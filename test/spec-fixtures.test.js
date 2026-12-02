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

test('tokens.json covers every kind of Hue construct', () => {
  const kinds = new Set(JSON.parse(read('tokens.json')).flatMap((e) => e.tokens.map((t) => t.kind)))
  for (const k of ['span', 'diff-add', 'diff-del', 'kbd', 'progress', 'task', 'box-top', 'box-bottom', 'box-side']) assert.ok(kinds.has(k), k)
})
