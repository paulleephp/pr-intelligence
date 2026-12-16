/**
 * The e2e replay production guard (S7-T30, vite.server.config.mts): the server build defines
 * process.env.E2E_RECORDINGS as undefined, so build/server.js never replays, whatever the server's
 * environment. `npm run dev` (command 'serve') keeps the flag. The replay: github.e2e-replay.test.ts.
 */
import type { ConfigEnv, UserConfig } from 'vite'
import { describe, expect, it } from 'vitest'
import serverConfig from '@/vite.server.config.mjs'

const defineFor = (command: ConfigEnv['command']) => {
  const config = (serverConfig as (env: ConfigEnv) => UserConfig)({ command, mode: 'production' })
  return config.define ?? {}
}

describe('server build guard', () => {
  it('defines E2E_RECORDINGS as undefined in the build', () => {
    expect(defineFor('build')['process.env.E2E_RECORDINGS']).toBe('undefined')
  })

  it('leaves the flag alone for `npm run dev`, so e2e runs can replay', () => {
    expect(defineFor('serve')).not.toHaveProperty(['process.env.E2E_RECORDINGS'])
  })

  it('still defines RELEASE_SHA in both', () => {
    expect(defineFor('build')).toHaveProperty(['process.env.RELEASE_SHA'])
    expect(defineFor('serve')).toHaveProperty(['process.env.RELEASE_SHA'])
  })
})
