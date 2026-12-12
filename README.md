# PR Intelligence

Live at **[prrev.you](https://prrev.you)**.

## Screenshots

![Analysis overview: PR summary with overall risk, severity distribution and blast radius, then files by severity and line changes](docs/screenshots/analysis-overview.png)

![Analysis details: affected areas, risk indicators beside files by type, and the changed files table](docs/screenshots/analysis-details.png)

## The problem

Reviewing a pull request requires understanding of what changed, which parts of the codebase are affected, what tests are relevant, and whether there are potential risks. This is especially challenging if the codebase has long history and/or a lot of inner dependencies.

This tool automates the initial investigation. Paste a GitHub PR URL and it fetches the PR, analyzes the diff with deterministic rules (no AI), and shows what changed, which areas it touches, and which changes deserve a closer look, with a severity for each finding. Findings come from JavaScript and TypeScript files only; other changed files are listed for a human to look at.

## Features

- **PR overview:** title, author, number and state (open, merged, closed), linked to GitHub, plus change statistics: files changed, lines added and removed, files added, modified and removed.
- **Overall severity:** the PR gets the highest severity among its findings (critical, high, medium, low or none), with a distribution of findings and files by severity.
- **Changed files table:** every changed file with its type, status and severity. Binary files, files without a diff and files that aren't JS/TS are marked "Not scanned", never shown as clean.
- **Blast radius:** how widely the PR spreads, separate from severity: number of changed files, how many top-level modules they touch, and whether tests changed alongside JS/TS source. The file count and module spread are each rated contained, moderate or wide, and the PR gets the higher of the two. The tests signal says whether source changed without tests.
- **Affected Areas:** changed files grouped by area (Auth, Tests, Security), with each file's severity within that area.
- **Findings by severity:** findings grouped into critical, high, medium and low, each showing the file and what was detected.

## Rules

Each rule has a fixed severity. A file's severity, and the PR's, is the highest severity among its findings. There is no numeric score.

| Rule | Flags | Severity |
|------|-------|----------|
| R001 | Authentication files modified (path) | medium |
| R002 | Authentication check potentially removed | high |
| R007 | Private key, API key or password pattern | critical |
| R008 | More than 500 lines changed | medium (not implemented) |
| R010 | Test files removed (path) | medium |
| R012 | Crypto algorithm changed | high |
| R013 | Password hashing changed | high |
| R014 | Security-sensitive path modified (path) | high |
| R015 | Unsafe navigation: `window.location` assigned from a dynamic value | high |
| R016 | Dangerous code execution or DOM sink introduced | high |

All rules apply to JS/TS files only. Retired IDs (never reused): R003, R004, R005, R006, R009, R011, R017, R018.

Rules and severities are defined in `lib/diff/util/risk-scoring.ts`.

## Language Scope

Findings come from **JavaScript and TypeScript files only** (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`). Other changed files, such as config, `.env`, migrations, dependency manifests, CI workflows, infrastructure and scripts, aren't scanned: they're listed as files you may want to look at, with no severity. Files in other languages still count toward file and line statistics.

## Architecture

PR URL → GitHub client (Octokit) → diff parser and deterministic rules engine → API server (Hono) → React frontend (responses validated with Zod)

![PR Intelligence architecture: PR URL, GitHub API, deterministic analysis engine, API server, React frontend](docs/architecture.svg)

Rules and severity are fully deterministic; no AI is involved in detection or severity.

## Tech Stack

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


## Core Principles

1. **Deterministic first:** all detection, parsing and severity assignment use explicit rules. Results are reproducible and don't depend on an AI's interpretation.
2. **Label-based categorization:** files are categorized by labels, with fallback categories (frontend, backend, tests, docs) when no label exists.
3. **Severity, not scores:** each rule has a fixed severity, and findings are shown as labelled severity groups. A numeric risk score was tried and removed as arbitrary.

## Known Limitations

The analysis works from the PR diff only, with no repository download, so some changes are missed or flagged wrongly. The main ones: source-code rules cover JavaScript and TypeScript only, PRs with more than 300 changed files aren't analyzed, and path-based rules match by folder and file-name conventions.

Full list, rule by rule: [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md).

## Design Decisions

The reasons behind how the app works, and what's planned, are logged in [docs/DESIGN-DECISIONS.md](docs/DESIGN-DECISIONS.md).
