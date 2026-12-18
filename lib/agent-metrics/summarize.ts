import type {
  AgentResponse,
  AgentSummary,
  MetricsReport,
  TaskSummary,
} from '../types/agent-metrics/metrics'
import {
  DETACHED_BRANCH,
  MS_PER_HOUR,
  MS_PER_SECOND,
  NON_TASK_BRANCHES,
  SPRINT_BRANCH,
} from './constants'
import { addTokens, distribution, emptyTokens } from './stats'

const groupBy = (responses: AgentResponse[], key: (r: AgentResponse) => string) => {
  const groups = new Map<string, AgentResponse[]>()
  for (const response of responses) {
    const id = key(response)
    groups.set(id, [...(groups.get(id) ?? []), response])
  }
  return groups
}

const totals = (responses: AgentResponse[]) => {
  const tokens = responses.reduce((sum, r) => addTokens(sum, r.tokens), emptyTokens())
  const outputs = responses.map((r) => r.tokens.output)
  const seconds = responses.flatMap((r) =>
    r.latencyMs === null ? [] : [r.latencyMs / MS_PER_SECOND],
  )
  const subagentResponses = responses.filter((r) => r.sidechain).length
  return {
    responses: responses.length,
    subagentResponses,
    tokens,
    outputPerResponse: distribution(outputs),
    secondsPerResponse: distribution(seconds),
  }
}

// Wall-clock time from the first to the last response on the branch, idle time included.
const spanHours = (responses: AgentResponse[]): number => {
  const first = responses.reduce((min, r) => Math.min(min, r.start), Number.POSITIVE_INFINITY)
  const last = responses.reduce((max, r) => Math.max(max, r.end), Number.NEGATIVE_INFINITY)
  return (last - first) / MS_PER_HOUR
}

const summarizeTask = (responses: AgentResponse[]): TaskSummary => {
  const { agent, branch } = responses[0]
  return { agent, branch, ...totals(responses), spanHours: spanHours(responses) }
}

const isTaskBranch = (branch: string): boolean =>
  !NON_TASK_BRANCHES.includes(branch) && !SPRINT_BRANCH.test(branch)

const summarizeAgent = (agent: string, responses: AgentResponse[]): AgentSummary => {
  const detached = responses.filter((r) => r.branch === DETACHED_BRANCH).length
  const detachedShare = detached / responses.length
  return { agent, ...totals(responses), detachedShare }
}

/**
 * Totals per agent, and rows per task branch. A response's branch is its session's start folder's,
 * and most sessions start in the detached main checkout (#182), so the task rows are partial.
 * Subagent responses count toward the agent that ran them.
 */
export const summarize = (responses: AgentResponse[], transcriptFiles: number): MetricsReport => {
  const byTask = groupBy(responses, (r) => `${r.agent}\u0000${r.branch}`)
  const tasks = [...byTask.values()]
    .map(summarizeTask)
    .filter(({ branch }) => isTaskBranch(branch))
    .sort((a, b) => a.agent.localeCompare(b.agent) || a.branch.localeCompare(b.branch))
  const byAgent = groupBy(responses, (r) => r.agent)
  const agents = [...byAgent.entries()]
    .map(([agent, own]) => summarizeAgent(agent, own))
    .sort((a, b) => a.agent.localeCompare(b.agent))
  const generatedAt = new Date().toISOString()
  return { generatedAt, transcriptFiles, agents, tasks }
}
