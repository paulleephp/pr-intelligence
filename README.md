# PR Intelligence

Live at **[prrev.you](https://prrev.you)**.

## Screenshots

![Analysis overview: PR summary with overall risk, severity distribution and blast radius, then files by severity and line changes](docs/screenshots/analysis-overview.png)

![Analysis details: affected areas, risk indicators beside files by type, and the changed files table](docs/screenshots/analysis-details.png)

![AI assessment: the Ask Claude panel with its Copy and Download buttons, and the finding that will be sent](docs/screenshots/ask-claude.png)

## The problem

Reviewing a pull request requires understanding of what changed, which parts of the codebase are affected, what tests are relevant, and whether there are potential risks. This is especially challenging if the codebase has long history and/or a lot of inner dependencies.

This tool automates the initial investigation. Paste a GitHub PR URL and it fetches the PR, analyzes the diff with deterministic rules (no AI), and shows what changed, which areas it touches, and which changes deserve a closer look, with a severity for each finding. Findings come from JavaScript and TypeScript files only; other changed files are listed for a human to look at.

## What it shows

- An overview of the PR with its overall severity
- Findings grouped by severity, each with the file and what was found
- Every changed file, with files that weren't scanned marked as such, never as clean
- Blast radius: how widely the PR spreads, separate from severity
- Affected areas: auth and security
- Ask Claude (optional): a prompt with the findings a rule can't judge alone, opened in Claude on your own plan, with no API key

## Learn more

- [Features](docs/FEATURES.md): what each part of the results means
- [Rules](docs/RULES.md): every rule, what it flags and its severity
- [Known limitations](docs/KNOWN-LIMITATIONS.md): what the rules miss or flag wrongly
- [Design decisions](docs/DESIGN-DECISIONS.md): why it works this way, and what's planned
- [Architecture](docs/ARCHITECTURE.md): how it's built and the tech stack


## License

MIT, see [LICENSE](LICENSE). You may use, change and share the code; keep the copyright notice and the license text with it.
