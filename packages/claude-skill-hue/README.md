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

## What it does

The plugin has one skill. It teaches Claude the full syntax, and when to use it: status reports, plans, release notes, checklists and handover notes. Claude uses meaning words such as `ok`, `warn` and `!` instead of raw colors, and keeps boxes for what the reader must not miss.

When Node.js is installed, Claude can check a file with the `hue-md` command line tool, and convert it to GitHub Markdown, where boxes become native GitHub alerts. The plugin itself contains only text and runs nothing.

## See the result

Hue MD has a terminal viewer and editor plugins for VS Code, Cursor, Obsidian, Joplin, Notepad++, Neovim and Emacs. The full Claude Code plugin adds a live preview pane next to the chat. The project homepage lists them all.

## License

MIT
