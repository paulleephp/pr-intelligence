import type { SecretFileKind } from "@/types/diff/secret";

const QUOTES = new Set(["'", '"', "`"]);
const ALL_MARKERS = ["//", "#"];
// `#` isn't a comment in JS/TS: `#password = "…"` is a private field.
const COMMENT_MARKERS: Record<SecretFileKind, readonly string[]> = {
  code: ["//"],
  config: ["#"],
  shell: ["#"],
};

const startsComment = (line: string, index: number, markers: readonly string[]): boolean => {
  const previous = index === 0 ? " " : line[index - 1];
  // RX-118: one space or tab. A comment marker counts only after one, so the `//` in a URL doesn't.
  //   Matches: the space in `a = 1 // x`  Doesn't match: the `1` in `a=1//x`  (strip-comment.test.ts)
  const atBoundary = /\s/.test(previous);
  return atBoundary && markers.some((marker) => line.startsWith(marker, index));
};

export const stripTrailingComment = (line: string, fileKind?: SecretFileKind): string => {
  const markers = fileKind ? COMMENT_MARKERS[fileKind] : ALL_MARKERS;
  let openQuote: string | null = null;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (openQuote) {
      openQuote = char === openQuote && line[index - 1] !== "\\" ? null : openQuote;
      continue;
    }
    if (QUOTES.has(char)) {
      openQuote = char;
      continue;
    }
    if (startsComment(line, index, markers)) {
      return line.slice(0, index);
    }
  }
  return line;
};
