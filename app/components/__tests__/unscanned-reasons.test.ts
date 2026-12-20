/**
 * The Not scanned reasons with counts (S7-T24, D19): "4 not JS or TS, 1 binary", largest first,
 * ties in the order not JS or TS, binary, no diff. Shown in Risk indicators and Files by severity.
 */
import { describe, expect, it } from 'vitest'
import type { UnscannedFile, UnscannedReason } from '@/lib/types/pr/metadata'
import { describeUnscannedReasons, UNSCANNED_REASON_LABELS } from '../_lib/file-display'

const files = (...reasons: UnscannedReason[]): UnscannedFile[] =>
  reasons.map((reason, i) => ({ filename: `file-${i}`, reason }))

describe('describeUnscannedReasons', () => {
  it.each([
    [files('binary'), '1 binary'],
    [files('no-patch'), '1 no diff'],
    [files('not-js-ts', 'not-js-ts'), '2 not JS or TS'],
    [
      files('binary', 'not-js-ts', 'not-js-ts', 'not-js-ts', 'not-js-ts'),
      '4 not JS or TS, 1 binary',
    ],
    [files('not-js-ts', 'no-patch', 'no-patch'), '2 no diff, 1 not JS or TS'],
    [files('no-patch', 'binary', 'not-js-ts'), '1 not JS or TS, 1 binary, 1 no diff'],
    [files('no-patch', 'binary'), '1 binary, 1 no diff'],
    [files(), ''],
  ])('describes %# as "%s"', (given, text) => {
    expect(describeUnscannedReasons(given)).toBe(text)
  })
})

describe('UNSCANNED_REASON_LABELS', () => {
  it('has D19 hover text for each reason', () => {
    expect(UNSCANNED_REASON_LABELS).toEqual({
      binary: 'Binary file',
      'no-patch': 'No diff available',
      'not-js-ts': 'Not JS or TS',
    })
  })
})
