# Hue MD for Visual Studio Code

Hue MD adds color spans, diff spans, key caps, progress bars, multi-state tasks and boxes to Markdown (`.hue.md` and `.md`). The source stays plain text. This extension adds a live preview, editor highlighting, snippets and export to GitHub Markdown.

![Typing Hue MD with the live preview next to it, then viewing the same file in the terminal](https://raw.githubusercontent.com/spingras/hue-md/main/assets/demo.gif)

[Playground](https://spingras.github.io/hue-md/) · [Syntax and other editors](https://github.com/spingras/hue-md)

## Syntax

```markdown
Build: {ok: passing} · Coverage: {warn: 71%} · Deploy: {!: blocked}
Changelog: {+: added split boxes}, {-: removed legacy fallback}
Press [[Ctrl+Shift+V]] to open the preview · Progress: [========..] 80%

- [x] done   - [-] in progress   - [!] blocked   - [?] question   - [ ] todo

+-- ok Do This                      +-- warn Avoid This
| Keep raw source readable.         | Pollute notes with raw HTML.
+--                                 +--
```

Box types: `info`, `ok`, `note`, `warn` and `!`.

## Features

| Feature | How |
| :--- | :--- |
| Live preview | `Ctrl+Shift+V` or `Hue: Open Side-by-Side Preview`. The built-in Markdown preview also shows Hue. |
| Editor highlighting | Spans, hex colors, tasks, key caps, progress bars, diffs and box borders get color in the editor. |
| Snippets | Type `info`, `ok`, `note`, `warn`, `danger`, `split`, `diff`, `kbd`, `progress` or `task` and press `Tab`. |
| Boxes | `Hue: Insert Box...` and `Hue: Wrap Selection in Box...`. Inside a box, `Enter` starts the next line with `\|`. On an empty `\|` line, `Enter` closes the box. |
| GitHub export | `Hue: Convert to GitHub Alert Markdown (.md)` writes a `.md` file in which boxes become GitHub alerts. |

## Support

Hue MD is free and MIT-licensed. You can support it on [Ko-fi](https://ko-fi.com/hue_md) or [Patreon](https://patreon.com/hue_md).
