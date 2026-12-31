# Features

What the results page shows for a PR. Rules and severities are in [RULES.md](RULES.md); what they miss is in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).

- **PR overview:** title, author, number and state (open, merged, closed), linked to GitHub, plus change statistics: files changed, lines added and removed, files added, modified and removed.
- **Overall severity:** the PR gets the highest severity among its findings (critical, high, medium, low or none), with a distribution of findings and files by severity.
- **Review size:** a summary tile with the PR's counted JS/TS lines and a band: Small (1–99), Medium (100–199), Large (200–400) or Very large (over 400); "No JS/TS lines to count" at 0. It's a measure of review effort, not a risk: it counts in no severity or total (S8-C19). Tests, fixtures, tool config files (the same definition the rules use, [RULES.md](RULES.md)), mocks, locale files, Storybook stories, lockfiles and formatting-only changes don't count.
- **Changed files table:** every changed file with its type, status and severity. Binary files, files without a diff and files that aren't JS/TS are marked "Not scanned", never shown as clean.
- **Files to look at:** changed files that aren't JS/TS source (config, `.env`, migrations, dependency manifests, CI, infrastructure, scripts), listed above Changed files with their kind and no severity, as a reminder to review them yourself. Config lists every known tool's config file and `.*rc` file, `.envrc` included (S8-C25). Over 10 such files are grouped by kind, each group opening on click, Enter or Space.
- **Blast radius:** how widely the PR spreads, separate from severity: number of changed files, how many top-level modules they touch, and whether tests changed alongside JS/TS source. The file count, the module spread and the largest file (its counted lines: up to 100 contained, up to 400 moderate, more wide) are each rated contained, moderate or wide, and the PR gets the highest of the three. A PR with no JS/TS lines to count says so instead of rating the largest file. The tests signal says whether source changed without tests.
- **Affected Areas:** changed files grouped by area (Auth, Tests, Security), with each file's severity within that area.
- **Findings by severity:** findings grouped into critical, high, medium and low, each showing the file and what was detected.
