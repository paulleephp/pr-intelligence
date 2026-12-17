// Git's "Binary files … differ" line, on any line of the patch (`m` flag). A plain sentence, so
// it stays a plain regex.
//   Matches: `Binary files a/bin/tool and b/bin/tool differ`  (blast-radius.file-count.test.ts)
//   Doesn't match: `@@ -1 +1 @@` (no test)
const BINARY_DIFF_MARKER = /^Binary files .* differ$/m
const NULL_BYTE = '\0'

export function isBinaryFile(patch: string | null | undefined): boolean {
  if (!patch) {
    return true
  }
  return BINARY_DIFF_MARKER.test(patch) || patch.includes(NULL_BYTE)
}
