import type { FileType } from '@/lib/types/diff/file'
import {
  CONFIG_BASENAMES,
  CONFIG_EXTENSIONS,
  DOC_EXTENSIONS,
  DOC_PATHS,
  FRONTEND_EXTENSIONS,
  FRONTEND_PATHS,
} from './constants/file-type'
import { isTestOrFixture, isToolConfig } from './util/file-kind'

const getExtension = (basename: string): string => {
  const dot = basename.lastIndexOf('.')
  return dot > 0 ? basename.slice(dot) : ''
}

export const getFileType = (rawFilename: string): FileType => {
  const path = `/${rawFilename.toLowerCase()}`
  const basename = path.slice(path.lastIndexOf('/') + 1)
  const extension = getExtension(basename)

  if (isTestOrFixture(rawFilename)) {
    return 'tests'
  }

  if (DOC_EXTENSIONS.includes(extension) || DOC_PATHS.some((p) => path.includes(p))) {
    return 'docs'
  }

  if (
    CONFIG_EXTENSIONS.includes(extension) ||
    CONFIG_BASENAMES.includes(basename) ||
    isToolConfig(rawFilename) ||
    basename.startsWith('.env')
  ) {
    return 'config'
  }

  if (FRONTEND_EXTENSIONS.includes(extension) || FRONTEND_PATHS.some((p) => path.includes(p))) {
    return 'frontend'
  }

  return 'backend'
}
