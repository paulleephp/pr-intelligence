# Usage metrics, privacy and terms pages

**Status:** scheduled in Sprint 7 after S7-T21 (user, 2026-12-09; `SPRINT7-TASKS.md` Order). Not started.

**Decisions (user, 2026-12-04):** "we'll keep pr links and repo names and metrics for performance analysis. they can email me [...] (put this in a text format that can't be scraped). I won't store ip addresses nor have GA". The contact is an email address on the privacy page, with no separate contact page.

## What is recorded
One record per finished analysis:
- the time, the repository name and the PR link
- how long it took, split into GitHub and our own analysis
- number of changed files and lines, and number of findings per rule and severity

For a failed analysis: the time, the error type and the duration only, **with no link or repository name.** A failed link can be a private repository or a typing mistake.

**Never recorded:** IP addresses, browser details, cookies or any visitor ID, the author's name or picture, the PR's title, code, or findings' text. No Google Analytics or other tracking service. Later: no Anthropic key, and nothing sent to or received from Claude.

**Public repositories only:** record a PR only if GitHub says its repository is public.

## Tasks
**M1. Recording (boba, M).** Small and local: **SQLite** on our own server, with no outside service (storage and server details: `private/HOSTING-AND-SECURITY.md`) (user, 2026-12-09, after comparing SQLite, Supabase and MongoDB: "still 1. sqlite"). SQLite runs inside the Node process, so it adds no server and almost no memory on the 1 GB VPS. Not MongoDB (no use for its document model; another service to secure, pay for and name in the privacy policy). Not Supabase for now: it would be an outside processor; the metrics may move there later only if the Sprint 8 AI cache brings Supabase in anyway.
- A failed or slow write never delays or breaks an analysis.
- Records older than the retention time are deleted automatically.
- The user can read the numbers and delete one repository's records with a command on the server. No public page or endpoint shows them.

**Before the footer links ship:** the S6-T8 follow-up in S6-T10 must be merged. Without it, the Analyze button can stay disabled after a visitor follows a link and comes back.

**M2. Design (galbi, S).** `/privacy` and `/terms`, with footer links on every page and D6's small machines standing on the footer (B3).

**M3. Pages (takoyaki, S).** Static pages with the wording below (approved by the user, 2026-12-22). The email address is never in this repository, in any form (user, 2026-12-22): it comes from a build-time env variable, `CONTACT_EMAIL` (with the framework's public prefix), which the user types in as a GitHub Actions secret and in their own `.env`. A `mailto:` link is fine (user, 2026-12-22; replaces the 2026-12-04 "no `mailto:`, not scrapable" rule). The production build fails if it's missing, so the page never ships without it; the workflow change goes to the user to push. Code, tests, fixtures and `.env.example` use a placeholder such as `contact@example.com`.

**M4. Tests (kimchi, S).** Above all, what is never recorded.

**Order:** M1 and M2 in parallel, then M3. The privacy page goes live in the same release as the recording, or before it.

## Open
- ~~How long records are kept.~~ **12 months (user, 2026-12-12).**
- ~~The user's approval of the wording.~~ **Approved: the privacy and terms drafts below, including the Cloudflare paragraph (user, 2026-12-22).**

## Draft: privacy policy
> **Privacy**
>
> PR Intelligence analyzes public GitHub pull requests. You don't need an account, and we don't track you.
>
> **What we record.** When an analysis finishes, we save the pull request's link, the repository's name, the time, how long the analysis took, the size of the change, and how many findings each rule reported. We use this to see how the app performs and to improve it. We keep it for 12 months, then delete it.
>
> **What we don't record.** We don't save your IP address, use cookies or use analytics services such as Google Analytics. We don't save the code in the pull request.
>
> **IP addresses.** To stop one visitor from using up the service, the server counts requests per IP address for a short time. The counts are kept in memory only.
>
> **Cloudflare.** The site is served through Cloudflare, which protects it from floods of requests. Cloudflare sees your IP address and the pages and links you request, under its own privacy policy. (Added 2026-12-17, S7-T36: the user approves this wording with the rest.)
>
> **GitHub.** We fetch the pull request from GitHub. The author's picture loads from GitHub directly, so GitHub can see your IP address. GitHub's own privacy policy covers that.
>
> **Your choices.** A link or repository name can contain a username. To ask what we have saved about your repository, or to have it deleted, email us at [address as text].
>
> Last updated: [date]

## Draft: terms
> **Terms**
>
> PR Intelligence is a free tool that points out changes in a pull request that may need a closer look.
>
> **It can be wrong.** It can miss problems and flag things that are fine. It doesn't replace a code review, a security review or tests. You decide what to merge.
>
> **No guarantees.** The service is provided as it is. It may change, be unavailable or stop at any time. As far as the law allows, we aren't liable for damage that comes from using it.
>
> **Fair use.** Don't overload the service, try to get around its limits, or use it to break the law or GitHub's terms. We may block use that does.
>
> **Your data.** See the privacy page.
>
> **Not GitHub.** PR Intelligence isn't made by, or affiliated with, GitHub.
>
> Last updated: [date]
