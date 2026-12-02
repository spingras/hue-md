// Spec token fixture for the Notepad++ plugin. test.ps1 runs it around
// test_spec_fixture.cpp, which needs MSVC:
//   node spec-fixture.mjs input <examples.txt>     writes the spec examples
//   node spec-fixture.mjs compare <fills.txt>      compares the indicator fills
//                                                  with spec/tokens.json
// The examples that differ are in spec-fixture.known.json; "compare" exits
// with 1 when they change. To accept a change, set HUE_UPDATE_KNOWN=1.
//
// How indicator fills become tokens:
//   task, kbd, progress   a background fill on "[x]", "[[...]]" or "[==..] 50%"
//   span, diff            a fill from "{" (background), or a text-color fill
//                         on the content, with its "{spec:" and "}" around it;
//                         "{+:" and "{-:" are diffs
//   box                   a background fill on box lines: its first and last
//                         line are box-border (top and bottom look the same)
// The plugin shades a box as one area, so box sides are not compared.
// Compared: positions, span styles, task states and progress colors.
import { readFileSync, writeFileSync } from 'node:fs'
import { TASK_STATES } from '../../../src/core.js'
import { loadFixture, compareTokens, knownCheck, ALL_KINDS } from '../../../spec/compare-tokens.js'

export const PROFILE = { boxBorder: true, kinds: ALL_KINDS.filter((k) => k !== 'box-side'), attrs: ['style', 'state', 'color'] }

const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'gray']
const FG_HEX = 14
const BG_HEX = 15
const BODY_FG = 16

// "#abc" -> "#aabbcc", so short and long hex values compare equal.
const longHex = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase()
// Scintilla indicator value (BGR plus a flag bit) -> "#rrggbb".
const bgrHex = (v) => '#' + [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff].map((x) => x.toString(16).padStart(2, '0')).join('')

function expectedTokens (tokens) {
  return tokens.map((t) => {
    if (!t.style) return t
    const style = { ...t.style }
    if (style.fgHex) style.fgHex = longHex(style.fgHex)
    if (style.bgHex) style.bgHex = longHex(style.bgHex)
    return { ...t, style }
  })
}

// The fills of one example -> tokens.
export function fillsToTokens (markdown, fills) {
  const bytes = Buffer.from(markdown, 'utf8')
  const chars = [...markdown]
  const cp = (b) => [...bytes.subarray(0, b).toString('utf8')].length
  const all = fills.map((f) => {
    const s = cp(f.start)
    const e = cp(f.start + f.length)
    return { ...f, s, e, text: chars.slice(s, e).join('') }
  })
  const isBg = (f) => f.ind >= 7 && f.ind < 14
  const out = []
  const claimed = []
  const spans = new Map()
  const span = (open, close) => {
    const key = `${open}-${close}`
    if (!spans.has(key)) {
      const spec = chars.slice(open + 1, close).join('').split(':')[0].trim()
      spans.set(key, { open, close, spec, style: {} })
    }
    return spans.get(key)
  }

  for (const f of all) {
    if (!isBg(f) || f.text[0] !== '[') continue
    const color = COLORS[f.ind - 7]
    if (/^\[.\]$/.test(f.text)) out.push({ kind: 'task', start: f.s, end: f.e, state: TASK_STATES[f.text[1]]?.name })
    else if (/^\[\[[^]*\]\]$/.test(f.text)) out.push({ kind: 'kbd', start: f.s, end: f.e })
    else if (/^\[[^\]]*\]\s*\d+%$/.test(f.text)) out.push({ kind: 'progress', start: f.s, end: f.e, color })
    else continue
    claimed.push([f.s, f.e])
  }
  const inClaimed = (f) => claimed.some(([a, b]) => f.s >= a && f.e <= b)

  const boxFills = []
  for (const f of all) {
    if (inClaimed(f)) continue
    if (f.text[0] === '{' && (isBg(f) || f.ind === BG_HEX || f.ind === BODY_FG)) {
      const sp = span(f.s, f.e - 1)
      if (isBg(f)) sp.style.bg = COLORS[f.ind - 7]
      if (f.ind === BG_HEX) sp.style.bgHex = bgrHex(f.value)
    } else if (f.ind < 7 || f.ind === FG_HEX) {
      let open = f.s - 1
      while (open >= 0 && !(chars[open] === '{' && /^\{[^{}\n]*:\s*$/.test(chars.slice(open, f.s).join('')))) open--
      if (open < 0 || chars[f.e] !== '}') continue
      const sp = span(open, f.e)
      if (f.ind < 7) sp.style.fg = COLORS[f.ind]
      else sp.style.fgHex = bgrHex(f.value)
    } else if (isBg(f)) {
      boxFills.push(f)
    }
  }
  for (const sp of spans.values()) {
    const kind = sp.spec === '+' ? 'diff-add' : sp.spec === '-' ? 'diff-del' : 'span'
    out.push({ kind, start: sp.open, end: sp.close + 1, ...(kind === 'span' ? { style: sp.style } : {}) })
  }

  // Box lines: [start, end) of each line part, trimmed.
  const lineOf = (s) => chars.slice(0, s).filter((c) => c === '\n').length
  const trimmed = (s, e) => {
    while (s < e && /\s/.test(chars[s])) s++
    while (e > s && /\s/.test(chars[e - 1])) e--
    return [s, e]
  }
  const single = boxFills.filter((f) => f.text.includes('\n'))
  for (const f of single) {
    const firstEnd = f.s + f.text.indexOf('\n')
    const lastStart = f.s + f.text.lastIndexOf('\n') + 1
    for (const [a, b] of [trimmed(f.s, firstEnd), trimmed(lastStart, f.e)]) out.push({ kind: 'box-top', start: a, end: b })
  }
  // Side-by-side boxes: one fill per column and row; a column's first and last row.
  const parts = boxFills.filter((f) => !f.text.includes('\n')).map((f) => {
    const line = lineOf(f.s)
    // lastIndexOf with -1 would search from the end, so line 0 is a special case.
    const lineStart = f.s === 0 ? 0 : chars.lastIndexOf('\n', f.s - 1) + 1
    return { f, line, col: f.s - lineStart }
  })
  const byCol = new Map()
  for (const p of parts) {
    if (!byCol.has(p.col)) byCol.set(p.col, [])
    byCol.get(p.col).push(p)
  }
  for (const list of byCol.values()) {
    list.sort((a, b) => a.line - b.line)
    let run = [list[0]]
    const flush = () => {
      const ends = run.length > 1 ? [run[0], run[run.length - 1]] : [run[0]]
      for (const p of ends) { const [a, b] = trimmed(p.f.s, p.f.e); out.push({ kind: 'box-top', start: a, end: b }) }
    }
    for (const p of list.slice(1)) {
      if (p.line === run[run.length - 1].line + 1) run.push(p)
      else { flush(); run = [p] }
    }
    flush()
  }
  return out
}

function parseFills (text) {
  const byExample = new Map()
  let cur = null
  for (const line of text.split(/\r?\n/)) {
    const e = /^E (\d+)$/.exec(line)
    if (e) { cur = []; byExample.set(+e[1], cur); continue }
    const f = /^F (\d+) (-?\d+) (\d+) (\d+)$/.exec(line)
    if (f && cur) cur.push({ ind: +f[1], value: +f[2], start: +f[3], length: +f[4] })
  }
  return byExample
}

const [mode, file] = process.argv.slice(2)
if (mode === 'input') {
  const parts = []
  for (const ex of loadFixture()) {
    const body = Buffer.from(ex.markdown, 'utf8')
    parts.push(Buffer.from(`${ex.example} ${body.length}\n`), body)
  }
  writeFileSync(file, Buffer.concat(parts))
} else if (mode === 'compare') {
  const fills = parseFills(readFileSync(file, 'utf8'))
  const fixture = loadFixture()
  const differences = []
  for (const ex of fixture) {
    const got = fills.has(ex.example) ? fillsToTokens(ex.markdown, fills.get(ex.example)) : []
    const r = compareTokens(expectedTokens(ex.tokens), got, PROFILE)
    if (!r.ok) differences.push({ example: ex.example, file: ex.file, number: ex.number, missing: r.missing, extra: r.extra })
  }
  const result = { passed: fixture.length - differences.length, total: fixture.length, differences }
  console.log(`notepadpp-hue: ${result.passed}/${result.total} spec examples match the parser`)
  const { known, actual } = knownCheck(result, new URL('./spec-fixture.known.json', import.meta.url), 'notepadpp-hue',
    'Examples where the Notepad++ plugin fills other Hue indicators than the JavaScript parser finds. Box top and bottom lines compare as one kind; box sides are not compared (the plugin shades the box as one area).')
  if (known !== actual) {
    console.log('The differences changed. Check them, then run again with HUE_UPDATE_KNOWN=1.')
    process.exit(1)
  }
} else {
  console.log('Usage: node spec-fixture.mjs input <examples.txt> | compare <fills.txt>')
  process.exit(2)
}
