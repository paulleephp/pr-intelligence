# Features

What the results page shows for a PR. Rules and severities are in [RULES.md](RULES.md); what they miss is in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).

- **PR overview:** title, author, number and state (open, merged, closed), linked to GitHub, plus change statistics: files changed, lines added and removed, files added, modified and removed.
- **Overall severity:** the PR gets the highest severity among its findings (critical, high, medium, low or none), with a distribution of findings and files by severity.
- **Changed files table:** every changed file with its type, status and severity. Binary files, files without a diff and files that aren't JS/TS are marked "Not scanned", never shown as clean.
- **Files to look at:** changed files that aren't JS/TS source (config, `.env`, migrations, dependency manifests, CI, infrastructure, scripts), listed above Changed files with their kind and no severity, as a reminder to review them yourself. Over 10 such files are grouped by kind, each group opening on click, Enter or Space.
- **Blast radius:** how widely the PR spreads, separate from severity: number of changed files, how many top-level modules they touch, and whether tests changed alongside JS/TS source. The file count and module spread are each rated contained, moderate or wide, and the PR gets the higher of the two. The tests signal says whether source changed without tests.
- **Affected Areas:** changed files grouped by area (Auth, Tests, Security), with each file's severity within that area.
- **Findings by severity:** findings grouped into critical, high, medium and low, each showing the file and what was detected.
