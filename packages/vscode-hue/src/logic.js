// Editor logic for the VS Code extension that does not need the vscode module,
// so the tests can run it in plain Node.
import { findInlineHue } from '../../../src/index.js'

/**
 * Build the text that replaces a selection when the user wraps it in a box.
 * A box top must start a line. When the selection starts after other text on
 * its line, a line break goes before the box.
 * @param {object} o
 * @param {string} o.text The selected text.
 * @param {string} o.before The text on the first line before the selection.
 * @param {string} o.kind The box kind, for example `info`.
 * @param {string} [o.title] The box title.
 * @returns {string}
 */
export function wrapInBox ({ text, before, kind, title }) {
  const lead = before.trim() !== '' ? '\n' : ''
  const titleStr = title ? ` ${title}` : ''
  const body = text.split(/\r?\n/).map((l) => `| ${l}`).join('\n')
  return `${lead}+-- ${kind}${titleStr}\n${body}\n+--\n`
}

/**
 * Find spans, diffs and key caps in a run of lines that belong to one block,
 * so a span that continues on the next line is found, as the parser finds it.
 * @param {{line: number, start: number, text: string}[]} segments One entry per
 *   line: the line number, the column where the text starts and the text.
 * @returns {{spans: object[], diffs: object[], kbds: object[]}} Each item keeps
 *   its parser fields and adds `ranges`: `{line, start, end}` pieces, one per
 *   line it covers, with columns in the document.
 */
export function findRunHue (segments) {
  if (segments.length === 0) return { spans: [], diffs: [], kbds: [] }
  const bases = []
  let offset = 0
  for (const s of segments) {
    bases.push(offset)
    offset += s.text.length + 1
  }
  const joined = segments.map((s) => s.text).join('\n')

  // Split the joined range [from, to) into one piece per segment.
  const toRanges = (from, to) => {
    const out = []
    for (let i = 0; i < segments.length; i++) {
      const a = Math.max(from, bases[i])
      const b = Math.min(to, bases[i] + segments[i].text.length)
      if (a < b) out.push({ line: segments[i].line, start: segments[i].start + a - bases[i], end: segments[i].start + b - bases[i] })
    }
    return out
  }

  const { spans, diffs, kbds } = findInlineHue(joined, { html: false })
  return {
    spans: spans.map((sp) => ({ ...sp, ranges: toRanges(sp.open, sp.close + 1) })),
    diffs: diffs.map((df) => ({ ...df, ranges: toRanges(df.open, df.close + 1) })),
    kbds: kbds.map((kb) => ({ ...kb, ranges: toRanges(kb.open, kb.close) }))
  }
}

/**
 * Add `data-line` to every block that opens a source range, so the preview can
 * scroll to the line the editor shows. Only for the extension's own preview.
 * @param {import('markdown-it').default} md
 */
export function lineAnchors (md) {
  md.core.ruler.push('hue_line_anchors', (state) => {
    for (const t of state.tokens) {
      if (t.map && t.nesting === 1) t.attrSet('data-line', String(t.map[0]))
    }
  })
}

/**
 * The script inside the preview. It replaces the body when the extension sends
 * new HTML, and scrolls to a source line. It interpolates between the two
 * nearest blocks, so the preview moves smoothly.
 */
export const PREVIEW_SCRIPT = `
(function () {
  var root = document.getElementById('hue-root');
  function scrollToLine (line) {
    var els = root.querySelectorAll('[data-line]');
    var prev = null, next = null;
    for (var i = 0; i < els.length; i++) {
      var l = +els[i].getAttribute('data-line');
      if (l <= line) prev = { el: els[i], line: l };
      else { next = { el: els[i], line: l }; break; }
    }
    if (!prev) { window.scrollTo(0, 0); return; }
    var top = prev.el.getBoundingClientRect().top + window.scrollY;
    if (next && next.line > prev.line) {
      var nextTop = next.el.getBoundingClientRect().top + window.scrollY;
      top += (nextTop - top) * (line - prev.line) / (next.line - prev.line);
    }
    window.scrollTo(0, top);
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (m.type === 'update') root.innerHTML = m.html;
    else if (m.type === 'scroll') scrollToLine(m.line);
  });
})();
`
