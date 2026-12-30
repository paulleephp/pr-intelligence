/**
 * R12 - SQL built from strings (S8-C2; high, the user, 2026-12-26): an added line that passes a
 * template literal with ${…}, or a quoted string + a value, straight to a call that runs SQL.
 * One finding per file. The regex: SQL_FROM_STRINGS in lib/diff/regex/sql.ts.
 */
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the strings are diff text with JS template literals.
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const sql = (patch: string) => getCodeReportForPatch(patch).sqlFromStrings

describe('R12 - SQL built from strings', () => {
  it.each([
    ['a template in db.query', 'db.query(`SELECT * FROM users WHERE id = ${id}`)'],
    ['a string + value in pool.query', 'pool.query("DELETE FROM users WHERE id = " + id)'],
    ['a single-quoted string + value in conn.execute', "conn.execute('UPDATE t SET a = ' + x)"],
    ['prisma.$queryRawUnsafe', 'await prisma.$queryRawUnsafe(`select * from t where e = ${e}`)'],
    ['prisma.$executeRawUnsafe', 'prisma.$executeRawUnsafe(`DELETE FROM t WHERE id = ${id}`)'],
    ['knex.raw', 'knex.raw(`INSERT INTO t VALUES (${v})`)'],
    ['sql.unsafe', 'sql.unsafe(`DELETE FROM ${table}`)'],
    ['a bare query(', 'const rows = await query(`SELECT * FROM t WHERE id = ${id}`)'],
    ['lower-case SQL', "db.query('select * from t where id = ' + id)"],
    ['spaces before the parenthesis and the SQL', 'db.query (  `SELECT * FROM t WHERE a = ${a}`)'],
    ['the value later in the template', 'db.query(`SELECT * FROM t WHERE a = 1 AND b = ${b}`)'],
  ])('flags %s', (_, line) => {
    expect(sql(added(line))).toMatchObject({ ruleId: 'R12', severity: 'high', line: 1 })
  })

  it.each([
    ['a sql`` tagged template', 'db.query(sql`SELECT * FROM t WHERE id = ${id}`)'],
    [
      'Prisma.sql inside the call',
      'prisma.$queryRaw(Prisma.sql`SELECT * FROM t WHERE id = ${id}`)',
    ],
    [
      'prisma.$queryRaw`…`, tagged with no parenthesis',
      'prisma.$queryRaw`SELECT * FROM t WHERE id = ${id}`',
    ],
    ['a ? placeholder', "db.query('SELECT * FROM t WHERE id = ?', [id])"],
    ['a $1 placeholder', 'db.query(`SELECT * FROM t WHERE id = $1`, [id])'],
    ['a template with no value', 'db.query(`SELECT 1`)'],
    ['a string with no value added', 'db.query("SELECT * FROM t")'],
    ['useQuery(', 'useQuery(`SELECT * FROM t WHERE id = ${x}`)'],
    ['rawData(', 'rawData(`SELECT * FROM t WHERE id = ${x}`)'],
    ['a bare template, not passed to a call', 'const q = `SELECT * FROM t WHERE id = ${id}`'],
    ['a log line', 'logger.info(`Selected ${n} rows`)'],
    ['a non-SQL template in query(', 'db.query(`${table} rows`)'],
    ['a word that only starts with a keyword', 'db.query(`SELECTED = ${x}`)'],
  ])('does not flag %s', (_, line) => {
    expect(codeRuleIds(added(line))).not.toContain('R12')
  })

  it('quotes the call through the end of the template', () => {
    expect(
      sql(added('const r = await db.query(`SELECT * FROM t WHERE id = ${id}`, [])')),
    ).toMatchObject({
      message: 'SQL built from strings in src/a.ts: "query(`SELECT * FROM t WHERE id = ${id}`"',
      evidence: 'const r = await db.query(`SELECT * FROM t WHERE id = ${id}`, [])',
    })
  })

  it("quotes the string and the value's name", () => {
    expect(
      sql(added('pool.query("DELETE FROM t WHERE id = " + req.params.id + ";")'))?.message,
    ).toBe(
      'SQL built from strings in src/a.ts: "query("DELETE FROM t WHERE id = " + req.params.id"',
    )
  })

  it('gives one finding per file, at the first matching line', () => {
    const patch = added(
      'x()',
      "db.query('DELETE FROM a WHERE id = ' + a)",
      'db.query(`SELECT ${b}`)',
    )

    expect(sql(patch)?.line).toBe(2)
    expect(codeRuleIds(patch).filter((id) => id === 'R12')).toHaveLength(1)
  })

  it('ignores removed and context lines', () => {
    const patch =
      "-db.query('DELETE FROM a WHERE id = ' + a)\n db.query('DELETE FROM b WHERE id = ' + b)"

    expect(codeRuleIds(patch)).not.toContain('R12')
  })

  it('scans JS/TS files only', () => {
    const patch = "@@ -1 +1 @@\n+db.query('DELETE FROM t WHERE id = ' + id)"

    expect(analyzedRuleIds('src/a.js', patch)).toContain('R12')
    expect(analyzedRuleIds('db/queries.py', patch)).not.toContain('R12')
    expect(analyzedRuleIds('docs/sql.md', patch)).not.toContain('R12')
  })

  it('counts in the aggregate as one high finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({
        filename: 'src/a.ts',
        patch:
          "@@ -1 +1,2 @@\n+db.query('DELETE FROM a WHERE id = ' + a)\n+db.query('DELETE FROM b WHERE id = ' + b)",
      }),
    ])

    expect(aggregate.ruleCounts).toEqual([
      { ruleId: 'R12', condition: 'SQL built from strings', severity: 'high', count: 1 },
    ])
    expect(aggregate.overallSeverity).toBe('high')
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): the regex reads one line, so SQL starting on the line after
  // the call isn't matched.
  it.fails('flags SQL that starts on the line after the call', () => {
    expect(codeRuleIds(added('db.query(', '  `SELECT * FROM t WHERE id = ${id}`,', ')'))).toContain(
      'R12',
    )
  })
})
