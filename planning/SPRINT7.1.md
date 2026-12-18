# Sprint 7.1: results grid without gaps

A small sprint with its own release (user, 2026-12-18): "I need the UI updated and deployed, rather than waiting for the AI feature giants for days." The masonry layout is approved.

**When:** it starts once Sprint 7 is fully finished and deployed (user, 2026-12-18), before Sprint 8.
**Branch:** `sprint-7.1`, made from `origin/sprint-7` once Sprint 7 is deployed. Task PRs target `sprint-7.1`; the user merges `sprint-7.1` → `staging` → `main`.
**Order:** D22 (galbi, `DESIGN-TASKS.md`; parked work at 301a7eb), then S7.1-T1 (takoyaki), then kimchi's tests.

## S7.1-T1. Results grid without gaps (takoyaki, S) — was S7-T38, then S8-L1; added by the user, 2026-12-18
**Depends on:** D22 merged (it changes D16's layout); #178 (S7-T9) merged.
From 1024 px, build D22's packed layout in the results page (today `PRResults.tsx` is a 2-column CSS grid, so each row is as tall as its taller card, and `lg:row-span-2` on Files by severity leaves a hole beside the shorter side). Below 1024 px, the one-column order from S7-T9 stays. The skeleton (`PRResultsSkeleton.tsx`) matches, so nothing jumps. If S7-T15 (Vite) has merged by then, the file names may differ; build on the current frontend.
**Tests (kimchi):** below 1024 px the section order is unchanged; from 1024 px the DOM order is the one D22 states (screen readers follow the DOM, not the columns).
**Acceptance:** matches D22; "Manual checks" note at 1024 and 1280 px with fixtures#14 and a PR with no findings: no hole under Project info or beside Files by severity.
