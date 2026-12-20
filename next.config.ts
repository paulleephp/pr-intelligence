import type { NextConfig } from 'next'

// Set by server/dev.mts. A build has no server: Caddy sends these paths to the API (deploy/Caddyfile).
const apiOrigin = process.env.API_ORIGIN

const developmentConfig: NextConfig = {
  rewrites: async () => [
    { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
    { source: '/health', destination: `${apiOrigin}/health` },
  ],
}

// Static pages in out/. cacheComponents and partialPrefetching don't work with this.
const buildConfig: NextConfig = { output: 'export' }

const nextConfig: NextConfig = {
  ...(apiOrigin ? developmentConfig : buildConfig),
  // Keeps `next dev` from adding "upgrade reminders" to AGENTS.md.
  experimental: { agentUpgrade: false },
  // Keeps `next dev` from writing its "nextjs-agent-rules" block into AGENTS.md.
  agentRules: false,
  // There is no server to process images, so each one needs its final URL.
  images: {
    loader: 'custom',
    loaderFile: './lib/image-loader.ts',
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
