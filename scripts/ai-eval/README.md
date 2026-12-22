# AI eligibility counts (S7-T16 Part 1)

How often the AI assessment section would appear on real PRs. No AI is involved. Brief: `planning/SPRINT7-TASKS.md`, S7-T16.

- `fetch.mts` fetched about 30 recent merged PRs once, with the GitHub App token, and saved GitHub's responses.
- `count.mts` reruns the counts from the saved data with no network, and writes `summary.json`.

The data (`data/*.jsonl`, one record per line) is kept in a private Hugging Face dataset on the user's account, not in this repository. `data/` is gitignored. To rerun the counts, the user sets `AI_EVAL_DATASET` to the dataset ID and downloads it:

```sh
hf download "$AI_EVAL_DATASET" --repo-type dataset --local-dir scripts/ai-eval/data
node scripts/ai-eval/count.mts
```
