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

`part2/run-cli.mts` sends the 30 confirmed cases (`data/part2-cases.jsonl`) to Claude one finding at a time, with the snippet, the rule, and the PR's title and description (cut at 1,000 characters). Each case goes to `claude -p` on a Claude plan as one user message, the system text followed by the case, which is what a visitor sends with "Ask Claude". Tools, MCP servers, skills and CLAUDE.md are off, and a short neutral system prompt replaces Claude Code's own. Run 1 uses ±5 lines, run 2 ±15, and run 3 ±5 again, for consistency. Every snippet, title and description is secret-checked before anything is sent. Without `--yes`, the script only prints what would run. `--limit <n>` runs the first n cases. The answers are scored here and written to `data/part2-run<k>.jsonl`. After that, the script prints the totals: input, cache write, cache read and output tokens, and the cost Claude Code reports (`total_cost_usd`).

`part2/upload-cli.mts` then logs that file as one Braintrust experiment in the project `pr-intelligence-ai-eval`. Nothing is sent to Claude in this step. It needs `BRAINTRUST_API_KEY` in your shell. The ask step needs a Claude Code sign-in and no key. `AI_EVAL_DATASET` is for `hf`. No script reads a key from a file, prints it or stores it.

```sh
hf download "$AI_EVAL_DATASET" --repo-type dataset --local-dir scripts/ai-eval/data  # brings back part2-cases.jsonl
node scripts/ai-eval/part2/run-cli.mts --run 1                    # what would run; sends nothing
node scripts/ai-eval/part2/run-cli.mts --run 1 --limit 1 --yes    # one case, to try it
node scripts/ai-eval/part2/run-cli.mts --run 1 --yes              # ±5
node scripts/ai-eval/part2/upload-cli.mts --run 1                 # to Braintrust
# runs 2 (±15) and 3 (±5 again) the same way, each followed by its upload
# rate each row in Braintrust ("rating": useful / partly useful / obvious / wrong) within 14 days
node scripts/ai-eval/part2/ratings-cli.mts --run 1                # and 2, 3 if rated
node scripts/ai-eval/part2/report-cli.mts                         # writes data/part2-report.json
hf upload "$AI_EVAL_DATASET" scripts/ai-eval/data . --repo-type dataset --include "part2-*"
```

How to rate each answer: [RATING-GUIDE.md](RATING-GUIDE.md). The rating has four levels: useful (1), partly useful (0.67), obvious (0.33) and wrong (0). Each upload sets them; change them in `part2/human-review.ts`, not in Braintrust.

Braintrust's free plan deletes experiments after 14 days, so `ratings-cli.mts` exports the ratings to `data/part2-ratings-run<k>.jsonl`, and `report-cli.mts` adds them to the numbers. The numbers are accuracy on answered findings (per rule and overall, not counting "unclear"), confidently wrong cases, the unclear rate, refusals, invalid answers, errors, ratings, tokens, cost (Claude Code's `total_cost_usd`) and time, and run 1 vs run 3 consistency. All of it goes to the Hugging Face dataset with `hf upload`.
