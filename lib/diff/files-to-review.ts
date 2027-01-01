import type {
  FileToReview,
  FileToReviewKind,
  MigrationChange,
} from '@/lib/types/diff/files-to-review'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { LOCKFILES } from './constants/blast-radius'
import { DEPENDENCY_MANIFEST_FILENAMES } from './constants/dependency'
import {
  CHANGED_STATUSES,
  DELETED_STATUSES,
  MIGRATION_MODIFIED_STATUSES,
  PRFileStatus,
} from './constants/file'
import { RUNNABLE_EXTENSIONS } from './constants/mode-change'
import { JS_TS_FILE_PATTERN } from './regex/file'
import { RUNNABLE_FOLDER_PATTERN } from './regex/mode-change'
import {
  AUTH_PATHS,
  CI_PATH,
  ENV_FILE_PATTERN,
  INFRASTRUCTURE_PATHS,
  MIGRATION_PATHS,
  REQUIREMENTS_FILENAME_PATTERN,
  SECURITY_PATHS,
} from './regex/paths'
import { basename, extension, hasNoContentChange } from './util/changed-file'
import { isTestOrFixture, isToolConfig } from './util/file-kind'

// Changed files a reviewer may want to open, by path alone: no content is scanned and nothing
// gets a severity. JS/TS files are listed only as config, migration or removed tests; their
// other risks are findings.

interface FileFacts {
  file: ChangedFile
  path: string // lowercased, starting with `/`
  casedPath: string // as given, starting with `/`; the auth and security checks need case
  name: string // the file name, lowercased
  isJsTs: boolean
  isChanged: boolean
}

const matchesAny = (value: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(value))

const migrationChange = (status: string): MigrationChange | null => {
  if (status === PRFileStatus.Added) return 'added'

  if (DELETED_STATUSES.includes(status)) return 'deleted'

  if (MIGRATION_MODIFIED_STATUSES.includes(status)) return 'modified'

  return null
}

const isDependencyFile = (name: string): boolean =>
  DEPENDENCY_MANIFEST_FILENAMES.includes(name) ||
  LOCKFILES.has(name) ||
  REQUIREMENTS_FILENAME_PATTERN.test(name)

// A script by extension, or a file with no extension in a bin, scripts or hook folder.
const isScript = ({ file, path }: FileFacts): boolean => {
  const ext = extension(file.filename)
  return RUNNABLE_EXTENSIONS.has(ext) || (ext === '' && RUNNABLE_FOLDER_PATTERN.test(path))
}

// GitHub sends no file modes, so a runnable file modified with no content change is likely a
// `chmod`. Any extension counts in a bin, scripts or hook folder, as R018 did.
const isLikelyPermissionChange = ({ file, path }: FileFacts): boolean =>
  file.status === PRFileStatus.Modified &&
  hasNoContentChange(file) &&
  (RUNNABLE_EXTENSIONS.has(extension(file.filename)) || RUNNABLE_FOLDER_PATTERN.test(path))

const pathKinds = (facts: FileFacts): FileToReviewKind[] => {
  const { path, casedPath, name, isJsTs, isChanged, file } = facts
  const kinds: FileToReviewKind[] = []
  if (isChanged && isToolConfig(file.filename)) kinds.push('config')
  if (DELETED_STATUSES.includes(file.status) && isTestOrFixture(file.filename)) kinds.push('tests')
  if (isJsTs || !isChanged) return kinds

  if (isDependencyFile(name)) kinds.push('dependencies')
  if (ENV_FILE_PATTERN.test(name)) kinds.push('env')
  if (CI_PATH.test(path)) kinds.push('ci')
  if (matchesAny(path, INFRASTRUCTURE_PATHS)) kinds.push('infrastructure')
  if (matchesAny(casedPath, AUTH_PATHS)) kinds.push('auth')
  if (matchesAny(casedPath, SECURITY_PATHS)) kinds.push('security')
  return kinds
}

const fileEntries = (file: ChangedFile): FileToReview[] => {
  const { filename, status } = file
  const facts: FileFacts = {
    file,
    path: `/${filename.toLowerCase()}`,
    casedPath: `/${filename}`,
    name: basename(filename).toLowerCase(),
    isJsTs: JS_TS_FILE_PATTERN.test(filename),
    isChanged: CHANGED_STATUSES.includes(status),
  }
  const entries: FileToReview[] = []

  const change = matchesAny(facts.path, MIGRATION_PATHS) ? migrationChange(status) : null
  if (change) entries.push({ filename, kind: 'migration', change })

  entries.push(...pathKinds(facts).map((kind) => ({ filename, kind })))

  if (!facts.isJsTs) {
    if (isLikelyPermissionChange(facts)) {
      entries.push({ filename, kind: 'script', likelyPermissionChange: true })
    } else if (facts.isChanged && isScript(facts)) {
      entries.push({ filename, kind: 'script' })
    }
  }
  return entries
}

export const getFilesToReview = (changedFiles: ChangedFile[]): FileToReview[] =>
  changedFiles.flatMap(fileEntries)
