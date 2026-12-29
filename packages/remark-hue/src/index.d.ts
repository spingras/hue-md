/** remark plugin for Hue Markdown. Add it after `remark-gfm`, if you use both. */
export default function remarkHue (this: any): (tree: any) => void

/** micromark syntax extension for Hue Markdown. */
export function hueSyntax (): any

/** mdast extension for Hue Markdown. `getOptions` returns the parse options in effect. */
export function hueFromMarkdown (getOptions: () => any): any
