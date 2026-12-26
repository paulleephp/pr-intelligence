import { describe, expect, it } from 'vitest'
import { EVAL_PROMPT_VERSION } from '../prompt'
import { checkSamePrompt, promptVersionOf } from '../prompt-version'
import type { RunRecord } from '../types'

const record = (n: number, promptVersion?: string): RunRecord => ({
  n,
  source: 'hand-written',
  ruleId: 'R016',
  context: 5,
  ...(promptVersion && { promptVersion }),
  label: 'confirmed',
  verdict: 'error',
  explanation: 'Error: timeout',
  scores: {},
})

describe('promptVersionOf', () => {
  it("is the records' one version", () => {
    expect(promptVersionOf([record(1, '6'), record(2, '6')])).toBe('6')
  })

  it('reads records without a version as prompt 5', () => {
    expect(promptVersionOf([record(1), record(2)])).toBe('5')
  })

  it('is undefined for no records', () => {
    expect(promptVersionOf([])).toBeUndefined()
  })

  it('throws when the records come from two prompts', () => {
    expect(() => promptVersionOf([record(1), record(2, '6')])).toThrow('prompts 5 and 6')
  })
})

describe('checkSamePrompt', () => {
  it("passes when the earlier records are today's prompt", () => {
    expect(() => checkSamePrompt([record(1, EVAL_PROMPT_VERSION)])).not.toThrow()
  })

  it('passes when there are no earlier records', () => {
    expect(() => checkSamePrompt([])).not.toThrow()
  })

  it("refuses to add to another prompt's file", () => {
    expect(() => checkSamePrompt([record(1)])).toThrow('run it without --skip')
  })
})
