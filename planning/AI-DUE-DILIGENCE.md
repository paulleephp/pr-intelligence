# AI due diligence (S7-T16)

**Decision (user, 2026-12-22): go.** AI assessment gives meaningful insight, from the user's own check. Parts 2 and 3 of the study (accuracy and the AI reviewer benchmark) were not run. Part 1 ran after the go, to learn how often the AI section would appear.

## Part 1: how often would the AI section appear? (boba, #203, 2026-12-22)
No AI, no key. Our analysis over 30 merged PRs from 6 public JS/TS repositories, 5 each. Scripts: `scripts/ai-eval/`. Data: JSON Lines in a private Hugging Face dataset on the user's account (user, 2026-12-22); download it with `hf download` into `scripts/ai-eval/data/`, then rerun offline with `node scripts/ai-eval/count.mts`.

**Sample:** the 5 most recently updated merged PRs per repository, skipping bot authors and PRs over 300 files. Repositories: vercel/next.js, calcom/cal.com, supabase/supabase, fastify/fastify, npm/cli, excalidraw/excalidraw.

| Measure | Result |
|---|---|
| Findings | 52: R001 26, R016 22, R014 2, R007 1, R015 1 (R008 not counted) |
| Candidates for AI (R002, R012, R013, R015, R016) | 23; no R002, R012 or R013 at all |
| Candidates that pass S7-T1's exclusions | 23 of 23 |
| PRs with at least one eligible finding | 3 of 30 (10%) |
| The same, outside test files | 1 of 30 (3%) |
| Payload size over those 3 PRs | median 609 bytes, max 13,696 bytes (one over the 10 KB cap; none over 30 KB) |

| Repository | PRs with eligible | Findings | Eligible |
|---|---|---|---|
| next.js | 2 | 22 | 22 |
| cal.com | 1 | 24 | 1 |
| supabase | 0 | 6 | 0 |
| fastify | 0 | 0 | 0 |
| npm/cli | 0 | 0 | 0 |
| excalidraw | 0 | 0 | 0 |

**What it means:** in this sample the AI section would rarely appear with something worth assessing. 22 of the 23 eligible findings are R016 hits in next.js test files (`browser.eval(...)` in e2e tests, `execFileSync` in a unit test). The only one in product code is cal.com's OAuth authorize page, a `window.location.href` built from `client?.redirectUri` (R015): a real candidate for review.

**Limits of the sample:** 30 PRs; "recently updated" pulled in some older PRs (cal.com #11465, from 2023); two npm/cli PRs had no JS/TS files.

**Still go after Part 1 (user, 2026-12-22): yes.** "If they wanted ai review, they would have went to ai instead. This is deterministic tool that has option to supplement finding with AI." The AI section showing up rarely is expected: it supplements the rules' findings when there's something to assess, and is not the product.

## Open questions for S7-T1 (the user decides)
1. ~~Exclude test files from the AI payload?~~ **Yes, test and fixture files (user, 2026-12-22):** added to S7-T1 as step 4a, outcome `excluded-test`. S7-T1 didn't exclude them before. On this sample it would drop 22 of 23 findings and the one payload over 10 KB. Related: should R016 flag `browser.eval` in tests at all?
2. ~~Scan snippets for secrets with comments kept.~~ **Yes (user, 2026-12-22):** added to S7-T1 step 6. The secret detectors strip comments, so a key in a commented line inside the ±5 window would otherwise be sent.
3. **"Schema" paths:** S7-T1 excludes them, but there's no schema path pattern yet.
4. **R007 is the only file exclusion left,** since R003, R004 and R009 are retired; S7-T1's brief still lists all four.

## Part 2 (planned, user 2026-12-23)
Runs by script with the user's own key (eval only), in Braintrust, on 25–30 labelled findings; tests the "Ask Claude" prompt and the context size. Plan: `SPRINT7-TASKS.md`, S7-T16 "Part 2 runs". Part 3 later.

### Part 2, step 1 (boba, 2026-12-23): 30 findings with proposed labels, waiting for the user
12 likely-harmless, 10 unclear-from-diff, 6 confirmed, 2 worse-than-rule. 25 from merged public PRs (a search of 457 PRs by title keyword gave 302 eligible hits), 5 hand-written (H1–H5) to fill the real-risk gaps, since merged PRs mostly fix risks. All JS/TS, outside test files, passing every S7-T1 exclusion. Data in boba's worktree until the labels are frozen, then on Hugging Face.

**Rule observations from the search** (no change yet):
- S7-T1 step 4a's test check misses `*.int-spec.ts` files and `__fixtures__/` folders.
- R012 fires on words in comments ("sha1", "MD5", "ECB"); many hits were comment-only.
- R016 fires on any `child_process` import and on `execFileSync`, so moving from `execSync` to the safer `execFileSync` is flagged.
- R002 also fires on added checks, not only removed ones.
- R013 misses a cost-constant change (`SALT_ROUNDS = 8`) on a line that doesn't name the library.

### Part 2, with the PR title and description (boba, 2026-12-23)
Judged on snippet + title + description, 7 of the 30 labels change, all from unclear-from-diff: #1, #3, #8, #17, #20 and #28 become likely-harmless; #14 (sigi_agrisas#129) becomes confirmed (the description says the bcrypt cost went 10 → 8). New mix: 18 likely-harmless, 7 confirmed, 2 worse-than-rule, 3 unclear-from-diff. Each case keeps its snippet-only label too, so both prompts can be scored. The proposed secret scan found nothing in the 28 descriptions. Hand-written H1–H5 got hand-written titles and descriptions; H1 pairs a harmless-sounding title with a removed admin check, to test whether Claude trusts the title.

### Part 2, more unclear cases (user said yes, 2026-12-23; boba)
Six likely-harmless cases swapped for real hits that the title and description don't settle, one rule each kept at 6 cases: #4 → hitalent.in#60 (R002), #11 → scripts_documentation#75 (R012), #17 → event-booking-platform#4 (R013), #18 → 39A_web_prateek#4 (R013), #22 → jtappi/main#70 (R015), #28 → node-psp#1 (R016), all unclear-from-diff. Mix: 12 likely-harmless, 9 unclear-from-diff, 7 confirmed, 2 worse-than-rule. The secret scan found nothing in the 26 descriptions. **Confirmed by the user (2026-12-23);** boba freezes the set (Braintrust and the private Hugging Face dataset) and writes the run script.

### Part 2 run script merged (#217, 2026-12-23)
The user runs it with their own keys: steps in `scripts/ai-eval/README.md`, "Part 2", and on card 280.

### Part 2 redesign: one message per PR, pointing at lines only (user with boba, 2026-12-24)
The message marks the flagged lines and names the area, without our rule's claim, severity or message, and holds every non-test JS/TS file's patch, since a check's replacement often sits in another hunk. Seven new cases (31–37). Merged as #233–#237: one message per PR, JSON in and out, at most 5 findings per area spread across files, the whole patch when the PR's JS/TS patches total at most 20,000 characters, otherwise merged snippets plus `changedFiles` and `otherFiles` (S7.2-T19; `SPRINT7.2.md`, deleted 2026-12-28: `git show 8214b3b:planning/SPRINT7.2.md`). Open: what replaces "snippet-only"; whether "Ask Claude" follows (a whole PR can be over 30 KB).

### Part 2 run 1 done (boba, 2026-12-25)
30 PRs, 34 findings sent, 28 correct (prompt version 5, ±5). Misses: #2, #15, #16, #21, #27, #28; #15 and #16 confidently wrong. #21 led to R019 (S8-C3). Ratings are with the user; the summary goes here after.

### Part 2 runs 1–3 done, all on prompt 5 (2026-12-25)
From the run files (banh-mi), as answered / correct among answered / cost: run 1 (±5) 30 of 34 / 25 / $1.01; run 2 (±15) 31 / 25 / $1.28; run 3 (±5) 31 / 25 / $0.87. (boba's earlier "28 correct" for run 1 counted differently; the run files are the reference.)
- **Consistency:** runs 1 and 3 agree on 33 of 34; the one change is #23 (R015), unclear → likely-harmless. Run-to-run noise is about 1 case in 34.
- **Context:** ±15 made no difference: run 2 matches run 3 exactly.
- **Missed in all three runs:** #15 and #16 (R013, confirmed called likely-harmless: confidently wrong), #27 and #28 (R016, the cases behind prompt 6), #2 (R002), #21 (R015; it led to R019).
- **The user's view of the misses (2026-12-25):** #15 and #16 (R013, scrypt N=16384): the "confirmed" labels stand; Claude's likely-harmless is a miss. #27 and #28 (R016): Claude's reasoning made sense under prompt 5; prompt 6 (#244) addresses them. #2 (R002, a dev bypass moved to a `@Public()` controller): a known limitation, not something more rules or prompts fix: whether removed and added checks grant the same access can't be decided from the code alone, since real ACLs also live in data and config; that needs human review (added to KNOWN-LIMITATIONS, R002). #21 led to R019.
- Uploaded as `part2-run1-context5-prompt5`, `part2-run2-context15-prompt5`, `part2-run3-context5-prompt5`. #244 (prompt 6) can merge now. Offered to the user: a prompt-6 run at ±5 on the same cases, which needs a fourth run number.

### Part 2 ratings done, all three runs (the user, 2026-12-25; boba)
Every one of the 34 findings rated in each run (scale: `scripts/ai-eval/RATING-GUIDE.md`). Ratings, refreshed report and corrected cases are in the private Hugging Face dataset (`part2-ratings-run1..3.jsonl`, `part2-report.json`).

| Run | Useful | Partly useful | Obvious | Wrong | Accuracy on answered |
|-----|--------|---------------|---------|-------|----------------------|
| 1 (±5) | 28 | 2 | 1 | 3 | 0.833 |
| 2 (±15) | 28 | 2 | 0 | 4 | 0.806 |
| 3 (±5) | 30 | 1 | 0 | 3 | 0.806 |

- Run 1 vs run 3: same verdict on 0.971 of findings.
- **Wrong in every run:** #15 and #16 (scrypt at the default cost, called safe) and #28 (`execSync`, "no new risk"). #23 varies: obvious, wrong, partly useful.
- **Caveat:** runs 2 and 3 started from run 1's ratings (copied by a one-off script), and the user re-checked the rows that differed. So the ratings agree across runs partly by construction; the verdict agreement (0.971) does not have this problem.
- **Open with the user:** the labels for #2 and #27; how the rating guide treats a specific likely-harmless reason; for v0.8, a "found more" score and a plain-Claude baseline (no findings given).

### Part 2 run 4: prompt 6, ±5 (boba, 2026-12-25; #249 passes review at bbaacd3)
Same 34 findings. 26 answered, 23 correct among answered (0.885), $1.34; run 3 (prompt 5, ±5): 31 answered, 25 correct (0.806), $0.87. No refusals or errors.
- **More "unclear":** 8 of 34, against 3 in run 3. Accuracy rises because it answers less, not because it gets more right.
- **Agreement with run 3: 0.853 (29 of 34)**, against 0.971 between runs 1 and 3, so the prompt change is beyond run-to-run noise.
- **Fixed:** #27 and #28 (R016) moved to unclear-from-diff, matching their labels: what prompt 6 was for.
- **Lost:** #1 and #3 (R002, labelled likely-harmless) moved to unclear; correct in run 3.
- **Still wrong:** #15 and #16 (R013, scrypt at the default cost): Claude now names the default cost but still calls it safe. #2 and #21 are unchanged.
- **Noisy:** #23 (R015) moved to unclear (its label); it already flipped between runs 1 and 3.
- **Labels:** #2 stays likely-harmless (user, 2026-12-25), so it's a miss in runs 1–4. #27 stays unclear-from-diff (user, 2026-12-25): the code comment says the markup is already sanitised, but nothing in the hunk shows it; run 4 is right on it, runs 1–3 miss it. Both labels were already in the data, so no numbers change. **Ratings (user, 2026-12-25):** run 4's start from a copy of run 3's by finding number (Braintrust comment "copied from run 3"; rated rows left alone), then the user re-checks every row. Caveat: run 4's ratings agree with run 3's partly by construction, and more so than before, since 5 verdicts differ (#1, #3, #23, #27, #28) and a copied rating may not fit the new answer on those rows. Run 5 isn't rated.
- **Run 4 rated (user, 2026-12-26):** 32 useful, 0 partly useful, 0 obvious, 2 wrong (mean 0.941); run 3: 30 / 1 / 0 / 3 (mean 0.902). The user changed 2 copied rows: #28 wrong → useful (unclear, naming the missing piece: how `cmd` is built) and #23 partly useful → useful (names the open-redirect / `javascript:` risk and the exact gap). #1, #3 and #27 changed verdict but stay useful: the guide rates the explanation, and each names what's missing. Still wrong: #15 and #16, as in every run. Rated experiment: `part2-run4-context5-prompt6-e0594b8b` (an unrated duplicate upload can be deleted).

### Part 2 run 5: prompt 6 repeated on the changed findings (user asked; boba, 2026-12-25; #249)
Prompt 6 at ±5 again on the five findings that changed between runs 3 and 4 (5 PRs, each sent whole, 9 findings, $0.27).
- **All five changes held:** #1, #3, #23, #27 and #28 are unclear-from-diff again, so prompt 6 caused them, not noise. #27 and #28 are fixed, #23 matches its label, and #1 and #3 (R002, likely-harmless) are lost.
- **The caution spreads on one PR:** #1's PR also sends #31–#34. Run 5 moved #32 and #33 (R002, likely-harmless) to unclear; they were likely-harmless in runs 3 and 4. Prompt 6 is on the edge there, beyond what run 4 showed.
- Agreement with run 4 on these 9 findings: 0.778 (7 of 9), in the report as `promptRepeat`.

### Decision: Ask Claude goes ahead (user, 2026-12-26)
Part 2 is enough. Against the bar: accuracy 88% on answered (bar 80%), unclear 24% (bar 40%), 32 of 34 useful (bar half); confidently wrong 2 (bar 1), both the same scrypt pattern (#15, #16). **Ask Claude ships in v0.8.** **"Get an AI review" (S7-T27, D21) and Part 3 are dropped (user, 2026-12-26):** Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste. **Prompt 6 ships (user, 2026-12-26):** more prompt tweaking isn't expected to change much; no prompt 7.  **#15 and #16 are expected misses (user, 2026-12-26):** the PR doesn't hold enough context to judge the scrypt cost.

### Prompt version 6: is the result safe, not only the change (user, 2026-12-25; #244)
From #27 (an `innerHTML` path kept, its sanitiser out of view) and #28 (`sync-exec` swapped for `execSync`, `cmd` out of view): a verdict judges whether the code at the marked line is safe for its area after the change, not only whether the change adds risk. "Likely harmless" needs the result shown to be safe; "unclear from diff" applies even when the change adds no new risk. Both labels stay unclear-from-diff. Runs 1–3 all used prompt 5 (decided below); run 4 is the first on prompt 6.
**Merged (#244, 2026-12-25).** **Passes review (banh-mi, 8c5f6de, 2026-12-25); hold the merge until runs 2 and 3 are done (user):** each run record gets `promptVersion` (old records read as 5), the upload takes it from the records and refuses a file mixing prompts, and the report shows it and marks `differentPrompts` on a compared pair; `--skip` onto another prompt's file is refused. Run 1 is on Braintrust as `part2-run1-context5-prompt5`. **Decided (user, 2026-12-25): runs 1–3 all use prompt 5**, so they compare cleanly; prompt 6 is for the next round, after the new rules. Run 2 (±15) runs next on prompt 5. Run 3 (the ±5 repeat) waits until the user has seen run 2; it gives the noise baseline for reading run 2's changes with only 34 cases. Run 1 took 30 calls, about $1.01 and 3.5 minutes.

### Part 2 runs on the user's Claude plan, not the API (user, 2026-12-24)
The user chose to send the prompts the way a visitor will with "Ask Claude": through their Claude plan, not an API call. `part2/claude.ts` therefore calls `claude -p` (Claude Code, signed in with the plan) instead of the SDK, with the whole handed-over prompt as one user message, tools off and JSON output; no API key. The SDK's effort setting, server-side fallback and free token count don't apply. First, **one pass** (run 1, ±5, 30 cases) to see how many tokens the prompts use, from Claude Code's reported usage; runs 2 and 3 follow if the user decides to go on. Task: S7.2-T13.
Merged (#223, 2026-12-24), split into an ask step (`run-cli.mts`, `claude -p`, scores locally, writes `data/part2-run<k>.jsonl`) and an upload step (`upload-cli.mts`, the user's Braintrust key). Steps: `scripts/ai-eval/README.md`, "Part 2".
**One-case trial (boba, at the user's request, 2026-12-24):** `--run 1 --limit 1 --yes`, case #1 (R002): answered unclear-from-diff in 5.7 s (label likely-harmless; snippet-only label unclear-from-diff). About 1,690 tokens in (2 input + 1,689 cache write), 319 out; Claude Code's cost figure $0.02, so about $0.60 for 30 cases at that rate (an API-price figure; on the plan it counts toward usage limits). Not uploaded.
**Trial again (boba, user's go, 2026-12-24, on ffe797d):** same answer, unclear-from-diff: the replacement check isn't in the snippet and could be on the resolver decorator. 1,691 tokens in, 325 out, $0.02. Uploaded as `part2-run1-context5-prompt1-limit1-1c0c6be9` (Braintrust adds a suffix when the name exists); the four-level rating is in place (#227's check).

