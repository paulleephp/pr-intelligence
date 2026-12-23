/**
 * scripts/ai-eval/part2/verdict.ts parseVerdict (S7-T16 Part 2): the verdict word on the first line
 * of Claude's answer decides the case, so anything that isn't exactly a verdict is invalid.
 */
import { describe, expect, it } from 'vitest'
import { VERDICTS } from '../types'
import { parseVerdict } from '../verdict'

describe('parseVerdict', () => {
  it.each(VERDICTS)('reads %s and keeps the lines after it as the explanation', (verdict) => {
    expect(parseVerdict(`${verdict}\nThe key is read from the environment.\nSecond line.`)).toEqual(
      {
        verdict,
        explanation: 'The key is read from the environment.\nSecond line.',
      },
    )
  })

  it.each([
    ['in double quotes', '"confirmed"'],
    ['in single quotes', "'confirmed'"],
    ['in bold', '**confirmed**'],
    ['in backticks', '`confirmed`'],
    ['with a full stop', 'confirmed.'],
    ['with a colon', 'confirmed:'],
    ['in bold with a colon', '**confirmed**:'],
    ['in capitals', 'CONFIRMED'],
    ['with spaces around it', '   Confirmed  '],
    ['after blank lines', '\n\nconfirmed'],
  ])('reads a verdict %s', (_, first) => {
    expect(parseVerdict(`${first}\nWhy.`)).toEqual({ verdict: 'confirmed', explanation: 'Why.' })
  })

  // #205's word for the same verdict.
  it.each(['unclear', '**Unclear**', 'unclear.'])('reads %s as unclear-from-diff', (first) => {
    expect(parseVerdict(`${first}\nOnly the call is shown.`)).toEqual({
      verdict: 'unclear-from-diff',
      explanation: 'Only the call is shown.',
    })
  })

  it('gives an empty explanation for a verdict alone', () => {
    expect(parseVerdict('likely-harmless')).toEqual({ verdict: 'likely-harmless', explanation: '' })
  })

  it.each([
    ['a label before the word', 'Verdict: confirmed\nWhy.'],
    ['a sentence', 'This is confirmed.\nWhy.'],
    ['the verdict on the second line', 'Let me look.\nconfirmed'],
    ['a misspelling', 'confirmd\nWhy.'],
    ['a verdict with a space', 'likely harmless\nWhy.'],
    ['two verdicts', 'confirmed or worse-than-rule\nWhy.'],
    ['an empty answer', ''],
    ['only wrapping characters', '**\nWhy.'],
  ])('calls %s invalid, with the whole text as the explanation', (_, text) => {
    expect(parseVerdict(text)).toEqual({ verdict: 'invalid', explanation: text.trim() })
  })
})
