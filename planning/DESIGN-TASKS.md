# Design tasks (galbi)

Designs are made in Figma through the Figma MCP server, from the specs in `planning/SPRINT<n>.md`, `planning/SPRINT<n>-TASKS.md`, `planning/PENDING_NEW_FEATURES.md` and STYLEGUIDE.md. The goal is to design to the spec rather than leave the frontend coder to improvise.

**Figma file:** to be added (the user shares the link; mochi records it here).

## How design fits the workflow
1. mochi writes a design brief here, pointing to the spec it covers.
2. galbi designs in Figma, then messages mochi with the frame links and any decision that goes beyond the spec (new copy, a new state, a new color).
3. mochi records the links in the matching task brief and takes any spec change to the user. The user approves the design.
4. takoyaki builds from the approved frames, reading them through the Figma MCP server, and links the frames in the PR. banh-mi reviews the PR against the brief and the frames.

**Rules for galbi**
- The spec wins. Exact user-facing wording in SPRINT docs (e.g. SPRINT6.md "Frontend") is used as written; a wording change is proposed to mochi, not designed in silently.
- Colors, severity badges and the brand mark come from STYLEGUIDE.md "Colors and brand". A new color or token goes to mochi first, so it lands in STYLEGUIDE.md before it's used.
- Never show severity or verdicts by color alone; check designs at mobile width.
- Design every state the brief lists (empty, loading, error, disabled), not just the happy path.
- galbi doesn't edit code or `.md` files and doesn't open PRs. Design notes and token changes go to mochi.

## D1. Current app in Figma, with the style guide palette (S)
**Why:** a baseline that later designs build on, and the visual target for U7 (palette) and U8 (logo), which aren't built yet.
**Scope**
- Figma variables (or styles) for every STYLEGUIDE.md token: anchors, severity (text, mark, badge), file status, PR state, neutral surfaces.
- Components: severity badge (solid critical, outline others), status badge, PR state badge, brand mark (`docs/brand/mark.svg`).
- Screens: landing page, and the analysis page (overview, severity, blast radius, changed files, affected areas, findings, "Not scanned" note), redrawn with the new palette. `docs/screenshots/` shows the current app; run it locally for real data.
**Acceptance:** every token in STYLEGUIDE.md has a matching Figma variable with the same value; the analysis page reads correctly at desktop and mobile width.

## D2. AI assessment section (Sprint 6, S6-T4) (M)
**Why:** the main new UI in Sprint 6. takoyaki builds S6-T4 from these frames.
**Spec:** SPRINT6.md "Frontend" 1–4 (exact wording) and SPRINT6-TASKS.md S6-T4.
**Scope:** every state S6-T4 lists: the always-visible explanation; "Will be sent" and the two not-sent lists (security, on purpose) plus `possible-secret` and `excluded-file`; private repo; no eligible findings (no button); too large; the key form with its "Bring your own key…" text and the size against the 10,000-character cap; loading (tens of seconds); errors per status; results with each verdict next to its finding and the rule's severity unchanged (verdicts in text and icons).
**Depends on:** D1 (components and variables).
**Acceptance:** each S6-T4 state has a frame; the key field looks and reads as never stored; desktop and mobile widths.
