# Changelog

All notable changes to the `hue-md` extension are documented in this file.

## [0.2.11] - 2026-12-29

### Added
- `remark-hue`, a new npm package: Hue Markdown in Astro, Docusaurus, Next.js and other sites that use remark

### Fixed
- npm package `hue-md`: the stylesheet is in the package again, so `import 'hue-md/css'` works. It was missing in 0.2.8, 0.2.9 and 0.2.10

The VS Code extension itself did not change.

## [0.2.10] - 2026-12-20

### Fixed
Convert to GitHub Markdown:
- Files with Windows line endings: colored text no longer damages the text around it, and the task states `[-]`, `[!]` and `[?]` are converted. Each line keeps its line ending
- A box, side-by-side boxes or a `hue` fence on the first line of a list item stays in that list item
- Task states in lists with `1)` are converted

### Also in this release (all platforms)
- The command line tool, the GitHub Action and the Claude Code plugin 0.3.4 have the same fixes
- Command line tool and Action, `latex` mode: a percent sign in colored text shows on GitHub
- If you use the Action with `check-only`, a file that these fixes change is reported as out of sync. Generate its `.md` file again

## [0.2.9] - 2026-12-10

### Changed
- No changes in the VS Code extension. The version matches the other platforms

### Also in this release (all platforms)
- Joplin: the plugin page shows a screenshot of the note viewer
- Obsidian: the release files carry GitHub artifact attestations, so you can check that they were built from the source
- Claude: the Hue MD Writer plugin text follows the Claude directory rules; the skill works the same. Claude Code plugin 0.3.3 has the same skill text
- The website updates on every release

## [0.2.8] - 2026-12-04

### Changed
- Uses markdown-it 14.3.3, outside the version range of a known markdown-it advisory. Rendering is unchanged

### Also in this release (all platforms)
- A privacy policy, PRIVACY.md: Hue MD collects no data and makes no network calls
- The npm packages `hue-md` and `joplin-plugin-hue-md` are published from GitHub Actions with npm trusted publishing
- Obsidian: the build gives the same main.js from any folder
- Spec: the Compatibility list includes `- [ ]` and `- [x]`
- Claude Code plugin 0.3.2: the preview pane passes the stricter type checks of newer Claude Code versions; it renders the same

## [0.2.7] - 2026-12-02

### Changed
- The preview updates 150 ms after you stop typing, without a reload: it keeps its scroll position and does not flash
- The preview follows the editor when you scroll
- Editor colors wait 100 ms after the last change

### Fixed
- A colored span that continues on the next line is colored on both lines, also inside a box
- Wrap Selection in Box puts the box on a new line when the selection starts after other text

### Also in this release (all platforms)
- A line in a box that ends in two spaces gives a line break, as in plain Markdown
- A box inside a `|` box keeps its own border lines
- Screen readers announce task states, box kinds and progress values; key combinations use one `<kbd>` per key; boxes and progress bars stay visible in Windows contrast themes
- HTML with inline styles keeps the line breaks inside boxes
- Notepad++: colors only Markdown files and only the visible lines, renders the preview without freezing the editor, colors `#000000`, skips Hue inside code, and asks Notepad++ for free indicator slots
- Emacs: the GitHub conversion skips code spans and fences, `{red:x}` without a space works, and the preview follows your edits
- Pre-commit hook: converts the staged text, handles file names with spaces, and stops the commit when a conversion fails
- GitHub Action: reports a failed commit or push as a failure

## [0.2.6] - 2026-11-22

### Also in this release (other platforms)
- Obsidian: the plugin builds its output without `innerHTML` or `outerHTML`, as Obsidian's plugin review asks; notes render exactly as before
- Obsidian: the plugin is also published to its own repository, `spingras/hue-md-obsidian`, on every release, for the Obsidian community plugin list
- GitHub browser extension and userscript: the same change, no visible difference

## [0.2.5] - 2026-11-22

### Also in this release (other platforms)
- Emacs: `hue-markdown-mode.el` loads again in current Emacs (29 and 30); it failed to load because of how the major mode picked its parent mode

## [0.2.4] - 2026-11-22

### Fixed
- The Markdown preview scrolls to the right line when the cursor is inside a box (lines inside boxes kept their position relative to the box instead of the file)

## [0.2.3] - 2026-11-19

### Fixed
- The `split` snippet now lines up its two columns, so it renders as side-by-side boxes

### Also in this release (other platforms)
- Obsidian, the GitHub browser extension and userscript, Neovim, and the Sublime, UltiSnips, LuaSnip and Obsidian snippets now support all v0.2 syntax

## [0.2.2] - 2026-11-17

### Fixed
- Command Palette now shows all four `Hue:` commands (`Open Side-by-Side Preview`, `Insert Box...`, `Wrap Selection in Box...`, and `Convert to GitHub Alert Markdown (.md)`)
- Editor decorations now highlight `{!: ...}` danger spans, `#hex` colors, inline diff spans (`{+:}` / `{-:}`), multi-state tasks, key caps, progress bars, and side-by-side split box borders
- Built-in VS Code Markdown preview stylesheet (`media/hue.css`) synced with all v0.2 rules and dark-mode selectors
- Box `Enter` line continuation after box headers and auto-closing (`+--`) on empty `| ` lines
- Updated Marketplace screenshot to showcase all v0.2 syntax features

## [0.2.1] - 2026-11-16

### Changed
- Updated Marketplace README and CHANGELOG for v0.2 features

## [0.2.0] - 2026-11-16

### Added
- Side-by-side split box columns (`+-- ok Left   +-- warn Right`) with 16 px horizontal gap
- Multi-state task lists: `- [ ]` (todo), `- [-]` (in progress), `- [!]` (blocked), `- [?]` (question), `- [x]` / `- [X]` (done)
- Native keyboard shortcut key caps (`[[Ctrl+Shift+V]]`, `[[Cmd+K]]`, `[[Esc]]`, `[[?]]`)
- Text progress bars (`[========..] 80%`, `[==========] 100%`)
- Inline diff spans (`{+: added text}` and `{-: removed text}`)
- New TextMate grammar rules and snippets (`split`, `diff`, `kbd`, `progress`, `task`)
- Updated `Hue: Convert to GitHub Alert Markdown (.md)` to downgrade all v0.2 constructs

## [0.1.1] - 2026-11-15

### Added
- Line continuation inside boxes (`Enter` inserts `| `, empty `| ` closes with `+--`)
- Quick commands `Hue: Insert Box...` and `Hue: Wrap Selection in Box...`

## [0.1.0] - 2026-11-15

### Added
- Native VS Code Markdown preview integration (`extendMarkdownIt`)
- Complete dark and light theme styles (`media/hue.css`)
- Rich TextMate syntax grammar for `.hue.md` files
- TextMate injection grammar for standard `.md` files
- Editor decorations for live color feedback in raw code view
- Command `Hue: Open Side-by-Side Preview`
- Command `Hue: Convert to GitHub Alert Markdown (.md)`
- Packaging into `.vsix` bundle
