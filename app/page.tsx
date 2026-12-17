import { cn } from './components/_lib/cn'
import { PAGE_WRAP } from './components/_lib/surfaces'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { PRAnalyzer } from './components/PRAnalyzer'

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className={cn('flex-1 pt-6 pb-12 min-[641px]:pt-12', PAGE_WRAP)}>
        <div className="space-y-4 text-center min-[641px]:space-y-6">
          <h1
            className={cn(
              // Condensed is loaded in 600 only (D17).
              'font-display font-semibold',
              'text-[2.6rem] leading-[1.15] tracking-[-0.01em] min-[641px]:text-[3.5rem]',
            )}
          >
            Analyze GitHub Pull Requests
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-secondary">
            Automate PR review investigation. Understand what changed, where it spreads, and which
            changes deserve a closer look.
          </p>
        </div>

        <PRAnalyzer />
      </main>

      <Footer />
    </div>
  )
}
