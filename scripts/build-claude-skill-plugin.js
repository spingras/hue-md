// Builds the skills-only Claude plugin in packages/claude-skill-hue/ for Anthropic's
// plugin directory. The directory accepts only text plugins from organizations that are
// not Verified: no hooks, mods or scripts. So this plugin holds the `write` skill only.
//
// The skill is the full plugin's skill (packages/claude-code-hue/skills/write/SKILL.md)
// with another "Tools" section: it runs the published CLI with npx, pinned to this version.
// Run after changing that skill or the version: npm run build:claude
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const version = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version
const full = readFileSync(resolve(root, 'packages/claude-code-hue/skills/write/SKILL.md'), 'utf8')

const at = full.indexOf('\n## Tools\n')
if (at < 0) throw new Error('No "## Tools" section in the full write skill')

const tools = `
## Tools

The \`hue-md\` command line tool checks and converts files. It needs Node.js 18 or later. Run it with npx, at the version below:

\`\`\`bash
npx hue-md@${version} view notes.hue.md --width 80 --color never
npx hue-md@${version} slides notes.hue.md --width 80
npx hue-md@${version} downgrade notes.hue.md -o notes.md
npx hue-md@${version} html notes.hue.md --standalone -o notes.html
\`\`\`

- \`view\` with \`--color never\` shows the rendered layout as plain text. Use it to check that your boxes and split boxes parsed: a box that parsed shows a drawn frame, one that didn't shows raw \`+--\` and \`|\` lines. Use \`-\` as the file name to read from stdin.
- \`slides\` splits the document on top-level \`---\` lines and renders framed terminal slides (add \`--slide <n>\` for one slide).
- \`downgrade\` writes GitHub Markdown: boxes and split boxes become \`> [!NOTE]\`-style alerts, red and orange spans (\`!\`, \`danger\`, \`warn\`) become bold, \`{+:}\`/\`{-:}\` become bold/strikethrough, \`[[Key]]\` becomes \`<kbd>Key</kbd>\`, and multi-state tasks become GFM checkboxes with labels.
- If the user has no Node.js, skip the tools: the syntax rules above are enough to write valid Hue.
`

const out = resolve(root, 'packages/claude-skill-hue/skills/write/SKILL.md')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, full.slice(0, at) + tools)
console.log('✓ Wrote packages/claude-skill-hue/skills/write/SKILL.md')
