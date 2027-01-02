// Prompt wording lives in lib/llm/templates/, one text file per part of a prompt, bundled with the
// code (Vite's `?raw` imports), so the server reads no files at run time. A template opens with
// `//` comment lines and one blank line, which aren't part of the prompt; the text after them
// names each value it takes in double braces, like `{{context}}`.

const COMMENT_PREFIX = '//'
const TRAILING_NEWLINE = '\n'

// A gap in a template: a name in double braces.
//   Matches: `{{context}}`, `{{maxExplanationWords}}`  Doesn't match: `{"findings": [{"id"`
const GAP = /\{\{(\w+)\}\}/g

// The text after the opening comment lines and the blank line below them, without the file's
// final newline.
const templateText = (file: string): string => {
  const lines = file.split('\n')
  const commentLines = lines.findIndex((line) => !line.startsWith(COMMENT_PREFIX))
  const firstTextLine = commentLines === 0 ? 0 : commentLines + 1
  const text = lines.slice(firstTextLine).join('\n')
  return text.endsWith(TRAILING_NEWLINE) ? text.slice(0, -TRAILING_NEWLINE.length) : text
}

/**
 * The template's text with each gap filled from `values`. Throws on a gap with no value and on a
 * value with no gap, so the template and the code can't drift apart unnoticed.
 */
export const fillTemplate = (
  file: string,
  values: Readonly<Record<string, string | number>>,
): string => {
  const text = templateText(file)
  const gaps = new Set([...text.matchAll(GAP)].map(([, name]) => name))

  const unused = Object.keys(values).filter((name) => !gaps.has(name))
  if (unused.length > 0) {
    throw new Error(`No gap for ${unused.join(', ')} in the template`)
  }

  return text.replace(GAP, (_, name: string) => {
    if (!Object.hasOwn(values, name)) {
      throw new Error(`No value for the template's gap {{${name}}}`)
    }

    return String(values[name])
  })
}
