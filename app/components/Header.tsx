import Image from 'next/image'
import { cn } from './_lib/cn'

const REPO_URL = 'https://github.com/paulleephp/pr-intelligence'

export function Header() {
  return (
    <header className="sticky top-0 z-50 mx-[var(--strip)] border-border border-b bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-[calc(1rem-var(--strip))] min-[641px]:px-6">
        <div className="flex items-baseline gap-2.5">
          <Image
            src="/images/logos/mark.svg"
            alt=""
            width={28}
            height={28}
            loading="eager"
            unoptimized
            className="self-center"
          />
          <span
            className={cn(
              // Condensed is loaded in 600 only (D17).
              'font-display font-semibold',
              'whitespace-nowrap text-wordmark text-xl leading-7',
            )}
          >
            PR Intelligence
          </span>
          <span className="hidden text-faint text-xs min-[641px]:inline">
            GitHub PR Analysis Tool
          </span>
        </div>
        <nav className="flex">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-secondary transition-colors hover:text-primary"
          >
            GitHub ↗
          </a>
        </nav>
      </div>
    </header>
  )
}
