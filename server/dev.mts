// `pnpm run dev`: one Vite server for the pages and the API. `-p 3100 -H 127.0.0.1` sets the port
// and host (Playwright's webServer uses both). pnpm passes a `--` through to the script, so one is
// dropped, for anyone still typing npm's `pnpm run dev -- -p 3100`.
import { existsSync } from 'node:fs'
import type { IncomingMessage } from 'node:http'
import { parseArgs } from 'node:util'
import { getRequestListener } from '@hono/node-server'
import { createServer } from 'vite'

const ENV_FILE = '.env'
const DEFAULT_PORT = 3000
const DEFAULT_HOST = 'localhost'

if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE)
}

const args = process.argv.slice(2)
const { values } = parseArgs({
  args: args[0] === '--' ? args.slice(1) : args,
  options: {
    port: { type: 'string', short: 'p' },
    hostname: { type: 'string', short: 'H' },
  },
})

// The API keeps its own config (the `@` alias as the server build sees it) and is loaded on every
// request, so changes apply without a restart.
const api = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
})
const handleApi = getRequestListener(async (request) => {
  const { app } = await api.ssrLoadModule('/server/app.ts')
  return app.fetch(request)
})

// The paths Caddy sends to the API in production (deploy/Caddyfile): /api/* and /health.
const isApiRequest = ({ url = '' }: IncomingMessage): boolean => {
  const path = url.split('?')[0]
  return path.startsWith('/api/') || path === '/health'
}

const pages = await createServer({
  configFile: 'vite.config.mts',
  server: {
    port: Number(values.port ?? DEFAULT_PORT),
    host: values.hostname ?? DEFAULT_HOST,
    strictPort: true,
  },
  plugins: [
    {
      name: 'api',
      configureServer: (server) => {
        server.middlewares.use((request, response, next) => {
          if (isApiRequest(request)) handleApi(request, response)
          else next()
        })
      },
    },
  ],
})

await pages.listen()
pages.printUrls()
