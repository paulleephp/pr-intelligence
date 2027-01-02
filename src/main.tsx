import './zod-jitless'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@/app/globals.css'
import { App, isPageName } from './App'

const HOME_PATH = '/'

const root = document.getElementById('root')
if (!root) throw new Error('No #root element')

// The prerendered HTML names its page (scripts/prerender.mts), so React attaches to the same one.
// `pnpm run dev` serves index.html unrendered, so the page comes from the path and React draws it.
const prerendered = root.dataset.page
const page = prerendered ?? (window.location.pathname === HOME_PATH ? 'home' : '404')
if (!isPageName(page)) throw new Error(`Unknown page: ${page}`)

const app = (
  <StrictMode>
    <App page={page} />
  </StrictMode>
)
if (prerendered) hydrateRoot(root, app)
else createRoot(root).render(app)
