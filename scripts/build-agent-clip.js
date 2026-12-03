// Builds the agent clip (assets/agent-clip.mp4 and assets/agent-clip.gif): an AI agent's
// answer piped into `hue-md view -` in a terminal, then an end card.
//
// The answer must be a real Claude answer to PROMPT, with true facts about the repo.
// It is a .txt file, so the Hue Markdown Sync check does not ask for a GitHub copy.
// The current assets/agent-clip-answer.txt was written by Claude Code (3 Dec 2026) for that prompt.
// To renew it: claude -p "<PROMPT below>" > assets/agent-clip-answer.txt
// The real CLI renders the saved answer, read from stdin as in the command the clip shows.
//
// Needs headless Edge or Chrome and ffmpeg on PATH. Run: node scripts/build-agent-clip.js
import { writeFileSync, readFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { execFile, execFileSync } from 'node:child_process'
import { join, resolve, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { COLORS, PAGE } from '../src/palette.js'

export const PROMPT = 'Write a short status report of this repo in Hue Markdown, at most 16 lines'

const run = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const repo = resolve(__dirname, '..')
const outDir = join(repo, 'assets')
const answerFile = process.argv[2] || join(outDir, 'agent-clip-answer.txt')
const outName = process.argv[3] || 'agent-clip'
if (!existsSync(answerFile)) {
  console.error(`No answer file at ${answerFile}. Save a real answer first:\n  claude -p "${PROMPT}" > assets/agent-clip-answer.txt`)
  process.exit(1)
}

const W = 1280
const H = 720
const FPS = 12
const MAX_LINES = 23
const dark = (n) => COLORS[n].dark
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #010409;
  color: ${PAGE.dark.text}; font-family: "Segoe UI", -apple-system, Helvetica, Arial, sans-serif; }
.win { position: absolute; inset: 28px; border-radius: 12px; overflow: hidden; background: ${PAGE.dark.bg};
  border: 1px solid #30363d; box-shadow: 0 20px 60px rgba(0,0,0,.6); display: flex; flex-direction: column; }
.bar { height: 40px; background: #161b22; border-bottom: 1px solid #30363d; display: flex; align-items: center;
  padding: 0 16px; gap: 8px; font-size: 15px; color: #8b949e; }
.dot { width: 12px; height: 12px; border-radius: 50%; }
.bar .title { margin-left: 14px; }
.term { flex: 1; padding: 22px 28px; font-family: Consolas, "Cascadia Mono", monospace; font-size: 17px;
  line-height: 1.42; white-space: pre; }
.prompt { color: ${dark('green').fg}; }
.cursor { display: inline-block; width: 2px; height: 1.15em; background: #58a6ff; vertical-align: text-bottom; }
`

const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`
const bar = (title) => `<div class="bar"><span class="dot" style="background:#ff5f57"></span>
<span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span>
<span class="title">${esc(title)}</span></div>`

// Minimal ANSI SGR to HTML (bold, dim, italic, underline, strike, 24-bit colors).
function ansiToHtml (s) {
  let st = {}
  let out = ''
  const open = () => {
    const css = []
    if (st.fg) css.push(`color:${st.fg}`)
    if (st.bg) css.push(`background:${st.bg}`)
    if (st.b) css.push('font-weight:700')
    if (st.d) css.push('opacity:.6')
    if (st.i) css.push('font-style:italic')
    const deco = [st.u && 'underline', st.s && 'line-through'].filter(Boolean)
    if (deco.length) css.push(`text-decoration:${deco.join(' ')}`)
    return css.length ? `<span style="${css.join(';')}">` : '<span>'
  }
  for (const part of s.split(/(\x1b\[[0-9;]*m)/)) {
    const m = part.match(/^\x1b\[([0-9;]*)m$/)
    if (!m) { if (part) out += open() + esc(part) + '</span>'; continue }
    const codes = (m[1] || '0').split(';').map(Number)
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i]
      if (c === 0) st = {}
      else if (c === 1) st.b = true
      else if (c === 2) st.d = true
      else if (c === 3) st.i = true
      else if (c === 4) st.u = true
      else if (c === 9) st.s = true
      else if (c === 22) { st.b = false; st.d = false }
      else if (c === 23) st.i = false
      else if (c === 24) st.u = false
      else if (c === 29) st.s = false
      else if (c === 39) st.fg = null
      else if (c === 49) st.bg = null
      else if ((c === 38 || c === 48) && codes[i + 1] === 2) {
        const rgb = `rgb(${codes[i + 2]},${codes[i + 3]},${codes[i + 4]})`
        if (c === 38) st.fg = rgb; else st.bg = rgb
        i += 4
      }
    }
  }
  return out
}

// The real CLI renders the saved answer, read from stdin as in the command the clip shows.
const answer = readFileSync(answerFile, 'utf8')
const viewAnsi = execFileSync(process.execPath, [join(repo, 'bin', 'hue-md.js'), 'view', '-',
  '--width', '96', '--theme', 'dark', '--color', 'always'], { input: answer, encoding: 'utf8' }).replace(/\n+$/, '')
const lines = viewAnsi.split('\n').length
if (lines > MAX_LINES) {
  console.error(`The rendered answer has ${lines} lines; the clip fits ${MAX_LINES}. Ask for a shorter answer.`)
  process.exit(1)
}

const CMD = `claude -p "${PROMPT}" | npx hue-md view -`
const termFrame = (cmd, output) => page(`<div class="win">${bar('Terminal')}
<div class="term"><span class="prompt">$</span> ${esc(cmd)}${output == null ? '<span class="cursor"></span>' : '\n\n' + output}</div></div>`)

const endFrame = () => page(`<div class="win" style="align-items:center;justify-content:center;text-align:center">
<div style="font-size:64px;font-weight:800;letter-spacing:-.02em">Hue MD</div>
<div style="font-size:34px;font-weight:600;margin:8px 0 12px">Status at a glance, for humans and AI agents.</div>
<div style="font-size:24px;color:#8b949e;line-height:1.45;margin:0 0 34px">Reads clearly as raw text in the terminal,<br>and renders with color on the page.</div>
<div style="font-family:Consolas,monospace;font-size:22px;line-height:1.8">
<span style="color:${dark('green').fg}">Add agents.md to your AGENTS.md or CLAUDE.md</span><br>
<span style="color:${dark('blue').fg}">spingras.github.io/hue-md</span> · MIT</div></div>`)

// ---- frame list: [html, seconds]
const frames = []
for (let i = 0; i <= CMD.length; i += 3) frames.push([termFrame(CMD.slice(0, i), null), 1 / FPS])
frames.push([termFrame(CMD, null), 0.6])
frames.push([termFrame(CMD, ansiToHtml(viewAnsi)), 6])
frames.push([endFrame(), 3.5])

const browser = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
].find(existsSync)
if (!browser) throw new Error('No headless Chromium browser (Chrome or Edge) found')

const work = join(tmpdir(), `hue-agent-clip-${Date.now()}`)
mkdirSync(work, { recursive: true })

async function shoot (html, n) {
  const htmlPath = join(work, `f${n}.html`)
  const png = join(work, `f${String(n).padStart(4, '0')}.png`)
  writeFileSync(htmlPath, html, 'utf8')
  await run(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--user-data-dir=${join(work, `profile${n % 6}`)}`,
    `--window-size=${W},${H}`, `--screenshot=${png}`, pathToFileURL(htmlPath).href])
  return png
}

const pngs = new Array(frames.length)
let next = 0
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < frames.length) {
    const n = next++
    pngs[n] = await shoot(frames[n][0], n)
  }
}))
console.log(`rendered ${frames.length} frames`)

// ffmpeg concat list with per-frame durations (last file repeated, as the concat demuxer requires).
const list = frames.map(([, d], n) => `file '${pngs[n].replace(/\\/g, '/')}'\nduration ${d.toFixed(4)}`).join('\n') +
  `\nfile '${pngs[pngs.length - 1].replace(/\\/g, '/')}'\n`
const listFile = join(work, 'list.txt')
writeFileSync(listFile, list, 'utf8')

const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-vf', `fps=${FPS},format=yuv420p`,
  '-c:v', 'libx264', '-crf', '18', '-movflags', '+faststart', join(outDir, `${outName}.mp4`)])
ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-vf',
  `fps=${FPS},scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
  join(outDir, `${outName}.gif`)])

// One still of the answer frame, for posts that take an image only.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', pngs[frames.length - 2], join(outDir, `${outName}.png`)])

rmSync(work, { recursive: true, force: true })
console.log(`wrote assets/${outName}.mp4, .gif and .png`)
