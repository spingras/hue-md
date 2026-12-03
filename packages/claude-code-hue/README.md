# Hue MD for Claude Code

This plugin teaches Claude to write Hue Markdown (`.hue.md`): CommonMark plus status spans, diff spans, key caps, progress bars, multi-state tasks and drawn callout boxes. The raw text reads clearly in the terminal where you watch Claude work, and it renders with color in a preview or on a web page.

```markdown
Tests: {ok: 318 passing} · Coverage: {warn: 71%} · Deploy: {!: blocked}

- [x] Parser
- [-] Terminal slides
- [!] Windows build

+-- warn Before you merge
| Run the migration on staging first.
+--
```

## What the plugin adds

- **A skill** that teaches Claude the full syntax and when to use it: status reports, plans, release notes, checklists and handover notes.
- **`/hue-md:preview <file>`** opens a pane next to the chat that shows the rendered file and follows every change.
- **`/hue-md:github <file>`** writes a GitHub copy next to the file. Boxes become native GitHub alerts, so the file also reads well on github.com.
- **An optional setting** (`auto_downgrade`) that writes the GitHub copy after each edit. It never overwrites a `.md` file that hue-md did not write.

The plugin includes the `hue-md` command line tool. It needs Node.js 18 or later and sends no data anywhere: all rendering happens on your computer.

## Install

```text
/plugin marketplace add spingras/hue-md
/plugin install hue-md@spingras
```

## More

- Format, spec and editor plugins: https://github.com/spingras/hue-md
- Playground: https://spingras.github.io/hue-md/
- License: MIT
