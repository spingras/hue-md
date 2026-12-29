# remark-hue

A [remark](https://github.com/remarkjs/remark) plugin for [Hue Markdown](https://github.com/spingras/hue-md): colored status words, boxes, tasks, key caps and progress bars that still read well as plain text.
Use it in Astro, Docusaurus, Next.js, or any site that uses unified.

```md
Build: {ok: passed} · Coverage: {warn: 71%} · Deploy: {!: blocked}

- [x] Tests
- [-] Review

+-- warn Heads up
| The API accepts {warn: 100 requests per minute}.
+--
```

[Try the syntax in the playground](https://spingras.github.io/hue-md/) or read the [spec](https://github.com/spingras/hue-md/blob/main/spec/spec.md).

## Install

```sh
npm install remark-hue
```

The plugin adds HTML classes. The colors come from the stylesheet `remark-hue/hue.css`, which has a light and a dark theme.
The theme follows `data-theme="light"` or `data-theme="dark"` on the `<html>` element, as Docusaurus sets it. Without that attribute, it follows the system setting of the visitor. If your site has a light theme only, write `<html data-theme="light">`.

## Docusaurus

Tested with Docusaurus 3.10. In `docusaurus.config.mjs`:

```js
import remarkHue from 'remark-hue'

export default {
  presets: [['classic', {
    docs: { remarkPlugins: [remarkHue] },
    blog: { remarkPlugins: [remarkHue] },
    theme: { customCss: './src/css/custom.css' }
  }]]
}
```

At the top of `src/css/custom.css`:

```css
@import "remark-hue/hue.css";
```

## Astro

Tested with Astro 7.5. Astro 7 has its own Markdown processor, which does not run remark plugins. Install the remark processor:

```sh
npm install @astrojs/markdown-remark
```

In `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import remarkHue from 'remark-hue'

export default defineConfig({
  markdown: { processor: unified({ remarkPlugins: [remarkHue] }) }
})
```

MDX pages use the same setting. Import the stylesheet in your layout:

```js
import 'remark-hue/hue.css'
```

## Next.js

Tested with Next.js 16.5 and `@next/mdx`. Install the MDX packages:

```sh
npm install @next/mdx @mdx-js/loader @mdx-js/react remark-gfm
```

In `next.config.mjs`:

```js
import createMDX from '@next/mdx'

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: { remarkPlugins: ['remark-gfm', 'remark-hue'] }
})

export default withMDX({ pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdx'] })
```

The App Router needs the file `mdx-components.js`, next to the `app` folder:

```js
export function useMDXComponents (components) {
  return { ...components }
}
```

Import the stylesheet in `app/layout.js`:

```js
import 'remark-hue/hue.css'
```

## unified

```js
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkHue from 'remark-hue'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'

const file = await unified()
  .use(remarkParse)
  .use(remarkHue)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process('Build: {ok: passed}')
```

## With MDX

MDX uses `{` for JavaScript. A Hue span is never valid JavaScript, so the two do not conflict: `{ok: passed}` is a span and `{props.name}` stays an expression.
Two rules of MDX stay in force:

- Braces that are neither Hue nor JavaScript stop the build, such as `{a: 1}` in a sentence. Write `\{a: 1}`.
- A span without its closing `}` stops the build.

Load `remark-hue` after `remark-mdx` if you build the pipeline yourself. The frameworks above do this already.

## With GFM

`remark-hue` works with `remark-gfm`, in any order. Task lists get the Hue symbols for all states, also for `[ ]` and `[x]`.

## License

MIT
