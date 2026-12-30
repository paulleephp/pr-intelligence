// "Ask Claude" for a PR with no finding that can be sent (S8-C18; the user, 2026-12-30): Claude
// gets the PR's JS/TS files' whole patches for a general review. A patch that may hold a secret is
// never sent. Over MAX_PROMPT_BYTES the prompt is filled up to the limit with whole patches, in
// the PR's order, and a later smaller one may still fit. The prompt names every file left out.
import type { NotIncludedFile, PromptMode, PromptSize } from '@/lib/types/llm/ask-claude'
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

// The files a general review may read: sendable JS/TS files with a patch, in the PR's order.
const readableFiles = (files: PrFile[]): PrFile[] =>
  files.filter(({ filename, patch }) => isSendableFile(filename) && Boolean(patch))

const fileMayHoldSecret = ({ filename, patch = '' }: PrFile): boolean =>
  patchMayHoldSecret(toPatchLines(patch), filename)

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
 * `heldBack`: the PR had findings, but none could be sent.
 */
export const buildGeneralReview = (
  pr: PrText,
  files: PrFile[],
  heldBack: boolean,
): GeneralReview | null => {
  const readable = readableFiles(files)
  const secretFiles = new Set(readable.filter(fileMayHoldSecret))
  const candidates = readable.filter((file) => !secretFiles.has(file))
  if (candidates.length === 0) return null

  const changedFiles = changedFileList(files)

  // Every readable file that isn't included is listed, in the PR's order, with why.
  const notIncludedOf = (included: Set<PrFile>): NotIncludedFile[] =>
    readable
      .filter((file) => !included.has(file))
      .map((file) => ({
        file: file.filename,
        reason: secretFiles.has(file) ? 'may hold a secret' : 'too large to fit',
      }))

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
