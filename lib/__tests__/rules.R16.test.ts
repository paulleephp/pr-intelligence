/**
 * R16 - auth check may fail open (S8-C2; high, the user, 2026-12-26): a catch that returns true,
 * calls next() or is empty, in a file whose patch has an R02 auth check on any line. One finding
 * per file. Code: findFailOpenCatch in lib/diff/fail-open.ts, regexes in lib/diff/regex/fail-open.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

// An unchanged auth check R02 knows, so the gate is open. It is line 1 of the new file.
const AUTH = " const ok = await user.hasPermission('admin')"

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const withAuth = (patch: string) => `${AUTH}\n${patch}`
const failOpen = (patch: string) => getCodeReportForPatch(withAuth(patch)).failOpenCatch
const flags = (patch: string) => codeRuleIds(withAuth(patch)).includes('R16')

describe('R16 - a catch that fails open', () => {
  it.each([
    ['} catch (e) { return true }'],
    ['} catch { next() }'],
    ['} catch (err) {}'],
    ['catch (e) { return next(); }'],
    ['p.catch(() => true)'],
    ['p.catch((err) => next())'],
    ['p.catch(err => true)'],
    ['p.catch(() => {})'],
    ['} catch (err) {', '  return true'],
    ['} catch (err) {', '  return next();'],
    ['} catch (err) {', '}'],
    ['} catch {', '', '  // ignore', '  return true;'],
  ])('flags %s', (...lines) => {
    expect(failOpen(added(...lines))).toMatchObject({ ruleId: 'R16', severity: 'high', line: 2 })
  })

  it.each([
    ['} catch (e) { return false }'],
    ['} catch (e) { next(e) }'],
    ['} catch (e) { return trueish }'],
    ['p.catch((err) => next(err))'],
    ['p.catch(() => false)'],
    ['} catch (err) {', '  return false'],
    ['} catch (err) {', '  next(err)'],
    ['} catch (err) {', '  throw err'],
    ['} catch (err) {', '} finally {'],
  ])('does not flag %s', (...lines) => {
    expect(flags(added(...lines))).toBe(false)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): only the catch's first statement is read, so a fail-open line
  // after it is missed.
  it.fails('flags a catch that logs, then returns true', () => {
    expect(flags(added('} catch (err) {', '  log(err)', '  return true'))).toBe(true)
  })
})

describe('R16 - the auth check gate', () => {
  const CATCH = '+} catch (e) { return true }'

  it('flags nothing in a file with no auth check', () => {
    expect(codeRuleIds(CATCH)).not.toContain('R16')
    expect(codeRuleIds(added('p.catch(() => true)', '} catch (err) {', '}'))).not.toContain('R16')
  })

  it.each([
    ['an added', "+if (!user.hasPermission('admin')) return deny()"],
    ['a removed', "-if (!user.hasPermission('admin')) return deny()"],
    ['an unchanged R02 check pattern', ' @UseGuards(AuthGuard)'],
  ])('opens on %s auth check line', (_, line) => {
    expect(codeRuleIds(`${line}\n${CATCH}`)).toContain('R16')
  })
})

// A JWT verify call opens the gate too (the user, 2026-12-26); R02's own list is unchanged.
describe('R16 - a JWT verify call opens the gate', () => {
  it.each([
    'try { req.user = jwt.verify(token, secret) } catch { next() }',
    'try { await jwtVerify(t, jwks) } catch (e) { return true }',
    'try { verify(token, key) } catch {}',
    'try { await jose.jwtVerify(t, jwks) } catch { next() }',
  ])('flags %s', (line) => {
    expect(codeRuleIds(`+${line}`)).toContain('R16')
  })

  it.each([
    ['an unchanged', ' const claims = jsonwebtoken.verify(token, key)'],
    ['a removed', '-const claims = jwt.verify(token, key)'],
  ])('opens on %s verify line', (_, line) => {
    expect(codeRuleIds(`${line}\n+} catch (e) { return true }`)).toContain('R16')
  })

  it.each([
    'try { await argon2.verify(h, pw) } catch (e) { return true }',
    'try { webhook.verify(body, sig) } catch { next() }',
    'try { this.verify(token) } catch {}',
    'try { verifyToken(token) } catch {}',
    'try { JSON.parse(s) } catch {}',
  ])('does not flag %s', (line) => {
    expect(codeRuleIds(`+${line}`)).not.toContain('R16')
  })
})

describe('R16 - unchanged catches', () => {
  it('flags an unchanged catch whose body changes to return true, at the added line', () => {
    const patch = [' } catch (err) {', '-  return false', '+  return true', ' }'].join('\n')

    expect(failOpen(patch)).toMatchObject({
      line: 3,
      message: 'Auth check may fail open in src/a.ts: "} catch (err) { return true"',
      evidence: 'return true',
    })
  })

  it('does not flag an untouched catch that already returns true', () => {
    expect(flags([' } catch (err) {', '   return true', ' }', '+x()'].join('\n'))).toBe(false)
  })

  it('does not flag a body changed from true to false', () => {
    expect(flags([' } catch (err) {', '-  return true', '+  return false'].join('\n'))).toBe(false)
  })

  it('does not join a catch to a body in another hunk', () => {
    expect(flags(['+} catch (err) {', '@@ -40 +40 @@', '+  return true'].join('\n'))).toBe(false)
  })
})

describe('R16 - findings', () => {
  it('reports an added catch at its own line, quoting the catch and its body', () => {
    expect(failOpen(added('} catch (err) {', '  // ignore', '  next();'))).toMatchObject({
      line: 2,
      message: 'Auth check may fail open in src/a.ts: "} catch (err) { next();"',
      evidence: '} catch (err) {',
    })
  })

  it('quotes a one-line catch from catch on', () => {
    expect(failOpen(added('  } catch (e) { return true }'))?.message).toBe(
      'Auth check may fail open in src/a.ts: "catch (e) { return true }"',
    )
  })

  it('gives one finding per file, at the first catch', () => {
    const patch = added('x()', 'p.catch(() => true)', '} catch {}')

    expect(failOpen(patch)?.line).toBe(3)
    expect(codeRuleIds(withAuth(patch)).filter((id) => id === 'R16')).toHaveLength(1)
  })

  it('scans JS/TS files only', () => {
    const patch = `@@ -1 +1,2 @@\n${withAuth('+} catch (e) { return true }')}`

    expect(analyzedRuleIds('src/auth.ts', patch)).toContain('R16')
    expect(analyzedRuleIds('app/auth.py', patch)).not.toContain('R16')
  })

  it('counts in the aggregate as one high finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({
        filename: 'src/a.ts',
        patch: `@@ -1 +1,3 @@\n${withAuth(added('} catch {}', 'p.catch(() => true)'))}`,
      }),
    ])

    expect(aggregate.ruleCounts).toEqual([
      { ruleId: 'R16', condition: 'Auth check may fail open', severity: 'high', count: 1 },
    ])
    expect(aggregate.overallSeverity).toBe('high')
  })
})
