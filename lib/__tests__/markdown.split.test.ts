/**
 * lib/diff/markdown.ts splitMarkdown (S7.2-T9): Markdown files leave the review and every count,
 * and one summary stands in for them. Absent things are left out, never null or 0. Spec folders:
 * markdown.spec-tools.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { splitMarkdown } from '@/lib/diff/markdown'

const file = (filename: string) => ({ filename, additions: 1 })

describe('splitMarkdown', () => {
  it('takes the Markdown files out and counts them, keeping the rest in order', () => {
    const files = ['src/a.ts', 'README.md', 'lib/b.ts', 'docs/guide.mdx'].map(file)

    expect(splitMarkdown(files)).toEqual({
      files: [file('src/a.ts'), file('lib/b.ts')],
      markdown: { files: 2 },
    })
  })

  it('returns the very same file objects, with every field', () => {
    const ts = { filename: 'src/a.ts', additions: 3, patch: '+x' }

    expect(splitMarkdown([ts, file('a.md')]).files[0]).toBe(ts)
  })

  it.each([
    ['no files', []],
    ['no Markdown', ['src/a.ts', 'notes.txt', 'docs/setup.rst']],
  ])('leaves markdown out for %s', (_, names) => {
    const result = splitMarkdown(names.map(file))

    expect(result).not.toHaveProperty('markdown')
    expect(result.files).toHaveLength(names.length)
  })

  // banh-mi's case: an all-Markdown PR leaves nothing to review.
  it('leaves an empty file list when every file is Markdown', () => {
    expect(splitMarkdown(['README.md', 'CHANGELOG.md'].map(file))).toEqual({
      files: [],
      markdown: { files: 2 },
    })
  })

  // banh-mi's case.
  it.each(['README.MD', 'Guide.Md', 'page.MDX'])('counts %s, in any case, as Markdown', (name) => {
    expect(splitMarkdown([file(name)])).toEqual({ files: [], markdown: { files: 1 } })
  })

  it.each(['notes.markdown', 'src/md.ts', 'a.md.ts', 'README.md.bak', 'docs/md', 'src/cmd'])(
    'keeps %s, which is not a .md or .mdx file',
    (name) => {
      expect(splitMarkdown([file(name)])).toEqual({ files: [file(name)] })
    },
  )

  it('names no spec tool for Markdown outside spec folders', () => {
    const { markdown } = splitMarkdown(['README.md', 'docs/specs/a.md', 'changes/x/a.md'].map(file))

    expect(markdown).toEqual({ files: 3 })
    expect(markdown).not.toHaveProperty('specTools')
  })

  // Only Markdown is taken out; other files in a spec folder are reviewed as usual.
  it('keeps a non-Markdown file inside a spec folder, which then names no tool', () => {
    const yaml = file('openspec/changes/add-x/config.yaml')

    expect(splitMarkdown([yaml])).toEqual({ files: [yaml] })
  })
})
