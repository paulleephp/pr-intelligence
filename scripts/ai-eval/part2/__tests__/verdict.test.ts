/**
 * scripts/ai-eval/part2/verdict.ts parseAnswers (S7.2-T19): Claude answers a PR's findings as
 * JSON, one verdict and explanation per id. A finding without a usable entry is invalid on its
 * own; an answer that isn't JSON of that shape makes every finding of the PR invalid.
 */
import { describe, expect, it } from 'vitest'
import { VERDICTS } from '../types'
import { parseAnswers } from '../verdict'

const answer = (findings: unknown[]) => JSON.stringify({ findings })

describe('parseAnswers', () => {
  it.each(VERDICTS)('reads %s with its explanation', (verdict) => {
    const text = answer([{ id: '1', verdict, explanation: 'The key is read from the env.' }])

    expect(parseAnswers(text, ['1'])).toEqual({
      1: { verdict, explanation: 'The key is read from the env.' },
    })
  })

  it('gives each id its own answer, whatever order they come in', () => {
    const text = answer([
      { id: '2', verdict: 'confirmed', explanation: 'b' },
      { id: '1', verdict: 'likely-harmless', explanation: 'a' },
    ])

    expect(parseAnswers(text, ['1', '2'])).toEqual({
      1: { verdict: 'likely-harmless', explanation: 'a' },
      2: { verdict: 'confirmed', explanation: 'b' },
    })
  })

  it.each([
    ['a ```json fence', (json: string) => `\`\`\`json\n${json}\n\`\`\``],
    ['a word before it', (json: string) => `Here is my answer:\n${json}`],
    ['spaces around it', (json: string) => `\n  ${json}  \n`],
  ])('reads JSON in %s', (_, wrap) => {
    const text = wrap(answer([{ id: '1', verdict: 'confirmed', explanation: 'x' }]))

    expect(parseAnswers(text, ['1'])[1].verdict).toBe('confirmed')
  })

  it.each([
    ['Confirmed', 'confirmed'],
    [' LIKELY-HARMLESS ', 'likely-harmless'],
    ['unclear', 'unclear-from-diff'],
  ])('reads the verdict %j as %s', (word, verdict) => {
    expect(parseAnswers(answer([{ id: '1', verdict: word }]), ['1'])[1].verdict).toBe(verdict)
  })

  it('leaves the explanation out when there is none, or only spaces', () => {
    const text = answer([
      { id: '1', verdict: 'confirmed' },
      { id: '2', verdict: 'confirmed', explanation: '  ' },
    ])

    expect(parseAnswers(text, ['1', '2'])).toEqual({
      1: { verdict: 'confirmed' },
      2: { verdict: 'confirmed' },
    })
  })

  describe('one finding invalid', () => {
    it('for a misspelt verdict, keeping its explanation', () => {
      const text = answer([{ id: '1', verdict: 'confirm', explanation: 'x' }])

      expect(parseAnswers(text, ['1'])).toEqual({ 1: { verdict: 'invalid', explanation: 'x' } })
    })

    it('for an id the answer leaves out, the others still read', () => {
      const text = answer([{ id: '1', verdict: 'confirmed', explanation: 'x' }])

      expect(parseAnswers(text, ['1', '2'])).toEqual({
        1: { verdict: 'confirmed', explanation: 'x' },
        2: { verdict: 'invalid', explanation: 'No answer for this finding.' },
      })
    })

    it('ignores an id that was not asked about', () => {
      const text = answer([{ id: '9', verdict: 'confirmed' }])

      expect(Object.keys(parseAnswers(text, ['1']))).toEqual(['1'])
    })
  })

  describe('every finding invalid, with the whole answer as the explanation', () => {
    it.each([
      ['plain text', 'confirmed\nThe check is gone.'],
      ['broken JSON', '{"findings": [{"id": "1", "verdict": "confirmed"'],
      ['JSON of another shape', '{"verdicts": {"1": "confirmed"}}'],
      ['an entry without a verdict', answer([{ id: '1' }])],
    ])('for %s', (_, text) => {
      expect(parseAnswers(text, ['1', '2'])).toEqual({
        1: { verdict: 'invalid', explanation: text.trim() },
        2: { verdict: 'invalid', explanation: text.trim() },
      })
    })

    it('with no explanation for an empty answer', () => {
      expect(parseAnswers('', ['1'])).toEqual({ 1: { verdict: 'invalid' } })
    })
  })
})
