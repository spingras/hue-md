// Tests for the editor side of the VS Code extension: the decorations, the
// preview messages and the box commands. The built bundle runs with a small
// stand-in for the vscode module, so the test covers the shipped code.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { JSDOM } from 'jsdom'
import hue from '../../../src/index.js'
import { COLORS } from '../../../src/core.js'
import { wrapInBox, findRunHue, lineAnchors, PREVIEW_SCRIPT } from '../src/logic.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

// A stand-in for the parts of the vscode API that the extension uses.
function fakeVscode (text) {
  class Range {
    constructor (sl, sc, el, ec) { Object.assign(this, { sl, sc, el, ec }) }
  }
  const decorations = new Map()
  const listeners = {}
  const on = (name) => (fn) => { listeners[name] = fn; return { dispose () {} } }
  const posted = []
  const panel = {
    webview: { html: '', cspSource: 'vscode-resource:', postMessage: (m) => { posted.push(m); return Promise.resolve(true) } },
    title: '',
    reveal () {},
    onDidDispose () {}
  }
  const document = {
    uri: { toString: () => 'file:///notes.hue.md' },
    fileName: 'notes.hue.md',
    languageId: 'hue-markdown',
    getText: () => text,
    lineAt: (i) => ({ text: text.split('\n')[i] })
  }
  const editor = { document, setDecorations: (type, ranges) => decorations.set(type, ranges) }
  const commands = {}
  const vscode = {
    Range,
    ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3 },
    ViewColumn: { Beside: -2 },
    SnippetString: class { constructor (v) { this.value = v } },
    commands: { registerCommand: (id, fn) => { commands[id] = fn; return { dispose () {} } }, executeCommand () {} },
    window: {
      activeTextEditor: editor,
      visibleTextEditors: [editor],
      activeColorTheme: { kind: 1 },
      createTextEditorDecorationType: (opts) => ({ opts, dispose () {} }),
      createWebviewPanel: () => panel,
      onDidChangeActiveTextEditor: on('activeEditor'),
      onDidChangeTextEditorVisibleRanges: on('visibleRanges'),
      onDidChangeActiveColorTheme: on('theme'),
      showInformationMessage () {}
    },
    workspace: { textDocuments: [document], onDidChangeTextDocument: on('change') }
  }
  return { vscode, decorations, listeners, posted, panel, document, editor, commands }
}

// Load a fresh copy of the bundle with the stand-in in place of vscode.
function loadExtension (fake) {
  const Module = require('node:module')
  const bundle = resolve(__dirname, '../dist/extension.cjs')
  delete require.cache[bundle]
  const original = Module._load
  Module._load = function (request, ...rest) {
    if (request === 'vscode') return fake.vscode
    return original.call(this, request, ...rest)
  }
  try {
    return require(bundle)
  } finally {
    Module._load = original
  }
}

// All ranges set on decoration types whose light style has exactly these keys and values.
function rangesFor (decorations, light) {
  const out = []
  for (const [type, ranges] of decorations) {
    const l = type.opts.light || {}
    if (Object.keys(light).every((k) => l[k] === light[k]) && Object.keys(l).length === Object.keys(light).length) out.push(...ranges)
  }
  return out.map((r) => [r.sl, r.sc, r.el, r.ec])
}

const context = () => ({ subscriptions: [] })

test('decorations cover a span that continues on the next line', () => {
  const fake = fakeVscode('Start {blue: one\ntwo} end\n')
  loadExtension(fake).activate(context())
  const blue = rangesFor(fake.decorations, { color: COLORS.blue.light.fg })
  assert.deepEqual(blue, [[0, 6, 0, 16], [1, 0, 1, 4]])
})

test('decorations of a span inside a box skip the box borders', () => {
  const fake = fakeVscode('+-- info\n| {red: one\n| two} │\n+--\n')
  loadExtension(fake).activate(context())
  const red = rangesFor(fake.decorations, { color: COLORS.red.light.fg })
  assert.deepEqual(red, [[1, 2, 1, 11], [2, 1, 2, 6]])
})

test('a span does not run across a blank line, a heading or a fence', () => {
  const fake = fakeVscode('{blue: one\n\ntwo}\n# {blue: h\nx}\n```\n{blue: c}\n```\n')
  loadExtension(fake).activate(context())
  assert.deepEqual(rangesFor(fake.decorations, { color: COLORS.blue.light.fg }), [])
})

test('editing sends the new HTML with postMessage after a pause, not a page reload', async () => {
  const fake = fakeVscode('{red: a}\n')
  const ext = loadExtension(fake)
  ext.activate(context())
  await fake.commands['hue.openPreviewSideBySide']()
  const page = fake.panel.webview.html
  assert.match(page, /Content-Security-Policy/)
  assert.match(page, /<script nonce="([A-Za-z0-9]{32})">/)
  assert.match(page, /<p data-line="0"><span class="hue hue-red">a<\/span><\/p>/)

  for (let i = 0; i < 5; i++) fake.listeners.change({ document: fake.document, contentChanges: [] })
  assert.equal(fake.posted.length, 0, 'nothing is sent while the user types')
  await new Promise((r) => setTimeout(r, 300))
  assert.equal(fake.panel.webview.html, page, 'the page is not reloaded')
  assert.equal(fake.posted.length, 1, 'one update after the pause')
  assert.equal(fake.posted[0].type, 'update')
  assert.match(fake.posted[0].html, /hue-red/)

  fake.listeners.visibleRanges({ textEditor: fake.editor, visibleRanges: [{ start: { line: 7 } }] })
  assert.deepEqual(fake.posted[1], { type: 'scroll', line: 7 })
  ext.deactivate()
})

test('wrapping a selection that starts after text puts the box on a new line', () => {
  const md = new MarkdownIt().use(hue)
  const replacement = wrapInBox({ text: 'tip', before: 'Some text ', kind: 'info', title: 'Note' })
  assert.equal(replacement, '\n+-- info Note\n| tip\n+--\n')
  assert.match(md.render('Some text ' + replacement), /<p>Some text<\/p>\n<div class="hue-box hue-box-blue"/)
  assert.equal(wrapInBox({ text: 'a\nb', before: '  ', kind: 'ok' }), '+-- ok\n| a\n| b\n+--\n')
})

test('findRunHue maps joined offsets back to lines and columns', () => {
  const r = findRunHue([{ line: 4, start: 2, text: 'x {+: a' }, { line: 5, start: 2, text: 'b} [[Ctrl+K]]' }])
  assert.deepEqual(r.diffs[0].ranges, [{ line: 4, start: 4, end: 9 }, { line: 5, start: 2, end: 4 }])
  assert.deepEqual(r.kbds[0].ranges, [{ line: 5, start: 5, end: 15 }])
})

test('the preview script replaces the body and scrolls to the nearest block', () => {
  const md = new MarkdownIt().use(hue).use(lineAnchors)
  const dom = new JSDOM(`<div id="hue-root">${md.render('# A\n\ntext\n')}</div>`, { runScripts: 'outside-only' })
  const scrolled = []
  dom.window.scrollTo = (x, y) => scrolled.push(y)
  dom.window.eval(PREVIEW_SCRIPT)
  dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { type: 'update', html: md.render('one\n\n+-- ok\n| two\n+--\n') } }))
  assert.match(dom.window.document.getElementById('hue-root').innerHTML, /data-line="2"/)
  dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { type: 'scroll', line: 3 } }))
  assert.equal(scrolled.length, 1)
})
