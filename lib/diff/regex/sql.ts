import { verboseRegex } from './verbose'

// R020: SQL built from strings, passed straight to a call that runs it (CWE-89). A tagged
// template (sql`…`, Prisma.sql`…`) or a placeholder (?, $1) keeps values out of the SQL text, so
// neither is matched.

// A call that runs SQL text: query(, execute(, raw(, unsafe(, or Prisma's $queryRawUnsafe( and
//   $executeRawUnsafe(. Bare or as a method (db.query(, knex.raw(, sql.unsafe().
//   Matches: `db.query(`, `prisma.$queryRawUnsafe(`  Doesn't match: `useQuery(`, `rawData(`
const SQL_CALL = verboseRegex`
  (?<! [\w$] )                             # a whole name: not inside a longer one
  (?:
    query | execute | raw | unsafe
    | \$queryRawUnsafe | \$executeRawUnsafe
  )
  \s* \( \s*                               # then its opening parenthesis
`

// The start of a statement, in any case.
const SQL_KEYWORD = verboseRegex`
  (?i: SELECT | INSERT | UPDATE | DELETE ) \b
`

// R020's match: the call, then SQL text whose value is built in place, quoted in the message.
//   Line by line, so SQL that starts on the line after the call isn't matched (KNOWN-LIMITATIONS).
//   Matches: `` db.query(`SELECT * FROM t WHERE id = ${id}`) ``,
//     `db.query("DELETE FROM t WHERE id = " + id)`
//   Doesn't match: `` db.query(sql`SELECT * FROM t WHERE id = ${id}`) ``,
//     `db.query('SELECT * FROM t WHERE id = ?', [id])`, `` db.query(`SELECT 1`) ``
//   (rules.R020.test.ts)
export const SQL_FROM_STRINGS = verboseRegex`
  ${SQL_CALL}
  (?:
    \` \s* ${SQL_KEYWORD} [^\`]* \$\{      # a template literal with a \${…} in it,
    [^\`]* \`?                             #   up to its end, for the message
    | ' \s* ${SQL_KEYWORD} [^']* ' \s* \+  # or a quoted string, then + to add a value,
    \s* [\w$.]*                            #   with the value's name
    | " \s* ${SQL_KEYWORD} [^"]* " \s* \+
    \s* [\w$.]*
  )
`
