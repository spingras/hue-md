# Hue MD (`.hue.md`)

[![npm](https://img.shields.io/npm/v/hue-md?color=cb3837&label=npm)](https://www.npmjs.com/package/hue-md) [![VS Code Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-007acc)](https://marketplace.visualstudio.com/items?itemName=spingras.hue-md) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Hue MD adds color spans, diff spans, key caps, progress bars, multi-state tasks and boxes to Markdown. The source stays plain text, so status reads at a glance in any editor, in a terminal diff and in the output of AI agents ([how to use it with agents](#ai-agents)).

<p align="center">
  <a href="https://spingras.github.io/hue-md/">
    <img alt="Typing Hue MD in an editor with the live preview next to it, then viewing the same file in the terminal with hue-md view" src="assets/demo.gif" width="100%">
  </a>
</p>

```markdown
{ok: passing} · {+: added} · {-: removed} · [[Ctrl+Shift+P]] · [========..] 80%

- [x] Ship core parser
- [-] Run terminal slide deck
- [!] Resolve blocker

+-- ok Do This                      +-- warn Avoid This
| Keep raw source readable.         | Pollute notes with raw HTML.
+--                                 +--
```

Try it in the [playground](https://spingras.github.io/hue-md/). For a longer example, see [README.hue.md](README.hue.md).

## Install

| Platform | Get it |
| :--- | :--- |
| VS Code, Cursor, Windsurf | [Marketplace](https://marketplace.visualstudio.com/items?itemName=spingras.hue-md), [Open VSX](https://open-vsx.org/extension/spingras/hue-md) or [`hue-md.vsix`](https://github.com/spingras/hue-md/releases/latest/download/hue-md.vsix) |
| CLI and library | `npm install -g hue-md` |
| Claude Code | `/plugin install hue-md --marketplace spingras/hue-md` |
| Notepad++ (Windows x64) | [`hue-md-npp-x64.zip`](https://github.com/spingras/hue-md/releases/latest/download/hue-md-npp-x64.zip), [steps](packages/notepadpp-hue/README.md) |
| Obsidian | [`hue-md-obsidian.zip`](https://github.com/spingras/hue-md/releases/latest/download/hue-md-obsidian.zip), [steps](packages/obsidian-hue/README.md) |
| Joplin | [`io.github.spingras.hue-md.jpl`](https://github.com/spingras/hue-md/releases/latest/download/io.github.spingras.hue-md.jpl), [steps](packages/joplin-hue/README.md) |
| Neovim | [`hue-md-nvim.zip`](https://github.com/spingras/hue-md/releases/latest/download/hue-md-nvim.zip), [steps](packages/nvim-hue/README.md) |
| GitHub.com | [userscript](https://github.com/spingras/hue-md/releases/latest/download/hue-md.user.js) or [Chromium extension](https://github.com/spingras/hue-md/releases/latest/download/hue-md-browser.zip), [steps](packages/github-hue/README.md) |
| Web pages | [`hue-md.css`](https://github.com/spingras/hue-md/releases/latest/download/hue-md.css) |
| Snippets and Emacs | [`hue-md-snippets.zip`](https://github.com/spingras/hue-md/releases/latest/download/hue-md-snippets.zip), [snippet steps](snippets/README.md), [Emacs steps](packages/emacs-hue/README.md) (partial support) |

## Syntax

| Construct | Write |
| :--- | :--- |
| Status span | `{ok: passing}`, `{info: beta}`, `{note: v0.2}`, `{warn: 71%}`, `{!: blocked}` |
| Color span | `{red: text}`, `{orange: …}`, `{yellow: …}`, `{green: …}`, `{blue: …}`, `{purple: …}`, `{gray: …}`, `{bg-yellow: text}`, `{#c0ffee bg-#333333: text}` |
| Diff span | `{+: added}`, `{-: removed}` |
| Key cap | `[[Ctrl+Shift+P]]` |
| Progress bar | `[========..] 80%` (4 to 40 bar characters, then `0%` to `100%`) |
| Task | `- [ ]` todo, `- [-]` in progress, `- [!]` blocked, `- [?]` question, `- [x]` done |

`[[Project Roadmap]]` (with a space) and `arr[[0]]` stay as they are, so wiki links and code are safe.

### Boxes

A box starts with `+--` and a type: `info`, `ok`, `note`, `warn` or `!`. Each `|` line shows on its own line. `+--` closes the box.

```markdown
+-- warn Heads Up
| Public API endpoints are rate-limited to {warn: 100 requests/min}.
| Boxes support **Markdown**, `code` and lists.
+--
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/boxes-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/boxes-light.svg">
    <img alt="All five Hue MD box types: info, ok, note, warn, and !" src="assets/boxes-light.svg" width="100%">
  </picture>
</p>

Put two or more boxes on the same lines, with at least two spaces between them, to show them side by side. Closed borders also work: ASCII `+-- --+`, Unicode `┌─ ─┐` or rounded `╭─ ─╮`.

## Command line

```sh
hue-md view notes.hue.md                      # colors and boxes in the terminal
hue-md slides notes.hue.md -i                 # terminal slide deck, split on ---
hue-md downgrade notes.hue.md -o notes.md     # GitHub Markdown, boxes become alerts
hue-md html notes.hue.md --standalone -o notes.html
```

`downgrade` turns boxes into GitHub alerts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), so a `.hue.md` file also reads well on GitHub. See [all options](packages/md-hue/README.md).

## Claude Code

The plugin teaches Claude the Hue syntax, so it writes valid `.hue.md` files. It adds two commands:

- `/hue-md:preview <file>` shows the rendered file in a pane next to the chat and follows changes.
- `/hue-md:github <file>` writes the GitHub Markdown copy next to the file.

## AI agents

Agent output is read twice: as raw text in a terminal or diff, and as a rendered page. Hue reads well in both, so it suits what agents write and people read: status reports, plans, release notes and handover notes.

To teach any agent the syntax, add [`agents/hue.md`](agents/hue.md) to its instruction file: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules` or `.github/copilot-instructions.md`.

```sh
curl -s https://spingras.github.io/hue-md/agents.md >> AGENTS.md
```

To see agent output with colors and boxes in a terminal, pipe it into `hue-md view -`:

```sh
claude -p "Write a status report of this repo in Hue Markdown" | npx hue-md view -
```

The website also has an [`llms.txt`](https://spingras.github.io/hue-md/llms.txt) for agents that read documentation.

## For developers

```sh
npm install hue-md markdown-it
```

```js
import MarkdownIt from 'markdown-it'
import hue, { css } from 'hue-md'
import { downgrade } from 'hue-md/downgrade'
import { renderAnsi } from 'hue-md/ansi'

const html = new MarkdownIt().use(hue).render('Build: {ok: passing}')
const stylesheet = css()               // light and dark theme
const gfm = downgrade(source)          // GitHub Markdown
const ansi = renderAnsi(source, { width: 80 })
```

- The [specification](spec/spec.md) defines the v0.2 grammar with 90 executable examples.
- The editor and browser ports highlight Hue with their own code. Each one runs the 120 spec and acceptance examples against the parser's tokens ([`spec/tokens.json`](spec/tokens.json)). Examples that match: GitHub content script 111/120, Neovim 97/120, Notepad++ 93/120, VS Code TextMate grammar 73/120, Emacs 72/120. Each port lists its differences in `spec-fixture.known.json` next to its tests.
- The parser passes all 652 CommonMark 0.31.2 tests. It changes nothing in 200 npm READMEs and 50 AI answers.
- All palette colors meet WCAG AA contrast (4.5:1) in light and dark mode.
- [`remark-hue`](packages/remark-hue/) renders the same syntax in Astro, Docusaurus, Next.js and other sites that use remark: `npm install remark-hue`.
- Run the tests with `npm test`.

## License and support

MIT License. No telemetry or data collection: see the [privacy policy](PRIVACY.md).

Hue MD is free, and I build it in my own time. If it is useful to you, you can support it on [Ko-fi](https://ko-fi.com/hue_md) or [Patreon](https://patreon.com/hue_md).
