#!/usr/bin/env node
// `pnpm run e2e`: the e2e specs against recorded GitHub data (E2E_RECORDINGS=1): the synthetic
// recordings in e2e/synthetic/ (`pnpm run e2e:generate`). `--recorded` replays the recordings of
// real fixture PRs instead (`pnpm run e2e:record`, in the main checkout), and
// `pnpm run e2e --live` runs the same specs against real GitHub, with the token in .env. Other
// arguments go to the test runner, e.g. `pnpm run e2e e2e/analyze.spec.ts`. pnpm passes a `--`
// through to the script, so one is dropped, for anyone still typing npm's `-- --live`. Agents may
// run this with recorded data, stopping it if it hangs; `--live` is the user's only (AGENTS.md).

import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { constants } from 'node:os'
import { fileURLToPath } from 'node:url'

// Playwright's CLI, run with this Node. Not `pnpm exec`: on Ctrl+C pnpm kills its child before
// Playwright has stopped the dev server, so the next run finds the port still in use.
const PLAYWRIGHT_CLI = createRequire(import.meta.url).resolve('@playwright/test/cli')

// Shells report a run killed by a signal as 128 plus the signal's number (130 for Ctrl+C).
const SIGNAL_EXIT_BASE = 128

const SYNTHETIC_DIR = fileURLToPath(new URL('../e2e/synthetic', import.meta.url))
const OWN_FLAGS = ['--live', '--recorded']

const given = process.argv.slice(2)
const args = given[0] === '--' ? given.slice(1) : given
const live = args.includes('--live')
const recorded = args.includes('--recorded')
const env = { ...process.env }
if (live) delete env.E2E_RECORDINGS
else env.E2E_RECORDINGS = '1'
// A directory set by hand wins.
if (!live && !recorded) env.E2E_RECORDINGS_DIR ??= SYNTHETIC_DIR

const runner = spawn(
  process.execPath,
  [PLAYWRIGHT_CLI, 'test', ...args.filter((arg) => !OWN_FLAGS.includes(arg))],
  {
    stdio: 'inherit',
    env,
  },
)
// Ctrl+C reaches Playwright straight from the terminal, and it then shuts down gracefully
// (stops the tests, closes browsers, stops the dev server). Stay alive until it is done, so
// the prompt doesn't come back early. Don't pass SIGINT on: Playwright would count it as a
// second Ctrl+C and quit at once, leaving the dev server running.
process.on('SIGINT', () => {})
// A plain `kill` reaches only this process, so pass it on.
process.on('SIGTERM', () => runner.kill('SIGTERM'))
runner.on('exit', (code, signal) =>
  process.exit(code ?? (signal ? SIGNAL_EXIT_BASE + constants.signals[signal] : 1)),
)
