/**
 * fillTemplate: a prompt template's text after its `//` header and blank line, with each
 * `{{gap}}` filled, and an error on a gap with no value, a value with no gap or a file that
 * doesn't open with the header. The real templates are checked in llm.templates.files.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { fillTemplate } from '@/lib/llm/template'

const HEADER = '// A test template.\n// Any change raises its version.\n\n'

const getTemplate = (text: string): string => `${HEADER}${text}\n`

describe('fillTemplate', () => {
  it('returns the text after the header, without the final newline', () => {
    expect(fillTemplate(getTemplate('Plain text.'), {})).toBe('Plain text.')
  })

  it('drops only one final newline, and keeps blank lines inside the text', () => {
    const text = 'First.\n\nSecond.\n'

    expect(fillTemplate(getTemplate(text), {})).toBe(text)
  })

  it('keeps a file with no final newline whole', () => {
    expect(fillTemplate(`${HEADER}No newline.`, {})).toBe('No newline.')
  })

  it('fills each gap, numbers as digits', () => {
    const template = getTemplate('At most {{words}} words, {{tone}}.')

    expect(fillTemplate(template, { words: 80, tone: 'plainly' })).toBe(
      'At most 80 words, plainly.',
    )
  })

  it('fills a gap that appears twice with the same value', () => {
    expect(fillTemplate(getTemplate('{{n}} and {{n}}'), { n: 3 })).toBe('3 and 3')
  })

  it('fills a gap with an empty string', () => {
    expect(fillTemplate(getTemplate('area{{cap}};'), { cap: '' })).toBe('area;')
  })

  it('leaves single braces alone, as in JSON', () => {
    const json = '{"findings": [{"id": "<id>"}]}'

    expect(fillTemplate(getTemplate(json), {})).toBe(json)
  })

  it(`puts a value in as it is, even with $ patterns or braces in it`, () => {
    const template = getTemplate('Say {{value}}.')

    expect(fillTemplate(template, { value: '$& $1 $$' })).toBe('Say $& $1 $$.')
    expect(fillTemplate(template, { value: '{{value}}' })).toBe('Say {{value}}.')
  })

  describe('throws', () => {
    it('on a gap with no value', () => {
      expect(() => fillTemplate(getTemplate('At most {{words}} words.'), {})).toThrow(
        `No value for the template's gap {{words}}`,
      )
    })

    it(`on a gap named like an object's own methods`, () => {
      expect(() => fillTemplate(getTemplate('{{toString}}'), {})).toThrow(
        `No value for the template's gap {{toString}}`,
      )
    })

    it('on a value with no gap', () => {
      expect(() => fillTemplate(getTemplate('No gaps.'), { words: 80 })).toThrow(
        'No gap for words in the template',
      )
    })

    it('on several values with no gap, naming each', () => {
      expect(() => fillTemplate(getTemplate('{{a}}'), { a: 1, b: 2, c: 3 })).toThrow(
        'No gap for b, c in the template',
      )
    })

    it.each([
      ['no header', 'Text at once.\n'],
      ['no blank line after the header', '// Header.\nText.\n'],
      ['a header only, with no newline', '// Header.'],
      ['an empty file', ''],
      ['a blank line before the header', '\n// Header.\n\nText.\n'],
      ['a header indented', ' // Header.\n\nText.\n'],
    ])('on a file with %s', (_, file) => {
      expect(() => fillTemplate(file, {})).toThrow(
        'A prompt template needs a // header and a blank line before its text',
      )
    })

    // A header-only file's final newline reads as the blank line, so what's missing is the text.
    it.each([
      ['a header and blank line', '// Header.\n\n'],
      ['a header and its final newline', '// Header.\n'],
    ])('on %s with no text after them', (_, file) => {
      expect(() => fillTemplate(file, {})).toThrow('A prompt template needs text after its header')
    })
  })
})
