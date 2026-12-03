## Hue Markdown

For status reports, plans, release notes, checklists and handover notes, write Hue Markdown in a `.hue.md` file. Hue is CommonMark plus a few marks that read clearly as raw text and render with color. Spec: https://github.com/spingras/hue-md/blob/main/spec/spec.md

- Status: `{ok: passing}`, `{warn: 71%}`, `{!: blocked}`, `{info: beta}`, `{note: v2}`, `{muted: later}`. Use these meaning words, not color names.
- Changes: `{+: added text}` and `{-: removed text}`.
- Tasks: `- [ ]` todo, `- [-]` in progress, `- [!]` blocked, `- [?]` question, `- [x]` done.
- Keys and progress: `[[Ctrl+Shift+P]]`, `[========..] 80%`.
- Boxes, for what the reader must not miss. Every inner line starts with `|`. Do not draw a right border.

```text
+-- warn Heads up
| The API allows {warn: 100 requests/min}.
| Box content is normal Markdown.
+--
```

Rules:

- Color a few words, not whole paragraphs. Use at most one or two boxes per screen.
- A style word that Hue does not know stays literal text, so `{key: value}` is safe.
- Do not add Hue to a plain `.md` file unless the user asks: GitHub shows it as literal text.
- For a GitHub copy, run `npx hue-md downgrade notes.hue.md -o notes.md`. Boxes become GitHub alerts.
- To check the layout, run `npx hue-md view notes.hue.md`. A box that did not parse shows its raw `+--` and `|` lines.
