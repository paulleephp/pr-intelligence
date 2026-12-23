import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App, PAGES, type PageName } from './App'

export { PAGES }

/** A page as HTML, for scripts/prerender.mts. The same tree main.tsx hydrates. */
export const render = (page: PageName): string =>
  renderToString(
    <StrictMode>
      <App page={page} />
    </StrictMode>,
  )
