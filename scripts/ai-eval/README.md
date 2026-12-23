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

`part2/run-cli.mts` sends the 30 confirmed cases (`data/part2-cases.jsonl`) to Claude one finding at a time, with the snippet, the rule, and the PR's title and description (cut at 1,000 characters). It logs each run as one Braintrust experiment in the project `pr-intelligence-ai-eval`. Run 1 uses ±5 lines, run 2 ±15, and run 3 ±5 again, for consistency. Every snippet, title and description is secret-checked before any request. Without `--yes`, it only counts the input tokens (Anthropic's free token count) and prints the expected cost.

Keys come from your own shell: `ANTHROPIC_API_KEY` (or `ant auth login`) and `BRAINTRUST_API_KEY`, plus `AI_EVAL_DATASET` for `hf`. No script reads them from a file, prints them or stores them. If Claude Code says its own `/login` is expiring, run `/login` there first, or it can switch to the `ant` sign-in and bill the Console organization.

```sh
hf download "$AI_EVAL_DATASET" --repo-type dataset --local-dir scripts/ai-eval/data  # brings back part2-cases.jsonl
node scripts/ai-eval/part2/run-cli.mts --run 1          # cost estimate only
node scripts/ai-eval/part2/run-cli.mts --run 1 --yes    # ±5
node scripts/ai-eval/part2/run-cli.mts --run 2 --yes    # ±15
node scripts/ai-eval/part2/run-cli.mts --run 3 --yes    # ±5 again
# rate each row in Braintrust ("rating": useful / obvious / wrong) within 14 days
node scripts/ai-eval/part2/ratings-cli.mts --run 1      # and 2, 3 if rated
node scripts/ai-eval/part2/report-cli.mts               # writes data/part2-report.json
hf upload "$AI_EVAL_DATASET" scripts/ai-eval/data . --repo-type dataset --include "part2-*"
```

Braintrust's free plan deletes experiments after 14 days, so `ratings-cli.mts` exports the ratings to `data/part2-ratings-run<k>.jsonl`, and `report-cli.mts` adds them to the numbers: accuracy on answered findings (per rule and overall, not counting "unclear"), confidently wrong cases, the unclear rate, refusals, invalid answers, errors, ratings, tokens, cost and time, and run 1 vs run 3 consistency. Each run is exported to `data/part2-run<k>.jsonl`; all of it goes to the Hugging Face dataset with `hf upload`.

