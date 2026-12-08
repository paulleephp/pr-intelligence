import { verboseRegex } from "./diff/regex/verbose";

export interface ParsedPRUrl {
  owner: string;
  repo: string;
  prNumber: number;
}

// RX-001: a GitHub pull request URL, or a link to any page under it; captures owner, repo and PR number.
//   Matches: `https://github.com/owner/repo/pull/999/changes?w=1#diff-1`
//   Doesn't match: `https://github.com/owner/repo/pull/123abc`
// /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:[/?#]|$)/;
export const PR_URL_REGEX = verboseRegex("i")`
  ^                   # start of line
  https://github.com/ # base URL
  ([^/]+)             # owner
  /                   # slash
  ([^/]+)             # repo name
  /pull/              # pull request
  (\d+)               # PR number, at least 1 digit
  (?:                 # non-capturing group
    [/?#]             # followed by /, ? or #
    |                 # Or
    $                 # end
  )
`;

export function parsePRUrl(url: string): ParsedPRUrl | null {
  try {
    const match = url.match(PR_URL_REGEX);
    if (!match) return null;

    const [, owner, repo, prNumberStr] = match;
    return {
      owner,
      repo,
      prNumber: parseInt(prNumberStr, 10),
    };
  } catch (error) {
    console.error("Failed to parse PR URL:", error);
    return null;
  }
}
