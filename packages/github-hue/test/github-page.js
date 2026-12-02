// GitHub-like rendering of Markdown in a jsdom page, for the tests of the
// built content script. The HTML is modeled on GitHub's, not fetched from it:
// no soft-break <br>, `- [ ]` / `- [x]` as disabled checkboxes in a
// .contains-task-list, other `[c]` markers left as text, and unknown fences as
// <pre lang="…">.
import { JSDOM } from 'jsdom'
import MarkdownIt from 'markdown-it'

export function githubTasks (md) {
  md.core.ruler.after('inline', 'github_tasks', (state) => {
    const tokens = state.tokens
    for (let i = 2; i < tokens.length; i++) {
      if (tokens[i].type !== 'inline' || tokens[i - 1].type !== 'paragraph_open' || tokens[i - 2].type !== 'list_item_open') continue
      const first = tokens[i].children[0]
      const m = first && first.type === 'text' && /^\[([ xX])\]\s+/.exec(first.content)
      if (!m) continue
      first.content = first.content.slice(m[0].length)
      tokens[i - 2].attrSet('class', 'task-list-item')
      const box = new state.Token('html_inline', '', 0)
      box.content = `<input type="checkbox" class="task-list-item-checkbox" disabled=""${m[1] === ' ' ? '' : ' checked=""'}> `
      tokens[i].children.unshift(box)
      for (let j = i - 3; j >= 0; j--) {
        if (tokens[j].type === 'bullet_list_open') { tokens[j].attrSet('class', 'contains-task-list'); break }
      }
    }
  })
}

export const githubMd = new MarkdownIt({ html: true, linkify: true }).use(githubTasks)
githubMd.renderer.rules.fence = (tokens, idx) => {
  const t = tokens[idx]
  const lang = t.info.trim().split(/\s+/)[0]
  const code = githubMd.utils.escapeHtml(t.content)
  return lang
    ? `<div class="snippet-clipboard-content notranslate position-relative overflow-auto"><pre lang="${lang}" class="notranslate"><code class="notranslate">${code}</code></pre></div>\n`
    : `<div class="snippet-clipboard-content notranslate position-relative overflow-auto"><pre class="notranslate"><code class="notranslate">${code}</code></pre></div>\n`
}

export function page (markdown, { colorMode = 'auto' } = {}) {
  return new JSDOM(`<!doctype html><html data-color-mode="${colorMode}" data-light-theme="light" data-dark-theme="dark"><head></head><body>
<div class="repository-content"><article class="markdown-body entry-content container-lg" itemprop="text">${githubMd.render(markdown)}</article></div>
</body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true })
}
