"use client";

import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 mx-[var(--strip)] border-border border-b bg-card">
      <div className="mx-auto max-w-7xl px-[calc(1rem-var(--strip))] min-[641px]:px-6">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap font-bold font-display text-wordmark text-xl">
              🚀 PR Intelligence
            </span>
            <span className="hidden text-faint text-xs min-[641px]:inline">
              GitHub PR Analysis Tool
            </span>
          </div>
          <nav className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="font-medium text-secondary transition-colors hover:text-primary"
            >
              Dashboard
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-secondary transition-colors hover:text-primary"
            >
              GitHub ↗
            </a>
          </nav>
        </div>
      </div>
    </header>
  );
}
