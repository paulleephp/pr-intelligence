#!/usr/bin/env node
// `npm run e2e` (S7-T30): the e2e specs against recorded GitHub data (E2E_RECORDINGS=1).
// `npm run e2e -- --live` runs the same specs against real GitHub, with the token in .env.
// Other arguments go to the test runner, e.g. `npm run e2e -- e2e/smoke.spec.ts`.
// Agents may run this with recorded data, stopping it if it hangs; `--live` is the user's only
// (AGENTS.md).

import { spawn } from 'node:child_process'

const args = process.argv.slice(2)
const live = args.includes('--live')
const env = { ...process.env }
if (live) delete env.E2E_RECORDINGS
else env.E2E_RECORDINGS = '1'

const runner = spawn('npx', ['playwright', 'test', ...args.filter((arg) => arg !== '--live')], {
  stdio: 'inherit',
  env,
})
runner.on('exit', (code) => process.exit(code ?? 1))
