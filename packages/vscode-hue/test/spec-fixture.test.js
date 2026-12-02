// Tokenizes every example of spec/spec.json with the VS Code TextMate grammar
// (syntaxes/hue-markdown.tmLanguage.json, through vscode-textmate) and compares
// the scopes with spec/tokens.json, the tokens of the JavaScript parser.
// The differences are in spec-fixture.known.json; the test fails when they
// change. To accept a change: HUE_UPDATE_KNOWN=1 node --test <this file>
//
// VS Code's own Markdown grammar (text.html.markdown) is not on npm. The test
// gives the grammar a small stand-in that knows fenced code blocks only, so
// Hue in a ``` block stays plain as in VS Code. Code spans, HTML and indented
// code are not in the stand-in; Hue in them counts as a difference.
//
// How scopes become tokens:
//   span, diff, kbd, progress   one meta.hue.* match from its begin punctuation
//   task                        the constant.language.task.status.hue run
//   box                         a border line run (corner, line, tag, title)
//                               is box-border; a side character is box-side
// Compared: positions and task states. A TextMate scope has no color, so span
// styles and progress colors are not compared.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vsctm from 'vscode-textmate'
import oniguruma from 'vscode-oniguruma'
import { TASK_STATES } from '../../../src/core.js'
import { runFixture, knownCheck, lineStarts, utf16ToCp } from '../../../spec/compare-tokens.js'

const require = createRequire(import.meta.url)

export const PROFILE = { boxBorder: true, attrs: ['state'] }

const MARKDOWN_STAND_IN = {
  scopeName: 'text.html.markdown',
  patterns: [{
    begin: '^\\s{0,3}(`{3,}|~{3,})',
    end: '^\\s{0,3}\\1\\s*$',
    name: 'markup.fenced_code.block.markdown'
  }]
}

async function loadGrammar () {
  await oniguruma.loadWASM(readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')).buffer)
  const registry = new vsctm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (s) => new oniguruma.OnigScanner(s),
      createOnigString: (s) => new oniguruma.OnigString(s)
    }),
    loadGrammar: async (scope) => {
      if (scope === 'source.hue-markdown') {
        const file = new URL('../syntaxes/hue-markdown.tmLanguage.json', import.meta.url)
        return vsctm.parseRawGrammar(readFileSync(file, 'utf8'), 'hue-markdown.tmLanguage.json')
      }
      if (scope === 'text.html.markdown') return vsctm.parseRawGrammar(JSON.stringify(MARKDOWN_STAND_IN), 'markdown.json')
      return null
    }
  })
  return registry.loadGrammar('source.hue-markdown')
}

const BEGIN = /^punctuation\.definition\.(tag|keycap|progress)\.begin\.hue$/
const META = { 'meta.hue.span': 'span', 'meta.hue.diff': 'diff', 'meta.hue.keycap': 'kbd', 'meta.hue.progress': 'progress' }
const BOX = /^(punctuation\.definition\.border\.(corner|line)\.hue|entity\.name\.tag\.hue|entity\.name\.section\.hue)$/

// The TextMate tokens of one example -> fixture tokens.
export function scopesToTokens (grammar, markdown) {
  const lines = markdown.replace(/\n$/, '').split('\n')
  const starts = lineStarts(markdown)
  const out = []
  let stack = vsctm.INITIAL
  lines.forEach((line, row) => {
    const r = grammar.tokenizeLine(line, stack)
    stack = r.ruleStack
    const off = (c) => starts[row] + utf16ToCp(line, c)
    const toks = r.tokens.map((t) => ({ ...t, text: line.slice(t.startIndex, t.endIndex), sc: t.scopes.join(' ').split(' ') }))
    let cur = null
    let box = null
    const flush = () => {
      if (cur) {
        const kind = cur.kind === 'diff' ? (cur.op === '-' ? 'diff-del' : 'diff-add') : cur.kind
        out.push({ kind, start: off(cur.start), end: off(cur.end), ...(cur.state ? { state: cur.state } : {}) })
      }
      cur = null
    }
    const flushBox = () => { if (box) out.push({ kind: 'box-top', start: off(box.start), end: off(box.end) }); box = null }
    toks.forEach((t, i) => {
      const meta = t.sc.find((s) => META[s])
      const task = t.sc.includes('constant.language.task.status.hue')
      const kind = meta ? META[meta] : task ? 'task' : null
      if (kind) {
        if (!cur || cur.kind !== kind || t.sc.some((s) => BEGIN.test(s))) { flush(); cur = { kind, start: t.startIndex, end: t.endIndex } }
        cur.end = t.endIndex
        if (t.sc.includes('keyword.operator.diff.hue')) cur.op = t.text.trim()
        if (t.sc.includes('keyword.operator.task.hue')) cur.state = TASK_STATES[t.text]?.name
      } else {
        flush()
      }
      if (meta) return
      if (t.sc.includes('punctuation.definition.border.side.hue')) {
        flushBox()
        out.push({ kind: 'box-side', start: off(t.startIndex), end: off(t.endIndex) })
      } else if (t.sc.some((s) => BOX.test(s))) {
        const prev = toks[i - 1]
        const afterSpace = !prev || (/^\s*$/.test(prev.text) && !prev.sc.some((s) => BOX.test(s)))
        if (!box || (t.sc.includes('punctuation.definition.border.corner.hue') && afterSpace)) {
          flushBox()
          box = { start: t.startIndex, end: t.endIndex }
        }
        box.end = t.endIndex
      } else if (!/^\s*$/.test(t.text)) {
        flushBox()
      }
    })
    flush()
    flushBox()
  })
  return out
}

test('vscode-hue TextMate grammar: spec token fixture (known differences in spec-fixture.known.json)', async (t) => {
  const grammar = await loadGrammar()
  const result = runFixture((ex) => scopesToTokens(grammar, ex.markdown), PROFILE)
  t.diagnostic(`vscode-hue TextMate grammar: ${result.passed}/${result.total} spec examples match the parser`)
  const { known, actual } = knownCheck(result, new URL('./spec-fixture.known.json', import.meta.url), 'vscode-hue (TextMate grammar)',
    'Examples where syntaxes/hue-markdown.tmLanguage.json scopes other Hue tokens than the JavaScript parser finds. Box top and bottom lines compare as one kind; span styles and progress colors are not compared. The test uses a stand-in for the Markdown grammar that knows fenced code blocks only.')
  assert.equal(actual, known)
})
