import type { MarkdownSummary, SpecTool } from '@/lib/types/diff/markdown'
import { pluralize } from './format'

// Spec Kit has no folder per change, so it is named without a count.
const SPEC_TOOL_NAMES: Record<SpecTool, { name: string; folder?: string }> = {
  openspec: { name: 'OpenSpec', folder: 'change' },
  kiro: { name: 'Kiro', folder: 'spec' },
  'spec-kit': { name: 'Spec Kit' },
}

/** "Not counted: 22 Markdown files, not scanned (OpenSpec: 4 changes)" (S7.2-T9). */
export const describeMarkdown = ({ files, specTools = [] }: MarkdownSummary): string => {
  const tools = specTools
    .map(({ tool, folders }) => {
      const { name, folder } = SPEC_TOOL_NAMES[tool]
      return folders && folder ? `${name}: ${pluralize(folders, folder)}` : name
    })
    .join(', ')
  const note = `Not counted: ${pluralize(files, 'Markdown file')}, not scanned`
  return tools ? `${note} (${tools})` : note
}
