# Sprint 7.2: faster page loads

Its own release, after Sprint 7 + 7.1 (user, 2026-12-20).

**Releases (user, 2026-12-20):**
- **v0.7.1, released 2026-12-21 (`ef13d82`):** #191 (D22, D24, S7-T38, S7.2-T3's version bump) plus #195, which carried S7.2-T3's workflow changes. #194 had been merged without them. The rollback test passed.
- **v0.7.2:** the rest, on branch `release-0.7.2`, made from `main` on 2026-12-21. Task PRs target it.
 Sprint 7 tasks that weren't finished keep their S7 IDs, and their PRs target `sprint-7.2` too.

## S7.2-T1. Cache the HTML pages at the CDN's edge (boba, S): **merged (#212, 2026-12-23)**; pages without a query string are cached at the edge, and each deploy and rollback clears both releases' pages by URL; the user's checks after the apply and the first deploy are on the board; added by the user, 2026-12-20

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T2. Paths after the design CSS move (takoyaki, XS; kimchi for the test comment): merged (#198, 2026-12-22); added by the user, 2026-12-20

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T3. Version tags for releases (boba, XS–S): done, live in v0.7.1 (#194, #195); added by the user, 2026-12-20

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T4. Comments on the finding-id helpers (boba, XS); added by the user, 2026-12-22

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#202). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T5. No null slots: the per-file reports leave the analysis response (boba, S; tests kimchi): **merged (#204, 2026-12-22)**; added by the user, 2026-12-22

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T6. The diffs leave the analysis response (boba, S; tests kimchi): **merged (#211, 2026-12-23)**, next.js #103355's response 1.08 MB → 55 KB; added by the user, 2026-12-22

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T7. A CDN setting, changed on its own — **declined (user, 2026-12-23): the setting stays as it is**; added 2026-12-23

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T8. Results layout: balanced columns, and Files by severity only with file findings (takoyaki + galbi, S; tests kimchi): **merged (#213, 2026-12-23)**; added by the user, 2026-12-23

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T9. Markdown leaves the review: one "not scanned" line, naming AI spec folders (boba + takoyaki, S; tests kimchi) — **dropped (user, 2026-12-23): #216 closed without merging and all its work thrown out**; kept below as a record; added by the user, 2026-12-23

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T10. Header mark and wordmark link home (takoyaki, XS; tests kimchi) — **merged (#220, 2026-12-23)**; added by the user, 2026-12-23

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T11. Phones don't download the drawings they hide (takoyaki, XS; tests kimchi); added by the user, 2026-12-23 — **merged (#221, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T13. Part 2 runs on the user's Claude plan (boba; user, 2026-12-24) — **merged (#223, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T14. R002 catches removed `hasAnyPermission` checks and removed "unauthorized" throws (boba; tests kimchi); added by the user, 2026-12-24 — **merged (#224, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T15. R002 reports every removed check, not just the first per file (boba; design galbi D27; frontend takoyaki; tests kimchi); added by the user, 2026-12-24 — **step 1 merged (#228, 2026-12-24); step 3 merged (#232, 2026-12-25); D28 follow-up merged (#240, 2026-12-25); done**

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#228, #232, #240). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T16. Part 2 rating gets a fourth level, "partly useful" (boba, XS; tests kimchi); added by the user, 2026-12-24 — **merged (#227, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T17. Summary counts once per rule per file (boba; tests kimchi; for D28); added 2026-12-24 — **merged (#231, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T18. Each changed file carries its GitHub diff anchor (boba, XS; tests kimchi; for D28); added 2026-12-24 — **dropped (2026-12-24):** takoyaki computes the anchor on the page with `crypto.subtle` (a small hook, once per analysis; the name stays plain text until the hash is ready or if hashing isn't available), so the response and the conflict-prone schema don't change and cached analyses get the link too.

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T19. Part 2 redesign: one message per PR, pointing at lines only (boba, code and tests); decided by the user with boba, 2026-12-24 — **merged (#233–#237, 2026-12-24); prompt 6 merged (#244, 2026-12-25)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T20. R012, R013 and R016 point at the use, not the import (boba; tests kimchi); decided by the user, 2026-12-24 — **merged (#238, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T21. CI skips the image build and the Terraform checks on design-only PRs (boba prepares, the user pushes); asked by the user, 2026-12-24 — **merged (#241, #242, 2026-12-25)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T22. New rule R019: hard-coded OAuth `state` or `nonce` — **moved to v0.8 (user, 2026-12-25): needs more research first; `SPRINT8.md` S8-C3**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T23. Six new JS/TS rules from the OWASP Top 10 gaps — **moved to v0.8 (user, 2026-12-25): `SPRINT8.md` S8-C2**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T24. Test and fixture files: no code rules, and R007 checks token formats only (boba; tests kimchi); decided by the user, 2026-12-25 — **merged (#245, 2026-12-25)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## S7.2-T12. Remove the unused `tailwind.config.ts` (boba, XS); added by the user, 2026-12-24 — **merged (#222, 2026-12-24)**

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7.2.md`.*

## Also in v0.7.2 (user, 2026-12-22)
- **S7-T39** (R001 and R002 gaps): merged (#185).
- **D23, then S7-T40** ("Summary" sub-heading in Blast radius; briefs in `DESIGN-TASKS.md` and `SPRINT7-TASKS.md`): galbi designs D23 now; takoyaki builds S7-T40 after D23 merges.
