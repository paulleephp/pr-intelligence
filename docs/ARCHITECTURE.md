# Architecture

PR URL → GitHub client (Octokit) → diff parser and deterministic rules engine → API server (Hono) → React frontend (responses validated with Zod)

![PR Intelligence architecture: PR URL, GitHub API, deterministic analysis engine, API server, React frontend](architecture.svg)

Rules and severity are fully deterministic; no AI is involved in detection or severity.

## Tech stack

| Component | Technology |
|-----------|------------|
| Frontend Framework | Next.js App Router, built to static pages |
| UI Library | React + TypeScript |
| Styling | Tailwind CSS |
| Backend Runtime | Node.js |
| API Layer | Hono on Node.js |
| Analysis Engine | TypeScript |
| GitHub Integration | Octokit |
| Severity Rules | Deterministic rule table (`lib/diff/util/risk-scoring.ts`) |
| Validation | Zod v4 schemas (`lib/schemas/`) for API responses and the `url` query param |
| Testing | Vitest |

Why it's built this way (static pages with a small API server, our own VPS, no repository download): [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md).
