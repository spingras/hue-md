// Reads spec.md and returns its examples, in the CommonMark spec format:
// 32 backticks + " example", Markdown, a line with ".", HTML, 32 backticks. "→" stands for a tab.
//
// Run as a script, it writes spec/spec.json, as CommonMark does with its spec:
//   node spec/parse-spec.js
// spec.json holds the examples of spec/spec.md and then those of spec/acc/ACC.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const FENCE = '`'.repeat(32)

export function parseSpecExamples (text) {
  const lines = text.split(/\r?\n/)
  const examples = []
  let section = ''
  for (let i = 0; i < lines.length; i++) {
    const h = /^#{1,6} (.*)$/.exec(lines[i])
    if (h) { section = h[1]; continue }
    if (lines[i] !== FENCE + ' example') continue
    const start = i + 1
    const md = []; const html = []
    let part = md
    for (i++; i < lines.length && lines[i] !== FENCE; i++) {
      if (lines[i] === '.' && part === md) { part = html; continue }
      part.push(lines[i])
    }
    const join = (a) => (a.length ? a.join('\n') + '\n' : '').replace(/→/g, '\t')
    examples.push({ number: examples.length + 1, section, line: start, markdown: join(md), html: join(html) })
  }
  return examples
}

// The spec files, relative to the repository root, in the order spec.json lists them.
export const SPEC_FILES = ['spec/spec.md', 'spec/acc/ACC.md']

const repoRoot = new URL('../', import.meta.url)

// Every example of every spec file. `example` counts across all files from 1;
// `number` counts within the file, as the spec tests name them.
export function allSpecExamples () {
  const all = []
  for (const file of SPEC_FILES) {
    const text = readFileSync(new URL(file, repoRoot), 'utf8')
    for (const ex of parseSpecExamples(text)) {
      all.push({ example: all.length + 1, file, number: ex.number, section: ex.section, line: ex.line, markdown: ex.markdown, html: ex.html })
    }
  }
  return all
}

// The text of spec.json: two-space JSON and a final newline.
export function specJson () {
  return JSON.stringify(allSpecExamples(), null, 2) + '\n'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = fileURLToPath(new URL('spec/spec.json', repoRoot))
  writeFileSync(out, specJson())
  console.log(`Wrote ${out}`)
}
