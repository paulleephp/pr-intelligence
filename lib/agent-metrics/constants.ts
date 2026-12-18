export const UNNAMED_AGENT = '(unnamed)'
export const DETACHED_BRANCH = '(detached)'
export const NO_BRANCH = '(none)'
export const DETACHED_HEAD = 'HEAD'

// Shared branches and detached work (reviews, docs, between tasks) aren't tasks.
export const NON_TASK_BRANCHES: readonly string[] = [DETACHED_BRANCH, NO_BRANCH, 'staging', 'main']
export const SPRINT_BRANCH = /^sprint-\d+$/
export const P90 = 0.9
export const MS_PER_SECOND = 1000
export const MS_PER_HOUR = 3_600_000

// Records a request follows: the user turn or tool result before a response, or another response.
export const TURN_RECORD_TYPES: readonly string[] = ['user', 'assistant', 'system']
export const ASSISTANT_TYPE = 'assistant'
export const AGENT_NAME_TYPE = 'agent-name'
