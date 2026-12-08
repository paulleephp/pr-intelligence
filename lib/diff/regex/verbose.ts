// A ${} value is pasted in as text: a string as it is, a RegExp as its pattern (its flags are
// ignored), so shared pieces can be regexes too.
type RegexPart = string | RegExp
type RegexTag = (strings: TemplateStringsArray, ...values: RegexPart[]) => RegExp

// credit: napuzba
// https://napuzba.com/improve-regular-expressions/
// to match a literal space or #, you must write \x20 or \#
// usage: verboseRegex(flags)`literal`;
//    ex: verboseRegex('gm')`\bNODE_ENV\b`;
export function verboseRegex(flags: string): RegexTag
export function verboseRegex(strings: TemplateStringsArray, ...values: RegexPart[]): RegExp
export function verboseRegex(
  first: string | TemplateStringsArray,
  ...rest: RegexPart[]
): RegExp | RegexTag {
  return typeof first === 'string' ? build(first) : build('')(first, ...rest) // no flags specified
}

const build =
  (flags: string): RegexTag =>
  (strings, ...values): RegExp => {
    const raw = String.raw(strings, ...values.map((v) => (v instanceof RegExp ? v.source : v)))
    const cleaned = raw
      .replace(/(^|(?<!\\)\s+)#.*$/gm, '') // Strip unescaped # comments
      .replace(/\s+/g, '') // Strip whitespace

    return new RegExp(cleaned, flags)
  }
