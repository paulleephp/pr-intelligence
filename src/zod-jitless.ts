import { z } from 'zod'

// The Content-Security-Policy blocks `Function`, and Zod probes for it when it builds its first
// object schema. Jitless skips the probe, which the browser would otherwise report as a violation.
// Imported first in main.tsx, so it runs before any schema is built.
z.config({ jitless: true })
