import type {
  AgentSummary,
  Distribution,
  MetricsReport,
  TaskSummary,
  TokenCounts,
} from '../types/agent-metrics/metrics'

const NO_VALUE = '-'
const UNITS: [number, string][] = [
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'k'],
]

// A value that rounds up to 1.0 of a unit takes that unit: 999_999 is "1.0M", not "1000.0k".
const ROUNDS_TO_ONE = 0.9995

const compact = (value: number): string => {
  const unit = UNITS.find(([size]) => value >= size * ROUNDS_TO_ONE)
  return unit ? `${(value / unit[0]).toFixed(1)}${unit[1]}` : String(Math.round(value))
}

const fixed = (value: number | null, digits: number): string =>
  value === null ? NO_VALUE : value.toFixed(digits)

const dist = ({ median, p90, mean }: Distribution, digits: number): string =>
  [median, p90, mean].map((value) => fixed(value, digits)).join('/')

const tokenCells = (t: TokenCounts): string[] =>
  [t.input, t.output, t.cacheRead, t.cacheWrite, t.thinking].map(compact)

const row = (cells: string[], widths: number[]): string =>
  cells.map((cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join('  ')

const table = (header: string[], rows: string[][]): string[] => {
  const widths = header.map((_, i) => Math.max(...[header, ...rows].map((r) => r[i].length)))
  return [row(header, widths), ...rows.map((r) => row(r, widths))]
}

const TOKEN_HEADER = ['Input', 'Output', 'Cache rd', 'Cache wr', 'Thinking']
const RESPONSE_HEADER = ['Resp', 'Subagent', ...TOKEN_HEADER, 'Out/resp', 'Sec/resp']

const agentRow = (a: AgentSummary): string[] => [
  a.agent,
  String(a.responses),
  String(a.subagentResponses),
  ...tokenCells(a.tokens),
  dist(a.outputPerResponse, 0),
  dist(a.secondsPerResponse, 1),
  `${Math.round(a.detachedShare * 100)}%`,
]

const taskRow = (t: TaskSummary): string[] => [
  `${t.agent} ${t.branch}`,
  String(t.responses),
  String(t.subagentResponses),
  ...tokenCells(t.tokens),
  dist(t.outputPerResponse, 0),
  dist(t.secondsPerResponse, 1),
  fixed(t.spanHours, 1),
]

/** Plain text for the terminal and metrics/. Only counts, times, agent names and branch names. */
export const formatMetrics = (report: MetricsReport): string => {
  const agentRows = report.agents.map(agentRow)
  const taskRows = report.tasks.map(taskRow)
  return [
    `Generated ${report.generatedAt} from ${report.transcriptFiles} transcript files.`,
    'Distributions are median/p90/mean. Sec/resp is approximate: from the record before a',
    'response to its last line. On a Claude plan, tokens are not billed.',
    '',
    'Per agent (Detached: share of responses from sessions on a detached HEAD)',
    ...table(['Agent', ...RESPONSE_HEADER, 'Detached'], agentRows),
    '',
    'Per task branch: PARTIAL. Only sessions started on a task branch count; the Detached',
    "column above shows each agent's share left out. Hours are wall-clock, idle time included.",
    ...table(['Agent branch', ...RESPONSE_HEADER, 'Hours'], taskRows),
    '',
  ].join('\n')
}
