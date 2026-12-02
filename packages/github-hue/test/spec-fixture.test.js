// Runs the built content script (extension/content.js) on every example of
// spec/spec.json, rendered the way GitHub renders Markdown (github-page.js),
// and compares the Hue elements it makes with spec/tokens.json, the tokens of
// the JavaScript parser. The differences are in spec-fixture.known.json; the
// test fails when they change. To accept a change:
//   HUE_UPDATE_KNOWN=1 node --test <this file>
//
// The content script works on rendered HTML, so there are no source
// positions: the test compares which constructs it makes, with their
// attributes, as a multiset per example.
//   span        span.hue, its style from the classes and the inline style
//   diff        ins.hue-diff-add, del.hue-diff-del
//   kbd         kbd.hue-kbd (outer key cap only)
//   progress    .hue-progress, its color from the class
//   task        .hue-task-box, or GitHub's own checkbox for [ ] and [x]
//   box         .hue-box (one box-top per box); box sides and bottoms are
//               not compared
//
// Build first: node packages/github-hue/scripts/build.mjs

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { page } from './github-page.js'
import { loadFixture, compareTokens, knownCheck } from '../../../spec/compare-tokens.js'

const contentJs = fs.readFileSync(new URL('../extension/content.js', import.meta.url), 'utf8')

export const PROFILE = {
  positions: false,
  kinds: ['span', 'diff-add', 'diff-del', 'kbd', 'progress', 'task', 'box-top'],
  attrs: ['style', 'state', 'color']
}

// The Hue elements in a rendered page -> tokens without positions.
function domToTokens (root) {
  const out = []
  for (const el of root.querySelectorAll('span.hue')) {
    const style = {}
    for (const c of el.classList) {
      const bg = /^hue-bg-(\w+)$/.exec(c)
      const fg = /^hue-(red|orange|yellow|green|blue|purple|gray)$/.exec(c)
      if (bg) style.bg = bg[1]
      else if (fg) style.fg = fg[1]
    }
    const css = el.getAttribute('style') || ''
    const color = /(?:^|;)color:(#[0-9a-fA-F]+)/.exec(css)
    const back = /(?:^|;)background:(#[0-9a-fA-F]+)/.exec(css)
    if (color) style.fgHex = color[1]
    if (back) style.bgHex = back[1]
    out.push({ kind: 'span', style })
  }
  for (const el of root.querySelectorAll('ins.hue-diff-add')) out.push({ kind: 'diff-add', el })
  for (const el of root.querySelectorAll('del.hue-diff-del')) out.push({ kind: 'diff-del', el })
  for (const el of root.querySelectorAll('kbd.hue-kbd')) out.push({ kind: 'kbd', el })
  for (const el of root.querySelectorAll('.hue-progress')) {
    const c = [...el.classList].map((x) => /^hue-progress-(\w+)$/.exec(x)).find(Boolean)
    out.push({ kind: 'progress', color: c ? c[1] : undefined })
  }
  for (const el of root.querySelectorAll('.hue-task-box')) {
    const c = [...el.classList].map((x) => /^hue-task-box-(\w+)$/.exec(x)).find(Boolean)
    out.push({ kind: 'task', state: c ? c[1] : undefined })
  }
  for (const el of root.querySelectorAll('input.task-list-item-checkbox')) {
    out.push({ kind: 'task', state: el.hasAttribute('checked') ? 'done' : 'todo' })
  }
  for (const el of root.querySelectorAll('.hue-box')) out.push({ kind: 'box-top', el })
  return out
}

async function render (markdown) {
  const dom = page(markdown)
  dom.window.__HUE_MD_NO_AUTOSTART__ = true
  dom.window.eval(contentJs)
  await dom.window.HueMD.processDocument(dom.window.document)
  const root = dom.window.document.querySelector('.markdown-body')
  const tokens = domToTokens(root)
  dom.window.close()
  return tokens
}

test('github-hue content script: spec token fixture (known differences in spec-fixture.known.json)', async (t) => {
  const fixture = loadFixture()
  const differences = []
  for (const ex of fixture) {
    const r = compareTokens(ex.tokens, await render(ex.markdown), PROFILE)
    if (!r.ok) differences.push({ example: ex.example, file: ex.file, number: ex.number, missing: r.missing, extra: r.extra })
  }
  const result = { passed: fixture.length - differences.length, total: fixture.length, differences }
  t.diagnostic(`github-hue content script: ${result.passed}/${result.total} spec examples match the parser`)
  const { known, actual } = knownCheck(result, new URL('./spec-fixture.known.json', import.meta.url), 'github-hue (content script)',
    'Examples where the content script, on GitHub-like HTML, makes other Hue elements than the JavaScript parser finds. Compared without positions; box sides and bottoms are not compared. GitHub keeps [ ] and [x] as its own checkboxes; they count as tasks.')
  assert.equal(actual, known)
})
