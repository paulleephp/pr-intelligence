/**
 * Cases and answers for the run.ts tests (run.test.ts, run.records.test.ts): a one-line excerpt
 * per case, each case its own PR unless told otherwise, and fixed token usage per call.
 */
import { excerptOf } from '@/lib/llm/snippet'
import type { PrBatch } from '../batches'
import type { EvalCase } from '../cases'
import type { Assessment } from '../claude'
import type { Verdict } from '../types'

// A one-line excerpt for a fixture case; the batching merges it like a real one.
export const excerptFor = (n: number) => {
  const excerpt = excerptOf(
    `@@ -0,0 +${n},1 @@\n+eval(code)`,
    { evidence: 'eval(code)', line: n },
    0,
  )
  if (!excerpt) throw new Error('no excerpt')
  return excerpt
}

/** A case; each is its own PR unless `pr` says otherwise. */
export const evalCase = (
  n: number,
  label: Verdict = 'confirmed',
  pr = `hand-written:${n}`,
): EvalCase => ({
  id: String(n),
  input: {
    pr: { title: 'Add login' },
    area: 'code execution and HTML rendering',
    finding: { id: String(n), file: `src/${n}.ts`, line: { side: 'added', number: n } },
    snippet: '[1] +eval(code)',
  },
  expected: { label },
  metadata: { n, source: 'hand-written', pr, ruleId: 'R016', context: 5, reason: 'why' },
  excerpt: excerptFor(n),
})

/** One call's usage: 1,000 input, 100 cache-write, 200 cache-read, 50 output tokens, $0.01. */
export const usage = (call: string) => ({
  call,
  servedBy: 'claude-opus-5-5',
  inputTokens: 1_000,
  cacheCreationInputTokens: 100,
  cacheReadInputTokens: 200,
  outputTokens: 50,
  costUsd: 0.01,
  durationMs: 1,
})

/** Answers every sent finding of the PR with `verdict`. */
export const answering =
  (verdict: Verdict) =>
  async (batch: PrBatch): Promise<Assessment> => ({
    usage: usage(batch.pr),
    answers: Object.fromEntries(batch.sent.map((c) => [c.id, { verdict }])),
  })
