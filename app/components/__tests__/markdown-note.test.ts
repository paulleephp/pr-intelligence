/**
 * app/components/_lib/markdown-note.ts describeMarkdown (S7.2-T9): the line under Line changes that
 * stands in for the PR's Markdown files.
 */
import { describe, expect, it } from 'vitest'
import type { MarkdownSummary } from '@/lib/types/diff/markdown'
import { describeMarkdown } from '../_lib/markdown-note'

describe('describeMarkdown', () => {
  it.each<[string, MarkdownSummary, string]>([
    // impulzo/sigi_agrisas#129.
    [
      'the sigi_agrisas#129 example',
      { files: 22, specTools: [{ tool: 'openspec', folders: 4 }] },
      'Not counted: 22 Markdown files, not scanned (OpenSpec: 4 changes)',
    ],
    ['one file, no brackets', { files: 1 }, 'Not counted: 1 Markdown file, not scanned'],
    ['several files, no brackets', { files: 3 }, 'Not counted: 3 Markdown files, not scanned'],
    [
      'one change',
      { files: 2, specTools: [{ tool: 'openspec', folders: 1 }] },
      'Not counted: 2 Markdown files, not scanned (OpenSpec: 1 change)',
    ],
    [
      'Kiro specs',
      { files: 5, specTools: [{ tool: 'kiro', folders: 2 }] },
      'Not counted: 5 Markdown files, not scanned (Kiro: 2 specs)',
    ],
    [
      'one Kiro spec',
      { files: 1, specTools: [{ tool: 'kiro', folders: 1 }] },
      'Not counted: 1 Markdown file, not scanned (Kiro: 1 spec)',
    ],
    [
      'Spec Kit, named without a count',
      { files: 1, specTools: [{ tool: 'spec-kit' }] },
      'Not counted: 1 Markdown file, not scanned (Spec Kit)',
    ],
    [
      'a tool with Markdown outside its change folders',
      { files: 1, specTools: [{ tool: 'openspec' }] },
      'Not counted: 1 Markdown file, not scanned (OpenSpec)',
    ],
    [
      'several tools, in the order given',
      {
        files: 9,
        specTools: [
          { tool: 'openspec', folders: 1 },
          { tool: 'kiro', folders: 2 },
          { tool: 'spec-kit' },
        ],
      },
      'Not counted: 9 Markdown files, not scanned (OpenSpec: 1 change, Kiro: 2 specs, Spec Kit)',
    ],
    [
      'an empty specTools list, as no brackets',
      { files: 2, specTools: [] },
      'Not counted: 2 Markdown files, not scanned',
    ],
  ])('describes %s', (_, markdown, expected) => {
    expect(describeMarkdown(markdown)).toBe(expected)
  })
})
