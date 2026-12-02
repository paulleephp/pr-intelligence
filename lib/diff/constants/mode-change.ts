export const RUNNABLE_EXTENSIONS: ReadonlySet<string> = new Set([
  "sh",
  "bash",
  "zsh",
  "ksh",
  "fish",
  "command",
]);

// RX-039: a `bin`, `scripts`, `.husky` or `.githooks` folder at the start of the path or after a
//   `/` (any case).
//   Matches: `packages/cli/bin/run`  Doesn't match: `scripts-old/run`  (rules.R018.test.ts)
export const RUNNABLE_FOLDER_PATTERN = /(?:^|\/)(?:bin|scripts|\.husky|\.githooks)\//i;
