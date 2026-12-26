// Fills each page's HTML into the built index.html (S7-T15): build/site/index.html and 404.html.
// Runs after `vite build` and `vite build --ssr src/entry-server.tsx`. Fails the build if a page
// comes out empty, so a broken component never ships as a blank page.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const SITE = 'build/site'
const SSR_DIR = 'build/prerender'
const SLOT = '<div id="root" class="flex min-h-full flex-1 flex-col"><!--app--></div>'
const FILES = { home: 'index.html', '404': '404.html' } as const

const { render } = await import(new URL(`../${SSR_DIR}/entry-server.mjs`, import.meta.url).href)
const template = readFileSync(`${SITE}/index.html`, 'utf8')
if (!template.includes(SLOT)) throw new Error(`${SITE}/index.html has no ${SLOT}`)

for (const [page, file] of Object.entries(FILES)) {
  const html: string = render(page)
  if (html.trim() === '') throw new Error(`The ${page} page rendered empty`)
  const filled = SLOT.replace(' class=', ` data-page="${page}" class=`).replace('<!--app-->', html)
  writeFileSync(`${SITE}/${file}`, template.replace(SLOT, filled))
  console.log(`${file}: ${html.length} characters of HTML`)
}
rmSync(SSR_DIR, { recursive: true })
