/**
 * Avatar (S7-T15 V3): a plain <img> in place of next/image and its loader. Our server has no
 * /_next/image, so every URL points straight at GitHub, which resizes the avatar with `s=<pixels>`.
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from '../Avatar'

const AVATAR = 'https://avatars.githubusercontent.com/u/123'

const avatar = (src: string, size = 24) =>
  render(<Avatar src={src} alt="user" size={size} />).container.querySelector('img')

describe('Avatar', () => {
  // PRSummary's avatar is 24 px: GitHub sends 24 for 1x screens and 48 for 2x.
  it('asks GitHub for the size and for twice the size on 2x screens', () => {
    const img = avatar(AVATAR)

    expect(img).toHaveAttribute('src', `${AVATAR}?s=24`)
    expect(img).toHaveAttribute('srcset', `${AVATAR}?s=48 2x`)
    expect(img).toHaveAttribute('width', '24')
    expect(img).toHaveAttribute('height', '24')
    expect(img).toHaveAttribute('alt', 'user')
  })

  it.each([
    ['keeps another query parameter', `${AVATAR}?v=4`, `${AVATAR}?v=4&s=24`],
    [
      'replaces an existing size, not adding a second one',
      `${AVATAR}?s=460&v=4`,
      `${AVATAR}?s=24&v=4`,
    ],
  ])('%s', (_, src, expected) => {
    expect(avatar(src)).toHaveAttribute('src', expected)
  })

  it('points at GitHub, never at /_next/image', () => {
    const img = avatar(`${AVATAR}?v=4`)
    const url = new URL(img?.getAttribute('src') ?? '')

    expect(url.origin).toBe('https://avatars.githubusercontent.com')
    expect(url.pathname).toBe('/u/123')
    expect(img?.getAttribute('srcset')).not.toContain('/_next/image')
  })
})
