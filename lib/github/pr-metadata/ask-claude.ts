// GET /api/pr/ask-claude's work (S7-T3): the PR is fetched again and the prompt built here, on our
// server, so every exclusion and the secret scan run before any code reaches the browser.
import { HTTP_STATUS } from '@/lib/constants'
import { analyzeDiff } from '@/lib/diff/core'
import { ASK_CLAUDE_PROMPT_VERSION, buildAskClaude } from '@/lib/llm/ask-claude'
import type {
  AskClaudePromptResponse,
  AskClaudeReason,
  AskClaudeRefusal,
} from '@/lib/types/llm/ask-claude'
import type { ErrorResponse } from '@/lib/types/pr/metadata'
import { fetchChangedFiles, fetchPullForAnalysis } from '../client'
import { GITHUB_ERROR_MESSAGES, MAX_CHANGED_FILES } from '../constants'
import { toGitHubErrorResponse } from '../errors'

const refusal = (reason: AskClaudeReason): AskClaudeRefusal => ({ reason })

/** The prompt for a PR, why there is none, or GitHub's error. */
export async function getAskClaudePrompt(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<AskClaudePromptResponse | AskClaudeRefusal | ErrorResponse> {
  try {
    const pull = await fetchPullForAnalysis(owner, repo, prNumber)
    // A private repository's code never goes in a prompt: refused before any file is fetched.
    if (pull.isPrivate) return refusal('private-repo')

    if (pull.changedFiles > MAX_CHANGED_FILES) {
      return { error: GITHUB_ERROR_MESSAGES.TOO_MANY_FILES, status: HTTP_STATUS.BAD_REQUEST }
    }

    const changedFiles = await fetchChangedFiles(owner, repo, prNumber)
    const { aggregate } = analyzeDiff(changedFiles)
    const askClaude = buildAskClaude(pull, changedFiles, aggregate.findings, pull.isPrivate)
    if (!('prompt' in askClaude)) return refusal(askClaude.reason)

    const { prompt, promptBytes, promptChars } = askClaude
    return { prompt, promptBytes, promptChars, promptVersion: ASK_CLAUDE_PROMPT_VERSION }
  } catch (error) {
    return toGitHubErrorResponse(error)
  }
}
