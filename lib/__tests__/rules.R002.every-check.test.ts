/**
 * R002 reports every removed or changed check in a file (S7.2-T15, lib/diff/code.ts). A removed
 * check has `change: 'removed'` and its old-file `oldLine`; a changed one `change: 'changed'` and
 * its new-file `line`. A line the PR adds back unchanged is moved, not removed or changed, one copy
 * at a time. A throw within 3 old lines below a removed check is part of it. Removed checks come
 * first.
 */
import { describe, expect, it } from 'vitest'
import { getCodeReport } from '@/lib/diff/code'
import { analyzeDiff } from '@/lib/diff/core'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { patchLines } from './fixtures/diff'
import { file } from './fixtures/rules'

const CHECK = "if (!user.hasPermission('admin')) {"
const THROW = "  throw new ForbiddenException('Admins only')"

/** R002's findings for a patch, as change, line or oldLine, and evidence. */
const checks = (...lines: string[]) =>
  getCodeReport({ hunks: parsePatch(patchLines(...lines)), filename: 'src/a.ts' }).authPatterns.map(
    ({ change, line, oldLine, evidence }) => ({
      change,
      ...(line && { line }),
      ...(oldLine && { oldLine }),
      evidence,
    }),
  )

describe('R002 - every removed or changed check (S7.2-T15)', () => {
  describe('removed checks', () => {
    it('reports a removed check and its throw as one check, at the check line', () => {
      expect(checks('@@ -10,4 +10,1 @@', `-${CHECK}`, `-${THROW}`, '-}', ' next()')).toEqual([
        { change: 'removed', oldLine: 10, evidence: CHECK },
      ])
    })

    it('reports a throw removed on its own', () => {
      expect(checks('@@ -5,3 +5,2 @@', ' if (!user) {', `-${THROW}`, ' }')).toEqual([
        { change: 'removed', oldLine: 6, evidence: THROW.trim() },
      ])
    })

    it('reports a throw at old line 1', () => {
      expect(checks('@@ -1,1 +0,0 @@', `-${THROW}`)).toEqual([
        { change: 'removed', oldLine: 1, evidence: THROW.trim() },
      ])
    })

    it('reports two checks in separate blocks', () => {
      const patch = ['@@ -10,2 +10,1 @@', `-${CHECK}`, ' a'].concat([
        '@@ -40,2 +39,1 @@',
        ' b',
        '-if (!req.user.isAdmin) return',
      ])

      expect(checks(...patch).map((f) => f.oldLine)).toEqual([10, 41])
    })

    it('joins a throw up to 3 old lines below the check, and counts one further away', () => {
      const near = checks('@@ -10,5 +10,2 @@', `-${CHECK}`, ' a', ' b', `-${THROW}`, ' }')
      const far = checks('@@ -10,6 +10,3 @@', `-${CHECK}`, ' a', ' b', ' c', `-${THROW}`, ' }')

      expect(near.map((f) => f.oldLine)).toEqual([10])
      expect(far.map((f) => f.oldLine)).toEqual([10, 14])
    })

    it('counts each removed throw when no check comes before it', () => {
      const found = checks('@@ -1,8 +1,1 @@', `-${THROW}`, ' a', ' b', ' c', ' d', `-${THROW}`)

      expect(found.map((f) => f.oldLine)).toEqual([1, 6])
    })
  })

  describe('moved and edited lines', () => {
    it('reports nothing for a check moved to another line', () => {
      expect(checks('@@ -1,3 +1,3 @@', `-${CHECK}`, ' a', ' b', `+  ${CHECK}`)).toEqual([])
    })

    it('reports an edit in place as the old check removed and the new one changed', () => {
      const edited = "if (!user.hasPermission('owner')) {"

      expect(checks('@@ -5,1 +5,1 @@', `-${CHECK}`, `+${edited}`)).toEqual([
        { change: 'removed', oldLine: 5, evidence: CHECK },
        { change: 'changed', line: 5, evidence: edited },
      ])
    })

    it('reports an added check as changed', () => {
      expect(checks('@@ -1,1 +1,2 @@', ' a', `+${CHECK}`)).toEqual([
        { change: 'changed', line: 2, evidence: CHECK },
      ])
    })

    it('cancels one copy per added line: 12 identical checks removed and 1 added back is 11', () => {
      const removed = Array.from({ length: 12 }, () => `-${CHECK}`)
      const found = checks('@@ -1,12 +1,1 @@', ...removed, `+${CHECK}`)

      expect(found).toHaveLength(11)
      expect(found.every((f) => f.change === 'removed')).toBe(true)
    })

    it('reports the extra copies when 1 check is removed and 3 identical ones added', () => {
      const found = checks('@@ -1,1 +1,3 @@', `-${CHECK}`, `+${CHECK}`, `+${CHECK}`, `+${CHECK}`)

      expect(found.map((f) => f.change)).toEqual(['changed', 'changed'])
    })

    it('lists removed checks before changed ones, whatever the patch order', () => {
      const found = checks('@@ -1,2 +1,2 @@', '+if (user.isAdmin) {', ' a', `-${CHECK}`)

      expect(found.map((f) => f.change)).toEqual(['removed', 'changed'])
    })
  })

  describe('in the aggregate', () => {
    const patch = patchLines(
      '@@ -10,3 +10,2 @@',
      `-${CHECK}`,
      ' a',
      '-if (!session) {',
      '+@Public()',
    )
    const { aggregate } = analyzeDiff([file({ filename: 'src/a.ts', patch })])
    const r002 = aggregate.findings.filter((f) => f.ruleId === 'R002')

    it('counts each finding in the rule and severity counts', () => {
      expect(r002).toHaveLength(3)
      expect(aggregate.ruleCounts.find((r) => r.ruleId === 'R002')?.count).toBe(3)
      expect(aggregate.severityCounts.high).toBe(3)
    })

    it('gives each finding its own id, old<n> for a removed one', () => {
      expect(r002.map((f) => f.id)).toEqual([
        'R002:src/a.ts:old10',
        'R002:src/a.ts:old12',
        'R002:src/a.ts:11',
      ])
    })
  })
})
