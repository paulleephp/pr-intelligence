/**
 * The Claude client runs in the browser (S7-T2): lib/llm/ and the schema it sends must import
 * nothing Node-only and nothing from Next.js, and load the SDK only with a dynamic import inside
 * `assess`, so it gets its own chunk and the prerender build never loads it. Read from the source
 * files, since Vitest itself runs in Node and wouldn't fail on a Node import.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const LLM_DIRS = ['lib/llm', 'lib/types/llm']

const FILES = [
  ...LLM_DIRS.flatMap((dir) =>
    readdirSync(join(ROOT, dir))
      .filter((name) => name.endsWith('.ts'))
      .map((name) => `${dir}/${name}`),
  ),
  'lib/schemas/ai-assessment.ts',
]

const source = (file: string) => readFileSync(join(ROOT, file), 'utf8')

/** Module specifiers of static imports and re-exports, `import type` included. */
const staticImports = (text: string) =>
  [...text.matchAll(/^(?:import|export)\s[^'"]*?from\s+'([^']+)'/gm)].map((m) => ({
    specifier: m[1] ?? '',
    typeOnly: /^(?:import|export)\s+type\s/.test(m[0]),
  }))

const NODE_ONLY = /^(?:node:|fs$|path$|os$|crypto$|child_process$|buffer$|url$|util$)/

describe('lib/llm imports nothing Node-only', () => {
  it('finds the client files', () => {
    expect(FILES).toEqual(expect.arrayContaining(['lib/llm/claude.ts', 'lib/llm/errors.ts']))
  })

  it.each(FILES)('%s imports no Node built-in and nothing from next', (file) => {
    for (const { specifier } of staticImports(source(file))) {
      expect(specifier).not.toMatch(NODE_ONLY)
      expect(specifier).not.toMatch(/^next(?:\/|$)/)
    }
  })

  it.each(FILES)('%s uses no Node global', (file) => {
    expect(source(file)).not.toMatch(/\b(?:Buffer|process|require|__dirname|__filename)\b/)
  })

  it.each(FILES)('%s imports the SDK statically for types only', (file) => {
    for (const { specifier, typeOnly } of staticImports(source(file))) {
      if (specifier.startsWith('@anthropic-ai/sdk')) expect(typeOnly).toBe(true)
    }
  })

  it('loads the SDK with a dynamic import inside a function, not at module level', () => {
    const text = source('lib/llm/claude.ts')
    const dynamic = [...text.matchAll(/^( *).*import\('(@anthropic-ai\/sdk[^']*)'\)/gm)]

    expect(dynamic.map((m) => m[2])).toEqual([
      '@anthropic-ai/sdk',
      '@anthropic-ai/sdk/helpers/beta/zod',
    ])
    for (const [, indent] of dynamic) expect(indent?.length).toBeGreaterThan(0)
  })
})
