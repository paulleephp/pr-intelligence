export const UNNAMED_AGENT = '(unnamed)'
export const DETACHED_BRANCH = '(detached)'
export const NO_BRANCH = '(none)'
export const DETACHED_HEAD = 'HEAD'

// Bump when a field of AgentResponseRecord is renamed, removed or changes meaning.
export const AGENT_RESPONSE_SCHEMA_VERSION = 1

// Records a request follows: the user turn or tool result before a response, or another response.
export const TURN_RECORD_TYPES: readonly string[] = ['user', 'assistant', 'system']
export const ASSISTANT_TYPE = 'assistant'
// Claude Code's own error and interrupt notices, written as assistant lines; not model responses.
export const SYNTHETIC_MODEL = '<synthetic>'
export const AGENT_NAME_TYPE = 'agent-name'
