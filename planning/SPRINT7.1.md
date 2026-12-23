# Sprint 7.1: deploy as code

**Released 2026-12-20** together with Sprint 7 (`release-2026-12-20-4`): S7.1-T1 (#186, plus playbook fixes #188 and #189). S7.1-T2 starts now (user, 2026-12-22: "site is stable and deployment is stable"), no longer waiting for 2026-12-27.

Top priority (user, 2026-12-19): "we need to use terraform and docker compose. Seeing a script to do manual deployment is a red flag."

**Branch:** `sprint-7.1`, made from `origin/sprint-7` (user, 2026-12-19). Task branches start from `origin/sprint-7.1`, and their PRs target it. **Sprint 7 ships together with 7.1 (user, 2026-12-20):** there's no separate Sprint 7 release. The user merges `sprint-7.1` → `staging` → `main` once, and any Sprint 7 work merged after 2026-12-19 is merged into `sprint-7.1` before that.
**Paused until this is done:** S7-T11 (check a release before it goes live) and the staging site. Both are rewritten on top of Compose afterwards.

## S7.1-T1. Terraform and Docker Compose for the deploy (boba, L) — was S7-T41; added by the user, 2026-12-19
The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7.1-T1). The PR stays general:
- The app and the web server run as Docker Compose services, built in CI.
- An Ansible playbook sets up the host.
- The CDN settings are kept as Terraform code.
- No hand-run script is part of a deploy.

Workflow file changes go to the user to commit. Rollout steps and manual checks go to the user through banh-mi and mochi, not into the PR.

## S7.1-T2. Remove the old deploy scripts (boba, XS): **merged (#210, 2026-12-23)**, with the Ansible `cutover` role too (it only restarted the old units); the user cleans up the server; go given 2026-12-22; was due a week after the S7.1-T1 cutover; user OK, 2026-12-20
Part D of the private S7.1-T1 brief. Delete these:
- `deploy/setup.sh`, `deploy/server-setup.sh` and `deploy/release.sh`;
- `deploy/tls.caddy` and `deploy/tls-origin.caddy`;
- the three systemd units;
- the old release folders on the server (**the user** does this on the server; boba writes the commands in the PR's Manual checks).

Keep `deploy/check-site.sh` (the deploy and rollback workflows run it) and the deploy user's forced-command script in `infra/ansible`. mochi updates the deploy notes at the same time.
