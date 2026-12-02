# Hue MD (`.hue.md`) {ok: v0.2}

Hue MD adds {ok: color spans}, {+: inline additions}, {-: inline removals}, [[Ctrl+Shift+P]] key caps, [========..] 80% progress bars, multi-state tasks and boxes to Markdown.

+-- info This file is written in Hue MD
| Read it in a terminal with `npx hue-md view README.hue.md`,
| or show it as slides with `npx hue-md slides README.hue.md -i`.
| For install steps, see `README.md`.
+--

---

## Boxes

+-- ok Do This                      +-- warn Avoid This
| Keep raw source readable.         | Pollute notes with raw `<span>` HTML.
| Use status colors (`ok`, `!`).    | Hide docs behind a build step.
+--                                 +--

+-- ! Never Commit Secrets
| Keep `.env` files out of git.
| - Add `.env` to `.gitignore`
| - Rotate a leaked key {!: immediately}
+--

---

## Tasks

- [x] Pass all 652 CommonMark 0.31.2 tests
- [-] Present slides in the terminal
- [!] Fix {!: production blockers} before the release
- [?] Ask which theme to use by default
- [ ] Publish the next release

---

## Spans, key caps and progress bars

- Build: {ok: passing} · Coverage: {info: 94%} · Latency: {warn: 180ms} · Prod: {!: blocked}
- Changelog: {+: added split boxes}, {-: removed legacy fallback}
- Press [[Ctrl+Shift+V]] in VS Code to open the preview.

| Component | Status | Done |
| :--- | :--- | :--- |
| Parser | {ok: ready} | [==========] 100% |
| Slides | {info: active} | [========..] 80% |
| Docs | {warn: draft} | [====......] 40% |
