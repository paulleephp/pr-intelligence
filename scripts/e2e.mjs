#!/usr/bin/env node
// `pnpm run e2e` (S7-T30): the e2e specs against recorded GitHub data (E2E_RECORDINGS=1).
// `pnpm run e2e --live` runs the same specs against real GitHub, with the token in .env.
// Other arguments go to the test runner, e.g. `pnpm run e2e e2e/smoke.spec.ts`. pnpm passes a
// `--` through to the script, so one is dropped, for anyone still typing npm's `-- --live`.
// Agents may run this with recorded data, stopping it if it hangs; `--live` is the user's only
// (AGENTS.md).

import { spawn } from 'node:child_process'

const given = process.argv.slice(2)
const args = given[0] === '--' ? given.slice(1) : given
const live = args.includes('--live')
const env = { ...process.env }
if (live) delete env.E2E_RECORDINGS
else env.E2E_RECORDINGS = '1'

const runner = spawn(
  'pnpm',
  ['exec', 'playwright', 'test', ...args.filter((arg) => arg !== '--live')],
  {
    stdio: 'inherit',
    env,
  },
)
runner.on('exit', (code) => process.exit(code ?? 1))
