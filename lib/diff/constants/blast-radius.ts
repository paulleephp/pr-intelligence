import type { LevelThresholds } from "@/lib/types/diff/blast-radius";
import { PRFileStatus } from "./file";

export const FILE_COUNT_THRESHOLDS: LevelThresholds = { contained: 10, moderate: 30 };

export const SPREAD_THRESHOLDS: LevelThresholds = { contained: 1, moderate: 3 };

export const CONTAINER_FOLDERS: ReadonlySet<string> = new Set([
  "src",
  "lib",
  "app",
  "packages",
  "apps",
  "libs",
  "services",
  "modules",
]);

export const ROOT_MODULE = "(root)";

export const LOCKFILES: ReadonlySet<string> = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "npm-shrinkwrap.json",
  "bun.lockb",
]);

// RX-026: second pattern: a `__snapshots__` folder at the start of the path or after a `/`.
//   Matches: `src/__snapshots__/data.json`  (blast-radius.file-count.test.ts)
//   Doesn't match: `src/snapshots-old/a.json` (no test)
export const SNAPSHOT_PATTERNS: readonly RegExp[] = [/\.snap$/i, /(?:^|\/)__snapshots__\//i];

export const ASSET_EXTENSIONS: ReadonlySet<string> = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "avif",
  "svg",
  "ico",
  "bmp",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "eot",
  "mp4",
  "webm",
  "mov",
  "mp3",
  "wav",
  "pdf",
  "zip",
  "gz",
  "tar",
]);

// RX-027: first pattern: a `.md` or `.mdx` file (any case).
//   Matches: `app/blog/post.mdx`  Doesn't match: `docs.ts` (no test)  (blast-radius.spread.test.ts)
export const DOCS_PATTERNS: readonly RegExp[] = [/\.mdx?$/i, /^docs\//i];

// RX-028: a `fixtures` folder at the start of the path or after a `/` (any case).
//   Matches: `lib/__tests__/fixtures/rules.ts`  Doesn't match: `src/fixture/keys.ts` (no test)
//   (blast-radius.spread.test.ts)
export const FIXTURE_PATTERN = /(?:^|\/)fixtures\//i;

export const TEST_SIGNAL_STATUSES: readonly string[] = [
  PRFileStatus.Added,
  PRFileStatus.Modified,
  PRFileStatus.Renamed,
];
