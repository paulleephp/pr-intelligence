# syntax=docker/dockerfile:1
# Two images from one build (S7.1-T1): `app`, the API server, and `web`, Caddy with the pages.
#   docker build --target app --build-arg GITHUB_SHA=<sha> -t <registry>/app:<sha> .
#   docker build --target web --build-arg GITHUB_SHA=<sha> -t <registry>/web:<sha> .
# The second build reuses the first one's build stage. Neither image holds a secret: the GitHub
# token and the origin certificate are given to the containers on the server (compose.yaml).

# The version must match .nvmrc (CI checks it). Refresh the digest when the version changes:
#   docker buildx imagetools inspect node:<version>-slim
ARG NODE_IMAGE=node:26.13.1-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5
ARG CADDY_IMAGE=caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0

FROM ${NODE_IMAGE} AS build
WORKDIR /src
# pnpm comes through Corepack, at the version and hash in package.json's packageManager (S7.3-T2).
# Node no longer ships Corepack since version 25, so it's installed first, pinned.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install --global --no-audit --no-fund corepack@0.37.0 && corepack enable pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Built into server.js, so /health tells which commit is running (vite.server.config.mts).
ARG GITHUB_SHA=local
RUN GITHUB_SHA=${GITHUB_SHA} pnpm run build

FROM ${NODE_IMAGE} AS app
ARG GITHUB_SHA=local
# HOSTNAME is set here because Docker would otherwise set it to the container's name. compose.yaml
# runs this on the host's network, so 127.0.0.1 keeps the app off every outside address.
ENV NODE_ENV=production \
    HOSTNAME=127.0.0.1 \
    PORT=3000 \
    RELEASE_SHA=${GITHUB_SHA}
WORKDIR /app
# server.js has every package built in, so it needs nothing else.
COPY --from=build /src/build/server.js ./
USER node
# Healthy means this image's release answers, not an older one still shutting down.
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => r.json()).then(b => process.exit(b.release === process.env.RELEASE_SHA ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--max-old-space-size=384", "server.js"]

FROM ${CADDY_IMAGE} AS web
COPY deploy/Caddyfile deploy/cdn-ranges.caddy /etc/caddy/
COPY --from=build /src/build/site /srv/site
# Caddy has loaded its config once it listens on 443.
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=3 \
  CMD ["nc", "-z", "127.0.0.1", "443"]
