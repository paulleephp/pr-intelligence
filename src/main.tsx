import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import '@/app/globals.css'
import { App, isPageName } from './App'

// The prerendered HTML names its page (scripts/prerender.mts), so React attaches to the same one.
const root = document.getElementById('root')
const page = root?.dataset.page
if (!root || !isPageName(page)) throw new Error('No prerendered page to hydrate')

hydrateRoot(
  root,
  <StrictMode>
    <App page={page} />
  </StrictMode>,
)
