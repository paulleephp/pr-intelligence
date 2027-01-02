import { serve } from '@hono/node-server'
import { app } from './app'

const DEFAULT_PORT = 3000

const server = serve({
  fetch: app.fetch,
  hostname: process.env.HOSTNAME ?? '127.0.0.1',
  port: Number(process.env.PORT ?? DEFAULT_PORT),
})

// Lets running requests finish when the container is stopped. Node exits once they're done.
process.once('SIGTERM', () => server.close())
