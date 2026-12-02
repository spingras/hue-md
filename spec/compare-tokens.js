// Compares the Hue tokens a port finds with spec/tokens.json, the tokens of the
// JavaScript parser. Each port's test turns what the port does (extmarks,
// TextMate scopes, overlays, DOM elements) into tokens of the same shape:
//   { kind, start, end, ...attributes }, offsets in code points.
//
// A profile says what a port can tell apart:
//   positions   compare start and end (false: compare kinds and attributes only)
//   kinds       the token kinds the port gets compared on; the comparison
//               leaves out none, so a kind the port does not support counts
//               as a difference
//   boxBorder   true: box-top and box-bottom are one kind, box-border, for a
//               port that colors both lines the same way
//   attrs       the attributes to compare, for example ['style', 'state']
import { readFileSync, writeFileSync } from 'node:fs'

export const ALL_KINDS = ['span', 'diff-add', 'diff-del', 'kbd', 'progress', 'task', 'box-top', 'box-bottom', 'box-side']

export function loadFixture () {
  const examples = JSON.parse(readFileSync(new URL('spec.json', import.meta.url), 'utf8'))
  const tokens = JSON.parse(readFileSync(new URL('tokens.json', import.meta.url), 'utf8'))
  return examples.map((ex, i) => ({ ...ex, tokens: tokens[i].tokens }))
}

function sortKeys (v) {
  if (!v || typeof v !== 'object') return v
  return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]))
}

// One token -> the string the comparison uses.
export function tokenKey (t, profile) {
  let kind = t.kind
  if (profile.boxBorder && (kind === 'box-top' || kind === 'box-bottom')) kind = 'box-border'
  const attrs = (profile.attrs || []).filter((a) => t[a] !== undefined).map((a) => `${a}=${JSON.stringify(sortKeys(t[a]))}`)
  const at = profile.positions === false ? '' : `@${t.start}-${t.end}`
  return [kind + at, ...attrs].join(' ')
}

// Expected and actual tokens of one example -> { ok, missing, extra } (sorted keys).
export function compareTokens (expected, actual, profile) {
  const count = (list) => {
    const m = new Map()
    for (const t of list) {
      if (profile.kinds && !profile.kinds.includes(t.kind)) continue
      const k = tokenKey(t, profile)
      m.set(k, (m.get(k) || 0) + 1)
    }
    return m
  }
  const want = count(expected)
  const got = count(actual)
  const missing = []
  const extra = []
  for (const [k, n] of want) for (let i = (got.get(k) || 0); i < n; i++) missing.push(k)
  for (const [k, n] of got) for (let i = (want.get(k) || 0); i < n; i++) extra.push(k)
  missing.sort(); extra.sort()
  return { ok: !missing.length && !extra.length, missing, extra }
}

// Runs `scan(example) -> tokens` on every fixture example.
// Returns { passed, total, differences: [{ example, file, number, missing, extra }] }.
export function runFixture (scan, profile) {
  const differences = []
  const fixture = loadFixture()
  for (const ex of fixture) {
    const r = compareTokens(ex.tokens, scan(ex), profile)
    if (!r.ok) differences.push({ example: ex.example, file: ex.file, number: ex.number, missing: r.missing, extra: r.extra })
  }
  return { passed: fixture.length - differences.length, total: fixture.length, differences }
}

// The known-differences file of a port: what the port does not do like the parser.
export function knownDifferences (result, port, note) {
  return JSON.stringify({ port, note, passed: result.passed, total: result.total, differences: result.differences }, null, 2) + '\n'
}

// Reads a port's known-differences file and returns { known, actual } as
// strings for an equality check. With HUE_UPDATE_KNOWN=1 in the environment,
// it first writes the file from `result`.
// A port that gets better or worse makes the check fail, so the file and the
// README numbers change on purpose only.
export function knownCheck (result, fileUrl, port, note) {
  const actual = knownDifferences(result, port, note)
  if (process.env.HUE_UPDATE_KNOWN === '1') writeFileSync(fileUrl, actual)
  let known = ''
  try { known = readFileSync(fileUrl, 'utf8').replace(/\r\n/g, '\n') } catch {}
  return { known, actual }
}

// Line/column helpers for ports that report rows and columns.
// lineStarts(markdown)[row] is the code-point offset of the row's first character.
export function lineStarts (markdown) {
  const starts = []
  let off = 0
  for (const l of markdown.split('\n')) { starts.push(off); off += [...l].length + 1 }
  return starts
}

// Byte column in a UTF-8 line -> code-point column.
export function byteToCp (line, byteCol) {
  return [...Buffer.from(line, 'utf8').subarray(0, byteCol).toString('utf8')].length
}

// UTF-16 column in a JavaScript string -> code-point column.
export function utf16ToCp (line, col) {
  return [...line.slice(0, col)].length
}
