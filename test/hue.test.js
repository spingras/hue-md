import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import hue, { COLORS, PAGE, parseSpec, css } from '../src/index.js'

const md = new MarkdownIt().use(hue)
const r = (s) => md.render(s).trim()

// ------------------------------------------------------------ inline spans

test('color span', () => {
  assert.equal(r('{red: hi}'), '<p><span class="hue hue-red">hi</span></p>')
})

test('semantic names and ! shorthand resolve to palette colors', () => {
  assert.match(r('{ok: a}'), /hue-green/)
  assert.match(r('{!: a}'), /hue-red/)
  assert.match(r('{warn: a}'), /hue-orange/)
})

test('background and combined tokens', () => {
  assert.equal(r('{blue bg-yellow: x}'), '<p><span class="hue hue-blue hue-bg-yellow">x</span></p>')
})

test('inline markdown and nested spans inside a span', () => {
  assert.equal(r('{red: **a** {blue: b}}'),
    '<p><span class="hue hue-red"><strong>a</strong> <span class="hue hue-blue">b</span></span></p>')
})

test('brace inside a code span does not close the span', () => {
  assert.equal(r('{red: `}` x}'), '<p><span class="hue hue-red"><code>}</code> x</span></p>')
})

test('unknown words stay literal prose', () => {
  assert.equal(r('{a: 1} and {foo bar: baz}'), '<p>{a: 1} and {foo bar: baz}</p>')
})

test('escaped brace stays literal', () => {
  assert.equal(r('\\{red: x}'), '<p>{red: x}</p>')
})

test('unclosed or empty span stays literal', () => {
  assert.equal(r('{red: oops'), '<p>{red: oops</p>')
  assert.equal(r('{red:}'), '<p>{red:}</p>')
})

test('hex escape hatch emits a style attribute', () => {
  assert.equal(r('{#c0ffee: x}'), '<p><span class="hue" style="color:#c0ffee">x</span></p>')
})

test('malformed hex is rejected, so no CSS injection', () => {
  assert.equal(r('{#fff;background:url(x): y}'), '<p>{#fff;background:url(x): y}</p>')
})

test('inlineStyles option for CSS-less targets such as email', () => {
  const mdInline = new MarkdownIt().use(hue, { inlineStyles: true })
  const out = mdInline.render('{red: x}')
  assert.match(out, /style="color:#b42318"/)
  assert.equal(mdInline.render('{constructor: x} {toString: y} {bg-constructor: z}'), '<p>{constructor: x} {toString: y} {bg-constructor: z}</p>\n')
  assert.equal(r('{constructor: x} {toString: y}'), '<p>{constructor: x} {toString: y}</p>')
})

test('spans work inside link text', () => {
  assert.equal(r('[{red: go}](/x)'), '<p><a href="/x"><span class="hue hue-red">go</span></a></p>')
})

test('math formulas and set-builder notation stay literal', () => {
  const plain = new MarkdownIt()
  const samples = [
    'Set notation: $S = \\{x \\in \\mathbb{R} : x > 0\\}$ and $\{k: v\\}$.',
    'LaTeX color macro: $\\color{red}{\\text{warning}} + \\frac{a}{b}$.',
    '$$\n\\begin{cases}\na: 1 \\\\\nb: 2\n\\end{cases}\n$$'
  ]
  for (const s of samples) {
    assert.equal(md.render(s), plain.render(s))
  }
})

// ------------------------------------------------------------ boxes

test('unicode box with color and title, inner markdown parsed', () => {
  const out = r(['┌─ ! Careful ──┐', '│ **bold**     │', '│ - item       │', '└──────────────┘'].join('\n'))
  assert.equal(out, [
    '<div class="hue-box hue-box-red" role="note" aria-label="Careful">',
    '<div class="hue-box-title">Careful</div>',
    '<p><strong>bold</strong></p>',
    '<ul>', '<li>item</li>', '</ul>',
    '</div>'
  ].join('\n'))
})

test('ascii box', () => {
  assert.match(r(['+-- info --+', '| hi |', '+----------+'].join('\n')), /hue-box hue-box-blue/)
})

test('minimal open ascii box (+-- info Title / | content / +--)', () => {
  const out = r([
    '+-- info Pro Tip',
    '| First point',
    '| Second point',
    '+--'
  ].join('\n'))
  assert.match(out, /<div class="hue-box hue-box-blue" role="note" aria-label="Pro Tip">/)
  assert.match(out, /<div class="hue-box-title">Pro Tip<\/div>/)
  assert.match(out, /<p>First point\nSecond point<\/p>/)
})

test('minimal open unicode and rounded boxes', () => {
  const round = r([
    '╭── warn Watch Out',
    '│ Danger ahead',
    '╰──'
  ].join('\n'))
  assert.match(round, /hue-box-orange/)
  assert.match(round, /<div class="hue-box-title">Watch Out<\/div>/)

  const square = r([
    '┌── ok All Clear',
    '│ All systems nominal',
    '└──'
  ].join('\n'))
  assert.match(square, /hue-box-green/)
  assert.match(square, /<div class="hue-box-title">All Clear<\/div>/)
})

test('rounded corners and missing right border are accepted', () => {
  assert.match(r(['╭─ ok ─╮', '│ fine', '╰──────╯'].join('\n')), /hue-box-green/)
})

test('box without a bottom border falls back to plain text', () => {
  assert.doesNotMatch(r(['┌─ red ─┐', '│ open'].join('\n')), /hue-box/)
})

test('box can interrupt a paragraph', () => {
  assert.match(r(['Intro line', '┌─ blue ─┐', '│ x │', '└────────┘'].join('\n')), /<p>Intro line<\/p>\n<div class="hue-box/)
})

test('nested boxes', () => {
  const out = r(['┌─ blue ─────────┐', '│ ┌─ red ─┐      │', '│ │ in    │      │', '│ └───────┘      │', '└────────────────┘'].join('\n'))
  assert.match(out, /hue-box-blue[\s\S]*hue-box-red/)
})

test('```hue fence renders its content as Hue', () => {
  const out = r(['```hue', '┌─ ok ─┐', '│ yes  │', '└──────┘', '```'].join('\n'))
  assert.match(out, /hue-box-green/)
  assert.doesNotMatch(out, /<pre>/)
})

test('other fences are untouched', () => {
  assert.match(r('```js\nx\n```'), /<pre><code class="language-js">/)
})

test('parseSpec', () => {
  assert.deepEqual(parseSpec('red bg-blue'), { fg: 'red', bg: 'blue', fgHex: null, bgHex: null })
  assert.equal(parseSpec('reddish'), null)
})

// ------------------------------------------------------------ external check 1: CommonMark superset
// Every CommonMark example must render identically with and without the plugin.

test('CommonMark 0.31.2: plugin changes no spec example', () => {
  const spec = JSON.parse(readFileSync(new URL('./fixtures/commonmark-0.31.2.json', import.meta.url), 'utf8'))
  const plain = new MarkdownIt('commonmark')
  const hueed = new MarkdownIt('commonmark').use(hue)
  const diffs = spec.filter((ex) => plain.render(ex.markdown) !== hueed.render(ex.markdown))
  assert.deepEqual(diffs.map((d) => d.example), [], `changed examples: ${diffs.map((d) => d.example).join(', ')}`)
  assert.equal(spec.length, 652)
})

// ------------------------------------------------------------ external check 2: WCAG 2.x contrast

function luminance (hex) {
  const n = hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast (a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

for (const mode of ['light', 'dark']) {
  for (const [name, c] of Object.entries(COLORS)) {
    test(`WCAG AA ${mode} ${name}: text on page, body text on shade, text on own shade`, () => {
      const p = c[mode]
      const page = PAGE[mode]
      assert.ok(contrast(p.fg, page.bg) >= 4.5, `fg on page ${contrast(p.fg, page.bg).toFixed(2)}`)
      assert.ok(contrast(page.text, p.bg) >= 4.5, `text on bg ${contrast(page.text, p.bg).toFixed(2)}`)
      assert.ok(contrast(p.fg, p.bg) >= 4.5, `fg on own bg ${contrast(p.fg, p.bg).toFixed(2)}`)
    })
  }
}

// ------------------------------------------------------------ source line maps

const maps = (src) => md.parse(src, {}).filter((t) => t.map && t.type !== 'inline').map((t) => `${t.type} ${t.map[0]}-${t.map[1]}`)

test('box interior tokens map to their lines in the file', () => {
  const src = 'intro\n\n+-- ok T\n| para a\n|\n| para b\n+--\n'
  assert.deepEqual(maps(src), [
    'paragraph_open 0-1',
    'hue_box_open 2-7',
    'paragraph_open 3-4',
    'paragraph_open 5-6'
  ])
})

test('split box and nested box interiors map to their lines in the file', () => {
  const split = 'x\n\n+-- ok A    +-- warn B\n| a1        | b1\n| - item    | b2\n+--         +--\n'
  assert.deepEqual(maps(split), [
    'paragraph_open 0-1',
    'hue_columns_open 2-6',
    'hue_box_open 2-6', 'paragraph_open 3-4', 'bullet_list_open 4-5', 'list_item_open 4-5', 'paragraph_open 4-5',
    'hue_box_open 2-6', 'paragraph_open 3-5'
  ])
  const nested = '+-- ok Outer\n| top\n| ┌─ warn Inner\n| │ deep\n| └─\n+--\n'
  assert.deepEqual(maps(nested), [
    'hue_box_open 0-6', 'paragraph_open 1-2', 'hue_box_open 2-5', 'paragraph_open 3-4'
  ])
})


test('box lines show on their own line with inline styles too', () => {
  const html = new MarkdownIt().use(hue, { inlineStyles: true }).render('+-- ok\n| one\n| two\n+--')
  assert.match(html, /<p style="white-space:pre-line">one\ntwo<\/p>/)
})

test('two trailing spaces in a box keep a hard break, as a bare <br>', () => {
  const md = new MarkdownIt().use(hue)
  assert.match(md.render('+-- ok\n| one  \n| two\n+--'), /<p>one<br>two<\/p>/)
  // Spaces before a right border are padding, not a break
  assert.match(md.render('┌─ ok ─┐\n│ a   │\n│ b   │\n└──────┘'), /<p>a\nb<\/p>/)
  // Outside a box nothing changes
  assert.match(md.render('a  \nb'), /<p>a<br>\nb<\/p>/)
})

test('with breaks: true, soft breaks in a box are a bare <br>', () => {
  const html = new MarkdownIt({ breaks: true }).use(hue).render('+-- ok\n| one\n| two\n+--\n\nc\nd')
  assert.match(html, /<p>one<br>two<\/p>/)
  assert.match(html, /<p>c<br>\nd<\/p>/)
})

test('nested | boxes keep their empty lines, at any depth', () => {
  const md = new MarkdownIt().use(hue)
  const two = md.render('+-- ok\n| +-- info\n| | +-- warn\n| | | a\n| | |\n| | | b\n| | +--\n| |\n| | c\n| +--\n+--')
  assert.match(two, /hue-box-orange" role="note" aria-label="Warning">\n<p>a<\/p>\n<p>b<\/p>\n<\/div>\n<p>c<\/p>/)
})

test('nested-box rule leaves other side-only lines as before', () => {
  const md = new MarkdownIt().use(hue)
  // An open top with right borders on the sides
  assert.match(md.render('┌─ ok T\n│ a │\n└─'), /<p>a<\/p>/)
  // A side-only line with no nested box around it
  assert.match(md.render('+-- ok\n| |\n| x\n+--'), /<p>x<\/p>/)
  // An inner box that never closes
  assert.match(md.render('+-- ok\n| +-- warn\n| | a\n| |\n+--'), /<p>\+-- warn\n\| a<\/p>/)
  // A box-like line inside a code block
  assert.match(md.render('+-- ok\n| ```\n| +-- note\n| |\n| ```\n+--'), /<code>\+-- note\n\n<\/code>/)
})

// Any text color with any background: {red bg-yellow: ...}
for (const mode of ['light', 'dark']) {
  test(`WCAG AA ${mode}: every text color on every background shade`, () => {
    const low = []
    for (const [f, fc] of Object.entries(COLORS)) {
      for (const [b, bc] of Object.entries(COLORS)) {
        const r = contrast(fc[mode].fg, bc[mode].bg)
        if (r < 4.5) low.push(`${f} on bg-${b}: ${r.toFixed(2)}`)
      }
    }
    assert.deepEqual(low, [])
  })
}

// ------------------------------------------------------------ accessibility without color

test('task state is a text label, not only a colored glyph', () => {
  const html = r('- [-] a\n- [!] b\n- [?] c\n- [x] d\n- [ ] e')
  for (const label of ['In progress', 'Blocked', 'Question', 'Done', 'Todo']) {
    assert.match(html, new RegExp(`role="img" aria-label="${label}"`))
  }
  assert.doesNotMatch(html, /aria-hidden/)
})

test('a box is named by its title, or by its kind when it has none', () => {
  assert.match(r('+-- ok Ship **it** {ok: now}\n| a\n+--'), /role="note" aria-label="Ship it now"/)
  assert.match(r('+-- warn\n| a\n+--'), /role="note" aria-label="Warning"/)
  assert.match(r('+-- !\n| a\n+--'), /role="note" aria-label="Caution"/)
  assert.match(r('+-- gray\n| a\n+--'), /role="note">/)
})

test('a progress bar has a name and hides its drawing', () => {
  const html = r('[=====.....] 50%')
  assert.match(html, /role="progressbar" aria-label="Progress"/)
  assert.match(html, /<span class="hue-progress-track" aria-hidden="true">/)
})

test('a key combination nests one <kbd> per key; a single key does not', () => {
  assert.match(r('[[Ctrl+Shift+P]]'), /<kbd class="hue-kbd"><kbd class="hue-key">Ctrl<\/kbd>\+<kbd class="hue-key">Shift<\/kbd>\+<kbd class="hue-key">P<\/kbd><\/kbd>/)
  assert.match(r('[[Ctrl++]]'), /<kbd class="hue-key">Ctrl<\/kbd>\+<kbd class="hue-key">\+<\/kbd>/)
  assert.match(r('[[Esc]]'), /<kbd class="hue-kbd">Esc<\/kbd>/)
  // The stylesheet takes the inner keys' own look away, so the key cap looks the same
  assert.match(css(), /\.hue-kbd > \.hue-key \{ font: inherit; color: inherit; background: none; border: 0;/)
})

test('forced colors mode keeps boxes, progress bars and added text visible', () => {
  const block = css().split('@media (forced-colors: active) {')[1]
  assert.ok(block, 'forced-colors block')
  assert.match(block, /\.hue-box \{ border: 1px solid CanvasText/)
  assert.match(block, /\.hue-progress-fill \{ forced-color-adjust: none; background: Highlight; \}/)
  assert.match(block, /ins\.hue-diff-add \{ text-decoration: underline; \}/)
})
