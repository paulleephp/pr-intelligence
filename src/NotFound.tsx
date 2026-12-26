import { cn } from '@/app/components/_lib/cn'
import { PAGE_WRAP } from '@/app/components/_lib/surfaces'
import { Footer } from '@/app/components/Footer'
import { Header } from '@/app/components/Header'

/** The 404 page (build/site/404.html), which Caddy sends for any path without a file. */
export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className={cn('flex-1 pt-6 pb-12 text-center min-[641px]:pt-12', PAGE_WRAP)}>
        <p className="font-mono text-lg text-secondary">404</p>
        <h1 className="font-display font-semibold text-[2.6rem] leading-[1.15]">Page not found</h1>
      </main>
      <Footer />
    </div>
  )
}
