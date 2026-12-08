import { verboseRegex } from './verbose'

// R016: code that can run a string as code, or write raw HTML into the page.

// RX-019: an `eval(` call.
//   Matches: `eval(userInput);`
//   Doesn't match: `const era = 'medieval(ish)';`  (rules.R016.test.ts)
const EVAL_CALL = verboseRegex`
  \b eval   # eval, as a whole word
  \s* \(    # then its opening parenthesis
`

// RX-020: the `new Function(` constructor (capital F).
//   Matches: `new Function('a', body)`  Doesn't match: `new function () {}`  (rules.R016.test.ts)
const NEW_FUNCTION = verboseRegex`
  \b new \s+   # new, then at least one space
  Function     # capital F: the constructor, not a function expression
  \s* \(       # then its opening parenthesis
`

// RX-021: a write to `.innerHTML` or `.outerHTML` with `=` or `+=`, not a `===` comparison.
//   Matches: `el.innerHTML += row;`  Doesn't match: `if (el.innerHTML === "") {`
//   (rules.R016.test.ts)
const INNER_OUTER_HTML_WRITE = verboseRegex`
  \. (?: inner | outer ) HTML   # .innerHTML or .outerHTML
  \s* \+? =                     # = or +=
  (?!=)                         # not == or ===
`

// RX-022: a `document.write(` or `document.writeln(` call.
//   Matches: `document.writeln(markup);`  (rules.R016.test.ts)
//   Doesn't match: `document.writer(x)` (no test)
const DOCUMENT_WRITE = verboseRegex`
  \b document \. write   # document.write
  (?: ln )?              # or document.writeln
  \s* \(                 # then its opening parenthesis
`

// RX-023: an exec, execSync, execFile, execFileSync, spawn or spawnSync call that isn't a
//   method call, so `regex.exec(` is skipped.
//   Matches: `execSync(cmd)`  Doesn't match: `regex.exec(str)`  (rules.R016.test.ts)
const PROCESS_CALL = verboseRegex`
  (?<! [\w.] )   # not after a dot (regex.exec) or inside a longer name
  (?:
    exec | execSync | execFile | execFileSync
    | spawn | spawnSync
  )
  \s* \(         # then its opening parenthesis
`

export const DANGEROUS_CODE_PATTERNS: readonly RegExp[] = [
  EVAL_CALL,
  NEW_FUNCTION,
  INNER_OUTER_HTML_WRITE,
  DOCUMENT_WRITE,
  PROCESS_CALL,
  // plain names, as whole words
  /\bdangerouslySetInnerHTML\b/,
  /\bchild_process\b/,
]
