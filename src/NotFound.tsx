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
        <h1 className="font-display font-semibold text-[2.6rem] leading-[1.15]">Page not found</h1>
        <p className="mt-4 text-lg text-secondary">
          <a className="underline" href="/">
            Analyze a pull request
          </a>
        </p>
      </main>
      <Footer />
    </div>
  )
}
