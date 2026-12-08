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

// RX-026: (snapshot testing framework - Jest and Vitest)
// 1 - .snaps file or
// 2 - __snapshots__ folder at the start of the path or after a /.
//   Matches: src/__snapshots__/data.json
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

// .md or .mdx file or anything matching docs/
export const DOCS_PATTERNS: readonly RegExp[] = [/\.mdx?$/i, /^docs\//i];

// fixture(s) folder at the start of the path or after a / (any case).
//   Matches: `lib/__tests__/fixtures/rules.ts  or src/fixture/keys.ts (no test)
export const FIXTURE_PATTERN = /(?:^|\/)fixtures?\//i;

export const TEST_SIGNAL_STATUSES: readonly string[] = [
  PRFileStatus.Added,
  PRFileStatus.Modified,
  PRFileStatus.Renamed,
];
