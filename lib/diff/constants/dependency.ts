// Dependency manifests, by file name in lower case (files-to-review.ts). Lockfiles are in
// constants/blast-radius.ts.
export const DEPENDENCY_MANIFEST_FILENAMES: readonly string[] = [
  'package.json',
  'go.mod',
  'cargo.toml',
  'gemfile',
  'build.gradle',
  'build.gradle.kts',
  'pyproject.toml',
  'pipfile',
]
