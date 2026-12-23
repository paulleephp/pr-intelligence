import { HTTP_STATUS } from '@/lib/constants'
import { analyzeDiff, summarizePr } from '@/lib/diff/core'
import type {
  ChangedFile,
  ChangedFileSummary,
  ErrorResponse,
  PRAnalysisResponse,
} from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metdata'
import { fetchChangedFileCount, fetchChangedFiles, fetchPRMetadata } from '../client'
import { GITHUB_ERROR_MESSAGES, MAX_CHANGED_FILES } from '../constants'
import { toGitHubErrorResponse } from '../errors'

// The page doesn't read the diffs, and they were most of the response (S7.2-T6).
const toSummary = ({
  filename,
  status,
  additions,
  deletions,
}: ChangedFile): ChangedFileSummary => ({
  filename,
  status,
  additions,
  deletions,
})

export async function getPRMetadata(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<PRMetadata | ErrorResponse> {
  try {
    return await fetchPRMetadata(owner, repo, prNumber)
  } catch (error) {
    return toGitHubErrorResponse(error)
  }
}

export async function getFullPRAnalysis(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<PRAnalysisResponse | ErrorResponse> {
  try {
    const fileCount = await fetchChangedFileCount(owner, repo, prNumber)
    if (fileCount > MAX_CHANGED_FILES) {
      return { error: GITHUB_ERROR_MESSAGES.TOO_MANY_FILES, status: HTTP_STATUS.BAD_REQUEST }
    }

    const changedFiles = await fetchChangedFiles(owner, repo, prNumber)
    const prChangeSummary = summarizePr(changedFiles)
    const analysis = analyzeDiff(changedFiles)
    return { changedFiles: changedFiles.map(toSummary), prChangeSummary, analysis }
  } catch (error) {
    return toGitHubErrorResponse(error)
  }
}
