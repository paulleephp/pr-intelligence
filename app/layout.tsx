import type { Metadata } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Condensed } from 'next/font/google'
import './globals.css'

// Served from our own site by next/font; globals.css maps them to font-sans,
// font-display and font-mono. Weights as in design/css/tokens.css (D5); one weight each for
// Condensed and Mono (D17), so nothing may ask for Condensed 700 or Mono 500.
const plexSans = IBM_Plex_Sans({
  variable: '--font-plex-sans',
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
})
const plexCondensed = IBM_Plex_Sans_Condensed({
  variable: '--font-plex-condensed',
  weight: ['600'],
  subsets: ['latin'],
})
const plexMono = IBM_Plex_Mono({
  variable: '--font-plex-mono',
  weight: ['400'],
  subsets: ['latin'],
})

const FONT_VARIABLES = `${plexSans.variable} ${plexCondensed.variable} ${plexMono.variable}`

export const metadata: Metadata = {
  title: 'PR Intelligence - GitHub Pull Request Analyzer',
  description:
    'Automate PR review investigation. Understand what changed, where it spreads, and which changes deserve a closer look.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${FONT_VARIABLES} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}
