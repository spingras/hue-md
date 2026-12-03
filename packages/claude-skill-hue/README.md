# Hue MD Writer

This plugin teaches Claude to write Hue Markdown (`.hue.md`): CommonMark plus status spans, diff spans, key caps, progress bars, multi-state tasks and drawn callout boxes. The raw text reads clearly in the terminal where you watch Claude work, and it renders with color in an editor preview or on a web page.

```markdown
Tests: {ok: 318 passing} · Coverage: {warn: 71%} · Deploy: {!: blocked}

- [x] Parser
- [-] Terminal slides
- [!] Windows build

+-- warn Before you merge
| Run the migration on staging first.
+--
```

## Install

```text
/plugin install hue-md-writer --marketplace spingras/hue-md
```

## What it does

The plugin has one skill. It teaches Claude the full syntax, and when to use it: status reports, plans, release notes, checklists and handover notes. Claude uses meaning words such as `ok`, `warn` and `!` instead of raw colors, and keeps boxes for what the reader must not miss.

When Node.js is installed, Claude can check a file with the `hue-md` command line tool from npm, and convert it to GitHub Markdown, where boxes become native GitHub alerts. The plugin itself contains only text and runs nothing.

## See the result

- In a terminal: `npx hue-md view notes.hue.md`
- In VS Code, Cursor, Obsidian, Joplin, Notepad++, Neovim and Emacs: install the Hue MD editor plugin, listed at https://github.com/spingras/hue-md
- In the browser: https://spingras.github.io/hue-md/

The full Claude Code plugin, with a live preview pane next to the chat, is in the same repository.

## License

MIT
