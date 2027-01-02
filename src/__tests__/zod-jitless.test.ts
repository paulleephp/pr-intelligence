/**
 * Zod checks whether `Function` works when it builds its first object schema, and the CSP blocks
 * `Function`. This file imports nothing else, so no schema is built before the test's own.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('Zod without Function', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it(`main.tsx imports './zod-jitless' first`, () => {
    const main = readFileSync(join(process.cwd(), 'src/main.tsx'), 'utf8')
    const imports = main.match(/^import .+$/gm) ?? []

    expect(imports[0]).toBe(`import './zod-jitless'`)
  })

  it('builds and parses an object schema without calling Function', async () => {
    const calls: unknown[][] = []
    const RealFunction = Function
    const recordingFunction = new Proxy(RealFunction, {
      construct: (target, args) => {
        calls.push(args)

        return Reflect.construct(target, args)
      },
      apply: (target, self, args) => {
        calls.push(args)

        return Reflect.apply(target, self, args)
      },
    })
    vi.stubGlobal('Function', recordingFunction)

    await import('../zod-jitless')
    const { z } = await import('zod')
    const schema = z.object({ name: z.string() })

    expect(schema.parse({ name: 'a' })).toEqual({ name: 'a' })
    expect(z.config().jitless).toBe(true)
    expect(calls).toEqual([])
  })
})
