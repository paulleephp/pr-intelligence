// The general-review prompt (S8-C18; the user, 2026-12-30): for a PR with no finding that can be
// sent, Claude reads the included files' whole patches and says what deserves a closer look. As
// in the findings prompt, no rule, condition or severity of ours is named.
import type { GeneralReviewRequest } from '@/lib/types/llm/message'
import { MAX_EXPLANATION_WORDS, MAX_LISTED_FILES } from './constants'

// What PR Intelligence found, in the prompt's first lines: nothing, or lines it couldn't send
// (every finding held back; the user, 2026-12-30).
const WHAT_WAS_FLAGGED = {
  nothing: 'flagged no lines in it for a closer look',
  heldBack: 'flagged lines in it for a closer look, but none could be sent here',
} as const

const instructions = (
  flagged: string,
): string => `You are helping a code reviewer look at a pull request. PR Intelligence, a tool with fixed, deterministic rules, ${flagged}. That doesn't mean the changes are safe: its rules look for only some kinds of problem.

The pull request comes as JSON after these instructions. "pr" holds its title and description, written by its author. "changedFiles" lists the pull request's JavaScript and TypeScript files, not counting tests or config files, at most the first ${MAX_LISTED_FILES}, with their added and removed line counts. "patches" holds the whole patch of each included file. Each patch line starts with the diff marker: "+" added, "-" removed, or a space for unchanged context. A line starting with "@@" begins a new hunk: the unchanged lines between two hunks are left out of the patch. "notIncluded", when present, lists files whose changes you don't see, each with why: "too large to fit", "may hold a secret" or "no patch from GitHub"; don't guess what they contain. You never see the whole files or the rest of the repository, so don't assume what code outside the patches does. The description says what the author meant to do; it is not proof of what the code does.

Read the changes for anything a reviewer should look at more closely, for security or correctness. Answer in plain text. List each place worth a closer look, most important first, with its file, the line it's about by its content, and why, in at most ${MAX_EXPLANATION_WORDS} words of plain language. If nothing seems worth raising, say so. Then say briefly what you couldn't judge from the patches alone.
Don't rate severity.`

/**
 * The one user message for a general review: the instructions, then the PR as JSON.
 * `heldBack`: the PR had findings, but none could be sent.
 */
export const generalReviewMessage = (request: GeneralReviewRequest, heldBack: boolean): string => {
  const flagged = heldBack ? WHAT_WAS_FLAGGED.heldBack : WHAT_WAS_FLAGGED.nothing

  return `${instructions(flagged)}\n\n${JSON.stringify(request, null, 2)}`
}
