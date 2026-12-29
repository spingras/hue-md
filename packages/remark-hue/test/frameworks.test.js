// remark-hue next to the plugins that Astro, Docusaurus and Next.js add: GFM and MDX.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import { evaluate } from '@mdx-js/mdx'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import remarkHue from '../src/index.js'

const html = (md, plugins) => String(unified().use(remarkParse).use(plugins).use(remarkRehype).use(rehypeStringify).processSync(md))
const mdx = async (md, remarkPlugins = [remarkGfm, remarkHue]) => {
  const { default: Content } = await evaluate(md, { Fragment, jsx, jsxs, remarkPlugins })
  return renderToStaticMarkup(jsx(Content, {}))
}
const count = (text, part) => text.split(part).length - 1

const TASKS = '- [ ] a\n- [-] b\n- [!] c\n- [x] **d**\n'

for (const [name, plugins] of [['before', [remarkGfm, remarkHue]], ['after', [remarkHue, remarkGfm]]]) {
  test(`GFM ${name} Hue: one task list has one style`, () => {
    const out = html(TASKS, plugins)
    assert.equal(count(out, 'hue-task-box '), 4)
    assert.doesNotMatch(out, /<input|task-list-item/)
    assert.equal(out.replace(/\s+/g, ' '), html(TASKS, [remarkHue]).replace(/\s+/g, ' '))
  })
}

test('GFM: tasks in a box, and tables stay tables', () => {
  assert.doesNotMatch(html('+-- ok\n| - [x] a\n+--\n', [remarkGfm, remarkHue]), /<input/)
  assert.match(html('| a | b |\n| - | - |\n| {ok: x} | ~~y~~ |\n', [remarkGfm, remarkHue]), /<td><span class="hue hue-green">x<\/span><\/td>\s*<td><del>y<\/del>/)
})

test('MDX: a line may start with a span', async () => {
  assert.equal(await mdx('{ok: passed}'), '<p><span class="hue hue-green">passed</span></p>')
  assert.equal(await mdx('{+: new} and {-: old}'), '<p><ins class="hue hue-diff-add">new</ins> and <del class="hue hue-diff-del">old</del></p>')
  assert.equal(await mdx('- {warn: **a** b}'), '<ul>\n<li><span class="hue hue-orange"><strong>a</strong> b</span></li>\n</ul>')
})

test('MDX: a span on a later line does not end the paragraph', async () => {
  const out = await mdx('Build\n{ok: passed}\nand\n{red: two\nlines}')
  assert.equal(count(out, '<p>'), 1)
  assert.equal(count(out, '<span'), 2)
})

test('MDX: spans in boxes, hue fences and JSX', async () => {
  assert.match(await mdx('+-- ok Done\n| {ok: x}\n+--'), /hue-box-green.*hue-green">x</s)
  assert.match(await mdx('```hue\n{ok: x}\n```'), /<p><span class="hue hue-green">x</)
  assert.match(await mdx('<div>\n\n{ok: x}\n\n</div>'), /<div><p><span class="hue hue-green">x</)
})

test('MDX: expressions keep their meaning', async () => {
  const md = 'export const n = 2\n\n{n + 1}\n\n{/* {ok: comment} */}\n\n{[1, 2].map((i) => <b key={i}>{i}</b>)}\n\ntext {n} {`{ok: text}`}'
  assert.equal(await mdx(md), await mdx(md, [remarkGfm]))
  assert.match(await mdx(md), /^3\s+<b>1<\/b><b>2<\/b>\s+<p>text 2 \{ok: text\}<\/p>$/)
})

test('MDX: braces that are not Hue still give the MDX error', async () => {
  await assert.rejects(mdx('{a: 1} text'), /acorn/)
  await assert.rejects(mdx('{red: never closed'), /closing brace/)
})
