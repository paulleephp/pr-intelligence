# Sprint 7.1: deploy as code

Top priority (user, 2026-12-19): "we need to use terraform and docker compose. Seeing a script to do manual deployment is a red flag."

**Branch:** `sprint-7.1`, made from `origin/sprint-7` (user, 2026-12-19). Task branches start from `origin/sprint-7.1`, and their PRs target it. The user merges `sprint-7.1` → `staging` → `main` after Sprint 7 ships.
**Paused until this is done:** S7-T11 (check a release before it goes live) and the staging site. Both are rewritten on top of Compose afterwards.

## S7.1-T1. Terraform and Docker Compose for the deploy (boba, L) — was S7-T41; added by the user, 2026-12-19
The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7.1-T1). The PR stays general:
- The app and the web server run as Docker Compose services, built in CI.
- An Ansible playbook sets up the host.
- The CDN settings are kept as Terraform code.
- No hand-run script is part of a deploy.

Workflow file changes go to the user to commit. Rollout steps and manual checks go to the user through banh-mi and mochi, not into the PR.
