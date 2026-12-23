/**
 * lib/diff/markdown.ts splitMarkdown (S7.2-T9): the AI spec tools named in the Markdown summary,
 * found by path only (lib/diff/constants/spec-folders.ts). OpenSpec changes and Kiro specs are
 * counted by folder; Spec Kit, and a tool with no Markdown in such a folder, are named without a count.
 */
import { describe, expect, it } from 'vitest'
import { splitMarkdown } from '@/lib/diff/markdown'

const specTools = (...names: string[]) =>
  splitMarkdown(names.map((filename) => ({ filename }))).markdown?.specTools

describe('splitMarkdown: spec tools', () => {
  // The shape of impulzo/sigi_agrisas#129: several files per change.
  it('counts OpenSpec changes by folder, not by file', () => {
    expect(
      specTools(
        'openspec/changes/add-login/proposal.md',
        'openspec/changes/add-login/tasks.md',
        'openspec/changes/add-login/specs/auth/spec.md',
        'openspec/changes/fix-export/design.md',
      ),
    ).toEqual([{ tool: 'openspec', folders: 2 }])
  })

  // banh-mi's case.
  it('counts an archived change, but not a file directly in archive/', () => {
    expect(specTools('openspec/changes/archive/2026-01-02-old/tasks.md')).toEqual([
      { tool: 'openspec', folders: 1 },
    ])
    expect(specTools('openspec/changes/archive/README.md')).toEqual([{ tool: 'openspec' }])
  })

  it('counts archived and open changes together, never archive/ itself', () => {
    expect(
      specTools(
        'openspec/changes/archive/2026-01-02-old/tasks.md',
        'openspec/changes/archive/2026-01-03-older/tasks.md',
        'openspec/changes/new/tasks.md',
      ),
    ).toEqual([{ tool: 'openspec', folders: 3 }])
  })

  it.each([
    ['in openspec/specs/', 'openspec/specs/auth/spec.md'],
    ['directly in openspec/changes/', 'openspec/changes/README.md'],
    ['directly in openspec/', 'openspec/project.md'],
  ])('names OpenSpec without a count for Markdown only %s', (_, path) => {
    expect(specTools(path)).toEqual([{ tool: 'openspec' }])
  })

  it('counts Kiro specs by folder, and names Kiro without one for a file directly in specs/', () => {
    expect(
      specTools(
        '.kiro/specs/login/requirements.md',
        '.kiro/specs/login/design.md',
        '.kiro/specs/b/tasks.md',
      ),
    ).toEqual([{ tool: 'kiro', folders: 2 }])
    expect(specTools('.kiro/specs/README.md')).toEqual([{ tool: 'kiro' }])
  })

  it('names Spec Kit without a count, however many folders it has', () => {
    expect(specTools('.specify/memory/constitution.md', '.specify/templates/plan.md')).toEqual([
      { tool: 'spec-kit' },
    ])
  })

  describe('inside packages', () => {
    it.each([
      ['a package', 'apps/web/openspec/changes/add-x/tasks.md', 'openspec'],
      ['a deep package', 'a/b/c/.kiro/specs/login/design.md', 'kiro'],
    ])('finds the folder in %s', (_, path, tool) => {
      expect(specTools(path)).toEqual([{ tool, folders: 1 }])
    })

    // banh-mi's case: a change is its full path, so the same name in two places is two changes.
    it('counts the same change name in two packages, or a package and the root, as 2', () => {
      expect(
        specTools(
          'packages/a/openspec/changes/add-x/tasks.md',
          'packages/b/openspec/changes/add-x/tasks.md',
        ),
      ).toEqual([{ tool: 'openspec', folders: 2 }])
      expect(
        specTools('openspec/changes/add-x/tasks.md', 'packages/a/openspec/changes/add-x/tasks.md'),
      ).toEqual([{ tool: 'openspec', folders: 2 }])
    })
  })

  // The folder must start the path or follow a `/`.
  it.each([
    'myopenspec/changes/add-x/tasks.md',
    'src/not.kiro/specs/login/design.md',
    'x.specify/notes.md',
    '.kiro/steering/style.md',
    'specs/001-login/spec.md',
  ])('names no tool for %s', (path) => {
    expect(specTools(path)).toBeUndefined()
  })

  it('finds the folders in any case', () => {
    expect(specTools('OpenSpec/Changes/Add-X/Proposal.MD', '.Kiro/Specs/Login/Design.md')).toEqual([
      { tool: 'openspec', folders: 1 },
      { tool: 'kiro', folders: 1 },
    ])
  })

  it('lists the tools in a fixed order (OpenSpec, Kiro, Spec Kit), whatever the file order', () => {
    expect(
      specTools(
        '.specify/memory/constitution.md',
        '.kiro/specs/login/design.md',
        'openspec/changes/add-x/tasks.md',
      ),
    ).toEqual([
      { tool: 'openspec', folders: 1 },
      { tool: 'kiro', folders: 1 },
      { tool: 'spec-kit' },
    ])
  })

  it('counts every Markdown file, spec folders and others alike', () => {
    const { markdown } = splitMarkdown(
      ['README.md', 'openspec/changes/a/tasks.md', 'openspec/changes/a/design.md'].map(
        (filename) => ({
          filename,
        }),
      ),
    )

    expect(markdown).toEqual({ files: 3, specTools: [{ tool: 'openspec', folders: 1 }] })
  })
})
