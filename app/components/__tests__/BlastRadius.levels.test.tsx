/**
 * BlastRadiusSection: the overall level badge beside the heading, and the files and modules
 * badges in BlastRadiusDetails (S4-T2; split in two by S7-T9).
 */
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BlastRadiusLevel } from '@/lib/types/diff/blast-radius'
import { SEVERITY_STYLES } from '../_lib/severity'
import {
  BASE_BLAST_RADIUS,
  overallBadge,
  renderDetails,
  renderSection,
  rowBadge,
} from './blast-radius-utils'

const { fileCount, spread } = BASE_BLAST_RADIUS

describe('BlastRadiusSection', () => {
  describe('levels', () => {
    // The engine sets the overall level to the higher of the two rows. The rows differ in most
    // cases, so a badge that reads the wrong field fails.
    it.each<[BlastRadiusLevel, BlastRadiusLevel, BlastRadiusLevel, string[]]>([
      ['contained', 'contained', 'contained', ['Contained', 'Contained', 'Contained']],
      ['moderate', 'moderate', 'contained', ['Moderate', 'Moderate', 'Contained']],
      ['moderate', 'contained', 'moderate', ['Moderate', 'Contained', 'Moderate']],
      ['wide', 'wide', 'moderate', ['Wide', 'Wide', 'Moderate']],
      ['wide', 'contained', 'wide', ['Wide', 'Contained', 'Wide']],
    ])(
      'shows overall %s, files %s and modules %s as text badges',
      (level, files, modules, expected) => {
        renderSection({
          level,
          fileCount: { ...fileCount, level: files },
          spread: { ...spread, level: modules },
        })

        expect(
          [overallBadge(), rowBadge('Files'), rowBadge('Modules')].map((el) => el?.textContent),
        ).toEqual(expected)
      },
    )

    // S7-T9: the heading and overall level are the section's; the details have only rows.
    // S7-T40: their only heading is the "Summary" sub-heading above the rows.
    it('leaves the heading and overall level out of the details on their own', () => {
      renderDetails({ level: 'wide' })

      expect(screen.getAllByRole('heading').map((h) => [h.tagName, h.textContent])).toEqual([
        ['H3', 'Summary'],
      ])
      expect(screen.queryByText('Wide')).toBeNull()
    })

    it('gives the tests row no level badge', () => {
      renderSection()

      expect(rowBadge('Tests')).toBeNull()
    })

    // S4-T2: levels use the neutral `none` badge, never a severity color. Since S6-T1 the severity
    // colors are the sev-critical, sev-high, sev-medium and sev-low theme tokens.
    it('draws every level badge in the neutral style, with no severity color', () => {
      renderSection({
        level: 'wide',
        fileCount: { ...fileCount, level: 'wide' },
        spread: { ...spread, level: 'wide' },
      })
      const badges = screen.getAllByText('Wide')

      expect(badges).toHaveLength(3)
      for (const badge of badges) {
        expect(badge).toHaveClass(...SEVERITY_STYLES.none.badge.split(' '))
        expect(badge.className).not.toMatch(/\bsev-(?:critical|high|medium|low)\b/)
      }
    })
  })
})
