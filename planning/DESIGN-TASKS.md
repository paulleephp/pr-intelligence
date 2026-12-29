# Design tasks (galbi)

**Source of truth (user, 2026-12-01): HTML prototypes in `design/`,** committed to the repo. Figma access lasts about a month (until early January 2027), so Figma is a working and presentation copy, kept in sync through the Figma MCP server while access lasts. After that, designs keep being edited in `design/` with no tool lock-in. Designs follow the specs in `planning/SPRINT<n>.md`, `planning/SPRINT<n>-TASKS.md`, `planning/PENDING_NEW_FEATURES.md` and STYLEGUIDE.md, so the frontend coder builds to a design instead of improvising.

**Figma file:** the link is in the local `agents.yaml` (`galbi` → `figma_file`), not in this public repo.

## How design fits the workflow
1. mochi writes a design brief here, pointing to the spec it covers.
2. galbi builds the prototype in `design/` on a task branch `sprint-<n>-d<task>` (e.g. `sprint-5-d1`), syncs the Figma copy, and opens a PR into `sprint-<n>` titled `[galbi] D<task>: <summary>`. The message to mochi includes the PR link and any decision that goes beyond the spec (new copy, a new state, a new color).
3. mochi takes any spec change to the user and sends the PR to banh-mi, who reviews it against the spec and STYLEGUIDE.md.
4. The user merges: that is the design approval. mochi links the prototype in the matching task brief.
5. takoyaki builds from the merged prototype and links it in the PR. banh-mi reviews that PR against the brief and the prototype.

**Rules for galbi**
- **Commit only inside `design/`.** No app code, tests, `.md` files or config. Same branch and identity rules as other agents (AGENTS.md "Branches" and "Identity"); never push to `staging` or `main`.
- **Prototypes are static HTML and CSS,** plain files that open in a browser with no build step. One page per screen or section (e.g. `design/analysis.html`, `design/ai-assessment.html`), shared styles in `design/css/tokens.css` and `design/css/components.css`. Keep each file under 10 KB (Biome's limit; it checks HTML and CSS) and run `npm run check` before opening a PR.
- **Tokens:** `design/css/tokens.css` holds every STYLEGUIDE.md color as a CSS custom property with the same value. A new color or token goes to mochi first, so it lands in STYLEGUIDE.md before it's used.
- **The spec wins.** Exact user-facing wording in SPRINT docs (e.g. SPRINT7.md "Frontend") is used as written; a wording change is proposed to mochi, not designed in silently.
- Never show severity or verdicts by color alone; check every page at mobile width (375 px).
- Design every state the brief lists (empty, loading, error, disabled), not just the happy path. Show states side by side on the page, labelled.
- Figma mirrors the prototype, not the other way round. If they differ, `design/` is right.
- **Assets are separate files** (user, 2026-12-02): no inline `<svg>` in the HTML. Icons live in `design/icons/` and load with `<img alt="">` (decorative) or a meaningful `alt`. The rule covers the app's icons too (user, 2026-12-02; STYLEGUIDE.md "Public Assets", POLISH-TASKS P16).

## D1. Current app as a prototype, with the style guide palette (S) — merged (#46, 2026-12-02)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D1b. D1 follow-ups from banh-mi's review (XS) — merged (#47, 2026-12-02)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D1c. Phone changed-files list without ARIA roles (XS) — merged (#51, 2026-12-02)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D2. AI assessment section (Sprint 7, S7-T4) (M) — merged (#48, 2026-12-02)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D3. PR with no findings (Sprint 6, S6-T2) (S) — merged (#79)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D4. Loading state, transition to the results, and header links (Sprint 6, S6-T2b and S6-T3) (S) — merged (#80)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D5. Light design instead of dark: Greenbar (Sprint 6) (M) — merged (#81, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D6. Cartoon line printer and mainframe (Sprint 6, S6-T2b and S6-T9) (M) — merged (#82, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D7. Logo for the Greenbar design (Sprint 6, S6-T3) (S) — merged (#84, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D8. Instruction line, and "How it works" in a terminal (Sprint 6, S6-T10) (S) — merged (#86, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D9. Sample analysis result on the landing page (Sprint 6, S6-T11) (S) — merged (#87, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D10. Prototype follows the app (S6-T5) (galbi, XS) — not started, after the release
Differences from S6-T5 where the app's version is the right one:
- Loading printer: a still copy with reduced motion, like the app's `printer-still.svg`.
- `analysis-files.html`: files sorted by severity, then name, so a "Not scanned" file sits among the "None" files.
- Tests row of the blast radius: an SVG warning icon in its own file instead of the ⚠ character.
- Risk indicators and Changed files at 1280 px: the app's 5-column grid (the left card is 6 px narrower).
- "Files by severity" skeleton at 768 and 375 px: remove the extra 12 px at the bottom.
- **Also (user, 2026-12-05, #121):** in the landing page samples, "Overall risk" and its badge are right-aligned at phone width too, as in the app.

## D18. AI section: key goes straight to Anthropic, plus copy and download (Sprint 7, S7-T4) (galbi, S) — merged (#132, 2026-12-08; banh-mi re-check passed): the design is approved; building it (S7-T4) has the go (user, 2026-12-22); added by the user, 2026-12-06

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D17. Fewer font files (galbi, XS) (Sprint 7) — PR #129 into `sprint-7` (moved from #128 at the user's request), pick applied in `design/` (2107dae), ready for review; **user picked Condensed all 600 + Mono all 400 (2026-12-06: "galbi's pick looks good")**; added by the user, 2026-12-06

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#129, #133). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D14. Results layout from 1024 px (Sprint 6, S6-T16) (galbi, XS) — merged (#119, 2026-12-05); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D16. Results page in reading order (Sprint 7, S7-T8 and S7-T9) (galbi, M) — merged (#131 with D15, 2026-12-08; banh-mi re-check passed); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D15. "What is blast radius?" tooltip (Sprint 7, S7-T7) (galbi, XS) — merged in #131 with D16 (2026-12-08); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D13. After submit: the PR being analyzed and "Analyze another PR" (Sprint 7, S7-T6) (galbi, S) — merged (#130, 2026-12-06); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D12. Placeholder in the PR input (Sprint 6, S6-T18) (galbi, XS) — merged (#117, 2026-12-05); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D11. Files by type (Sprint 6, S6-T16) (galbi, XS) — merged (#106, 2026-12-04)

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D19. "You may want to look at these files" (Sprint 7, S7-T24) (galbi, S) — merged (#161, 2026-12-15); added by the user, 2026-12-11

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D20. Review size and the largest file (Sprint 7, S7-T26) (galbi, S) — merged (#162, 2026-12-15); added by the user, 2026-12-12

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D21. "Get an AI review" (Sprint 8, S7-T27) (galbi, S) — **dropped (user, 2026-12-26)**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste; kept as a record; added by the user, 2026-12-12

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D22. Results grid without gaps (Sprint 7, S7-T38) (galbi, S) — in review (#184), layout decided 2026-12-20; added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#184). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D23. "Summary" sub-heading in Blast radius (Sprint 7, S7-T40) (galbi, XS); added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#200). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D24. Move the prototype's CSS files into `design/css/` (galbi, XS); after #184 (D22) merges; added by the user, 2026-12-20

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#192). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D25. "Ask Claude": open Claude with the prompt filled in (Sprint 8, S7-T4) (galbi, S) — **merged (#215 into `release-0.8.0`, 2026-12-23)**; added by the user, 2026-12-22
**Why (user, 2026-12-22):** "open claude with prompt filled in" ... "api key is gone". The visitor uses their own Claude plan; the answer stays in Claude, and our page shows no verdicts. Spec: `SPRINT7.md`, "Reshaped".
Update the AI section prototypes from D2 and D18 (`design/ai-assessment.html`, `design/ai-states.html`, `design/ai-results.html`):
- **Remove:** the API key field and its wording, the spend-limit tip, "Assess", the request size against 10 KB, estimated and used tokens, the loading and API error states, and the verdict results (`ai-results.html` goes, or stays only as a record).
- **Keep:** why it's offered, "Will be sent" and both not-sent lists (add `excluded-test`: test and fixture code isn't sent), the private repo, no eligible findings and over 30 KB states, and "Copy for Claude" and "Download JSON".
- **Add:** "Ask Claude", which copies the prompt and opens Claude with it filled in. Lay out how the visitor picks Claude Desktop or Claude on the web (e.g. one main button and a second link), a line saying Claude opens with the prompt ready and nothing is sent until they press send, and the long-prompt state (over about 14,000 characters: Claude opens empty and the visitor pastes).
- Wording: never "API key" or "bring your own key"; name Claude, not "AI provider".
**Review:** banh-mi against `SPRINT7.md` "Reshaped"; the user's merge approves it. Then takoyaki builds S7-T4.
**In review (#215, into `release-0.8.0`, 2026-12-23); decisions beyond the brief (galbi):**
- **Web first:** the main "Ask Claude" button opens Claude on the web (`claude.ai/new?q=`, new tab); the link under it reads "Use the Claude Desktop app instead" (`claude://`); removed in D33 (user, 2026-12-28). If Desktop isn't installed, `claude://` does nothing, while the web's worst case is an empty box and a paste. If the user's check shows `q` doesn't work on the web, swap them.
- **`excluded-test`** sits in "Not sent, on purpose" as "Not sent: test code", reason "Test and fixture code isn't sent to AI." (approved by the user, 2026-12-23); the list's note reads "…the rule's answer is complete, or the code is a test."
- New copy names Claude; the heading "AI assessment" and the spec's fixed not-sent reasons ("…never sent to AI") stay.
- **Added states:** "Nothing in this PR can be sent to AI" (in the spec, missing from the prototype); the line shown after pressing Ask Claude, with "Nothing opened? Paste it…"; the same for a long prompt; "Couldn't copy the prompt" when the browser blocks the clipboard.
- `ai-results.html` is deleted (kept in git history); the 30 KB state has text only, no meter.
- **Web first stays (user, 2026-12-23).** Figma: synced by galbi (2026-12-23) on the page "AI assessment (D2, D25)": Ready frames (1280, 390) with a new "Ask Claude panel" component, the new states, and a "Secondary button" component; the old Results frames and the Verdict tag are archived on "Archive (superseded)". The file link stays in the local `agents.yaml` (the repo is public).

## D26. Header mark and wordmark link home (Sprint 7.2, S7.2-T10) (galbi, XS); added by the user, 2026-12-23

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#218). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D27. Many R002 findings in one file (Sprint 7.2, S7.2-T15) (galbi, S); added by the user, 2026-12-24

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#226). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D28. Summary counts when one rule has many findings (Sprint 7.2, after S7.2-T15) (galbi, S; build takoyaki); added by the user, 2026-12-24

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#230). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D29. Say it's the PR's change, not ours: R002 count pill and an explanatory line (Sprint 7.2, after #240) (galbi, XS; build takoyaki); asked by the user, 2026-12-25

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#246; built #248). Full text: `git show 99262e5:planning/DESIGN-TASKS.md`.*

## D30. Results grid: Files by type in the shorter column, measured (Release 0.7.4, S7.4-T1) (galbi, XS; build takoyaki); asked by the user, 2026-12-27
Brief: S7.4-T1, `SPRINT7.4.md`, deleted 2026-12-28: `git show 8214b3b:planning/SPRINT7.4.md`. Update the prototype note in `design/grid-states.html` to the new rule and add a sample where Files by type moves to the right column because the left one is taller. PR into `release-0.7.4` from `release-0.7.4-d30`. **Merged (#272, 2026-12-27).** galbi's decisions beyond the brief: each column is measured down to its last card other than Files by type, so moving the card can't change the next measurement and the choice can't loop; without JS the right copy shows; `design/shorter-column.js` and `design/css/shorter-column.css` hold the prototype's measuring (`.ft-left`/`.ft-right`). `loading.html` keeps `.wide-only`/`.narrow-only` (open for the user).

## D31. Home page: "Why PR Intelligence" section (Sprint 8, S8-D1) (galbi, S; build takoyaki); go from the user, 2026-12-28 — **merged (#276, 2026-12-28)**; placed after the machines and before "Sample analysis" ("How it works" stays last); new `design/icons/external-dark.svg` for links on white cards
Brief and draft copy: `planning/SPRINT8.md` S8-D1. Four points in one band in `design/landing.html`, desktop and mobile; no competitor named. Branch `release-0.8.0-d31` from `origin/release-0.8.0`, PR into `release-0.8.0`.

## D32. Rule IDs in `design/` renumbered (Sprint 8, S8-C1) (galbi, XS) — merged (#279, 2026-12-28)
IDs only, following `lib/diff/util/legacy-rule-ids.ts`; the three retired rows in `ai-assessment.html` wait for D33.

## D33. "Ask Claude" design refresh (Sprint 8, before S7-T4) (galbi, S); scope from the user, 2026-12-28 — merged (#280, 2026-12-28)
Brief: `planning/SPRINT8.md`, "Ask Claude in v0.8", D33.

## D34. "Ask Claude": a place for "Line not found in the diff" (galbi, XS; before S7-T4); asked by the user, 2026-12-28 — **merged (#284, 2026-12-29)**
A new outcome, `line-not-found`: "Ask Claude" can't locate the finding's line in the patch (a safety net for a mismatch between our two readers of the same patch; not GitHub leaving changes out, as first written here), so it can't be sent. It isn't a security exclusion and wasn't left out on purpose. Give it a place in `design/ai-assessment.html` and `design/ai-states.html`: a row label "Line not found in the diff" with the sentence "We couldn't find its line in the patch GitHub sent." (user, 2026-12-28), in an existing "Not sent" group whose heading stays true, or a group of its own; propose which in the PR. Copy claims only what the tool does. Branch `release-0.8.0-d34` from `origin/release-0.8.0`.

