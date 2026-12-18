// E2: one record per model response from the agents' local Claude Code transcripts, written to
// metrics/agent-responses.jsonl (gitignored) for the agent-dashboard project to analyse.
// Shape: lib/schemas/agent-response.ts. Only usage fields, timestamps and IDs; never prompts or code.
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { createServer } from 'vite'

const OUT_DIR = 'metrics'
const OUT_FILE = 'agent-responses.jsonl'
const SUBAGENTS = 'subagents'
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()

// Claude Code names a project folder after its start folder, with every other character as '-'.
const encode = (path: string) => path.replace(/[^a-zA-Z0-9]/g, '-')

// Every worktree of this repo, plus sibling folders named after the main checkout
// (worktrees removed since), since agents may start their sessions from any of them.
const projectDirs = (): string[] => {
  const projectsRoot = join(homedir(), '.claude', 'projects')
  const mainCheckout = dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir'))
  const worktrees = git('worktree', 'list', '--porcelain')
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => encode(line.slice('worktree '.length)))
  const prefix = encode(mainCheckout)
  const names = readdirSync(projectsRoot).filter(
    (name) => worktrees.includes(name) || name === prefix || name.startsWith(`${prefix}-`),
  )
  return names.map((name) => join(projectsRoot, name))
}

const jsonlIn = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((name) => name.endsWith('.jsonl'))
        .map((name) => join(dir, name))
    : []

const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { parseTranscriptLine } = await vite.ssrLoadModule('/lib/agent-metrics/transcript.ts')
  const { agentNameOf } = await vite.ssrLoadModule('/lib/agent-metrics/collect.ts')
  const { buildResponseRecords, toJsonLines } = await vite.ssrLoadModule(
    '/lib/agent-metrics/collect-all.ts',
  )

  const readRecords = async (file: string) => {
    const records = []
    const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
    for await (const line of lines) {
      const record = line ? parseTranscriptLine(line) : null
      if (record) records.push(record)
    }
    return records
  }

  const files = []
  for (const dir of projectDirs()) {
    const sessions = readdirSync(dir).filter((name) => name.endsWith('.jsonl'))
    for (const session of sessions) {
      const records = await readRecords(join(dir, session))
      files.push({ records, sidechain: false })
      // Subagent transcripts sit in <session>/subagents/ and count toward the session's agent.
      const agent = agentNameOf(records)
      const subagentFiles = jsonlIn(join(dir, basename(session, '.jsonl'), SUBAGENTS))
      for (const file of subagentFiles) {
        files.push({ records: await readRecords(file), agent, sidechain: true })
      }
    }
  }

  const records = buildResponseRecords(files)
  const outDir = join(git('rev-parse', '--show-toplevel'), OUT_DIR)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, OUT_FILE), toJsonLines(records))
  console.log(
    `${records.length} responses from ${files.length} transcripts: ${OUT_DIR}/${OUT_FILE}`,
  )
} catch (error) {
  console.error('Agent metrics failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
