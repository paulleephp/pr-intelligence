# Sprint 6: Task Briefs (design)

**Goal (user, 2026-12-04):** "next sprint is purely applying design and leaving room for polish + my regex task". The app should look like the merged prototype in `design/`. No new features. The user added four small behaviour changes: S6-T8 (repeated submits), S6-T12 (a limit on requests per visitor), S6-T13 (no PRs over 300 files) and S6-T14 (links to a PR's subpages), and one small addition to the results, S6-T16 (files by type).

**Source of truth:** `design/` (`tokens.css`, `components.css`, `analysis.css`, `landing.html`, `analysis.html`, `analysis-files.html`, `components.html`), then STYLEGUIDE.md "Colors and brand". If they disagree, ask mochi.

**Light design (user, 2026-12-04):** the app becomes light instead of dark, one theme with no toggle. galbi designs it as D5 (`DESIGN-TASKS.md`). Token names and layouts stay; the color values change. Where a brief below gives a dark color value or rule, D5 replaces it. **Direction (user, 2026-12-04): Greenbar,** the striped computer paper, with feed holes down both edges of the page.

**Branches:** start from `origin/sprint-6`; PRs target `sprint-6`. Branch `sprint-6-t<task>`, title `[<id>] S6-T<task>: <summary>`.

**Order:** S6-T1 → S6-T2 → S6-T2b (needs D4) → S6-T3, one after the other (same files, one coder). D3 (galbi's design for a PR with no findings, `DESIGN-TASKS.md`) runs alongside S6-T1 and merges before the no-findings part of S6-T2. S6-T4 (tests) follows each merge. S6-T5 (galbi's comparison) after S6-T3, then S6-T6 (polish) and S6-T7 (screenshots). S6-T8 (repeated submits) S6-T9 (cartoon machines, needs D6) S6-T10 (instructions, needs D8), S6-T16 (files by type, needs D11) and S6-T11 (sample result, needs D9) follow S6-T2b, in this order, and come before the screenshots. S6-T12 (limit per visitor, boba) runs alongside, then S6-T13 (300-file limit, boba) and S6-T14 (PR subpage links, boba). S6-T15 (check, boba) led to S6-T17, which is part of this release (user, 2026-12-04). **Release (user, 2026-12-04):** as soon as these tasks are done, without waiting for P15.

**Out of scope:** U2–U6 and the "This is safe" idea (`PENDING_NEW_FEATURES.md`), and the AI section (D2, Sprint 7). U1 (narrower severity bar) is already covered: the bar shares its row with the blast radius in both the app and the prototype.

## S6-T1. Tokens, fonts and shared styles (takoyaki, M) — U7, part 1 — merged (#83, 2026-12-04)
**Why:** every later change reads from these, so they land first.
- **Tokens:** the values of `design/tokens.css` as Tailwind v4 theme tokens in `app/globals.css` (`@theme`), so components use names such as `bg-card` or `text-sev-high`, not hex values. `--color-faint` already exists. Names in the app are shorter than in `tokens.css`, one to one (takoyaki, 2026-12-04):

  | `design/tokens.css` | App |
  |---|---|
  | `--surface-page`, `-card`, `-border` | `page`, `card`, `border` |
  | `--text-primary`, `-secondary`, `-faint` | `primary`, `secondary`, `faint` |
  | `--sev-<level>-text` | `sev-<level>` |
  | `--sev-<level>-mark`, `-border`, `-badge`, `-badge-text` | same suffixes, e.g. `sev-high-mark` |
  | `--cta-bg`, `-bg-hover`, `-text` | `cta`, `cta-hover`, `cta-text` |
  | `--status-*`, `--state-*`, `--brand-emerald`, `--brand-cyan`, `--mark-glyph`, `--wordmark` | unchanged |

- **One theme, light (D5):** the `prefers-color-scheme` block goes; the page background and text come from the tokens, with `color-scheme: light`. Build the token names, fonts and shared maps now; the PR waits for D5's color values.
- **Fonts:** IBM Plex Sans (body), IBM Plex Sans Condensed (display) and IBM Plex Mono (mono) through `next/font/google`, replacing Geist; confirm roles and weights in D5's `tokens.css`. `next/font` serves them from our own site; don't copy the prototype's Google Fonts `@import`. Remove the `Arial` body font, which overrides the loaded one today.
- **Shared maps:** `_lib/severity.ts` (badge styles as in D5) and `_lib/file-display.ts` (status, PR state, "Not scanned").
- **Keep working:** `LEVEL_BADGE_STYLE` and `WARNING_TEXT_STYLE` reuse the severity maps, and the path-cutting CSS in `globals.css` needs a monospace font.

**Acceptance:** each token matches `design/tokens.css`; badges, statuses and PR states match `design/components.html`; "modified" no longer looks like medium severity; checks, build and tests pass.

## S6-T2. Pages and sections (takoyaki, M) — U7, part 2 — merged (#88, 2026-12-04)
**Depends on:** S6-T1 merged.
- Page background: D5's stripes and feed holes, on every page, desktop and phone.
- Cards, insets, borders, headings, tiles, chips, the form, the results sections and the footer use the tokens and match the prototype's spacing and radii, on desktop and phone.
- Section headings are primary text in the display font, not cyan. Line counts use the added and removed status colors. Form errors use critical text and the critical border.
- On phones (640 px and below) the Analyze button sits below the input at full width. The spacing there is 24 px above the title, 16 above the intro and 24 above the form (D8, #86).
- `PRResultsSkeleton` only gets the new tokens here; its layout and the loading state are S6-T2b.
- **PR with no findings (D3):** the Risk indicators card shows the message from `design/analysis-empty.html`, once D3 is merged. `RiskIndicator` also needs the count of unscanned files that `PRDashboard` computes today (`unscannedCount`); share that calculation, don't copy it. No API change. With 0 findings, "Severity distribution" and "Files by severity" aren't rendered at all (user, 2026-12-04), and "Line changes" moves into the summary card, in the left column beside "Blast radius" (above it on phones); the separate "Files by severity / Line changes" card isn't rendered. With 1 or more findings, the layout stays as in `analysis.html`.
- **From D3 (#79), once merged:** severity legend items with a count of 0 are no longer dimmed to 40% opacity; only the 0 uses the faint text color. On phones, the blast radius rows use D3's narrower label column (4.25rem, 8 px gap), so a long module name doesn't push the level badge out of line.
- Visible focus styles stay on every link, button, input and `<summary>`.

**Acceptance:** no Tailwind palette colors (`zinc-*`, `emerald-*`, `cyan-*`, `red-*` and so on) left in `app/`, except where the PR says why; no sideways scroll at 375 px; text and behaviour unchanged, except for a PR with no findings (D3); before and after screenshots in the PR at 1280 px and 375 px.

## S6-T2b. Loading state and transition to the results (takoyaki, S) — merged (#90, 2026-12-04)
**Depends on:** S6-T2, D4 and D6 merged. If D4 or D6 is late, do S6-T3 first.
**Why (user, 2026-12-04):** after submitting a PR, show an "Analyzing PR" spinner (now D6's printer) over skeletons that match the results design, with a smooth transition from loading to results. Today's skeleton has an older two-column layout, so the page jumps when the results arrive.
- Build from D4's prototype (#80): the skeleton's layout, the spinner and its text, and the transition (results appear at once; the loading layer fades out over them in 250 ms).
- The button keeps the label "Analyze PR" while disabled: its "Analyzing..." text and spinner go. In place of D4's CSS ring, the loading message shows D6's small printing printer (user, 2026-12-04), a separate SVG file under `public/images/`, decorative, still with reduced motion. Delete `SpinnerIcon` and `public/images/icons/spinner.svg` if nothing else uses them.
- The loading layer must always leave the page, also with reduced motion. If it's `display: none` or has no animation there, `animationend` never fires, so don't rely on that event alone (banh-mi, #80).
- Accepted: for a PR with no findings, the sections below the first screen move up (about 280 px at 1280 px wide, 340 px at 375 px), because the skeleton has the layout for a PR with findings.
- Check in Safari that the printer stands still with reduced motion: its animation is inside an SVG loaded with `<img>`, and only Chrome has been checked. If it keeps moving, show a still image under that media query (banh-mi, #82).
- **Done in #90:** with emulated reduced motion in Chrome the animated SVG kept moving, so the app shows a still copy (`printer-still.svg`) then. The screen reader text is a hidden `role="status"` line that is always on the page, not the visible card. `react-loading-skeleton` is removed.
- Don't delay results to play an animation. No motion with `prefers-reduced-motion`.
- The error path still works: a failed request removes the loading state and shows the form error.

**Acceptance:** matches D4 at 1280 px and 375 px; the cards don't jump when results replace the skeleton, apart from height differences that depend on the PR's data; with reduced motion, the loading layer is gone from the DOM once results show; at 375 × 667, "Analyzing PR" and its printer are fully visible without scrolling, leaving room for S6-T10's line; a screen reader hears once that the analysis is running; a short screen recording in the PR.

## S6-T3. Logo, favicon and header (takoyaki, S) — U8 — merged (#93, 2026-12-04)
**Depends on:** S6-T2 merged, and D7 (the new logo, option B) merged. The header links don't need D7 and can go first.
- Header: D7's mark and the wordmark as in the prototype, instead of 🚀 and green text. The app's copy is a separate file under `public/images/logos/`. `/_next/image` returns 404 in production, so check that the mark loads from a production build.
- Remove the tokens only the old logo and title gradient used, as D7 does: `brand-emerald`, `brand-cyan`, `brand-gradient`, `mark-glyph`.
- Favicon: D7's simplified version, `design/brand/favicon.svg`, where the App Router expects icon files (read the guide in `node_modules/next/dist/docs/`). Delete the unused `favicon.ico` at the repo root.
- **Links (user, 2026-12-04):** remove the "Dashboard" link and the placeholder page `app/dashboard/page.tsx` ("we don't really have a dashboard"). "GitHub ↗" goes to the project: `https://github.com/paulleephp/pr-intelligence`.

**Acceptance:** the header matches the prototype (its links are updated in D4); `/dashboard` returns 404; the favicon shows in a production build.

## S6-T4. Tests (kimchi, S) — part 1 (after S6-T1) merged (#85); part 2 (after S6-T2) merged (#89); part 3 (S6-T2b) merged (#92, with #90); part 4 (S6-T3) merged (#99)
After each merge. Behaviour doesn't change, so most tests should pass as they are.
- `BlastRadius.levels.test.tsx` checks that level badges have no `red-`, `orange-`, `yellow-` or `sky-` class. After S6-T1 those names are gone and the check can't fail, so point it at the new severity tokens.
- After S6-T2: update the tests that check the old no-findings text, and cover zero, one and several unscanned files (D3). With 0 findings, "Severity distribution" and "Files by severity" aren't in the page; with 1 finding, both are. Existing tests that render them for a PR with no findings need updating.
- After S6-T2b: the loading state shows "Analyzing PR", and both success and error remove it. Tests that look for "Analyzing..." or the button's spinner (`PRForm`, `icons`) need updating.
- After S6-T3: the header has no Dashboard link, and the GitHub link goes to the project.
- Add: severity badges follow D5 (whether critical is still the only filled one is decided there); "modified" and medium severity don't share a color; the header mark renders.

## S6-T5. Compare the app with the prototype (galbi, S) — list received 2026-12-04; a light second look follows S6-T9 to S6-T11
After S6-T3. Run `sprint-6` locally and compare it with `design/` at 1280, 768 and 375 px, including the loading, error, "No risks" and "Not scanned" states. Send mochi a list of differences: what, where, and whether the app or the prototype should change. No app code.

**Result:** at `8589081`, in Chrome, the app nearly matches the prototype. App fixes are in S6-T10 (the form) and S6-T6. Prototype fixes are D10 in `DESIGN-TASKS.md`. Safari: checked by the user, 2026-12-04, "app looks good on Safari, no noticable issues found" (widths and states not recorded). Firefox hasn't been checked (optional).

## S6-T6. Polish (takoyaki, XS so far)
Items from S6-T5, from the live site and from the user. mochi adds each one here before work starts. Anything that adds a feature goes to the backlog instead.

From S6-T5 (galbi), not needed for the release (the status label height moved to S6-T16):
- **Text weight:** remove `antialiased` from `<html>` in `layout.tsx`. It makes text slightly thinner than in the prototype on Macs.

## S6-T7. New screenshots (the user, with a list from mochi, XS) — `analysis-overview.png` and `analysis-details.png` replaced (2026-12-06, PR #109 at 1280 px); `landing.png` and `phone.png` not taken
Last, once the look is final: `docs/screenshots/` for the README. The user takes them, because agents never run a browser (AGENTS.md). mochi writes the list: page, PR, width and file name.

**The list.** Take them on `sprint-6` with `npm run dev` (the live site still has the old look until the release), in a normal browser window, PNG. The PR: `https://github.com/paulleephp/pr-intelligence/pull/109` (High overall, 3 findings, 24 files, Wide blast radius; checked on the live API 2026-12-06).
| File in `docs/screenshots/` | Page | Width | What's in the picture |
|---|---|---|---|
| `landing.png` (new) | Landing page, before any analysis | 1280 px | Header, the input with "Enter your PR URL", the machines and the first sample card (High) |
| `analysis-overview.png` (replaces) | Results for #109 | 1280 px | From the PR title down to the end of Files by severity and Line changes: summary, severity distribution, blast radius |
| `analysis-details.png` (replaces) | Results for #109 | 1280 px | Affected areas, Risk indicators and Files by type side by side, and the top of Changed files |
| `phone.png` (new, optional) | Results for #109 | 375 px | The summary card and the first sections, as on a phone |
- Crop to the page content; no browser frame, no address bar. No other private tabs or data in the picture.
- Then send mochi the file names; mochi updates the README's Screenshots section (two new images, new alt text). Commit the PNGs yourself or hand them to mochi.
- Sprint 7 reorders the results page (S7-T9), so `analysis-*.png` will be retaken after that.

## S6-T8. Stop repeated submits (takoyaki, XS) — merged (#100, with tests #102, 2026-12-04); one follow-up fix in S6-T10
**Depends on:** S6-T2b merged (same form and loading code); if D4 is late, do it after S6-T3.
**Why (user, 2026-12-04):** "Do not let the user hammer the button to submit PR." Each analysis makes at least three GitHub requests from a limit shared by all visitors. The form is already disabled while a request runs, but the button is active again as soon as it finishes, so quick errors can be repeated without pause.
- **While a request runs:** ignore any further submit, by click or Enter. Guard it in `usePRReport` with a ref, not only through the disabled button. Today a second `analyze` call cancels the first in the browser and starts another, but the server may still finish both.
- **After it finishes, success or error:** the button stays disabled for 3 seconds, and Enter does nothing. The input is editable right away, so a wrong URL can be fixed meanwhile. One named constant.
- Same disabled look as today, no countdown and no new text. Results and errors show immediately; only the next submit waits.
- Submitting the same PR again after the pause is allowed: it may have new commits.
- Clear the timer on unmount.

**Not covered:** this stops people clicking repeatedly, not scripts that call the API directly. S6-T12 covers those with a limit on the server.

**Acceptance:** ten quick clicks or Enter presses send one pair of API requests; after an error, the next submit works once 3 seconds have passed.

**Tests (kimchi, after merge):** both cases above with fake timers, the editable input during the pause, and unmounting during it. Existing tests that submit twice in a row, or check that a newer request cancels the older one, may need updating.

## S6-T9. Cartoon machines on the landing page (takoyaki, XS) — merged (#101, 2026-12-04); tests merged (#104)
**Depends on:** D6 and S6-T2 merged. All five machines below the form, in the pale greens the user picked (B1), as in D6's `landing.html`: separate SVG files under `public/images/`, decorative. Phones show only the printer. No drawings on other pages (user, 2026-12-04); the loading printer is part of S6-T2b.
**Acceptance:** matches D6 at 1280 px and 375 px; the drawings load from a production build; the page doesn't shift while they load; they don't show on the results or the loading state.
**Decided in #101 (takoyaki):** the machines also show after an error, because the page is then the landing page with an error under the form.

## S6-T10. Instruction line, and "How it works" in a terminal (takoyaki, S) — merged (#111, with tests #112, 2026-12-04)
**Depends on:** D8, S6-T2b and S6-T9 merged.
- The line under the input as in D8, in every form state. With an error, the error shows below it, and the input points to both with `aria-describedby`.
- **Error message (S6-T5):** 16 px text with an 8 px gap above, as in `.form-hint` and `.form-error` in `design/components.css`. Today it's 14 px with a 16 px gap.
- **Input with an error, while focused (S6-T5):** the border stays red with the green focus ring around it. Today `focus:border-focus` turns it green.
- **Follow-up to S6-T8 (banh-mi, #100):** if a visitor follows an in-app link during an analysis or the 3-second pause and comes back, the button stays disabled until a reload, because `cacheComponents` hides the page instead of removing it. banh-mi sent takoyaki the two-line fix. There are no in-app links today, but it must be in before the `/privacy` and `/terms` footer links.
- **Focus after an error (user, 2026-12-04):** when an analysis fails, keyboard focus goes back to the input, so the URL can be fixed right away. Today focus is lost when the input is disabled. Don't move it if the visitor has focused something else meanwhile, and not after a successful analysis.
- "How it works" inside the old terminal, as the last section of the landing page, after the machines. Real text, not an image. Hidden while loading and on results, like the machines.

**Acceptance:** matches D8 at 1280 px and 375 px, with its exact wording; with the line in place, "Analyzing PR" is still fully visible at 375 × 667 without scrolling (banh-mi, #86); the terminal leaves the page when an analysis starts.
**Tests (kimchi, after merge):** the line shows before, during and after an analysis, and together with an error; the button works again after leaving the page and coming back (cases from banh-mi); focus is on the input after an error, unless the visitor moved it, and not after a result; the three steps show at first and are gone while loading and with results.
**Decided in #111 (takoyaki):** "How it works" also shows after an error, like the machines.
**Sprint 7:** step 2 says "No AI involved". Change it when the AI assessment ships.

## S6-T16. Files by type in the results (takoyaki, S) — merged (#115, with #116, 2026-12-05); tests merged (#120); added by the user, 2026-12-04
**Depends on:** D11 and S6-T10 merged. **Goes before S6-T11** (user: "placed in front of the upcoming task queue").
**Why (user):** the left column of the results is mostly empty beside a long "Changed files" list. The card shows how the PR's changes split into frontend, backend, tests, docs and config.
- Build the card from D11, under `RiskIndicator` in the left column of `PRResults.tsx`, with its skeleton in the loading state. It also shows for a PR with no findings.
- **No API change:** the response already has each file's type (`analysis.fileTypes`) and its added and removed lines (`changedFiles`). Use `FILE_TYPE_LABELS` and `FALLBACK_FILE_TYPE`, as the file list does.
- Unchanged files don't count (`isUnchangedFile`). Files that weren't scanned do: they have a type and did change. The file counts add up to the "files changed" number in the summary.
- The calculation goes in its own function under `app/components/_lib/`, not in the component.
- With no changed files, the card isn't rendered.
- **Labels of equal size (user, 2026-12-04):** all status labels share one width and height, and so do all severity labels, including "No risks" and "Not scanned", everywhere they appear. Sizes and text position as in D11. Set each size in one place (`statusClass`, and one shared style for `SeverityBadge` and the "Not scanned" label in `FileSeverityCell`). This also fixes the status label height from S6-T5 (17 px, should be 20).
- **Because of the larger labels (D11):** the phone file list no longer shows the file type (the table still does), and Affected areas shows one column up to 1023 px, two from 1024 px and three from 1280 px. Today `AffectedAreas.tsx` has two from 641 px and three from 1024 px. This has to be in the same PR as the labels, or the file paths there become unreadable. The skeleton's labels get the same sizes.
- No bars (user, 2026-12-04). Title, row layout and tie order: D11's decisions in `DESIGN-TASKS.md`.

**Decisions in #115 (takoyaki):** `statusClass` moved to `_lib/file-display.ts`, because Affected areas had its own status style and now uses the same one (80 × 20 px). The severity size is `SEVERITY_LABEL` in `_lib/severity.ts` (92 × 22 px). A new `SkSeverity` skeleton is used for severity labels; the blast-radius level skeletons keep `SkBadge` at the old size, because those levels aren't severities. The row grid `FILE_TYPE_ROW` in `_lib/surfaces.ts` is shared by the card and its skeleton. The card has screen-reader text ("N file(s)", "Lines:"). The table's last column has 12 px right padding (was 16). Five tests in `ChangedFilesTable.list.test.tsx` look for the removed "Type:" field; kimchi updated them in #116 (merged into `sprint-6-t16`).

**Layout from 1024 px (user, 2026-12-05, after a browser check; departs from D11):** the changed-files list was "very difficult to read" at 1024 px beside the left column. From 1024 px up, Risk indicators and Files by type sit side by side, with Changed files at full width below. Below 1024 px nothing changes. Done in #115 (`PRResults.tsx`, `PRResultsSkeleton.tsx`), because the wider labels caused it. The user also said "The labels looked fine in all res": manual checks 3 and 4 pass. **Stripes (user, 2026-12-05, after the next browser check):** Changed files reads well at 1023 and 1024 px, but below that the text in Files by type is "far apart", so its rows alternate colors like the Changed files list (`odd:bg-inset`), at every width, skeleton included. Also in #115. galbi updates the prototypes (D14); kimchi's S6-T16 tests cover the new column structure and the stripes.

**Known weakness:** a file the app doesn't recognize counts as Backend, as in the file list today, for example an image outside `public/`. The types themselves don't change in this task.
**Acceptance:** matches D11; every count agrees with the file list; visual checks as a "Manual checks" note.
**Tests (kimchi, after merge):** counts and lines per type, order, types with no files left out, unchanged files left out, unscanned files counted, a PR with no findings, and a PR with no changed files. Existing tests that look for the type in the phone file list need updating.

## S6-T18. Placeholder in the PR input (takoyaki, XS) — merged (#118, 2026-12-05); test merged (#120); added by the user, 2026-12-05
**Why (user):** "In the input to enter pr url, let's change it to enter your PR URL and make it lighter. On mobile view, it looks like the URL is already entered in the input."
- **Text:** "Enter your PR URL" instead of `https://github.com/owner/repo/pull/123` (`PRForm.tsx`). The `aria-label` and the hint under the input stay.
- **Color:** a new token for placeholders only, `#577b6d` (`--color-placeholder`, utility `placeholder-placeholder` or similar), 4.65:1 on the card color `#fcfefc`, which is always the input's background. It replaces `placeholder-faint` (`#4b6a5e`, 5.88:1). It doesn't go lighter: the style guide needs 4.5:1 for all text, placeholders included. Faint stays as it is for hints and footnotes.
- Independent of S6-T16: different files, so it can run alongside #115 on its own branch (`sprint-6-t18`).
- **Design:** galbi makes the same change in `design/` (D12) at the same time; the user already decided it, so the app doesn't wait for D12.
**Acceptance:** the placeholder reads "Enter your PR URL" in the new color, on phone and desktop. Visual check as a "Manual checks" note.
**Tests (kimchi, after merge):** no test uses the placeholder today. One test that the input's placeholder is "Enter your PR URL".

## S6-T19. Load the machine images at once (takoyaki, XS) — merged (#123, 2026-12-06); test merged (#124); found in the user's testing, 2026-12-05
`next dev` warns that `/images/illustrations/line-printer.svg` is the Largest Contentful Paint and asks for `loading="eager"`. `Machines.tsx` renders the five machine SVGs with `next/image`, which lazy-loads by default, although they sit right under the form, above the fold. The static export keeps `loading="lazy"`, so the live site waits for its largest image too.
- Add `loading="eager"` to the `<Image>` in `Machines.tsx` (covers all five). They're small `unoptimized` SVGs, so there is no cost. Not `preload`: eager is what the warning asks for, and enough.
- **All five, not only the printer (user, 2026-12-05):** the five SVGs are 12.4 KB (about 3 KB compressed); phones now also download the four machines they hide, about 2 KB compressed, which the user accepted.
**Acceptance:** with `npm run dev`, the landing page shows no LCP warning in the console (user's check).
**Tests (kimchi, after merge):** the machine images have `loading="eager"`.

## S6-T11. Sample analysis result on the landing page (takoyaki, S) — merged (#121 with #122, 2026-12-06); tests merged (#124)
**Depends on:** D9, S6-T10 and S6-T16 merged.
- The section between the machines and the terminal, as in D9, built from the app's own components (`SeverityBar`, `SeverityBadge` and so on) with fixed sample data in one file. A later change to the results then shows in the sample too. If a component needs splitting to be reused, such as "Files by severity" in `PRDashboard`, keep its behaviour the same.
- Use D9's data, and its small differences from the results page (heading levels, label style, legend gap), listed under D9's decisions in `DESIGN-TASKS.md`. The shared components need to allow them without changing the results page.
- Three samples (High, Critical, no findings) in a carousel the visitor controls with three round dots, as in D9: no arrows or numbers, no timer, no new library, keyboard and swipe, the same height for all three, no sliding with reduced motion.
- No request to the API or GitHub. Don't import from the test fixtures.
- Hidden while loading and on results, like the machines and the terminal.

**Acceptance:** matches D9 at 1280 px and 375 px; labelled as a sample; opening the landing page makes no API request.
**Decisions in #121 (takoyaki):** the Files by severity bars are now `severity/FileSeverityBars.tsx` (counts in, same markup); `PRDashboard` keeps its counting and the "Not scanned" note, so the results page is unchanged. Optional props with unchanged defaults: `SeverityBar` `legendGap` (the sample uses 14 px) and `StatTile` `inline` (label and value on one line on phones, for the no-findings sample). `NoFindings` is exported from `RiskIndicator.tsx`. Sample data is plain counts in `landing/samples.ts`, with D9's numbers. The dots are hidden in the static HTML and appear after hydration, so without JavaScript there are no dead controls. After a swipe, the filled dot updates once scrolling settles (120 ms). `ul.sample-list` joins the Safari list-semantics rule. One existing test (`Landing.test.tsx`, "five machines in order, then how it works") finds the sample's list too; kimchi fixed it in #122 (into `sprint-6-t11`).
**After the user's browser check (2026-12-05):** "Overall risk" and its badge are right-aligned in the sample cards at 375 px too, as at the other widths (they were left-aligned and looked out of place). "Rest is good": the other manual checks pass. A small departure from D9 at phone width; the prototype follows in D10.
**New dependencies (user, 2026-12-06, overriding "no new library" for this case):** `clsx` and `tailwind-merge`, for a `cn()` helper (`app/components/_lib/cn.ts`, `twMerge(clsx(...))`), its first use in the repo. The user asked for the dot button to be its own component (`landing/SampleDot.tsx`) and for long class strings to use `cn()`. **Rule since 2026-12-06 (user):** new components use `cn()`, and so does any component whose styles are edited (CODER.md §14).
**Tests (kimchi, after merge):** the sample and its label show at first and are gone while loading and with results; each sample's counts add up; the dots move between the three and have names for screen readers, and nothing moves on its own. Existing tests that look for "Severity distribution" or "Files by severity" may now find the sample's too.

## S6-T12. Limit requests per visitor (boba, S) — merged (#91, 2026-12-04); tests merged (#94), and fixed (#98)
**Depends on:** nothing. Runs alongside the frontend tasks.
**Why (user, 2026-12-04):** S6-T8 stops people hammering the button, but a script can still call the API directly. GitHub's request limit is shared by all visitors, so one script could use it up for everyone.

- **Limit (lowered to 5 analyses, 10 requests, by S6-T13):** 20 analyses per minute per visitor. The page makes two API requests per analysis, so that is 40 requests per minute, counted together across `GET /api/pr` and `GET /api/pr/analysis`. Named constants.
- **Over the limit:** 429 with the usual `{ error }` body, a `Retry-After` header in seconds, and no GitHub request. Text: "Too many requests. Please wait a minute and try again." The form already shows the server's message.
- **What counts:** requests with a valid PR URL, checked after the URL and before GitHub. Invalid URLs (400), other methods (405) and `GET /health` don't count.
- **Where:** in the app, in memory, shared by both routes. The app runs as one process, so no database or package is needed, and a restart clearing the counts is fine. Standard Caddy has no rate limiting. Keep the counting separate from Next.js, since the routes may move to Hono.
- **Who the visitor is:** the address in `X-Forwarded-For`. Confirm that Caddy replaces any value the visitor sends with the real address, and say in the PR how you checked: if it doesn't, the limit is easy to get around. Count an IPv6 visitor by the first 64 bits, because one connection usually has that whole range. Without the header, skip the limit; production always has it.
- **Memory:** remove expired entries and cap how many are kept, so many different addresses can't fill the 1 GB server.
- **Privacy:** addresses stay in memory only and are never logged.

**Decided in #91 (boba):**
- The minute starts at the visitor's first request and the count restarts when it ends, so someone who times it can get up to 80 requests through around that moment. Accepted: a rolling minute would have to remember the time of every request.
- Requests over the limit don't extend the wait.
- At most 10,000 visitors are kept; above that the oldest count is dropped, so a full list never blocks anyone.
- If the header has several addresses, the last one counts. IPv4 addresses written as IPv6 are counted one by one.
- HEAD requests count, because they call GitHub too. The limit also applies in local development.
- Caddy replaces an `X-Forwarded-For` sent by the visitor: boba tested it with our Caddyfile in Docker, not on the live server.

**Out of scope:** a limit for all visitors together, accounts, CAPTCHAs, and changes to the page.

**Acceptance:** the 41st request within a minute from one address gets a 429 with `Retry-After`, and no GitHub request is made; another address isn't affected; requests work again once the minute is over.

**Tests (kimchi, after merge):** the acceptance cases with fake timers, both routes sharing one count, requests that don't count, two IPv6 addresses in the same /64, a missing header, and the cap on entries.

**Docs (mochi, after merge):** `docs/DESIGN-DECISIONS.md` (API), AGENTS.md decision 10, and a note in `docs/DEPLOY.md`: with a CDN in front of the server, all visitors would share the CDN's addresses, so the limit would need to change.

## S6-T13. Refuse PRs with more than 300 files, and a lower limit per visitor (boba, S) — merged (#95, with tests #103, 2026-12-04); added by the user, 2026-12-04
**Depends on:** #91 (S6-T12) merged.
**Why (user, 2026-12-04, in the #91 review):** "if the PR has more than 300 files, we won't process those PRs." S6-T12 counts our API requests, not the GitHub requests they cause: the analysis makes one per 100 files, so a 3,000-file PR costs 30 (banh-mi). This replaces the 3,000-file cutoff decided on 2026-11-23 (`TODO.md`). No partial analysis and no "truncated" warning.

- **Check first:** `GET /api/pr/analysis` reads `changed_files` from `pulls.get` and refuses the PR before any files are fetched. Don't count the `listFiles` result, which would already have cost the requests. Exactly 300 files still works. One named constant.
- **Answer:** 400 with `{ error }`: "This PR has more than 300 changed files, which is too many to analyze." 400 keeps the API contract as it is (AGENTS.md decision 10); `toRouteResponse` doesn't map 400 yet.
- `GET /api/pr` doesn't change. The page shows the analysis error when that request fails, so it needs no change.
- **Lower limit per visitor (user, 2026-12-04):** 5 analyses per minute instead of S6-T12's 20, so 10 API requests per minute. Only the constants change.
- **GitHub requests:** at most 4 per analysis request (the check and 3 pages), plus 1 for the PR details. A visitor using the page at the full limit costs at most 25 a minute (1,500 an hour); a script that calls only the analysis route, at most 40 a minute (2,400 an hour), about half of GitHub's usual 5,000.

**Acceptance:** the 11th API request within a minute from one address gets a 429; a PR with 301 files gets the 400 and no `listFiles` request; a PR with 300 files is analyzed in full; a missing PR, a bad token and GitHub's own limit give the same errors as today.

**Tests (kimchi, after merge):** the cases above, and the message showing on the page.

**Docs:** done (mochi, 2026-12-04).

**Manual check (user, optional, after the deploy to `main`; from banh-mi):**
1. On https://prrev.you, analyze a public PR with more than 300 changed files. Expected: "This PR has more than 300 changed files, which is too many to analyze." and no report. A report means the new version isn't live.
2. Wait a minute, then analyze a small PR 6 times within one minute. Expected: the first 5 work and the 6th is refused with "Too many requests. Please wait a minute and try again." If the 6th works, the lower limit isn't live.

## S6-T14. Accept links to a PR's subpages (boba, XS) — merged (#105, with tests #107, 2026-12-04); added by the user, 2026-12-04
**Depends on:** nothing.
**Why (user, 2026-12-04):** "can we support PR urls such as" `https://github.com/nodejs/node/pull/68016/changes`, `/commits` and `/checks`. People copy the address from whichever tab they're on, and today these get "Invalid GitHub URL format".

- Accept anything after the PR number that starts with `/`, `?` or `#`, rather than a list of tab names, so a tab GitHub adds or renames still works. This also covers `/files`, a trailing slash, `/commits/<sha>` and comment links such as `#issuecomment-1`.
- Only `PR_URL_REGEX` (RX-001 in `lib/constants.ts`) and its comment should need to change. Owner, repository and number are read as today.
- The whole PR is always analyzed, also for a link to one commit.
- Still refused: `/pull/123abc`, `/pull/`, `/issues/123`, other hosts.

**Acceptance:** the three links above, `/files`, `/commits/<sha>`, a trailing slash, a `#` link and `/changes?w=1#diff-1` all give the same owner, repository and number as the plain link; the refused forms still get the 400.
**Tests (kimchi, after merge):** the cases above in `url.test.ts`.
**Docs:** done (mochi, 2026-12-04).

## S6-T15. Check: can the Next.js server be replaced? (boba, S) — done 2026-12-04: yes, size M, plan in `STATIC-FRONTEND.md`
**Depends on:** S6-T14's PR is open. A check only: no PR, and it doesn't hold up the release.
**Why:** the plan in `ROADMAP.md` "Later" is static pages served by Caddy, with the API routes on a small Hono server. Next.js stays as the build tool. If it works, it's done after the Sprint 6 release and before Sprint 7's AI work, so the AI route is written once.

Answer, from the guides in `node_modules/next/dist/docs/` and our code:
1. Does `output: "export"` work with `cacheComponents` and `partialPrefetching`? If not, what do we lose by turning them off?
2. Does anything in `app/` need a server besides the API routes and `/health`? Check fonts, `icon.svg`, the image loader and the 404 page.
3. What moves to Hono, and what has to be rewritten because it uses `NextRequest` or `NextResponse`? Include the limit per visitor and `GET /health`.
4. What changes in the build, deploy, rollback, the health and live site checks, systemd and Caddy? Does the user have to run `setup.sh` again?
5. How do local development and the existing tests work afterwards?
6. What do we gain (dependencies, memory, security updates), and what could go wrong?

**Result:** a short report to mochi: yes or no, the files that change, a size, the risks and a suggested split into tasks. At most one trial build, in boba's own worktree, not committed (AGENTS.md "No browsers, no heavy commands").

## S6-T17. Replace the Next.js server (boba, kimchi, mochi, M) — task A merged (#108), B and C merged (#109 with #110), D done (2026-12-04); added by the user, 2026-12-04
Static pages served by Caddy, and the API on a small Hono server. Tasks A to D, findings and risks: `STATIC-FRONTEND.md`. Order: A → B, with kimchi's tests (C) merged into B's branch first → D (docs). Runs alongside the frontend tasks.

## S6-T20. Run `setup.sh` on the server from your own computer (boba, XS) — moved to Sprint 7 (#127, into `sprint-7`); added by the user, 2026-12-06
**Post-merge review (banh-mi, 2026-12-08):** no bugs against the brief, read from the diff only (`bash -n` passes). Two nits, not fixed unless boba is in the file anyway: the rollback hint also prints on the two "Nothing was changed" stops, because `started=true` is set before `run_setup`; and `/health` is fetched twice (harmless). **Manual check (user, not done yet):** `DEPLOY_HOST=<host> deploy/server-setup.sh staging`, first answering `n` ("Stopped. Nothing was changed on the server."), then `y` (`setup.sh` output, the `/health`, `/` and `/api/pr` checks, exit code 0; any other ending must print the rollback line).
**Why (user, 2026-12-06):** "let's create a script I can run locally, that will run setup.sh. I already have the ssh key setup for root. That way, this command won't have to run from the third party machine. This way I have less chance to make mistakes during semi-manual deployment." It runs from the user's computer only, never from GitHub Actions, so GitHub never holds root access.
**Files:** new `deploy/server-setup.sh`; `docs/DEPLOY.md` and the Release steps below via mochi.

**Usage:** `deploy/server-setup.sh <branch>`, e.g. `deploy/server-setup.sh staging`.
- **Server address:** from the environment variable `DEPLOY_HOST` (an IP, or a `Host` alias from the user's `~/.ssh/config`). If it's not set, stop with a message that says how to set it. The address never goes in the repo, a default or a comment. Logs in as `root` with the user's existing key.
- **Branch:** must exist on `origin`; anything else stops before connecting.
- **SSH:** `-o BatchMode=yes -o ConnectTimeout=10`, so a wrong key or address fails at once instead of asking for a password or hanging.

**Steps**
1. **Show what will change, then ask.** Over SSH, print the commit the server checkout is on and the one it will move to, and `git diff --stat` of `deploy/` and `.nvmrc` between the two. Then ask `Run setup.sh from <branch> on <host>? [y/N]`. Anything but `y` stops.
2. **On the server, in one SSH session** (`bash -s` with the commands sent on stdin, `set -euo pipefail`):
   - `cd /root/pr-intelligence`; stop if the checkout has uncommitted changes.
   - `git fetch origin`, then `git switch --detach origin/<branch>`. Detached, so there's no local branch to pull or merge, and no need to switch back to `main` afterwards: every run fetches fresh.
   - `deploy/setup.sh /root/deploy.pub`, with its output shown as it runs.
3. **Check the site from the user's computer:** `/health` answers `"status":"ok"` and the home page has its scripts (reuse `deploy/check-site.sh` if it fits; the live release sha comes from `/health`, because `setup.sh` doesn't deploy).
4. **On failure at any step,** exit non-zero and print the rollback: `deploy/server-setup.sh main`.

**Decisions in #127 (boba, 2026-12-06):**
- Step 1 records the commit the user is shown. Step 2 fetches again and stops without switching ("run this again") if `origin/<branch>` has moved since the prompt, so `setup.sh` never runs on changes the user didn't see.
- A `DEPLOY_HOST` starting with `-` is refused, so it can't be read as an `ssh` option.
- The uncommitted-changes check also runs in step 1, so answering `n` already catches a dirty server checkout.
- `setup.sh` runs with stdin from `/dev/null`, because the remote commands arrive on stdin.

**Out of scope:** deploying a release (that stays `deploy.yml`), first-time server setup (`git clone` on a fresh server stays in `docs/DEPLOY.md`).
**Acceptance:** `bash -n` and Biome-free (shell isn't linted); refuses to run without `DEPLOY_HOST`, with an unknown branch, or without `y`; never prints or stores the address beyond what the user passed. Agents can't reach the server: the PR's "Manual checks" note gives the user the run for this release (`DEPLOY_HOST=… deploy/server-setup.sh staging`), what each step should print, and a dry check (`n` at the prompt) to try first.

## Release
**Released 2026-12-06 (`release-2026-12-06-3`, main 4bb8b20 via #114 and #126).** The user ran the steps by hand, before S6-T20 was ready; S6-T20 moved to Sprint 7 (#127, into `sprint-7`). The steps below are kept for the record.
1. **Done (user, 2026-12-04, #109 at f5c9830): "everything in #1 worked".** Repeat it only if `deploy/Caddyfile` changes before the release. Try the new Caddyfile on the Mac (#109, list 1). It's the only check, before the live server, that the new Caddyfile works with the release that is live now; before this, it was only checked by reading Caddy's docs. If its last check fails, stop: don't run `setup.sh`.
2. Merge `sprint-6` into `staging` (#114, "Create a merge commit").
3. **Run `setup.sh` from `staging`**, because a deploy doesn't update Caddy. Without this step, the new release has no home page. From the repo on the Mac:

       DEPLOY_HOST=<address> deploy/server-setup.sh staging

   It shows the `deploy/` changes, asks before running, and checks the site afterwards. Try it once with `n` first (#127, "Manual checks").
4. Check that `https://prrev.you` still works (#109, list 2). It's still the old release, now behind the new Caddyfile. If it doesn't, don't go on to step 5. Put the old Caddyfile back, which `main` still has at this point:

       DEPLOY_HOST=<address> deploy/server-setup.sh main

   This undoes step 3, except HSTS: browsers that visited in between insist on HTTPS for a year. The site already redirects to HTTPS, so that shouldn't matter.
5. Merge `staging` into `main` and approve the deploy.
6. Do the manual checks: pages, caching and compression (#109, list 3); S6-T13's limits; and S6-T14: paste https://github.com/nodejs/node/pull/68016/changes into the site. Expected: the PR is analyzed. "Invalid GitHub URL format" means the new version isn't live. If the page or an analysis fails, roll back.

No step to switch the server back to `main`: the script checks out a detached commit and fetches fresh on every run.

## P15. Regex refactor (the user)
Moved to the next iteration (user, 2026-12-04): "my regex refactor can wait. We'll deploy as soon as the rest are ready". Brief in `POLISH-TASKS.md`.
