// Runs lua/hue-md/parse.lua (under fengari) on every example of spec/spec.json
// and compares its extmarks with spec/tokens.json, the tokens of the JavaScript
// parser. The differences are in spec-fixture.known.json; the test fails when
// they change. To accept a change: HUE_UPDATE_KNOWN=1 node --test <this file>
//
// How extmarks become tokens:
//   span, diff   the markup before the text, the text and the closing brace
//   progress     from the "[" to the end of the percentage
//   box          a border line is box-border (top and bottom look the same),
//                a side character is box-side
// Compared: positions, span styles, task states and progress colors.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { loadFixture, runFixture, knownCheck, lineStarts, byteToCp } from '../../../spec/compare-tokens.js'

const require = createRequire(import.meta.url)
const { lua, lauxlib, lualib, to_luastring: toLua } = require('fengari')

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const parseLua = fs.readFileSync(path.join(pkgDir, 'lua', 'hue-md', 'parse.lua'), 'utf8')

export const PROFILE = { boxBorder: true, attrs: ['style', 'state', 'color'] }

// A long Lua string literal that the text cannot close.
function luaString (s) {
  let eq = ''
  while (s.includes(']' + eq + ']')) eq += '='
  return `[${eq}[\n${s}]${eq}]`
}

// P.scan on every example in one Lua state. Returns, per example, the marks as
// tab-separated lines: row, col, end_col, group, priority, fg, bg, fgHex, bgHex.
function scanAll (examples) {
  const L = lauxlib.luaL_newstate()
  lualib.luaL_openlibs(L)
  const texts = examples.map((e) => luaString(e.markdown.replace(/\n$/, ''))).join(',\n')
  const code = `
package.preload['hue-md.parse'] = function () ${parseLua} end
local P = require('hue-md.parse')
local texts = { ${texts} }
local out = {}
for n, text in ipairs(texts) do
  local lines = {}
  for l in (text .. '\\n'):gmatch('(.-)\\n') do lines[#lines + 1] = l end
  local rows = {}
  for _, m in ipairs(P.scan(lines)) do
    local s = m.style or {}
    rows[#rows + 1] = table.concat({ m.row, m.col, m.end_col, m.group or '', m.priority or 0, s.fg or '', s.bg or '', s.fgHex or '', s.bgHex or '' }, '\\t')
  end
  out[n] = table.concat(rows, '\\n')
end
return table.concat(out, '\\0')`
  if (lauxlib.luaL_loadstring(L, toLua(code)) !== lua.LUA_OK || lua.lua_pcall(L, 0, 1, 0) !== lua.LUA_OK) {
    throw new Error(lua.lua_tojsstring(L, -1))
  }
  return lua.lua_tojsstring(L, -1).split('\0').map((block) => block
    ? block.split('\n').map((r) => {
      const [row, col, endCol, group, priority, fg, bg, fgHex, bgHex] = r.split('\t')
      const style = Object.fromEntries(Object.entries({ fg, bg, fgHex, bgHex }).filter(([, v]) => v))
      return { row: +row, col: +col, endCol: +endCol, group, priority: +priority, style: Object.keys(style).length ? style : null }
    })
    : [])
}

const COLOR = /^Hue(Red|Orange|Yellow|Green|Blue|Purple|Gray)$/

// The extmarks of one example -> tokens.
export function marksToTokens (markdown, marks) {
  const lines = markdown.replace(/\n$/, '').split('\n')
  const starts = lineStarts(markdown)
  const off = (row, col) => starts[row] + byteToCp(lines[row], col)
  const text = (m) => Buffer.from(lines[m.row], 'utf8').subarray(m.col, m.endCol).toString('utf8')
  const tokens = []
  for (const m of marks) {
    const tok = (kind, a, b, attrs = {}) => tokens.push({ kind, start: off(m.row, a), end: off(m.row, b), ...attrs })
    const content = m.style ? 'span' : m.group === 'HueDiffAdd' ? 'diff-add' : m.group === 'HueDiffDel' ? 'diff-del' : null
    if (content) {
      const open = marks.find((o) => o.row === m.row && o.group === 'HueMarkup' && o.endCol === m.col && o.priority === m.priority + 5)
      tok(content, open ? open.col : m.col, m.endCol + 1, m.style ? { style: m.style } : {})
    } else if (m.group === 'HueKbd') {
      tok('kbd', m.col, m.endCol)
    } else if (m.group.startsWith('HueTask')) {
      tok('task', m.col, m.endCol, { state: m.group.slice(7).toLowerCase() })
    } else if (COLOR.test(m.group)) {
      const open = marks
        .filter((o) => o.row === m.row && o.group === 'HueMarkup' && o.col < m.col && text(o) === '[' &&
          marks.some((p) => p.row === m.row && p.col === o.col + 1 && p.group.startsWith('HueProgress')))
        .sort((a, b) => b.col - a.col)[0]
      if (open) tok('progress', open.col, m.endCol, { color: m.group.slice(3).toLowerCase() })
    } else if (/^HueBox(Red|Orange|Yellow|Green|Blue|Purple|Gray)$/.test(m.group)) {
      tok(/^[│|]$/.test(text(m)) ? 'box-side' : 'box-top', m.col, m.endCol)
    }
  }
  return tokens
}

test('nvim-hue: spec token fixture (known differences in spec-fixture.known.json)', (t) => {
  const fixture = loadFixture()
  const all = scanAll(fixture)
  const byExample = new Map(fixture.map((ex, i) => [ex.example, all[i]]))
  const result = runFixture((ex) => marksToTokens(ex.markdown, byExample.get(ex.example)), PROFILE)
  t.diagnostic(`nvim-hue: ${result.passed}/${result.total} spec examples match the parser`)
  const { known, actual } = knownCheck(result, new URL('./spec-fixture.known.json', import.meta.url), 'nvim-hue',
    'Examples where lua/hue-md/parse.lua finds other Hue tokens than the JavaScript parser. Box top and bottom lines compare as one kind.')
  assert.equal(actual, known)
})
