// Hue spans in MDX (Docusaurus, Next.js, Astro).
//
// MDX reads a line that starts with `{` as a JavaScript expression, before the
// paragraph and its text exist. A line such as `{ok: passed}` then stops the
// build. No Hue span is a valid JavaScript expression, so Hue can look first:
// if the line starts with a span, the MDX construct steps back and the line
// becomes a normal paragraph. All other expressions stay with MDX.
import { hueSpan } from './syntax.js'

const LEFT_BRACE = 123
const FLOW_EXPRESSION = 'mdxFlowExpression'

/** Return a construct that fails on a Hue span and is `construct` in all other cases. */
function afterHueSpan (construct) {
  return {
    name: construct.name, // the JSX construct of MDX finds it by this name
    concrete: construct.concrete,
    add: construct.add,
    tokenize (effects, ok, nok) {
      return effects.check(hueSpan, nok, effects.attempt(construct, ok, nok))
    }
  }
}

/**
 * Replace the MDX flow expression in a list of micromark extensions.
 * The extension objects of MDX itself do not change.
 * @param {import('micromark-util-types').Extension[]} extensions changed in place
 */
export function letHueSpansPassMdx (extensions) {
  extensions.forEach((extension, i) => {
    const constructs = extension.flow && extension.flow[LEFT_BRACE]
    if (!constructs) return
    const list = [].concat(constructs)
    if (!list.some((c) => c.name === FLOW_EXPRESSION)) return
    const wrapped = list.map((c) => c.name === FLOW_EXPRESSION ? afterHueSpan(c) : c)
    extensions[i] = { ...extension, flow: { ...extension.flow, [LEFT_BRACE]: wrapped } }
  })
}
