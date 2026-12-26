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
**Why:** a baseline that later designs build on, and the visual target for U7 (palette) and U8 (logo), which aren't built yet.
**Scope**
- `design/css/tokens.css` with every STYLEGUIDE.md token (anchors, severity text, mark and badge, file status, PR state, neutral surfaces), mirrored as Figma variables.
- Components: severity badge (solid critical, outline others), status badge, PR state badge, brand mark (`docs/brand/mark.svg`).
- Screens: landing page, and the analysis page (overview, severity, blast radius, changed files, affected areas, findings, "Not scanned" note), redrawn with the new palette. `docs/screenshots/` shows the current app; run it locally for real data.
**Result:** `design/` holds `tokens.css`, `components.css`, `analysis.css`, `landing.html`, `analysis.html` (mobile below 640 px), `components.html` (form states) and `index.html`. The user approved five decisions beyond the spec, recorded in STYLEGUIDE.md (text tokens, typography, usage rules); the fifth is layout only: on mobile the Analyze button sits below the input at full width.
**Acceptance:** every token in STYLEGUIDE.md has a matching custom property with the same value; the analysis page reads correctly at desktop and mobile width; `npm run check` passes.

## D1b. D1 follow-ups from banh-mi's review (XS) — merged (#47, 2026-12-02)
**Decided (user, via banh-mi, 2026-12-02).**
- **`--text-faint` contrast:** `#71717a` is 3.65:1 on the card, under WCAG AA (4.5:1) for small text. galbi picks a lighter value (banh-mi suggested `#82828b`, 4.63:1, or `#8a8a93`, 5.15:1) and sends it to mochi for STYLEGUIDE.md "Text".
- **`components.html` side gutter:** add one (16 px, like the other pages).
- **Mobile changed-files row:** at 375 px the table scrolls sideways before severity shows. Redesign the mobile row so the severity badge is visible without horizontal scrolling (e.g. a stacked row: path on one line, status, +/− and severity below). The desktop table stays as it is.
**Acceptance:** contrast of the new faint value is at least 4.5:1 on the card and page surfaces; no horizontal scroll on the analysis page at 375 px; `npm run check` passes.
**Frontend follow-up:** P13 in `POLISH-TASKS.md` (takoyaki), after this merges.

## D1c. Phone changed-files list without ARIA roles (XS) — merged (#51, 2026-12-02)
**Decision (user, via banh-mi, 2026-12-02):** no redundant ARIA roles. D1b's stacked phone rows restyle the table (`display: grid` on `tr`), which drops table semantics in some browsers and needed explicit roles to restore them.
**Scope:** in `design/analysis.html` and `analysis.css`, at 640 px and below, show a separate native list of changed files instead of the restyled table; above 640 px, the plain table with `display` unchanged on every table element. Hide each with `display: none` in the other's range. Each list item labels its values in text a screen reader reads without ARIA (visually hidden "Status:", "Type:", "Lines:", "Severity:" spans via a CSS class, or a `<dl>`); galbi picks the markup and shows it. The look can stay close to D1b's stacked row. Also fold in the D2 lock icon on the "Assess again" key form.
**Added (user, via banh-mi, 2026-12-02):** in the desktop table, cut the folder part of a long path and always show the file name (`src/conf…/keys.ts`). `.dir` and `.name` spans with a `--n` length per cell, not a flex row (which breaks copied paths); no `direction: rtl`, no ARIA.
**Added (user, 2026-12-02):** the lock icon is a separate file, `design/icons/lock.svg`, not inline SVG (also replaces D2's inline copy in `ai-assessment.html`; 1fba985). Partly shown paths for long file names are fine as designed; no further truncation work.
**Acceptance:** no `role` attributes; no sideways scroll at 375 px; severity visible on every row; in the desktop table the folder part is cut and the file name always shows; a file name wider than the column wraps onto 2–3 lines (mostly at 1024–1200 px); `npm run check` passes.
**Frontend follow-up:** P13b (takoyaki).
**Review notes (banh-mi):** `lock.svg` hard-codes its stroke to `#a1a1aa` (`--text-secondary` today), since an `<img>` can't inherit `currentColor`; if the icon must follow the token, use a CSS mask with `background: currentColor`. Open: the "key entered" form in `design/ai-states.html` (hint row) has no lock icon, while the other two key forms do (small follow-up, not scheduled).

## D2. AI assessment section (Sprint 7, S7-T4) (M) — merged (#48, 2026-12-02)
**Why:** the main new UI in Sprint 7. takoyaki builds S7-T4 from this prototype.
**Spec:** SPRINT7.md "Frontend" 1–4 (exact wording) and SPRINT7-TASKS.md S7-T4.
**Scope:** every state S7-T4 lists: the always-visible explanation; "Will be sent" and the two not-sent lists (security, on purpose) plus `possible-secret` and `excluded-file`; private repo; no eligible findings (no button); too large; the key form with its "Bring your own key…" text and the size against the 10 KB cap (e.g. "6.2 KB of 10 KB"); loading (tens of seconds); errors per status; results with each verdict next to its finding and the rule's severity unchanged (verdicts in text and icons).
**Depends on:** D1 (components and variables).
**Result:** `design/ai-assessment.html` (ready), `ai-states.html`, `ai-results.html`. Approved with it (user, 2026-12-02): the new copy in the PR body (verdict labels and icons, not-sent lines, form, errors including "Anthropic account limit reached" for `usage-limit`, results footer), the 10 KB size line, the security-held "Nothing in this PR can be sent to AI" state, and dropping `not-js-ts`. Spec updated to match in SPRINT7.md and SPRINT7-TASKS.md.
**Acceptance:** each S7-T4 state is shown and labelled; the key field looks and reads as never stored; desktop and mobile widths.

## D3. PR with no findings (Sprint 6, S6-T2) (S) — merged (#79)
**Why (user, via galbi, 2026-12-04):** the prototype only shows a PR with findings. The app shows "No risky changes detected." in a small box, which can read as "this PR is safe". The user agreed to improve the message; merging the design PR approves the exact wording.
**Scope:** a new page, `design/analysis-empty.html`, linked from `design/index.html`: desktop and phone, with and without unscanned files. Branch `sprint-6-d3`, PR into `sprint-6`.
**Proposed copy** (Risk indicators card):
- Title: "No risky changes detected"
- Body: "None of the rules matched this PR. The rules only cover known patterns, so this doesn't prove the change is safe."
- Only when some files weren't scanned: "1 file wasn't scanned (binary or no diff)." / "3 files weren't scanned (binary or no diff)."

**No severity breakdowns (user, 2026-12-04):** "if there are 0 finding, there is no point in showing severity breakdowns". With 0 findings, "Severity distribution" (bar and legend) and "Files by severity" are both left out. "Line changes" moves into the summary card, in the left column beside "Blast radius" (above it on phones), and its old card isn't shown (galbi, #79). The "Not scanned" count under "Files by severity" goes with it; the line in the Risk indicators card covers it.

**Unchanged:** the "No risks" badge, the 0 in "Risk findings", the Severity column in the changed-files list (it also shows "Not scanned"), and the hidden Affected areas section.
**Beyond the brief (galbi, #79; approved by the merge):** zero counts in the severity legend use the faint text color instead of dimming the whole item; on phones, a long module name no longer pushes the blast radius level badge out of line (`analysis.css`).
**Also in this PR:** the S6-T4 labels in `design/` become S7-T4 (the AI sprint was renumbered).
**Acceptance:** no green or other "all clear" color; no sideways scroll at 375 px; `npm run check` passes.

## D4. Loading state, transition to the results, and header links (Sprint 6, S6-T2b and S6-T3) (S) — merged (#80)
**Why (user, 2026-12-04):** after submitting a PR the app shows a skeleton that doesn't match the results page. The user wants an "Analyzing PR" spinner with skeletons matching the design behind it, and a smooth transition from loading to results.
**Scope**
- A loading page in `design/`: skeletons of the results sections (summary, files by severity and line changes, affected areas, risk indicators, changed files) with the same cards, grid and spacing as `analysis.html` and `analysis-files.html`, and the "Analyzing PR" spinner in front. Desktop and phone. The spinner must be visible without scrolling.
- The transition, shown in the prototype with plain CSS: what fades or moves, for how long, and what happens with `prefers-reduced-motion`. It must not delay the results.
- Decide how the spinner works with the form button, which already shows a spinner and "Analyzing..." while loading: avoid saying the same thing twice.
- Sections that may not appear (Affected areas is hidden when empty): choose what the skeleton shows so the page moves as little as possible.
- **Header on every prototype page:** remove "Dashboard", and point "GitHub ↗" to `https://github.com/paulleephp/pr-intelligence`.

**Rules:** no inline SVG, no redundant ARIA roles, tokens only. Branch `sprint-6-d4`, PR into `sprint-6`.
**Acceptance:** placed side by side, the skeleton's cards line up with the results' cards; no sideways scroll at 375 px; `npm run check` passes.
**Decisions (galbi, #80; approved by the merge):**
- **Transition:** the results appear at once, and the loading layer fades out on top of them in 250 ms. With `prefers-reduced-motion`, no fade and no moving parts. `design/loading-transition.html` shows it for each kind of result.
- **Form button:** disabled while loading, and keeps the label "Analyze PR". "Analyzing PR" over the skeleton is the only loading message.
- **Spinner:** a CSS ring (`.spin` in `components.css`), not an SVG.
- **Affected areas** isn't in the skeleton, because many PRs don't have that section.
- **Skeleton labels** are real text only where they stay in the same place in every result. The severity parts are plain blocks, so a PR with no findings doesn't briefly promise a breakdown.

## D5. Light design instead of dark: Greenbar (Sprint 6) (M) — merged (#81, 2026-12-04)
**Why (user, 2026-12-04):** "I'm tired of seeing sass sites in dark mode. Can we design light colored design instead?" Light replaces dark: one theme, no toggle.
**Step 1, the user picks a direction:** two clearly different light directions, each shown on the landing page and the analysis page (desktop and phone). Not a plain inversion of the dark palette, and not a generic white SaaS page. Send mochi screenshots or pages the user can open. Don't restyle the rest before the user picks.
**Step 2, apply it:** new values in `design/css/tokens.css`, keeping the token names so layouts and the app's code don't change. Every page in `design/` follows, including D3, D4 and the AI pages (D2).
**What changes from the dark palette**
- **Severity:** every level needs new text, mark and badge values for a light background. Critical stays the loudest and stays its own level; levels stay distinct with red-green color blindness; never color alone. The "no tinted fills" rule existed because tints turn brown on a dark page, so light tints are allowed again if they work.
- **Title gradient and brand mark:** emerald-400 to cyan-400 is too pale for text on a light page, and STYLEGUIDE.md says not to place the mark on a light background. Propose what replaces both rules. The mark's shape stays.
- File status, PR state, button, focus, form error, skeleton and loading layer colors. Colors written outside `tokens.css` (the header background, `design/icons/lock.svg`) become tokens or get new values.

**Rules:** text contrast of at least 4.5:1 on every surface it's used on, and 3:1 for input borders, icons and focus outlines; list the measured values in the PR. Branch `sprint-6-d5`, after #79 and #80 merge (step 1 can start now).
**mochi, after the user picks:** STYLEGUIDE.md "Colors and brand" and "Text". The GitHub Pages site and `docs/style-guide.html` were removed instead of redesigned (user, 2026-12-04).
**Picked (user, 2026-12-04): direction A, Greenbar** ("I love this idea!"), based on the green-striped continuous paper code used to be printed and reviewed on. Striped green page, white sheets, pine-green text and button, striped file rows, nearly square corners. Solid dark title; the gradient stays only in the logo, which is unchanged. Critical is the only solid badge; high, medium and low get light tints. Fonts: IBM Plex Sans, Sans Condensed and Mono.
**Added by the user:** the paper's feed holes down both edges of the screen, "so that the whole site looks like that green bar sheet on the background".
- The holes and stripes are one page background that scrolls with the content, on every page, with the hole spacing matching the stripes. Drawn in CSS or one small separate SVG file.
- Content never overlaps the holes. On phones the hole strips get narrower or go away, so the content keeps its width; no sideways scroll at 375 px.
- Text never sits on a stripe edge or a hole with less than 4.5:1 contrast, and the stripes stay quiet behind a long results page.

**Contrast exception (#81):** the filled part of a "Files by severity" bar against its track is under 3:1 for medium, none and low (2.73 to 2.97). Accepted, because each bar's label and count are in text beside it.

**New tokens** (inset background, input border, focus, badge tints, stripes, holes, corner sizes) are listed in the PR. **No color-blindness checks (user, via banh-mi, 2026-12-04):** "no need to worry about red-green color blindness". This replaces the color-blindness requirement above. The darker critical and high colors galbi already chose stay, and severity still always has a text label.

## D6. Cartoon line printer and mainframe (Sprint 6, S6-T2b and S6-T9) (M) — merged (#82, 2026-12-04)
**Why (user, 2026-12-04):** "cartoonized version of these giant IBM printers that used to print using these sheets would be nice touch. It could also have another machineries that were used for computing around back then, also in cartoonized versions".
**Depends on:** D5's colors. Its own PR, so it doesn't hold up D5.
**Scope**
- A small set of original cartoon drawings in one style: a giant line printer feeding out greenbar paper, and a few other machines of the time, e.g. a tape drive, a card punch, a mainframe cabinet with lights, a terminal.
- Where they go is galbi's proposal. Starting points: the landing page, with the printer feeding out the page's own paper; the loading state, with the printer printing while "Analyzing PR" shows (builds on D4); the no-findings message. The results themselves stay free of decoration.
- Show the user the drawings and placement before finishing every size.

**Rules**
- Original drawings, not traced from photos or existing artwork. No IBM name, logo or other company's branding on the machines.
- Separate SVG files in `design/illustrations/`, no inline SVG, small files. Decorative, so `alt=""`.
- Never severity red, orange or yellow: those colors mean something here.
- Any movement is small, stops with `prefers-reduced-motion`, and never delays results.
- On phones they shrink or go away before they push the form down the screen.

**Picked (user, 2026-12-04), from galbi's first set; these replace the scope above:**
- **Landing page:** the giant line printer in the middle and the mainframe cabinet on its left. Phones show only the printer.
- **"Analyzing PR":** the small printing printer replaces D4's spinner ("looks great!").
- **Dropped:** tape drive, card punch and terminal ("too distracting"). The no-findings message has no drawing, and neither do the results.
- The three drawings keep their current style.
- **Landing page changed (user, 2026-12-04): all five machines, but quieter.** "I really like 5 machine page but I would like it to receive less attention." This replaces the two-machine landing page above. **Picked: B1,** the machines in pale greens close to the page's own, as if printed on the paper, at the same size and place as the first version. **B3** (B1's colors, about 30% smaller, standing on the footer) is kept for later secondary pages such as privacy, terms and contact (`PENDING_NEW_FEATURES.md` U9); no page uses it yet. The title and form must be what people see first. The no-findings message and the results still have no drawing, and the loading printer stays as it is.

## D7. Logo for the Greenbar design (Sprint 6, S6-T3) (S) — merged (#84, 2026-12-04)
**Why (user, 2026-12-04):** "the logo may have to change". The mark (diff lines on the emerald-to-cyan gradient) was made for the dark theme.
**Scope:** two or three options next to the current mark, each shown in the Greenbar header with the wordmark, large, and as a favicon at 16 and 32 px. At least one keeps the diff-lines idea and only changes its colors. Keeping today's mark is a valid outcome.
**Rules:** one SVG file per option, readable at 16 px, works on the light header and on both light and dark browser tabs, no severity colors, no other company's logo or look.
**After the pick:** galbi's PR updates the prototype (`design/`); mochi updates STYLEGUIDE.md "Brand mark". The old `docs/brand/mark.svg` was removed with the GitHub Pages site.
**Picked (user, 2026-12-04): option B,** the diff lines on a greenbar sheet with feed holes. It's the busiest option at 16 px, so the favicon is a simplified drawing of the same mark, without feed holes and with wider diff lines (`design/brand/favicon.svg`; approved by the merge). The mark is `design/brand/mark.svg`.

## D8. Instruction line, and "How it works" in a terminal (Sprint 6, S6-T10) (S) — merged (#86, 2026-12-04)
**Why (user, 2026-12-04):** the page needs a more explicit instruction. Wording approved by the user; use it exactly: "Paste the link to a public GitHub pull request, then press Analyze PR."
**"How it works" (user, 2026-12-04):** dropped at first, then brought back: "Let's keep how it works and the terminal but put it at the very end of the page". So it's the terminal version (galbi's commit 325c91c), as the last section before the footer, after the machines. Wording approved by the user:
  1. **Paste a PR link.** Any public GitHub pull request.
  2. **The rules check the changes.** Fixed rules look for risky patterns, mainly in JavaScript and TypeScript. No AI involved.
  3. **See where to look first.** Findings by severity, the areas affected and how far the change spreads.

- The heading and steps are real HTML (heading and ordered list) in green monospace text on a dark green screen, at least 4.5:1. Scan lines and glow stay faint, and nothing moves. On phones: a thin case, no control panel, no keyboard.
- The section shows only on the landing page, before an analysis: hidden while loading and on results.
**Decisions (galbi; approved by the merge):**
- The line stays in every form state, also while loading and above results, so the cards below don't jump.
- With an error, the line stays in place and the error shows below it, at 16 px like the line (was 14 px). The input points to both with `aria-describedby`.
- On phones the line sits below the button.
- **Phone spacing (640 px and below, #86):** 24 px above the title (was 48), 16 above the intro (was 24) and 24 above the form (was 48), so "Analyzing PR" fits on a 375 × 667 screen with the line in place. The same on the landing, loading and results pages. Tablet and desktop don't change.

**Order on the landing page:** title, form with its line, the five machines in pale greens, the sample result (D9), the terminal, footer. The small terminal stays in the machine row unless the two look odd together.
**Acceptance:** exact wording; no sideways scroll at 375 px; `npm run check` passes. Branch `sprint-6-d8`.

## D9. Sample analysis result on the landing page (Sprint 6, S6-T11) (S) — merged (#87, 2026-12-04)
**Why (user, 2026-12-04):** "above how it works, I think we need a sample analysis result show casing what the user will see after analysis. Doesn't need to contain everything; showing a couple of serverity breakdown would be enough".
**Depends on:** D8 (its own PR after it).
**Scope:** a section between the machines and the terminal, with a small part of the results page:
- "Severity distribution" and "Files by severity", with the overall risk badge and the sample PR's title. At most two or three findings below them if it still looks small. No tables, no blast radius.
- The same components and styles as `analysis.html`, so it looks exactly like the real thing. Real HTML, not a screenshot.
- **Clearly a sample:** proposed heading "Sample analysis", with the line "Example data, not a real pull request." The user approves the wording by merging.
- Made-up data that adds up (counts, files and severities agree, and each finding is one the rules really produce). No real repository, person or company, and nothing that looks like a secret.
- Nothing in it is clickable, and it can't be mistaken for the result of the visitor's own PR.
- It shows only on the landing page, like the machines and the terminal.

**Rules:** tokens only, no new drawings. It stays quieter than the title and form. Branch `sprint-6-d9`.
**Acceptance:** desktop and phone; no sideways scroll at 375 px; headings in a sensible order with the rest of the page; `npm run check` passes.

**Decisions (galbi, 2026-12-04; approved by the merge):**
- One card, as wide as the form and the terminal: PR title "Add password reset by email", overall risk badge, "Severity distribution" and "Files by severity". No findings list.
- "Sample PR" stands where the real page has the PR number and state. No author, repository or file name.
- Data from an invented 8-file PR run through the real `analyzeDiff`: 5 findings, 1 high (R015), 3 medium (R001 twice, R003), 1 low (R005); files: 1 high, 3 medium, 1 low, 3 none. Overall High, not Critical, so the solid red badge doesn't pull attention from the form.
- Differences from `analysis.html`: both charts share one card; "Files by severity" uses the small label style; the legend's column gap is 14 px, not 20. Headings: h2 "Sample analysis", h3 the PR title, h4 the charts.

**Three samples in a carousel (user, 2026-12-04):** "Sample analysis looks good, can we add two more analysis, possibly with carousel?"
- **First:** the High sample above, unchanged.
- **Second:** a PR with a Critical finding, so visitors see the strongest level. It isn't first, so the solid red badge doesn't compete with the form.
- **Third:** a PR with no findings, with D3's message and "No risks" badge and no severity breakdowns (the rule for real results).
- Data for both comes from invented PRs run through the real `analyzeDiff`, like the first.
- **The visitor moves it, never a timer.** Three round dots show which sample is open and jump to one (see the carousel decisions below). Swiping works on phones. These controls are the only clickable things in the section.
- All three take the same height, so the terminal below doesn't move when switching.
- Works with the keyboard, with visible focus. Cards that aren't showing can't be reached by keyboard or screen reader, or all three are readable in order; galbi picks one. No sliding with `prefers-reduced-motion`.
- The label "Example data, not a real pull request." stays visible for all three.
- Prefer CSS scroll snapping over a script or library. Without JavaScript the first sample still shows.

**Carousel decisions (galbi, 2026-12-04; approved by the merge):**
- Critical sample: "Add checkout payments", 9 files, 5 findings: 1 critical (R007), 2 high (R012, R015), 1 medium (R003), 1 low (R005); files 1/2/1/1, 4 none. No-findings sample: "Fix typos on the help page", 3 files, 7 lines, with the three summary tiles.
- **Controls are three round dots, like the paper's feed holes (user, 2026-12-04):** "can we get rid of the arrows and numbers from the carousel controls at the bottom? they can just be round circles, matching the puncholes on the side of the screen". This replaces the previous, 1, 2, 3 and next buttons.
  - Same shape and size as the holes on desktop. The open sample's dot is clearly different, and not by a slight color change alone (e.g. filled against empty).
  - Each dot is a button with a 44 × 44 px click area and a name for screen readers ("Sample 1 of 3: High risk"); the open one has `aria-current`. Focus is visible.
  - The dots need 3:1 contrast with the page. The holes' own colors are decoration and may be too pale for a control, so the outline can be darker.
- The cards are a list, all readable in order by a screen reader, with nothing focusable inside.
- Without JavaScript the buttons are hidden, and the row can still be swiped.
- The no-findings card leaves out the "+4 / −3" line, and on phones its tiles are one line each, so all three cards are equally tall.
- Not tested in Safari, Firefox or with a screen reader.

## D10. Prototype follows the app (S6-T5) (galbi, XS) — not started, after the release
Differences from S6-T5 where the app's version is the right one:
- Loading printer: a still copy with reduced motion, like the app's `printer-still.svg`.
- `analysis-files.html`: files sorted by severity, then name, so a "Not scanned" file sits among the "None" files.
- Tests row of the blast radius: an SVG warning icon in its own file instead of the ⚠ character.
- Risk indicators and Changed files at 1280 px: the app's 5-column grid (the left card is 6 px narrower).
- "Files by severity" skeleton at 768 and 375 px: remove the extra 12 px at the bottom.
- **Also (user, 2026-12-05, #121):** in the landing page samples, "Overall risk" and its badge are right-aligned at phone width too, as in the app.

## D18. AI section: key goes straight to Anthropic, plus copy and download (Sprint 7, S7-T4) (galbi, S) — merged (#132, 2026-12-08; banh-mi re-check passed): the design is approved; building it (S7-T4) has the go (user, 2026-12-22); added by the user, 2026-12-06
**Why (user, 2026-12-06):** "I like A, B, no key on server". The key now goes from the browser straight to Anthropic, and the same payload can be copied or downloaded without a key (SPRINT7.md "Bring your own key", Frontend 2 and 5).
**Scope** (update the merged D2 pages: `ai-assessment.html`, `ai-states.html`, `ai-results.html`)
- **Key wording** on every key form, with the lock icon in both places: it goes from the browser straight to Anthropic, never to our server, and is never stored; plus a short tip to use a key from a workspace with a low spend limit. **Don't mention "bring your own key" anywhere; that framing is dropped (user, 2026-12-06).** The line starts "It goes from your browser straight to Anthropic…". Draft: "It goes from your browser straight to Anthropic, never to our server, and is never stored. Tip: use a key from a workspace with a low spend limit." Remove "Bring your own key" from every D2 page, including headings and hints. Propose final copy in the PR; the user approves it with the merge.
- **Copy and download:** "Copy for Claude" and "Download JSON" (secondary, not competing with "Assess"), with a short line on what they're for ("No key? Copy the findings and our instructions into your own Claude."). Where they sit next to the key form, the "Copied" confirmation (announced, not colour alone), and phone width.
- **States:** over 10 KB now shows "Too large for AI assessment (over 10 KB)" with copy and download still offered; a new state over 30 KB, with neither (wording proposed in the PR). Add a `network` error ("Couldn't reach Anthropic") to the errors.
- Keep each file under Biome's 10 KB; split styles into a new CSS file if needed (as in D13).
**Acceptance:** every changed state at 375 and 1280 px; no browser for agents, "Manual checks" note for the user.
**Design in #132 (galbi, 2026-12-06):** only the `ai-*.html` pages and `ai.css` changed; they now link `after-submit.css` for the D13 `.btn-secondary`.
- Key line on every key form (ready, "Key entered", "Assess again"), always with the lock: the draft as written. "Bring your own key" is gone (it was only in the hints).
- Copy and download sit under "Assess" in the same key block, behind a thin divider: "No key? Copy the findings and our instructions into your own Claude." plus "Copy for Claude" and "Download JSON" as outlined secondary buttons, side by side on phones.
- Copied: the button changes to "✓ Copied" (about 3 s), and a visible `role="status"` line says "Copied. Paste it into a new chat with Claude."
- Over 10 KB: the old callout plus "You can still copy…" and both buttons. Over 30 KB (new): "Too large for AI assessment or copying (over 30 KB)" / "The findings for this PR come to 34 KB. The rule results above are complete." No buttons.
- Errors, mapped from what Anthropic returns (the browser calls it directly): 401 invalid key · 429 rate limited · 403 account limit · refusal: declined · unreadable answer after one retry: invalid output · 5xx: provider error · no response: network, "Couldn't reach Anthropic" / "Check your connection and try again." S7-T4 updated to match.
- The copy is proposed for the user to approve with the merge.
- **Fix from review (banh-mi):** the error status line must follow Anthropic's documented errors: a spend cap is a 429 with `enforced_spend_limit_reached` (account limit, not rate limited), low credit is 402, no model access is usually 404; full mapping in S7-T4. Codes only, the copy stays.

## D17. Fewer font files (galbi, XS) (Sprint 7) — PR #129 into `sprint-7` (moved from #128 at the user's request), pick applied in `design/` (2107dae), ready for review; **user picked Condensed all 600 + Mono all 400 (2026-12-06: "galbi's pick looks good")**; added by the user, 2026-12-06
**Why (user, 2026-12-06):** asked how much data fonts cost. Each visit downloads about 89 KB of fonts (Latin, all preloaded; build of 2026-12-04): Plex Sans 400–700 is one variable file (40 KB), Plex Sans Condensed 600 + 700 two files (29 KB), Plex Mono 400 + 500 two files (20 KB). Dropping one weight of Condensed and one of Mono saves about 24 KB (89 → 65 KB). The user decides from what galbi shows.
**Scope**
1. List where each Condensed weight (600, 700) and each Mono weight (400, 500) is used in `design/` and in `app/` (read only), with the token or class.
2. A comparison page, `design/font-weights.html`, showing the real places side by side, today vs one weight: Condensed all-600 and all-700; Mono all-400 and all-500. Use the actual headings, numbers and code lines from `landing.html` and `analysis.html`, at 375 and 1280 px.
3. Check, without a browser, whether Google's IBM Plex Sans has a width axis (`wdth`) that reaches the Condensed width (one light request for the Google Fonts CSS with `wdth` is fine). If it does, add a third column to the page: Condensed headings drawn from Plex Sans at that width, and note how much bigger the Plex Sans file gets with the axis. If it doesn't, say so and leave this out.
4. A recommendation in the PR, with the size saved by each option.
**Findings in #129 (galbi, 2026-12-06):**
- Usage: Condensed 700 = the wordmark and the hero h1 only; Condensed 600 = every card title (`CARD_TITLE`), the sample title and the AI section head. Mono 500 = only "How it works" and its 3 step titles; Mono 400 = all other mono text.
- Sizes (Latin): today 89.1 KB. Condensed all 600 saves 14.0 KB, all 700 saves 14.8 KB. Mono all 400 saves 10.1 KB, all 500 saves 10.0 KB. Both one-weight changes: 65.0 KB.
- Width axis: Google's Plex Sans has `wdth` 75–100 (Condensed is 75%). It makes Plex Sans 20.1 KB bigger and replaces both Condensed files: 80.4 KB, a saving of only 8.7 KB.
- Recommendation: Condensed all 600 + Mono all 400, saving 24.1 KB. Card titles unchanged; the hero h1 and the wordmark (part of the logo lockup) go one step lighter; the 4 Mono 500 lines already stand out by colour.
- For takoyaki's follow-up: the weights in `app/layout.tsx`; `font-bold` → `font-semibold` on the `page.tsx` h1 and the Header wordmark (otherwise browsers draw a fake bold); `font-medium` → `font-normal` in `HowItWorks.tsx` (corrected after merge: removing it lets preflight's `strong { font-weight: bolder }` ask for Mono 700).
- **Follow-up after merge (banh-mi):** `design/css/how.css` `.how strong` sets no weight, so the browser default `bolder` asks for Mono 700 and `landing.html` draws a fake bold on the three step titles. Fix (galbi, one line): `.how strong { font-weight: 400; }`, in PR #133. **Merged (#133, 2026-12-08; banh-mi re-check passed).** The width-axis figures on `font-weights.html` stay: measured bytes give 80,436 (80.4 KB) and a saving of 8,656 (8.7 KB); 80.5/8.6 came from adding rounded per-file sizes (arithmetic in #133).
**Applied in #129 (galbi, 2026-12-06):** `tokens.css` loads only Condensed 600 and Mono 400; `.wordmark` and `.hero h1` are 600; `.how h2` is 400 and `.how strong` no longer sets a weight. Only `font-weights.html` (the record) still loads Condensed 700 and Mono 500, for its "Today" column.
**After the pick:** galbi adds to #129 the change in `design/` itself (no Condensed 700 or Mono 500 left: hero h1 and wordmark at 600, "How it works" titles at 400, and `tokens.css`/`components.css` if they name those weights), so the merged prototype matches; the user's merge of #129 approves it. takoyaki then builds S7-T13.
**Out of scope (first pass):** changing `design/css/tokens.css` or the app. Once the user picks, mochi writes a small task for takoyaki (`app/layout.tsx` weights, STYLEGUIDE.md via mochi).
**Acceptance:** the page shows every option at both widths; the usage list is complete; no browser for agents, the visual comparison is a "Manual checks" note for the user.

## D14. Results layout from 1024 px (Sprint 6, S6-T16) (galbi, XS) — merged (#119, 2026-12-05); added by the user, 2026-12-05
The prototype follows the app: from 1024 px up, Risk indicators and Files by type side by side, Changed files at full width below; below 1024 px unchanged (user, after a browser check of #115: the file list was "very difficult to read" at 1024 px). Update `analysis.html`, `analysis-files.html`, `analysis-empty.html` and the loading page to match `PRResults.tsx` and `PRResultsSkeleton.tsx` as merged in #115. Files by type rows alternate colors like the Changed files list (`--surface-inset` on odd rows), at every width (user, 2026-12-05). No new design choices.

## D16. Results page in reading order (Sprint 7, S7-T8 and S7-T9) (galbi, M) — merged (#131 with D15, 2026-12-08; banh-mi re-check passed); added by the user, 2026-12-05
**Why (user):** "I think we need to organize the way the information is presented on the analysis result page. Currently the result page looks visually appealing because there is right mix of text and visual elements however, when you actually use the anlaysis results, I find that I have to jump between each sections a lot of times to really comprehend the results."
The order, the new fields and the reasons are in `SPRINT7-TASKS.md` S7-T9. Design:
- **The summary** with the project (`owner/repo`) and the created date added, and Blast radius reduced to its level.
- **The new Project info card**, about the size of Risk indicators: project name and link, stars, forks, description, website, topics and the latest release link. Also show it with no description, no website, no topics and no release.
- **The grid.** Top to bottom and left to right: Project info, Risk indicators, Line changes, Files by severity, Files by type, then Blast radius (details plus Affected areas, one section), then Changed files. Two columns from 1024 px, one below, unless a different split reads better. If it does, say so in the PR.
- **The no-findings result** (D3) in the new order.
- The loading skeleton in the new order.
- The D15 tooltip, on the Blast radius heading in its new place, can be done in the same PR.
Pages: `analysis.html`, `analysis-files.html`, `analysis-empty.html` and the loading page, at 375 and 1280 px. This replaces D14 (the Sprint 6 layout tweak) for those pages once merged. No browser for agents: visual check as a "Manual checks" note.
**Design in #131 (galbi, 2026-12-06):**
- **Grid from 1024 px:** Project info | Risk indicators, then Line changes | Files by severity, where Files by severity spans two rows and Files by type sits under Line changes (a plain 2-column grid left a hole after Files by type; this keeps the phone reading order). Blast radius and Changed files are full width. With no findings, Line changes and Files by type pair up.
- **Summary:** `acme/api` (link) starts the meta line; the created date sits in the author line ("@octo-dev · opened Dec 3, 2026", a `<time>` with the full timestamp as its title). The Blast radius level is a 4th tile, with the D15 help button. Tiles 4 across, 2×2 on phones. Severity distribution is full width.
- **Project info:** Stars and Forks as tiles, then rows for Website, Latest release and Topics (chips). For takoyaki: show the website without `https://`; the release name as link text, falling back to the tag, followed by the date.
- **Blast radius card:** details in 1/3 beside Affected areas in 2/3 from 1024 px; areas in 2 columns from 1280, 1 below. With no areas (with or without findings): "None: no finding falls in an area (Auth, Database, Configuration, Tests or Security)." (reworded after banh-mi's review, d109319). The help button sits in a row right after the `<h2>`, not inside it; the summary tile's button stays inside its `<p class="label">`.
- **Pages (10 KB limit):** Blast radius and Changed files are in `analysis-files.html`. A new `analysis-variants.html` has the Project info variants, the D15 button states and popup, and the variants moved from `analysis-empty.html`; `components.html` only links to it. The loading skeleton has 3 table rows, down from 5.

## D15. "What is blast radius?" tooltip (Sprint 7, S7-T7) (galbi, XS) — merged in #131 with D16 (2026-12-08); added by the user, 2026-12-05
**Why (user):** "Another prioritized task for next sprint. Add tooltip with question mark icon next to Blast radius header. It should explain what blast radius is when clicked or hovered over it"
Behavior and draft text: `SPRINT7-TASKS.md` S7-T7. Design: the question-mark icon (a new file in `design/icons/`, sized and colored to sit after the "Blast radius" heading without competing with the level badge), its hover and focus states, and the popup (width, position, arrow or none, how it stays on screen at 375 px). States in `analysis.html` at 375 and 1280 px, plus the button and popup in `components.html`. No browser for agents: visual check as a "Manual checks" note.
**Design in #131 (galbi, 2026-12-06):** `icons/help.svg` in a 24 px button. The popup has no arrow and hangs from the heading row (or the summary tile row), up to 24rem and never wider than that row, so it stays in the card at 375 px. In the skeleton an empty 24 px span keeps the button's place. The text uses the badge names Contained/Moderate/Wide (S7-T7 text corrected).

## D13. After submit: the PR being analyzed and "Analyze another PR" (Sprint 7, S7-T6) (galbi, S) — merged (#130, 2026-12-06); added by the user, 2026-12-05
**Why (user):** "Also, on mobile, after clicking analyzing PR, the page should scroll to below; it currently looks like nothing happened. We can also Hide the input after entering the PR URL and give user option to analyze another PR after the analysis is complete. This can be put on next sprint, but with higher priority than the rest"
Behavior is in `SPRINT7-TASKS.md` S7-T6. Design:
- The compact line that replaces the form after submit: what it shows (for example `owner/repo #123` and the PR title once known), on phone and desktop, in the loading state and with results.
- The "Analyze another PR" button: where it sits (near the top of the results, so it's reachable without scrolling back through a long file list), its style (secondary, not competing with the results), and the input coming back.
- An error state, with the input back and the URL kept.
- How far the page scrolls on submit on a phone: the top of the results area at the top of the screen, below or without the header.
Pages: `landing.html` states at 375 and 1280 px, plus the button in `components.html`. PR into `sprint-6` or the Sprint 7 branch, whichever is open then. No browser for agents: visual check as a "Manual checks" note.
**Design in #130 (galbi, 2026-12-06):**
- After submit, the form gives way to a compact inset line as wide as the form: "Analyzing acme/api #142", then "Results for acme/api #142". When the analysis is complete, an outlined secondary "Analyze another PR" button sits at its right end (full width on phones). The form comes back in place, empty and focused, with the results kept below. The error state is the form with the URL kept, as today.
- **No PR title in the line:** `use-pr-report` fetches metadata and analysis together, so the title only arrives with the results, and the summary card right below already shows it.
- **Scroll target is the compact line**, 16 px below the sticky header (`scroll-margin-top: 80px`), so the PR name and the button stay in view with "Analyzing PR" below them. This replaces the skeleton as the target in S7-T6 point 1.
- **Pages:** the states are on a new `after-submit.html`, plus `loading.html` and `analysis.html` (which now use the line, `id="analysis"`). `landing.html` stays the before-submit state (it's close to Biome's 10 KB limit). New styles are in `after-submit.css`, because `components.css` is near the same limit.

## D12. Placeholder in the PR input (Sprint 6, S6-T18) (galbi, XS) — merged (#117, 2026-12-05); added by the user, 2026-12-05
The user's change, no design choice left: the PR input's placeholder becomes "Enter your PR URL" (was `https://github.com/owner/repo/pull/123`, which on a phone looks like an entered URL), in a new, lighter token `--text-placeholder: #577b6d` (4.65:1 on `--surface-card`; nothing lighter, because text needs 4.5:1). Change `design/css/tokens.css`, `.field input::placeholder` in `design/css/components.css`, and the placeholder in `landing.html` and `components.html`. The API key inputs (`sk-ant-…`) keep their text and use the new color too. takoyaki builds S6-T18 alongside, without waiting.

## D11. Files by type (Sprint 6, S6-T16) (galbi, XS) — merged (#106, 2026-12-04)
**Why (user, 2026-12-04):** "Since left side of the view has a lot of empty space, perhaps we can add metrics such as how many of the code changes are tests, how many are backend, how many are config, and etc."
**Scope:** a card in the results, in the left column under "Risk indicators", beside the long "Changed files" list. Working title "Changes by type".
- One row per file type, with the labels the file list uses: Frontend, Backend, Tests, Docs, Config. Each row has the number of files, a bar for that number, and the lines added and removed ("+120 −8").
- The bar follows the number of files, not lines: a lockfile counts as Config and can have thousands of lines, which would dwarf everything else.
- Most files first. Types with no files aren't shown.
- Neutral bars, no severity colors: a type isn't a risk. Line counts use the added and removed colors, as elsewhere.
- Same row style as "Files by severity". It has to fit the narrow left column at 1280 px, and 375 px, also with five-digit line counts.
- On phones it sits between "Risk indicators" and "Changed files".
- It also shows for a PR with no findings (`analysis-empty.html`), and as a skeleton in the loading state.

**Rules:** tokens only, no new drawings. Update `analysis.html`, `analysis-files.html`, `analysis-empty.html` and the loading prototype; the numbers must match each page's file list. Branch `sprint-6-d11`. Visual checks go in the PR as a "Manual checks" note (AGENTS.md "No browsers, no heavy commands").
**Acceptance:** file counts add up to the number of changed files; no sideways scroll at 375 px; `npm run check` passes.

**Checked in the browser by the user, 2026-12-04:** "everything looks good" at 915ac36, and "looks good" for Affected areas at 933bc40.

**Decisions (galbi, 2026-12-04; approved by the user):**
- The name is "Files by type", not "Changes by type": it matches "Files by severity" and says what the number counts.
- **No bars (user, 2026-12-04, after looking at #106):** "the percentage bar looks unnecessary here. the rest are fine". This replaces the bar in the scope above. Without it, each type fits on one line: label, number of files, added and removed lines.
- Ties follow the order Frontend, Backend, Tests, Docs, Config.
- The skeleton has three rows, also without bars; the real card has one to five, so its height can differ.
- **Labels of equal size (user, 2026-12-04, also in #106):** "can status column texts have equal sized border for the texts? Also for Severity labels, I want equal size for all labels for consistency".
  - **Status labels** ("added", "modified", "removed" and so on) all have the same width and height, in the table and the phone list. The longest one, "unchanged", sets the width.
  - **Severity labels** (Critical, High, Medium, Low, None, "No risks" and "Not scanned") all have the same width and height, everywhere they appear: summary, Affected areas, Risk indicators, Changed files and the landing page's sample. The longest one sets the width.
  - Text is centered in both. Text size, colors and shape don't change. The blast radius labels aren't severities and stay as they are.
  - **Sizes (galbi, #106):** status labels 5rem (80 px) wide and 20 px high; severity labels 5.75rem (92 px) wide and 22 px high.
  - **Phone file list: no file type (user, 2026-12-04):** "file type can be hidden on mobile in case of insufficient space". The larger labels don't fit beside it at 375 px. Each file shows status, line counts (12 px, was 14, so five digits fit) and severity on one line. The table still shows the type, and "Files by type" shows the totals on phones.
  - **Table at 1024 px:** the last column's right padding is 12 px instead of 16; paths get about 92 px instead of 103, so more file names wrap (user: "file name wraps are also fine").
  - **Affected areas:** one column up to 1023 px, two from 1024 to 1279 px, three from 1280 px. With more columns, the wider labels leave almost nothing of the file paths (one column up to 1023 px: banh-mi, agreed by the user, 2026-12-04). With three areas, one spot stays empty (user, 2026-12-04: "smaller laptop screens are fine").

## D19. "You may want to look at these files" (Sprint 7, S7-T24) (galbi, S) — merged (#161, 2026-12-15); added by the user, 2026-12-11
**Why:** findings become JS/TS only (`SPRINT7-TASKS.md`, "JS/TS-only findings", user 2026-12-11). Changed config, `.env`, migration, dependency, CI, infrastructure and script files are no longer findings. They're listed as "by the way, you may want to take a look", **not as a risky pattern**. The user wants to see how this changes the page before any frontend work.
- Content: each such file with its kind (migration added/modified/deleted, dependencies, env, config, CI, infrastructure, script, auth, security, tests removed; "likely a permission change" for a script with no content change). Use these kinds; S7-T22 provides them.
- **Not a severity:** no severity colors, icons or words like "risk", "warning" or "issue". Neutral, like the blast-radius badges.
- **From S7-T22 (#145, user 2026-12-11):** the data is `analysis.filesToReview: { filename, kind, change?, likelyPermissionChange? }[]`; a JS/TS file appears only as `config` or `migration`. Non-JS/TS files are also "Not scanned" with the reason `not-js-ts` (placeholder label "Not JS/TS"); design that copy too, and how it sits next to the list without showing the same file twice in a confusing way. The Database and Configuration Affected Areas are already removed.
- Where it sits is galbi's proposal: its own short section, part of the changed-files table, or replacing the Database and Configuration Affected Areas (they come from the retired rules and will be empty). Show the page with the retired findings gone, so the user sees the whole change.
- States: none of these files (no section); a few; many (e.g. 40 lockfiles and configs; collapse or group by kind).
- Copy is a proposal for the user; keep it short and say why we don't scan these files (the tool focuses on JS/TS).
**Acceptance:** prototype in `design/` at mobile and desktop widths; PR with the copy listed for the user's approval. The user's merge approves it, and takoyaki builds it in S7-T24.

**Design in #161 (galbi, 2026-12-15; the user's merge approves it):**
- **Placement:** its own full-width card, "Files to look at (N)", between Blast radius and Changed files. The Affected Areas stay; only Auth is left there (plus tests and security when they show up).
- **One row per file:** each kind is a neutral pill (the Blast radius level badge look, no dot). Over 10 files, the list goes in closed `<details>` groups by kind. A file sits under its first kind in a fixed order (Migrations, Env files, Config, Dependencies, CI, Infrastructure, Scripts, Auth, Security, Tests removed), which isn't a ranking; any other kind shows as an "also <kind>" tag.
- **No confusing duplicates:** the intro says files that aren't JS/TS are "marked Not scanned in Changed files". The table keeps the Not scanned badge, with the hover label "Not JS or TS" for `not-js-ts`. A JS/TS file on the list (e.g. `next.config.ts` as Config) stays None in the table.
- **Not scanned sentence lists reasons with counts:** "5 files weren't scanned (4 not JS or TS, 1 binary)." Only the reasons present, largest count first; `analysis-empty` and `analysis-variants` match.
- **Sample PR recounted after S7-T22 and S7-T25:** 10 files, 3 findings (R007 critical, R002 high, R001 low), 5 not scanned.
- **Pages:** `analysis-files.html` went over 10 KB, so Changed files moved to the new `analysis-changed.html`. New `look-states.html` (none and many states, the Not scanned copy, and the full copy list for the user's approval) and `look.css`.

## D20. Review size and the largest file (Sprint 7, S7-T26) (galbi, S) — merged (#162, 2026-12-15); added by the user, 2026-12-12
- **Review size (R008):** the first finding about the whole PR rather than a file (low, medium or high by lines changed; none under 100). Where it shows in the results (near the summary, with the other findings, or both), with the line count and one short line saying why size matters for review.
- **Largest file in Blast radius:** a third measure next to files and modules, with the file name, its counted lines and its level (neutral badges, like the other blast-radius measures).
- A short note on what isn't counted (tests, fixtures, mocks, locale files, config files, stories, formatting-only changes), without crowding the section.
**Acceptance:** prototype in `design/` at mobile and desktop widths; copy for the user's approval.

**Design in #162 (galbi, 2026-12-15; built on #161; the user's merge approves it):**
- **R008 only with the other findings:** in its severity group in Risk indicators, not a summary tile. Row: "Review size: 391 lines to review", R008, and "Whole PR" where per-file rules show a count. Small text under it: "Reviewers catch fewer bugs past 200 changed lines. Counts JS/TS lines, not tests, config, fixtures, mocks, locales, stories or formatting." It counts in Risk findings, the severity bar and the overall level; Files by severity and Changed files don't change (not tied to a file).
- **Largest file uses the Blast radius level words:** Contained up to 100, Moderate 101–400, Wide over 400 (the S7-T26 bands, named like the other measures instead of low/medium/high; picked by the user, 2026-12-15). Row: the path in mono, "142 lines, not counting tests, config or formatting", and the level badge. With no JS/TS lines: "No JS/TS lines to count", no level.
- **Blast radius help** (both copies) carries the full exclusion list and says "The level is the highest of the three." **Shortened by the user in D23 (#200, 2026-12-22):** two sentences, without the bands or the exclusion list (the app builds it in S7-T7; it has no help popup yet).
- **Sample PR:** 4 findings (adds R008 medium, 391 counted lines); largest file `src/auth/refresh.ts` (142, Moderate).
- **New `size-states.html`:** each band, a long path wrapping, and the no-JS/TS state; all copy for the user's approval.
- **After review (galbi):** `analysis-empty` and `analysis-variants` get the new help and the Largest file row; the leftover Database and Configuration area names are gone. To stay under 10 KB, `analysis-empty`'s hidden summary help points to `analysis-files` instead of repeating the text.

## D21. "Get an AI review" (Sprint 8, S7-T27) (galbi, S) — **dropped (user, 2026-12-26)**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste; kept as a record; added by the user, 2026-12-12
A small section on the results page: a "Copy findings for your AI reviewer" button, plain links to Greptile and Bugbot with one neutral line on cost each, and a short note that these tools work on repositories you control and are separate services. No logos. States: copied, nothing to copy (no findings). May reuse D18's copy/download pattern. Copy for the user's approval. Brief: `SPRINT7-TASKS.md` S7-T27.

## D22. Results grid without gaps (Sprint 7, S7-T38) (galbi, S) — in review (#184), layout decided 2026-12-20; added by the user, 2026-12-18
From 1024 px, the results grid (D16) leaves holes: each row of the 2-column grid is as tall as its taller card, so a short Project info leaves space under it next to Risk indicators, and Files by severity and Line changes + Files by type leave one under the shorter side. Pack the cards tighter, masonry style: each column stacks its cards with no gaps, for example two independent columns from 1024 px. Below 1024 px, the one-column order stays as in D16. Show it with short and long cards on each side (few and many findings, a sparse and a full Project info), and the skeleton to match. Two independent columns change the DOM order; state the reading order for screen readers and keyboard users from 1024 px. Brief: `SPRINT7-TASKS.md` S7-T38.
**Parked work (galbi, 2026-12-18):** one local commit, 301a7eb on `sprint-7-d22` in galbi's worktree (not pushed). From 1024 px, two independent columns: left Project info, Line changes, Files by type; right Risk indicators, Files by severity. With no findings, Files by type moves under Risk indicators to keep the columns even. Reading order from 1024 px follows the DOM, left column then right; below 1024 px the app renders the cards flat in D16 order (client-rendered, so a matchMedia check costs nothing), and the prototype uses CSS `order`. Still to do: a states page (sparse Project info with many findings, full Project info with one finding), the PR and manual checks. `loading.html` is at 9,944 of Biome's 10,000 bytes.
**Decided (user, 2026-12-20): the grid-alt order**, because it runs from the least complex data to the most complex. From 1024 px:
- **Left column:** Project info, then Risk indicators.
- **Right column:** Line changes, Files by severity, Files by type. With no findings: Line changes, then Files by type.

The DOM keeps D16's order, so the app renders the cards in that order at every width, and the narrow layout needs no reordering. Pushed to #184 (c8d0dfb). `grid-alt.html` is removed and `grid-states.html` is updated. The earlier layout (parked commit 301a7eb) wasn't chosen.

## D23. "Summary" sub-heading in Blast radius (Sprint 7, S7-T40) (galbi, XS); added by the user, 2026-12-18
The first part of Blast radius (Files, Modules, Largest file) has no sub-heading, while Affected areas beside it does. Add a "Summary" sub-heading above those rows, in the same style as "Affected areas" (an `h3`), in every page that shows Blast radius, and a placeholder of the same height in the loading skeleton so nothing moves. Use the latest pages from D22 (#184) if it has merged. Brief: `SPRINT7-TASKS.md` S7-T40.

## D24. Move the prototype's CSS files into `design/css/` (galbi, XS); after #184 (D22) merges; added by the user, 2026-12-20
Move `design/`'s CSS files into `design/css/` and fix every path inside `design/`. Paths outside `design/` follow in S7.2-T2 (`SPRINT7.2.md`), and mochi fixes STYLEGUIDE.md and this file once D24 merges.

## D25. "Ask Claude": open Claude with the prompt filled in (Sprint 8, S7-T4) (galbi, S) — **merged (#215 into `release-0.8.0`, 2026-12-23)**; added by the user, 2026-12-22
**Why (user, 2026-12-22):** "open claude with prompt filled in" ... "api key is gone". The visitor uses their own Claude plan; the answer stays in Claude, and our page shows no verdicts. Spec: `SPRINT7.md`, "Reshaped".
Update the AI section prototypes from D2 and D18 (`design/ai-assessment.html`, `design/ai-states.html`, `design/ai-results.html`):
- **Remove:** the API key field and its wording, the spend-limit tip, "Assess", the request size against 10 KB, estimated and used tokens, the loading and API error states, and the verdict results (`ai-results.html` goes, or stays only as a record).
- **Keep:** why it's offered, "Will be sent" and both not-sent lists (add `excluded-test`: test and fixture code isn't sent), the private repo, no eligible findings and over 30 KB states, and "Copy for Claude" and "Download JSON".
- **Add:** "Ask Claude", which copies the prompt and opens Claude with it filled in. Lay out how the visitor picks Claude Desktop or Claude on the web (e.g. one main button and a second link), a line saying Claude opens with the prompt ready and nothing is sent until they press send, and the long-prompt state (over about 14,000 characters: Claude opens empty and the visitor pastes).
- Wording: never "API key" or "bring your own key"; name Claude, not "AI provider".
**Review:** banh-mi against `SPRINT7.md` "Reshaped"; the user's merge approves it. Then takoyaki builds S7-T4.
**In review (#215, into `release-0.8.0`, 2026-12-23); decisions beyond the brief (galbi):**
- **Web first:** the main "Ask Claude" button opens Claude on the web (`claude.ai/new?q=`, new tab); the link under it reads "Use the Claude Desktop app instead" (`claude://`). If Desktop isn't installed, `claude://` does nothing, while the web's worst case is an empty box and a paste. If the user's check shows `q` doesn't work on the web, swap them.
- **`excluded-test`** sits in "Not sent, on purpose" as "Not sent: test code", reason "Test and fixture code isn't sent to AI." (approved by the user, 2026-12-23); the list's note reads "…the rule's answer is complete, or the code is a test."
- New copy names Claude; the heading "AI assessment" and the spec's fixed not-sent reasons ("…never sent to AI") stay.
- **Added states:** "Nothing in this PR can be sent to AI" (in the spec, missing from the prototype); the line shown after pressing Ask Claude, with "Nothing opened? Paste it…"; the same for a long prompt; "Couldn't copy the prompt" when the browser blocks the clipboard.
- `ai-results.html` is deleted (kept in git history); the 30 KB state has text only, no meter.
- **Web first stays (user, 2026-12-23).** Figma: synced by galbi (2026-12-23) on the page "AI assessment (D2, D25)": Ready frames (1280, 390) with a new "Ask Claude panel" component, the new states, and a "Secondary button" component; the old Results frames and the Verdict tag are archived on "Archive (superseded)". The file link stays in the local `agents.yaml` (the repo is public).

## D26. Header mark and wordmark link home (Sprint 7.2, S7.2-T10) (galbi, XS); added by the user, 2026-12-23
**Why (user, 2026-12-23):** the header's mark and "PR Intelligence" wordmark (top left) become one link to `/` on every page. From a results page (`/?url=…`) it returns to the empty form; on the 404 page it's the way home, since #214 removed the link back. Today the header's only link goes to the GitHub repo.
Show in `design/` the link's hover and focus look (and that the whole mark + wordmark is one target), at 375 and 1280 px, in STYLEGUIDE.md's control and focus styles. **Review:** banh-mi; the user's merge approves it. Then takoyaki builds S7.2-T10.
**Merged (#218, 2026-12-23); decisions (galbi):** the link wraps only the mark and the wordmark (the tagline stays plain text); its name is "PR Intelligence" (the wordmark), the mark keeps `alt=""`. Hover tints `--surface-page` behind both, with `radius-control` and 4px/8px padding, and a matching negative margin so the lockup doesn't move; focus is the site ring (3px `--focus`, 2px offset) around the same area; on touch the tint shows while pressed. States: `design/header-link.html`; all 13 prototype headers link to `landing.html` (`/` in the app); the comparison mocks in `font-weights.html` are unchanged. At 640 px and below (review fix, aaaf502): no negative side margin, 4px side padding and a ring offset of 0, so the tint and ring stay inside the header; the mark and wordmark sit 4px further right there. Figma (galbi, 2026-12-24): the frame "Header home link · States (D26)" on the Screens page, and a "Home link" component set (Default/Hover/Focus × Desktop/Phone) used by the Header component on all 8 screens.

## D27. Many R002 findings in one file (Sprint 7.2, S7.2-T15) (galbi, S); added by the user, 2026-12-24
R002 will report every removed permission check, not only the first per file. Design how the results show a file with many of them (e.g. 20 removed checks in one resolver) so the count reads at a glance and the lines stay findable, without 20 near-identical rows; and how 1 vs 20 reads differently. Covers the findings list and the per-file view at phone and desktop widths. Prototype in `design/`; the user's merge approves it, then takoyaki builds S7.2-T15 step 3.
Blocked by: nothing (the data shape follows S7.2-T15 step 1).
- **In review (galbi, #226, 2026-12-24):** `design/many-findings.html`. Decisions: the R002 row opens to one block per file, most findings first, and the closed row adds "in 3 files" when the count exceeds the files; inside a file, lines with the same trimmed evidence share one row (code once, "12×", every line number under it), each marked "−" removed or "+" changed; one finding shows a faint "1 check removed", from 2 a filled pill in the High colours ("20 checks removed", "9 removed · 2 changed"); more than 5 distinct lines → first 5, then "Show N more"; changed-files table shows the file's total findings (every rule) under the severity badge from 2 findings. Needs from the backend: the old-file line number for removed checks ("Old line 88") and a removed/changed marker (S7.2-T15 step 1).
- **Passes review (banh-mi, ea0b4e1, 2026-12-24):** rows within a file go removed before changed, then most repeats first, then by first line number; a changed check's "+" is neutral (`--status-modified`), not green; "Show 4 more" / "Show fewer" toggles in place between the first 5 rows and the rest; each row has screen-reader "Removed:"/"Changed:". The 10-findings state replaces the 11. Waiting for the user's merge.
- **Merged (#226, 2026-12-24):** design approved; takoyaki builds S7.2-T15 step 3 after boba's step 1.

## D28. Summary counts when one rule has many findings (Sprint 7.2, after S7.2-T15) (galbi, S; build takoyaki); added by the user, 2026-12-24
Since S7.2-T15, R002 reports every removed check, so one refactor can make the severity summary and headline totals read "High: 80 findings" where it said 20, swamping the other rules and reading as 80 separate problems. Design how the summary and headline counts read in that case: for example "80 checks in 20 files" for R002, counting high-severity files, or counting distinct lines (D27's "12×" grouping). The UI has file, change and evidence on each finding, so no backend change is expected; say if one is needed. Prototype in `design/`; the user's merge approves it.
Blocked by: nothing (data shape from #228).
- **In review (galbi, #230, 2026-12-24):** `design/summary-counts.html`, and D27's page updated to match. Decisions: every total (Risk findings tile, severity bar and legend, level lines, rule-row pills) counts a rule **once per file**, as "a finding" meant before S7.2-T15; R008 stays 1 for the PR. The checks stay visible beside the count when some file has 2 or more: tile hint "80 auth checks in 20 files", a note under the legend, "80 auth checks" under the R002 rule name (replacing D27's "in 3 files"); D27's per-file pills unchanged. The Changed files hint reads "20 auth checks" (the file's R002 checks). Not used: distinct lines (would undercount 12 identical checks in 12 functions) and files by severity (already shown).
- **Counts come from the server (mochi, 2026-12-24):** since #228, `aggregate.totalFindings`, `severityCounts` and `ruleCounts[].count` count each check. Rather than the page recounting, boba changes them to count a rule once per file and adds the per-rule check count the hints need (S7.2-T17), so the API and the page agree.
- **Passes review (banh-mi, 7367df3, 2026-12-24):** waiting for the user's merge. Totals and per-rule check counts come from S7.2-T17; per-file numbers are counted on the page from `aggregate.findings`.
- **GitHub-style row colours (user, 2026-12-24, galbi on #230 at ee815e9; applies to D27's rows):** removed-check rows on a new token `--diff-removed-bg` (#fbe8ea); changed-check rows on `--diff-added-bg` = `var(--surface-band)` (#e3f0e8), same lightness, every text colour 5:1 or more; a changed row's "+" is green again (`--status-added`), reversing the "+ is neutral" note from #226's review; rows separated by a white `--surface-card` line; rows carry classes `removed` / `changed`. #232 (built before this) keeps the neutral "+"; takoyaki applies the colours in the D28 follow-up. STYLEGUIDE gets the tokens when #230 merges.
- **Line-number gutter (user, 2026-12-24, galbi on #230 at f64bd3a; applies to D27's rows):** line numbers move to a diff-style gutter left of the −/+, right-aligned in mono (old-file number for removed rows, new-file for changed and for an added `@Public()`); screen readers hear "Old line 14" / "Line 52". A repeated line shows its first number; a "12×" button (aria-expanded, aria-controls) opens "Also at old lines 31, 48, …" under the row; only the button toggles, so code stays selectable. The "Old line(s) …" text under each row is gone. The button is about 20 px tall; takoyaki gives it a 44 px hit area. Built in the D28 follow-up, with the row colours. banh-mi passed the colours at ee815e9 (every text colour 5:1 or more on both tints; `--diff-added-bg` aliases the page stripe, intended).
- **Passes review (banh-mi, 9f3df3e, 2026-12-24):** an added `@Public()` ("opened" route) is a red row with a red "+" and its new-file line; the rule is "the sign gives the file, the background gives the meaning". Its tally reads "1 route made public". The "12×" hit area is 44×24 inside its row (WCAG 2.5.8 AA; a full 44 px would overlap rows), with screen-reader text. Waiting for the user's merge.
- **No line numbers; files link to GitHub (user, 2026-12-24, galbi on #230 at c2710f1; replaces the gutter and "12×" button):** user: "GitHub does much better job of displaying that information. Drop the old line text and line subtexts. The file should just link to that file in PR, in github." The page shows no line numbers (no gutter, no "Old line", no "Also at …"); "12×" is plain text (screen readers: "Appears 12 times"). Each R002 file name links to `https://github.com/<owner>/<repo>/pull/<n>/files#diff-<SHA-256 hex of the path>`, a new tab, like the page's other GitHub links (user confirmed, 2026-12-25; they all open a new tab). Red/green rows, −/+ signs and the three-kind tally stay. `oldLine`/`line` stay in the API (S7-T3's prompt can use them); the UI doesn't need them.
- **Passes review (banh-mi, c2710f1, 2026-12-24):** all six anchors recomputed and match GitHub's format; the anchor is computed on the page (S7.2-T18 dropped).
- **Rows follow GitHub strictly; a route made public gets "!" (user, 2026-12-24, galbi on #230 at 2de44c0; replaces the red "+" row):** "−" on red is a removed line, "+" on green a changed check's new line. An added `@Public()` is neither: a "!" sign on a new amber tint `--diff-warning-bg` (#faefd2, paler than `--sev-medium-fill` so it doesn't read as medium severity), sign and text in `--diff-warning-text` (#6b4e00, same value as `--sev-medium-text`, its own name; 6.8:1 on the tint), plus a small "makes route public" tag (aria-hidden; the sr-only text stays). The tally is unchanged. The API is unchanged (change "removed" with `line`).
- **Passes review (banh-mi, 2de44c0, 2026-12-24).**
- **Merged (#230, 2026-12-24):** design approved; the four diff tokens are in STYLEGUIDE ("Diff rows").
- **takoyaki's follow-up (unblocked: #230 and #231 merged):** D28 totals from `findingCount` ("80 auth checks in 20 files"); diff rows as above (red "−", green "+", amber "!" with the tag for a route made public); the three-kind tally; repeats as plain "12×" text (sr "Appears 12 times"); file names linking to the PR's diff, the anchor computed on the page; #232's "Old line" text removed.
- **In review: #240 (takoyaki, 2026-12-25), stacked on #232; merge #232 first.** Decisions beyond the brief: file links open in a **new tab**, like every other GitHub link on the page (the brief's "same tab" was wrong about the others); the "makes route public" tag keeps the prototype's High border and text on white; `prUrl` is optional on RiskIndicator and CheckFiles (names stay plain text without it); a single-file R002 note reads "is 1 High finding". kimchi updates #232's tests that assert the old labels after review.
- **Passes review (banh-mi, 5e6d9ee, 2026-12-25), code only:** kimchi's test updates next. The text token is `--color-diff-warning` in globals.css (`text-diff-warning`), following its rule of dropping "-text" (`--sev-high-text` → `text-sev-high`). Not blocking: "route made public" is inferred on the page (change "removed" with `line` and no `oldLine`), so a later API change could break it quietly; the server could send it explicitly in a follow-up. Extra manual check: a renamed file's link scrolls to the file under its new name.
- **Passes review with tests (banh-mi, adb20f0, 2026-12-25):** merge after #232.
- **Merged (#240, 2026-12-25):** D27 and D28 are built; S7.2-T15 is done.

## D29. Say it's the PR's change, not ours: R002 count pill and an explanatory line (Sprint 7.2, after #240) (galbi, XS; build takoyaki); asked by the user, 2026-12-25
**Problem:** "17 checks removed" reads as if our analysis removed the checks. It should be clear that the PR's code did, and a pill can't carry that explanation.
- **Pill:** just the count ("17" or "17 checks", galbi's choice). **Drop the three-kind tally** ("3 removed · 1 route made public · 2 changed"): the rows' −/+/! signs already show the kind.
- **One explanatory line per rule**, at the top of the opened R002 row, before the file blocks: a full sentence saying what the PR did and what the signs mean. Draft for galbi to word: "Authorization checks this PR removes (−), changes (+) or adds a public-route decorator for (!), by file. Each file name opens its diff on GitHub."
- **Check D28's wording in the same pass** so it doesn't read as our action either: the tile hint "80 auth checks in 20 files" and the note "The 80 auth checks removed or changed in 20 files are 20 High findings".
- Screen reader text follows the same wording. Update `design/many-findings.html` and `design/summary-counts.html`.
Blocked by: nothing (builds on #240's code; takoyaki builds after #240 merges and the design merges).
- **In review (galbi, #246, cd4f12f, 2026-12-25):** pill "N checks" ("1 check" as plain faint text, a filled High pill from 2; not a bare number, which would read as the rule row's file count). Explanatory line first in the opened rule body (0.75rem, text-secondary): "Changes this PR makes to authorization: − a check it removes, + a check it changes, ! a decorator it adds that makes a route public. Each file name opens its diff on GitHub.", listing only the signs that rule has, each sign on its row's tint so it works as the key. Row sr prefixes: "This PR removes: ", "This PR changes it to: ", "This PR adds, making the route public: ". D28: tile hint "This PR removes or changes 80 auth checks in 20 files"; note "Each rule counts once per file. This PR removes or changes 80 auth checks in 20 files, so they count as 20 High findings." Kept: the closed row's "23 auth checks" and Changed files' "20 auth checks" (under a title or badge, they don't read as our action).
- **Passes review (banh-mi, cd4f12f, 2026-12-25).** **Pill now "N changes" ("1 change"; galbi, afa332f)**, since an added `@Public()` isn't a check and it matches the sentence; **passes at afa332f.** takoyaki's build: pills "N changes", the per-rule sentence listing only its own signs, the sr prefixes, and the reworded D28 hint and note. Manual check most likely to need shorter wording: the tile hint at phone width.
- **Design merged (#246, 2026-12-25).** **Built: merged (#248, 2026-12-25).** Decisions beyond the brief: the sentence's "Each file name opens its diff on GitHub." shows only when the page has a PR URL (no links otherwise); the sentence lists signs −, +, ! as in the design while rows keep D28's order (removed, opened, changed); `CheckFile.counts` removed, since the pill shows only the total.
