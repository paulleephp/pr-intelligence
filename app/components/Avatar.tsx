interface AvatarProps {
  /** A GitHub avatar URL. */
  src: string
  alt: string
  /** Width and height in CSS pixels. */
  size: number
  className?: string
}

// GitHub resizes avatars itself with `s=<pixels>`, so each density gets its own URL.
function avatarUrl(src: string, pixels: number): string {
  const url = new URL(src)
  url.searchParams.set('s', String(pixels))
  return url.href
}

export function Avatar({ src, alt, size, className }: AvatarProps) {
  return (
    <img
      src={avatarUrl(src, size)}
      srcSet={`${avatarUrl(src, size * 2)} 2x`}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={className}
    />
  )
}
