# AI eligibility counts (S7-T16 Part 1)

How often the AI assessment section would appear on real PRs. No AI is involved. Brief: `planning/SPRINT7-TASKS.md`, S7-T16.

- `fetch.mts` fetched about 30 recent merged PRs once, with the GitHub App token, and saved GitHub's responses.
- `count.mts` reruns the counts from the saved data with no network, and writes `summary.json`.

The data (`data/*.jsonl`, one record per line) is kept in a private Hugging Face dataset on the user's account, not in this repository. `data/` is gitignored. To rerun the counts, the user sets `AI_EVAL_DATASET` to the dataset ID and downloads it:

```sh
hf download "$AI_EVAL_DATASET" --repo-type dataset --local-dir scripts/ai-eval/data
node scripts/ai-eval/count.mts
```

# Part 2: the labelled set (S7-T16)

`part2/run-cli.mts` sends the 37 confirmed cases (`data/part2-cases.jsonl`) to Claude **one PR per message** (S7.2-T19). The message is JSON: the PR's title and description (cut at 1,000 characters), and the findings grouped by area (e.g. "authentication and authorization"), at most 5 per area, spread across files; findings past the cap are neither sent nor scored, and the area says how many with `omittedFindings`. It **points at lines only**: each finding is its file and line, marked `[id]` in the snippet's gutter, with no rule ID, condition, severity or message. If the PR's JS/TS patches add up to at most 20,000 characters, every file's whole patch is sent (`wholePatch: true`). Otherwise overlapping snippets in a file are merged; a snippet reaches up to 40 lines either side within the flagged line's hunk and the hunks just before and after it, plus ±N lines further out, with each hunk's `@@` header kept. The message also carries `otherFiles` (added lines matching our auth patterns in files with no finding sent); from prompt version 7 it no longer lists `changedFiles` (the files with their line counts). The files come from `data/part2-pr-files.jsonl`, fetched once, read-only, by `part2/fetch-files-cli.mts`. Claude answers JSON, `{findings: [{id, verdict, explanation}]}`; a missing id or a bad verdict is invalid for that finding, and an answer that isn't JSON makes the whole PR invalid. Each PR goes to `claude -p` on a Claude plan as one user message, the system text followed by the request, which is what a visitor sends with "Ask Claude". Tools, MCP servers, skills and CLAUDE.md are off, and a short neutral system prompt replaces Claude Code's own. Run 1 uses ±5 lines, run 2 ±15, and run 3 ±5 again, for consistency, all on prompt version 5. Run 4 is ±5 on prompt version 6 (#244: the verdict judges whether the result is safe, not only the change), and run 5 repeats prompt 6 at ±5 on only the findings that changed between runs 3 and 4. A run uses whatever prompt is current, and each record carries its `promptVersion`. Everything sent is secret-checked first. Without `--yes`, the script only prints what would run. `--limit <n>` runs the first n PRs, and `--skip <n>` leaves out the first n PRs; `--cases <n,n,…>` sends only the PRs that hold those findings, each PR whole as in a full run (it refuses a finding no PR sends, and doesn't combine with `--skip` or `--limit`); a run with `--skip` adds its answers to the run's file, replacing only the cases it sent again. The answers are scored per finding and written to `data/part2-run<k>.jsonl`. After that, the script prints the totals per PR call: input, cache write, cache read and output tokens, and the cost Claude Code reports (`total_cost_usd`). Claude isn't given PR links to fetch the diff itself (user, 2026-12-24): that means tool turns and more cost, and works for public repos only.

`part2/upload-cli.mts` then logs that file as one Braintrust experiment in the project `pr-intelligence-ai-eval`. Nothing is sent to Claude in this step. It needs `BRAINTRUST_API_KEY` in your shell. The ask step needs a Claude Code sign-in and no key. `AI_EVAL_DATASET` is for `hf`. No script reads a key from a file, prints it or stores it.

```sh
hf download "$AI_EVAL_DATASET" --repo-type dataset --local-dir scripts/ai-eval/data  # brings back part2-cases.jsonl and part2-pr-files.jsonl
node scripts/ai-eval/part2/run-cli.mts --run 1                    # what would run; sends nothing
node scripts/ai-eval/part2/run-cli.mts --run 1 --limit 1 --yes    # one PR, to try it
node scripts/ai-eval/part2/run-cli.mts --run 1 --skip 8 --limit 3 --yes  # PRs 9–11, added to the run's file
node scripts/ai-eval/part2/run-cli.mts --run 1 --yes              # ±5
node scripts/ai-eval/part2/run-cli.mts --run 5 --cases 1,3,23,27,28 --yes  # only the PRs holding these findings
node scripts/ai-eval/part2/upload-cli.mts --run 1                 # to Braintrust
# runs 2 (±15), 3 (±5 again) and 4 (±5, prompt 6) the same way, each followed by its upload
# rate each row in Braintrust ("rating": useful / partly useful / obvious / wrong) within 14 days
node scripts/ai-eval/part2/ratings-cli.mts --run 1                # and 2, 3, 4 if rated
node scripts/ai-eval/part2/report-cli.mts                         # writes data/part2-report.json
hf upload "$AI_EVAL_DATASET" scripts/ai-eval/data . --repo-type dataset --include "part2-*"
```

How to rate each answer: [RATING-GUIDE.md](RATING-GUIDE.md). The rating has four levels: useful (1), partly useful (0.67), obvious (0.33) and wrong (0). Each upload sets them; change them in `part2/human-review.ts`, not in Braintrust.

Braintrust's free plan deletes experiments after 14 days, so `ratings-cli.mts` exports the ratings to `data/part2-ratings-run<k>.jsonl`, and `report-cli.mts` adds them to the numbers. The numbers are accuracy on answered findings (per rule and overall, not counting "unclear"), confidently wrong cases, the unclear rate, refusals, invalid answers, errors, ratings, tokens, cost (Claude Code's `total_cost_usd`) and time, run 1 vs run 3 consistency (`consistency`), run 3 vs run 4 (`promptChange`, with `differentPrompts: ["5", "6"]`), and run 4 vs run 5 on run 5's findings (`promptRepeat`), each shown once both runs' files exist. A partial run (`--limit`, `--cases`) uploads with `-limit<n>` in its Braintrust name, e.g. `part2-run5-context5-prompt6-limit5`. All of it goes to the Hugging Face dataset with `hf upload`.

# R007 in test and fixture files (S8-C4, #262)

`r007/fetch-cli.mts` samples merged PRs that change test files, from the repos in `data/r007-repos.json` (`GH_TOKEN=<App token>`). `r007/scan-cli.mts` scans both halves (token formats, and the skipped secret-name check) with no network, and writes `data/r007-findings.jsonl` and `data/r007-report.json`. Labels are in `data/r007-labels.jsonl`. Upload:

```
hf upload "$AI_EVAL_DATASET" scripts/ai-eval/data . --repo-type dataset --include "r007-*"
```
