// "Ask Claude" for a PR with no finding that can be sent (S8-C18; the user, 2026-12-30): Claude
// gets the PR's JS/TS files' whole patches for a general review. A file with a secret finding, or
// whose patch may hold one, is never sent. Over MAX_PROMPT_BYTES the prompt is filled up to the
// limit with whole patches, in the PR's order, and a later smaller one may still fit. The prompt
// names every file left out, and why: only the name of a file that may hold a secret (mochi,
// 2026-12-30).
import type {
  NotIncludedFile,
  NotIncludedReason,
  PromptMode,
  PromptSize,
} from '@/lib/types/llm/ask-claude'
import type { GeneralReviewRequest, PrFile, PrText, Snippet } from '@/lib/types/llm/message'
import { MAX_PROMPT_BYTES } from './constants'
import { changedFileList } from './other-files'
import { toPatchLines, withBareHeaders } from './patch-lines'
import { isSendableFile } from './paths'
import { generalReviewMessage } from './prompt-general'
import { patchMayHoldSecret } from './secret-scan'

/** A general review's prompt, or its smallest try's size when not even one patch fits. */
export type GeneralReview =
  | (PromptSize & PromptMode & { prompt: string })
  | (PromptSize & PromptMode & { reason: 'too-large' })

const MODE = 'general-review'

const utf8 = new TextEncoder()

// Why a sendable file can't be sent at all, or null when its patch may go in.
const whyNotSendable = (
  { filename, patch }: PrFile,
  secretFiles: Set<string>,
): NotIncludedReason | null => {
  if (secretFiles.has(filename)) return 'may hold a secret'

  if (!patch) return 'no patch from GitHub'

  return patchMayHoldSecret(toPatchLines(patch), filename) ? 'may hold a secret' : null
}

const toPatch = ({ filename, patch = '' }: PrFile): Snippet => ({
  file: filename,
  text: withBareHeaders(patch),
})

const sizeOf = (prompt: string): PromptSize => ({
  promptBytes: utf8.encode(prompt).length,
  promptChars: prompt.length,
})

// When not even one patch fits: the size of the smallest prompt tried, one patch in it.
const smallestTrySize = (
  candidates: PrFile[],
  promptFor: (included: Set<PrFile>) => string,
): PromptSize => {
  const sizes = candidates.map((file) => sizeOf(promptFor(new Set([file]))))
  const bytes = sizes.map(({ promptBytes }) => promptBytes)

  return sizes[bytes.indexOf(Math.min(...bytes))]
}

/**
 * The general-review prompt for a PR, or null when it has no patch that can be sent.
 * `secretFiles`: the files with a secret finding. `heldBack`: the PR had findings, but none
 * could be sent.
 */
export const buildGeneralReview = (
  pr: PrText,
  files: PrFile[],
  secretFiles: Set<string>,
  heldBack: boolean,
): GeneralReview | null => {
  const sendable = files.filter(({ filename }) => isSendableFile(filename))
  const unsendable = new Map(sendable.map((file) => [file, whyNotSendable(file, secretFiles)]))
  const candidates = sendable.filter((file) => unsendable.get(file) === null)
  if (candidates.length === 0) return null

  // A file with a secret finding isn't in the file list, as in the findings prompt.
  const changedFiles = changedFileList(files.filter(({ filename }) => !secretFiles.has(filename)))

  // Every sendable file that isn't included is listed, in the PR's order, with why.
  const notIncludedOf = (included: Set<PrFile>): NotIncludedFile[] =>
    sendable
      .filter((file) => !included.has(file))
      .map((file) => ({ file: file.filename, reason: unsendable.get(file) ?? 'too large to fit' }))

  const promptFor = (included: Set<PrFile>): string => {
    const notIncluded = notIncludedOf(included)
    const request: GeneralReviewRequest = {
      pr,
      changedFiles,
      patches: [...included].map(toPatch),
      ...(notIncluded.length > 0 && { notIncluded }),
    }

    return generalReviewMessage(request, heldBack)
  }

  // Each try lists every file not yet in as left out, so the last try that fits is the prompt.
  const included = new Set<PrFile>()
  let prompt: string | null = null
  for (const file of candidates) {
    const tried = promptFor(new Set([...included, file]))
    if (sizeOf(tried).promptBytes <= MAX_PROMPT_BYTES) {
      included.add(file)
      prompt = tried
    }
  }

  const notIncluded = notIncludedOf(included)
  const mode: PromptMode = { mode: MODE, ...(notIncluded.length > 0 && { notIncluded }) }
  if (prompt === null) {
    return { reason: 'too-large', ...smallestTrySize(candidates, promptFor), ...mode }
  }

  return { prompt, ...sizeOf(prompt), ...mode }
}
