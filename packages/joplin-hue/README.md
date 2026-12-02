# Hue MD for Joplin

Renders [Hue Markdown](https://spingras.github.io/hue-md/) in the Joplin note viewer: color spans, diff spans, key caps, progress bars, multi-state tasks, boxes (also side by side) and ` ```hue ` fences.

- The plugin uses the real Hue parser, so a note looks the same as in VS Code, Obsidian or the CLI.
- Colors follow the Joplin theme, not the OS setting.
- `- [ ]` and `- [x]` stay Joplin's own clickable checkboxes. Hue only draws `[-]`, `[!]` and `[?]`.
- **Tools → Hue MD** creates a demo note and inserts boxes, tasks, progress bars, key caps and colored text at the cursor.

## Install

1. Get [`io.github.spingras.hue-md.jpl`](https://github.com/spingras/hue-md/releases/latest/download/io.github.spingras.hue-md.jpl).
2. In Joplin, open **Tools → Options → Plugins** (macOS: **Joplin → Settings → Plugins**).
3. Click the gear icon, select **Install from file** and pick the `.jpl`. Restart Joplin.

## Limits

- **Rich Text editor:** it saves notes back as Markdown and does not know Hue syntax. Edit Hue notes in the Markdown editor.
- **Mobile:** not tried yet. Only Joplin desktop is tested.
- **Editor highlighting:** the plugin styles the viewer, not the Markdown editor.

## Development

Needs Node 18 or newer. From `packages/joplin-hue`:

```bash
npm install
```

```bash
npm run dist
```

```bash
npm test
```

`npm run dist` writes `publish/io.github.spingras.hue-md.jpl`. `npm test` renders `demo/demo.hue.md` through `@joplin/renderer` with the built plugin, so run `npm run dist` first. For publishing to the Joplin plugin repository, see [PUBLISHING.md](PUBLISHING.md).

## License

MIT, see [LICENSE](https://github.com/spingras/hue-md/blob/main/LICENSE).
