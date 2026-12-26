import Home from '@/app/page'
import { NotFound } from './NotFound'

/** The site's pages. scripts/prerender.mts writes each one to its own HTML file. */
export const PAGES = { home: Home, '404': NotFound } as const

export type PageName = keyof typeof PAGES

export const isPageName = (name: string | undefined): name is PageName =>
  name !== undefined && Object.hasOwn(PAGES, name)

export function App({ page }: { page: PageName }) {
  const Page = PAGES[page]
  return <Page />
}
