import type { SpecTool } from '@/lib/types/diff/markdown'

/**
 * AI spec tools' folders, found by path at the root or in any package (S7.2-T9). Each subfolder of
 * a `units` folder is one OpenSpec change or Kiro spec; archived OpenSpec changes count too. The
 * longer `units` folder comes first, so `archive` itself isn't counted as a change.
 */
export const SPEC_FOLDERS: readonly {
  tool: SpecTool
  folder: string
  units: readonly string[]
}[] = [
  {
    tool: 'openspec',
    folder: 'openspec/',
    units: ['openspec/changes/archive/', 'openspec/changes/'],
  },
  {
    tool: 'kiro',
    folder: '.kiro/specs/',
    units: ['.kiro/specs/'],
  },
  {
    tool: 'spec-kit',
    folder: '.specify/',
    units: [],
  },
]
