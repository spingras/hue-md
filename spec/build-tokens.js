// Token fixture for the ports: for every example in spec/spec.json, the source
// ranges of the Hue constructs that the JavaScript parser (the reference) finds.
//
//   node spec/build-tokens.js      writes spec/tokens.json
//
// The ranges come from the same markdown-it token stream that renders the spec
// (findInlineHue reads the same token meta): span, diff and key cap positions,
// progress bars and task markers from the inline tokens, box borders from the
// box tokens. ```hue fences are parsed as Hue, as the renderer does.
//
// Each token: { kind, start, end, text, ...attributes }
//   kind   span | diff-add | diff-del | kbd | progress | task |
//          box-top | box-bottom | box-side
//   start, end  offsets in the example's Markdown, in Unicode code points
//               (end is exclusive), so each port converts from its own unit
//               (bytes in Lua and C++, UTF-16 in JavaScript, characters in Emacs)
//   text   the source text in that range
//   style  (span) the parsed style, without empty fields
//   state  (task) the task state: todo, done, progress, blocked or question
//   color  (progress) the bar color
//
// A span, diff, key cap or progress bar covers the whole construct with its
// markup ("{red: x}", "[[Esc]]", "[==..] 50%"). A box top or bottom covers the
// border line of one box, without trailing space. A box side is one border
// character: the left side, and the right side when the line has one.
import { writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import MarkdownIt from 'markdown-it'
import hue from '../src/index.js'
import { parseTop, stripInterior, findBoxColumnStarts, BOX_BOTTOM } from '../src/core.js'
import { allSpecExamples } from './parse-spec.js'

const md = new MarkdownIt('commonmark').use(hue)

const TOP_START = /[┌╭+][─-]/g
const BOTTOM_START = /[└╰+][─-]/g
const SIDE = /[│|]/g

// The first match of a global regex in s at or after `from`, or -1.
function searchFrom (re, s, from) {
  re.lastIndex = from
  const m = re.exec(s)
  return m ? m.index : -1
}

// Drops null fields: { fg: 'red', bg: null } -> { fg: 'red' }
function clean (style) {
  return Object.fromEntries(Object.entries(style).filter(([, v]) => v !== null))
}

// The Hue tokens of one Markdown text, sorted by position.
export function hueTokens (markdown) {
  const lines = markdown.split('\n')
  // Per line: where the next search starts, and where the content of the
  // innermost box on that line ends.
  const cursor = lines.map(() => 0)
  const limit = lines.map((l) => l.length)
  const found = []

  const push = (kind, line, from, to, attrs = {}) => {
    found.push({ kind, line, from, to, attrs })
  }

  // One box interior line: its side character(s); the content limits the
  // searches on that line from now on.
  function interior (L, side, raw, content) {
    const text = lines[L]
    push('box-side', L, side, side + 1)
    let cs = side + 1
    if (text[cs] === ' ') cs++
    const ce = cs + content.length
    if (text.slice(cs, ce) !== content) throw new Error(`box content of line ${L + 1} is not at its place`)
    const rest = text.slice(ce, side + raw.length)
    const r = rest.trimEnd()
    if (r.length && /[│|]/.test(r[r.length - 1]) && /^\s*$/.test(r.slice(0, -1))) push('box-side', L, ce + r.length - 1, ce + r.length)
    cursor[L] = cs
    limit[L] = ce
  }

  // A single box. map: [top line, line after the bottom line].
  function box (t, lineOff) {
    const L0 = t.map[0] + lineOff
    const Lb = t.map[1] + lineOff - 1
    const a = searchFrom(TOP_START, lines[L0], cursor[L0])
    const top = lines[L0].slice(a, limit[L0]).trimEnd()
    if (a < 0 || !parseTop(top)) throw new Error(`box top not found on line ${L0 + 1}`)
    push('box-top', L0, a, a + top.length)
    const rows = []
    for (let L = L0 + 1; L < Lb; L++) {
      const side = searchFrom(SIDE, lines[L], cursor[L])
      if (side < 0) throw new Error(`box side not found on line ${L + 1}`)
      rows.push({ L, side, raw: lines[L].slice(side, limit[L]) })
    }
    const contents = stripInterior(rows.map((r) => r.raw))
    rows.forEach((r, i) => interior(r.L, r.side, r.raw, contents[i]))
    const b = searchFrom(BOTTOM_START, lines[Lb], cursor[Lb])
    const bottom = lines[Lb].slice(b, limit[Lb]).trimEnd()
    if (b < 0 || !BOX_BOTTOM.test(bottom)) throw new Error(`box bottom not found on line ${Lb + 1}`)
    push('box-bottom', Lb, b, b + bottom.length)
    cursor[L0] = a
    limit[L0] = a + top.length
  }

  // Column k of side-by-side boxes, the same way as parseSplitBoxes reads it.
  // cols.limit: the line limits from before the first column, as columns set their own.
  function column (cols, k) {
    const L0 = cols.line
    const a = cols.base + cols.starts[k]
    const end = (L) => Math.min(cols.limit[L], k + 1 < cols.starts.length ? cols.base + cols.starts[k + 1] : Infinity)
    const top = lines[L0].slice(a, end(L0)).trimEnd()
    push('box-top', L0, a, a + top.length)
    const rows = []
    for (let L = L0 + 1; L < lines.length; L++) {
      const seg = lines[L].slice(a, end(L)).trimEnd()
      if (BOX_BOTTOM.test(seg)) { push('box-bottom', L, a, a + seg.length); break }
      rows.push({ L, raw: seg })
    }
    const contents = stripInterior(rows.map((r) => r.raw))
    rows.forEach((r, i) => interior(r.L, a, r.raw, contents[i]))
    cursor[L0] = a
    limit[L0] = a + top.length
  }

  // A box title: parseLabel joins its words with one space, so map each
  // character of the title to its column in the top line, word by word.
  function titleMap (t, lineOff) {
    const L = t.map[0] + lineOff
    const words = t.content.split(' ')
    const src = []
    const re = /\S+/g
    re.lastIndex = cursor[L]
    for (let m; (m = re.exec(lines[L])) && m.index < limit[L];) src.push(m)
    let j = src.length - words.length
    while (j >= 0 && !words.every((w, i) => src[j + i][0] === w)) j--
    if (j < 0) throw new Error(`box title "${t.content}" not found on line ${L + 1}`)
    const cols = []
    words.forEach((w, i) => {
      const at = src[j + i].index
      for (let c = 0; c <= w.length; c++) cols.push(at + c)
    })
    cursor[L] = cols[cols.length - 1]
    return (q) => [L, cols[q]]
  }

  // Inline content -> source positions of its lines; then its Hue tokens.
  function inline (t, lineOff, title) {
    const pos = title ? titleMap(t, lineOff) : lineMap(t, lineOff)
    const range = (kind, from, to, attrs) => {
      const [l1, c1] = pos(from)
      const [l2, c2] = pos(to)
      found.push({ kind, line: l1, from: c1, toLine: l2, to: c2, attrs })
    }
    for (const ch of t.children || []) {
      if (ch.type === 'hue_open' && ch.meta?.span) {
        const s = ch.meta.span
        range('span', s.open, s.close + 1, { style: clean(s.style) })
      } else if (ch.type === 'hue_diff_open' && ch.meta?.diff) {
        const d = ch.meta.diff
        range(d.kind === 'add' ? 'diff-add' : 'diff-del', d.open, d.close + 1)
      } else if (ch.type === 'hue_kbd' && ch.meta?.kbd) {
        range('kbd', ch.meta.kbd.open, ch.meta.kbd.close)
      } else if (ch.type === 'hue_progress') {
        range('progress', ch.meta.endPos - ch.meta.raw.length, ch.meta.endPos, { color: ch.meta.color })
      } else if (ch.type === 'hue_task_box') {
        range('task', 0, 3, { state: ch.meta.state })
      }
    }
  }

  // Paragraph or heading text: each line of the content is a piece of its
  // source line, after the indentation and any container or box markers.
  function lineMap (t, lineOff) {
    const parts = t.content.split('\n')
    const at = []
    let p = 0
    parts.forEach((part, k) => {
      const L = t.map[0] + lineOff + k
      const text = lines[L]
      const col = part === '' ? cursor[L] : text.lastIndexOf(part, limit[L] - part.length)
      if (col < cursor[L] || col < 0) throw new Error(`inline text "${part}" not found on line ${L + 1}`)
      at.push({ L, col, from: p, to: p + part.length })
      cursor[L] = col + part.length
      p += part.length + 1
    })
    return (q) => {
      const row = at.find((r) => q >= r.from && q <= r.to)
      return [row.L, row.col + q - row.from]
    }
  }

  function walk (tokens, lineOff) {
    const columns = []
    let prev = null
    for (const t of tokens) {
      if (t.type === 'hue_columns_open') {
        const L = t.map[0] + lineOff
        const base = searchFrom(TOP_START, lines[L], cursor[L])
        columns.push({ level: t.level, line: L, base, limit: [...limit], starts: findBoxColumnStarts(lines[L].slice(base, limit[L])), k: 0 })
      } else if (t.type === 'hue_columns_close') {
        columns.pop()
      } else if (t.type === 'hue_box_open') {
        const cols = columns[columns.length - 1]
        if (cols && t.level === cols.level + 1) column(cols, cols.k++)
        else box(t, lineOff)
      } else if (t.type === 'inline' && t.map) {
        inline(t, lineOff, prev?.type === 'hue_box_title_open')
      } else if (t.type === 'fence' && t.info.trim().split(/\s+/)[0] === 'hue') {
        walk(md.parse(t.content, {}), lineOff + t.map[0] + 1)
      }
      prev = t
    }
  }

  walk(md.parse(markdown, {}), 0)

  // Line and UTF-16 column -> offset in code points.
  const lineStart = []
  let off = 0
  for (const l of lines) { lineStart.push(off); off += [...l].length + 1 }
  const cp = (L, c) => lineStart[L] + [...lines[L].slice(0, c)].length
  const chars = [...markdown]

  const out = found.map((f) => {
    const start = cp(f.line, f.from)
    const end = cp(f.toLine ?? f.line, f.to)
    return { kind: f.kind, start, end, text: chars.slice(start, end).join(''), ...f.attrs }
  })
  for (const t of out) check(t)
  return out.sort((x, y) => x.start - y.start || x.end - y.end || (x.kind < y.kind ? -1 : x.kind > y.kind ? 1 : 0))
}

// Each range must hold the construct it names.
function check (t) {
  const ok = {
    span: /^\{[^]*\}$/,
    'diff-add': /^\{\s*\+\s*:[^]*\}$/,
    'diff-del': /^\{\s*-\s*:[^]*\}$/,
    kbd: /^\[\[[^]+\]\]$/,
    progress: /^\[[^\]]*\]\s*\d{1,3}%$/,
    task: /^\[.\]$/,
    'box-side': /^[│|]$/
  }[t.kind]
  const good = ok ? ok.test(t.text) : t.kind === 'box-top' ? !!parseTop(t.text) : BOX_BOTTOM.test(t.text)
  if (!good) throw new Error(`${t.kind} range holds "${t.text}"`)
}

// The fixture for every spec example.
export function buildTokens () {
  return allSpecExamples().map((ex) => ({ example: ex.example, file: ex.file, number: ex.number, tokens: hueTokens(ex.markdown) }))
}

// The text of tokens.json: one example per line, so a diff shows which example changed.
export function tokensJson () {
  return '[\n' + buildTokens().map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = fileURLToPath(new URL('tokens.json', import.meta.url))
  writeFileSync(out, tokensJson())
  console.log(`Wrote ${out}`)
}
