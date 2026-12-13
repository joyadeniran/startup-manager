# Startup Manager 2027: product specification

**Status:** living document, the single source of truth for what is shipped, what is in pilot and what is planned.
**Last updated:** 11 December 2026 (WAT), for release candidate **2.2.0-beta.5**.

## 0. Release identity (read this first)

| Item | Current value |
| --- | --- |
| Official game | https://startupmanager.app/ (Cloudflare Worker `startup-manager-league` with static assets) |
| Release branch | `feature/founder-league`. Cloudflare Native Builds deploys this branch automatically, so changes land through reviewed pull requests only. |
| Deployed revision | `a82c247` (2.2.0-beta.4, PR #5, merged 11 December 2026). 2.2.0-beta.5 is a candidate until its PR is merged. |
| `main` | Stale at `8e008f1` (2.1.3). It does not contain the Worker, accounts or ranked services. Do not audit or deploy from `main` until it is brought up to the release branch. |
| Older hosts | https://startupmanager-one.vercel.app/ and GitHub Pages serve the 2.1.3 edition from `main`. They are historical. |
| Saves and origins | Careers are stored per website origin. A career on the Vercel host does not appear on startupmanager.app. Move it with Settings, Export JSON backup, then Import JSON save on the other site. |

**Pending mobile inbox remediation:** phones and narrow landscape/tablet views open a dedicated message reader, with Back to inbox and untruncated body/decision controls. Desktop retains the split inbox.

## 1. Product vision

An immersive founder simulation in which business decisions change a functioning company. Players recruit and manage people, develop products, sell to customers, raise capital, negotiate, allocate resources and see consequences in their financial statements and evolving headquarters. The 3D world reflects simulation state; it is not a separate game or a static backdrop.

**Audience:** aspiring founders, business students, entrepreneurship communities, startup events and competitive strategy players. The simulation uses fictional companies and game USD; it is not a financial forecast.

**Design pillars**
- Decisions have meaningful, explainable consequences. The ledger and simulation are authoritative.
- Playable on desktop and mobile, with procedural 3D, readable controls and a working 2D compatibility mode.
- A player's progress is never lost or overwritten silently. Every save reports its real outcome.
- Solo careers work offline. Online features (cloud sync, ranked play) add to the solo game and never block it.
- Competitive results reward strategy, not manipulated client state, device speed, extra attempts or a more generous start.

## 2. Feature inventory

| Area | Status | Scope |
| --- | --- | --- |
| Career setup | Shipped | Founder and company configuration, difficulty, seed, quick start, 12 industries, 10 locations. |
| Business simulation | Shipped | Seeded economy and rivals, journal-backed accounts, statements, customers, products, team, marketing, research, facilities, expansion. |
| Negotiations | Shipped | Enterprise, investment, partnership, acquisition; tactics, concessions, settlement, participant roster, Autopilot (beta.4). |
| Career end states | Shipped (beta.4) | Recoverable cash crisis with rescue round or wind-down; final board removal; final closure. See §4.4. |
| Advisor (Mira) and inbox | Shipped | Deterministic advice, critical decisions, seven-step tour. No LLM. |
| Living HQ | Shipped | Three.js r160 world, 12 characters, 5 campus tiers, 10 districts, 20 workspaces, 2D fallback. |
| Saves on this device | Shipped (storage v2 in beta.4) | IndexedDB, revision-checked autosave, 8 manual saves, 6 rotating automatic backups, recovery screen. See §5. |
| Offline play | Candidate (beta.4) | Service worker caches the whole game; solo careers start and play without a connection. See §6. |
| Cloud saves | Public (beta.4) | Google sign-in open to everyone, one cloud career per account, up to 8 MB, automatic background sync after the player links a career. See §6. |
| War Room | Shipped | Repeatable scenarios and shocks. Never synced to the cloud. |
| Founder League (ranked) | Pilot, invite-only, not open | Server-authoritative 90-day season on Cloudflare Durable Objects. Registration is blocked until the organizer credential is provisioned (F04). See §7. |
| Superadmin and organizer consoles | Pilot | Operator-only; not cached offline. |
| Analytics | Shipped, opt-in | Aggregate, consent-gated events; Cloudflare Web Analytics. |
| IPO, public stock market, multiple companies, post-removal career | Not implemented | Outside current scope. |

## 3. Market league (local)

The Market overlay and League view use `rankings(state, by)` in `dist/engine.js`: the player's metrics plus active simulated rivals, sorted by the chosen key. It is a local AI league, not an online leaderboard.

## 4. Solo career rules that the UI and Mira must agree on

### 4.1 Time
- Continue advances 1 day, 1 week, 1 month, or up to 90 days with "Event". Autoplay, the Space key and Continue share one stopping policy.
- **A pending critical decision blocks player-driven time** until it is resolved or postponed ("Revisit in 7 days"). Continue opens the inbox at that decision. This matches the ranked rule (F05).
- Time also stops when a new critical message arrives, including on the last day of a step; the stop reason is reported.

### 4.2 Meetings
- While a negotiation is active, management actions are refused by the engine, not just discouraged: no spending, hiring, borrowing or decisions. Reading and archiving messages and asking Mira for advice stay available. This matches ranked play and Mira's guidance (F07).

### 4.3 Decisions about people
- A decision tied to an employee applies only to that employee. If they leave first (resignation, dismissal or a scenario shock), their pending decisions and promises close as "No longer relevant", and the effects never fall to anyone else.

### 4.4 End states
| State | `endKind` | Final? | What the player can do |
| --- | --- | --- | --- |
| Cash crisis | `liquidity` | No | Time is paused. Borrow within the credit limit, pitch an investor, take a **rescue round**, or **wind down**. Positive cash resumes play. |
| Board removal | `removed` | Yes | Review the company and career history; management actions are refused. A later cash change never reinstates the CEO. |
| Wound down | `bankrupt` | Yes | Review the record; start a new career. |

- **Rescue round:** always available during a cash crisis, so a career can never freeze. Emergency investors put in the shortfall plus the larger of $10,000 or three months of costs, at a pre-money valuation of 30% of the current valuation (minimum $25,000). Every holder is diluted; board confidence falls 15 and reputation 5. The confirmation shows the exact terms before the player accepts.
- Ranked play keeps its own rule: any ended state is elimination.

### 4.5 Confirmations
Dismissing an employee, discontinuing a product, taking a rescue round, winding down, deleting a save and making a cautioned equity offer (§4.6) each require confirmation that names the consequence, using the engine's own preview of the outcome.

### 4.6 Balance decisions (owner, 11 December 2026)
- **Equity is the founder's choice.** A hire can be offered 0 to 25% (`EQUITY_OFFER_LIMIT`), solo and ranked. Each extra point lowers the candidate's minimum salary by $90 a month and dilutes every holder. There is no cap on the total employee pool. The game only cautions (`equityCaution`):
  - a single grant above 4.26%, the 75th percentile first-hire grant in Carta's H1 2026 State of Startup Compensation (median 1.75%);
  - a single grant of 10% or more, which Carta treats as founder-level equity (stronger caution);
  - a team pool above 20% after the grant, the top of the 13 to 20% that startups usually reserve.
  The caution updates as the founder types and a cautioned offer needs confirmation.
- **Sales pipeline:** advancing a lead stays instant. This is a simulation; players are not asked to wait days between stages.
- **Promotions:** a founder can promote anyone at any time.

## 5. Saves on this device (storage v2, 2.2.0-beta.4)

**Where:** IndexedDB database `startup-manager-2027` (stores `active`, `slots`, `index`, `meta`). If IndexedDB is unavailable, the same rules run on localStorage. Small UI preferences stay in localStorage.

**Guarantees**
1. **No silent overwrite across tabs (F01).** The active career carries a revision. A write must name the revision it was based on; a tab holding an older revision is refused, told that the career continued in another tab, and offered "Load the latest progress" or "Keep this tab's copy as a backup". Tabs notify each other through a BroadcastChannel.
2. **Saves only when something changed.** Writes are debounced (250 ms) and flushed on `pagehide` and when the tab is hidden. There is no unconditional save on unload.
3. **Atomic replacement (F02).** Starting, loading, importing or restoring a career archives the stored career as an automatic backup in the same transaction as the switch. If the backup cannot be written, nothing changes and the player is told why.
4. **Manual saves are never deleted automatically.** Up to 8 manual saves; when full, saving is refused with a message. Automatic backups keep the newest 6.
5. **Validated before use (F03).** Every career is checked by `validate()` (accounts, ledger, ownership and the shape of every nested record that a screen reads) and then rendered against the main screens before it becomes active. A damaged or invalid autosave boots into a recovery screen built only from storage metadata: export the damaged save, start a new career (the damaged save is kept as a backup), import a file, load any other save, or try again.
6. **Honest feedback (F26).** Delete reports failure if the store did not change. A failed autosave shows a visible notice on every screen size, and Settings shows the last save result.
7. **Transactional actions.** Player actions and time steps run on a copy of the career and replace it only on success, so an unexpected error never leaves a half-applied day.

**Migration from storage v1:** on first load, v1 localStorage data (autosave and slots) is copied into IndexedDB, verified, then removed from localStorage. An existing IndexedDB career is never overwritten by legacy data. Save file format version stays 1; exports and imports are unchanged.

**Limits:** browsers may evict site data under storage pressure. The game requests persistent storage where supported. Safari can clear site data for sites not added to the Home Screen after about 7 days without a visit, so players should link a career to the cloud or export backups.

## 6. Offline play and cloud sync (2.2.0-beta.4)

### 6.1 Offline play
- `dist/sw.js` precaches every game file as one consistent version (operator consoles excluded) and serves them cache-first. Requests under `/api/` always go to the network and are never cached.
- `scripts/build-offline.mjs` writes the asset list and a content hash version. The release gate fails if `dist/sw.js` is stale (`npm run check:offline`).
- A new version installs in the background and activates the next time no game tab is open, so a session never mixes old and new modules. The player is told an update is ready.
- **Scope:** solo careers and War Room play fully offline. Founder League (ranked) needs a connection: it is read-only offline and resumes online, because the server is the authority.
- The game page has an independent boot guard: if a module fails to download or start, the player sees a retry screen instead of an endless loading screen (F12).

### 6.2 Cloud sync
- **Who:** any player with a Google account (`PLAYER_SIGNIN_AUDIENCE=public` from beta.4, owner decision of 10 December 2026). After deploy, remove the `PLAYER_PILOT_EMAIL` secret and set the Google consent screen to In production.
- **Opt-in:** a career syncs only after the player has saved it to the cloud or loaded it from the cloud on that device once (the "link"). From then on, sync is automatic whenever the device is online. It can be turned off on the Account page.
- **What:** one solo career per account. War Room practice and ranked runs are never synced.
- **When:** about 15 seconds after the last saved change, when the connection returns, and when the tab is hidden with unsynced changes. Requests time out (20 seconds for status, 60 seconds for uploads).
- **How:** every upload names the cloud revision it expects. The server refuses a mismatch (HTTP 409).

| This device changed since last sync | Cloud changed since last sync | Result |
| --- | --- | --- |
| No | No | Nothing to do |
| Yes | No | Upload |
| No | Yes | Notice: "A newer cloud copy is available" with Load or Keep playing |
| Yes | Yes | **Ask.** Both careers are shown (company, day, cash, time). The one not chosen is kept as an automatic backup on this device. Nothing is overwritten silently. |

- **Status shown to the player** (only when it needs attention): offline with progress saved locally, conflict, newer cloud copy, signed out, too large, refused.
- **Server limits:** saves up to 8,000,000 bytes, stored in chunks of at most 600,000 UTF-16 units so each SQLite value stays under the 2 MB Durable Object limit, without splitting surrogate pairs. Existing single-row saves remain readable. The status summary now includes `careerId` (additive field).
- **Cost:** storage for pilot-sized usage is negligible. On the Workers Free plan Durable Object storage is not billed; on Workers Paid it is billed only beyond included storage. Raising the cap does not add a paid service.

## 7. Founders League (ranked)

Open to everyone for the December 2026 season. The original requirements are kept in Appendix B for traceability; the table records current status.

**Since 13 December 2026 a ranked run plays in the full game.** `league.html` is the lobby (landing, sign-up, recovery code, Google resume, public standings). An open run plays in `league-play.html`, which boots the same `app.js` with `data-mode="ranked"`:

- The league server stays the authority. Every move is turned into one canonical payload by `dist/ranked-actions.js`, checked instantly on a copy with the same engine (a refusal there is exactly what the server would say), then sent with the entry's revision and a fresh idempotency key. The server validates the same schema and runs the same engine.
- Every solo management action is a ranked move, including scouting, assignments, promises, renewals, retiring products, campaigns of up to 180 days, department budgets, compliance, research, dividends, expansion, press, partnerships, acquisitions, rescue rounds and wind-down. Time steps are 1 day, 1 week, 1 month and next event (up to 90 days), all paused by decisions; postponing a decision releases the clock.
- Solo-only features are off in ranked: saves, import and export, War Room, new careers and cloud sync.
- Reading messages, sound, motion and graphics are presentation only. They stay in a per-run device overlay (`sm27:ranked-overlay-v1:<entry>`) and never spend a move.
- A dropped response keeps the exact move. Further moves are blocked until the player retries (same key, so it can never apply twice) or reloads the confirmed run. A stale tab gets 409, reloads and can then move.
- A cash crisis pauses the company as in solo play and no longer eliminates a run before day 90. Runs that were frozen this way are restored to active when the league worker starts, unless the season is finalized.
- `league-play.html` clears a stale offline copy once if an older cached game boots there.

| Item | Status |
| --- | --- |
| Server-authoritative state, revisions, idempotency, 90-day horizon, standings | Implemented, tested (`tests/league-test.mjs`, `tests/league-http-test.mjs`) |
| Full-game ranked play | Implemented, tested (`tests/league-play-browser.mjs`, `tests/league-entry-browser.mjs`) |
| Action budget | 3,000 accepted moves per run, 1 MB state |
| Invite issuance retry safety and seat reclaim | Open (F15) |
| Request deadlines in ranked and organizer clients | Open (F16) |
| Season seed secrecy | Open: the December seed is public in this repository, so the ranked world can be replayed offline. Use a secret per-season seed for the next season. |
| Offline | Needs a connection; solo play stays offline |

## 8. Quality register

Status of every finding from the two December 10 audits: Claude's (C) and the ChatGPT PDF (F01 to F26). "Fixed" means a regression test failed before the fix and passes after.

| ID | Finding | Status in 2.2.0-beta.4 | Evidence |
| --- | --- | --- | --- |
| T01 | Title screen at 761 px and wider: footer links broke into single-word columns and ran into the scene, headline spilled onto the office, bright strip at the scene's left edge (owner report, 11 December 2026; missed by both audits) | Fixed | `tests/title-layout-browser.mjs` (9 sizes) |
| F01 | Stale tab writes over newer career | Fixed | `tests/save-safety-test.mjs`, `tests/offline-sync-browser.mjs` |
| F02, C-P0-1 | Replacement ignores failed archive; slots silently evicted; quota loss | Fixed | `tests/save-safety-test.mjs` |
| F03, C-P0-2 | Damaged save breaks Continue and recovery | Fixed | `tests/engine-safety-test.mjs`, `tests/save-safety-test.mjs`, recovery screen |
| F04 | League cannot open registration | Open, owner action | §7 |
| F05 | Pending decision expires while time advances | Fixed | `tests/engine-safety-test.mjs` |
| F06, C board/liquidity | Cash crisis called "concluded"; removal undone by cash | Fixed | `tests/engine-safety-test.mjs` |
| C-P1-1 | Cash crisis could freeze a career forever | Fixed (rescue round, wind-down) | `tests/engine-safety-test.mjs` |
| C-P1-2 | Decision effects hit the wrong employee | Fixed | `tests/engine-safety-test.mjs` |
| F07 | Spending allowed during a meeting | Fixed | `tests/engine-safety-test.mjs` |
| C-P1-3 | Irreversible actions without confirmation | Fixed | §4.5 |
| C-P1-4 | Live negotiation mode played the weakest move | Fixed (Autopilot) | §2 |
| F08 | Toasts intercept controls | Fixed (pointer-transparent, repositioned) | Needs physical-device check |
| F09 | 2D fallback animates under OS reduced motion | Fixed | |
| F10 | Contrast, names, focus | Partly fixed (focus restored to the new screen's heading; 7 and 8 px text raised to 9 px). Contrast and accessible names open. | |
| F11 | Gate can ship a failing browser suite | Fixed: suite repaired and run in browser-enabled gates and CI | `tests/browser-3d.mjs` |
| F12 | Boot failure looks permanent | Fixed | `dist/index.html` boot guard |
| F13 | Audio rejection unhandled | Fixed | `dist/audio.js` |
| F14, F15, F16 | Ranked budgets, invite retries, client deadlines | Open | §7 |
| F17, F18 | Telemetry health and coverage | Open | |
| F19 | Mature careers exceed 750 KB cloud cap | Fixed (8 MB, chunked) | `tests/player-cloud-http.mjs` |
| F20 | 2D zoom controls do nothing | Fixed (hidden in 2D) | |
| F21 | Long names truncate | Open | |
| F22 | Sound and scene clarity | Partly (master gain and compressor) | |
| F23, F24 | Email capability, organizer lock | Open | |
| F25 | Docs point to multiple editions | Fixed (§0, README) | |
| F26 | Delete claims success after failure | Fixed | `tests/save-safety-test.mjs` |
| C | Home fundraising card named the wrong investor | Fixed | |
| C | Sales table listed lost customers as active | Fixed | |
| C | Acquisition result linked to Partnerships | Fixed | |
| C | Calendar showed blank event rows | Fixed (shows decision deadlines) | |
| C | Space advanced time when the 3D view had focus | Fixed | |
| C | Unbounded ledger growth, per-frame pin layout reads, permanent 2D after WebGL context loss, no security headers, missing sound toggle at 360 px, small touch targets, contrast | Open | |
| C | Free lead acceleration, promotion morale lever, uncapped equity grants | Decided 11 December 2026: leads and promotions unchanged by design; equity is the founder's choice with cautions | §4.6 |

## 9. Open decisions (owner)

1. Provision the organizer credential and open the first season (F04).
2. Decided 10 December 2026: cloud sign-in opens to everyone with beta.4.
3. Decided 11 December 2026: see §4.6.
4. Ranked fairness: valuation includes cash, so raising money lifts the proposed founder-equity score; decide before the first scored season.
5. Decided 11 December 2026: `main` becomes the production branch. Steps: merge the sync pull request into `main`, set Cloudflare's production branch to `main`, turn on branch protection, then retire `feature/founder-league`. Disconnect or redirect the old Vercel and GitHub Pages hosts first (see §12).
6. Decided 11 December 2026: the project is open source under AGPL-3.0-only, with a contributor licence agreement (CLA.md, signed in the pull request by CLA Assistant Lite), a trademark notice for the name and logo, and owner review on every change (CODEOWNERS). Owner-decision areas are listed in CONTRIBUTING.md.

## 10. Verification and release gates

`npm run verify:release` runs every Node suite (engine, integration, 3D geometry, scene status, advisor, league, Mira, tutorial, UI, analytics, superadmin, player auth, engine safety, save safety, offline cache freshness) and the local Worker and SQLite HTTP suites, then a Wrangler dry run. With `PLAYER_BROWSER=1` (set in CI) it also runs the 3D browser acceptance suite, the cross-device cloud save journey and the offline and sync journey. Physical iOS Safari and Android, real Google sign-in, assistive technology and GPU performance remain manual checks before wider release.

## 11. Documentation discipline

- `SPEC.md` (this file): shipped vs planned, rules, guarantees, quality register, open decisions.
- `CHANGELOG.md`: what changed in each release, newest first.
- Every PR updates both, includes tests, and keeps save compatibility or documents a tested migration.
- Do not mark Planned as Shipped until code, tests and deployment exist.

---

## 12. Open source and contributions (decided 11 December 2026)

| Item | Decision |
| --- | --- |
| Licence | GNU AGPL v3.0 only (`LICENSE`, `package.json`). Chosen so anyone can learn from, fork and improve the game, while anyone who runs a modified copy as a public service must share their changes. Bundled Three.js stays MIT. |
| Contributor agreement | `CLA.md`, version 1.0. Contributors keep their copyright and grant the maintainer a broad licence, so the project can offer other licences later (for example to sponsors or partners). Signed by comment, recorded on the `cla-signatures` branch by `.github/workflows/cla.yml`. Have a lawyer review before the first paid licensing deal. |
| Name and logo | Not licensed with the code (`TRADEMARKS.md`). Forks must rebrand. |
| Review | `.github/CODEOWNERS` requests the owner on every pull request. Owner-decision areas: league scoring and server, accounts and personal data, economics and balance, prizes and privacy. |
| CI | `Release gate` workflow runs `npm run verify:release` with no secrets on pull requests to `main` and `feature/founder-league`, so forked pull requests are tested safely. |
| Security | `SECURITY.md`: GitHub private vulnerability reporting. |
| Branch protection (owner, in GitHub settings) | On `main`: require a pull request, one approving review, code owner review, the `verify` and `cla` checks, and block force pushes and deletion. |
| Old hosts | `startupmanager-one.vercel.app` and GitHub Pages build from `main`. Before `main` moves to 2.2, disconnect them or turn them into a notice that links to startupmanager.app, because they cannot run the `/api` services. |

## Appendix A. Development notes, 2.2.0-beta.1 to beta.3 (historical, unchanged)

2. Select transactional database/auth, hosting cost ceiling and regional/privacy requirements.
3. Decide invitation flow, public alias and season visibility.
4. Specify organizer permissions, disqualification/dispute process, and whether any prize will exist.
5. Set measurable latency/load/performance targets and physical-device test matrix.

### 9. v2.2 implementation decision — development branch

Selected Cloudflare Workers static assets + SQLite Durable Objects for free-tier pilot. Individual random 256-bit invitation credentials (digest at rest, HttpOnly SameSite cookie) serve as pilot identity and recovery. One official run per invite, not verified person-level identity. Dedicated cockpit exposes curated engine operations and reuses procedural 3D. Fixed seed/economics, strict command schemas, transactional revision/idempotency checks, public-only standings, organizer deadline/finalization/disqualification and 90-day horizon. Pilot limits: 50 invites, 500 accepted actions per entry, 1 MB state. Score: founder equity value in cents, net cash tie-break then equal rank (cumulative-profit tie-break deferred). Offline Career stays independent. See [DEPLOY-LEAGUE.md](DEPLOY-LEAGUE.md). Development candidate, not deployed or approved for public competition. CPU/load, abuse/recovery, fairness, physical-device and operational checks remain open. Full offline feature parity is not assumed.


### Preview verification — 2026-12-10 WAT

Cloudflare Wrangler dry-run passed. Temporary Workers deployment was created and returned HTTP 200 for `/league.html` and `/api/league/leaderboard`, with no configured season or player records. It requires the owner's Cloudflare claim to persist; do not rely on the temporary hostname as the permanent production URL. The two-invite HTTP test passed against actual local Wrangler/SQLite Durable Objects, including duplicate requests, concurrent revision conflicts, private state and public standings. All 12 engine and 12 integration groups and ten scene cases passed; league unit tests passed. The Chromium browser run reached negotiation after independent desktop/mobile joins, a confirmed infrastructure action, public standings/profile and hiring, but its sandbox stopped before the final test assertion. Full browser acceptance, live Cloudflare mutation/load tests, permanent auth/recovery, privacy/retention, scoring fairness and a completed official pilot remain gates. No paid plan or domain purchase was made.

### 10. Mira chief-of-staff onboarding and operations (development)

Mira is a deterministic game advisor (no Think, Flue, AI SDK or LLM calls). Shared read-only brief derives the first-day checklist and prioritized suggestions from actual state. Ranked briefing is authenticated and revision-bound; approved actions reuse server-validated engine commands. No tutorial bonuses, automatic spending or time advancement. Cloudflare custom harness metadata instrumentation is prepared; enabling traces/sampling requires explicit user choice per Cloudflare's agent setup guide. No message/tool payload attributes are stored. Email is organizer-only to a configured verified address, with a rate cap and no recovery credentials or arbitrary recipients. Domain onboarding, verified recipient, binding and runtime secrets must be configured in the real Cloudflare account. See OPERATIONS.md. Not yet deployed.

Mira opens on first offline career creation and on first ranked sign-in. A dedicated responsive field guide, state-driven next action, direct workspace shortcuts and explicit confirmation for costed recommendations are available. The organizer console supports season configuration, private invitations, optional email notifications, test email and finalization. Runtime account-specific email/tracing configuration remains disabled or absent until authorization and consent. [OPERATIONS.md](OPERATIONS.md) records exact activation and verification steps.

### Verification — 2026-12-10

Mira unit tests, league unit tests, existing engine (12 groups), integration audit, 10 scene cases, 6 loading cases, advisor tests, and Wrangler dry run passed. The local two-player HTTP suite passed repeatedly; the additional advisor endpoint assertions are committed for regression testing. Browser QA reached ranked onboarding and the approval dialog at a 390px viewport, but the browser runner timed out before full interaction and offline-onboarding acceptance. Do not treat that as a completed browser pass. No actual email was sent; mocked provider contract and missing-binding behavior were checked. Tracing remains pending consent and live verification. No production deployment was made.

### 11. Getting started: Mira quick tour (development)

Signup and offline career creation show inline, accessible field explanations; ranked joining remains invitation-based, not public email registration. New offline careers open a brief welcome with Start quick tour or Explore myself. Ranked Mira offers the same optional seven-stop tour: HQ, talent, product, sales, inbox, league, and time. It opens real workspaces, highlights controls, offers Back/Show me/Next/Skip, and resumes or replays from Mira. The tour uses local-only presentation preferences scoped to each career/entry, never changes official state, never hires/spends/advances, and pauses navigation during an active negotiation. Mobile guide sits in its own layout region rather than an overlapping modal. Explicit 5% metadata-only tracing consent recorded; source configuration updated, live Worker tracing settings confirmed but instrumented code and Agents-tab verification pending deployment. No new paid service.

### 12. Friends-and-family beta release candidate — 2.2.0-beta.1

The public homepage is intended for friends to play local careers free, with optional Mira onboarding; competition remains private and invite-only. No promise of production-scale multiplayer, email signup, real-world company financial data or cash prizes. No upgrade to a paid hosting plan. The first public feedback round focuses on onboarding, mobile controls, 3D performance, clarity of business decisions, crashes and save/resume. Record the permanent deployment and live checks in release notes after verification. Do not open a formal ranked event before the approved scoring and security gates.

### 13. Friends beta UI hotfix — 2.2.0-beta.2

Tutorial target emphasis uses a slow non-layout-shifting lime pulse with static reduced-motion fallback. Compact time labels use wk and mo, preserve existing time-step values, and remain readable in the mobile select. UI-only update: no game rules, persistence format, tutorial storage keys, ranked state or server module changes. Cache-bust updated static assets; preserve the live Worker, bindings, namespace and rollback version.

### 14. Release automation and analytics — beta.3 candidate

Native Cloudflare Builds must use the existing startup-manager-league Worker and current release branch feature/founder-league until parity merge to main. Tests and local Worker integration gate publication. GitHub app installation/authorization is an owner-only prerequisite; not configured yet. Cloudflare Web Analytics is enabled on the production zone. Optional gameplay analytics is off by default, accepts only bounded enumerations, no person IDs or saves, honors privacy signals, rate limits transient IP, and fails without affecting gameplay. Server-authenticated organizer counts use existing ranked database rows. No migration or engine rule change. [DEPLOY-CI.md](DEPLOY-CI.md) and [ANALYTICS.md](ANALYTICS.md) specify settings, metrics, privacy and verification gates.

Release evidence: the beta.3 gate passed in a disposable Wrangler/SQLite environment; see DEPLOY-CI.md for details, including the outstanding GitHub authorization, live verification and tracing warning. Pinned Wrangler 4.173.0 for CI/CD. No production rollout.

### 15. Analytics deployment recovery

First native build passed tests but failed on unactivated Analytics Engine (10089). Replace that dependency with daily aggregate SQLite counters in a separate named instance of the already provisioned LEAGUE namespace, not season-01. No new migrations or paid services. 5,000 events/day cap, 30-day rolling retention, seven-day authenticated organizer report. Opt-in, strict schema and rate limit unchanged. No user identities or raw event payloads stored. Keep website RUM independent. Verify native build and live version before declaring published.

## Appendix B. Original Founder League requirements (v2.2 proposal, kept for traceability)

### 3. Next milestone — Founder League (proposed v2.2)

**Goal:** Let real people independently run their own fictional startups and see verified results on a shared leaderboard. This is asynchronous competition, not a real-time shared economy. AI rivals remain part of each player's simulation and must be clearly distinguished from human-managed entries.

### 3.1 Player journey

1. At the title screen or Market area, choose **Founder League** (separate from Career / AI Market).
2. Sign in or accept a competition invitation. Choose a public founder alias and company display name, with explicit notice that both and limited game metrics will be visible. No real name is required.
3. View published rules, scoring, dates, starting scenario and eligibility. Join one official run; practice remains separate and unlimited.
4. Manage the company through the existing 3D interface. Show competition day, remaining simulated days and deadline, current provisional metrics, and last synchronization. On network failure, preserve the last confirmed state and retry safely; do not invent results.
5. Browse a shared standings screen and open a compact public company card: founder alias, company, industry/location, day, score, key approved metrics and status. No private inbox, deal transcript, save or financial journal is exposed.
6. At the final day or deadline, finalize the official run. Show verified final standings, participant result and a shareable public result link. Clearly distinguish incomplete, eliminated and completed entries.

### 3.2 Proposed pilot rules (requires approval before first ranked season)

| Rule | Proposal |
| --- | --- |
| Event | Founder League — Season 01 |
| Structure | Asynchronous, invite-only pilot; one official company per participant per season, no restarts. Practice not ranked. |
| Starting scenario | Same fixed seed and engine version, SaaS in Lagos, Experienced Entrepreneur, $180,000 initial game capital, identical founder attributes, no cofounders, standard starting roster/products/rivals. Only display name and avatar cosmetic choices vary. Server creates state; confirm identical initial economic state with tests. |
| Horizon | 90 simulated days, ending at a single immutable checkpoint. Event organizer publishes a real-world UTC opening/closing deadline and local time display. |
| Primary score | Proposed: founder equity value at day 90 = server-calculated company valuation × founder ownership fraction, using the pinned engine's valuation model. This is simulated value, not real valuation. |
| Eligibility | Valid, solvent career at finish (cash >= 0 and not ended); otherwise mark eliminated/incomplete, not a ranked finisher. No import, save editing, War Room overrides, arbitrary time skips or repeat official runs. |
| Tie-break | Higher cumulative operating net profit at the checkpoint (define and test ledger calculation excluding financing flows); then higher cash net of debt; then equal rank for an exact tie. No speed advantage for high-end devices. |
| Other metrics | Display monthly revenue, monthly profit, valuation, cash, debt, founder ownership, team size, and simulated day. Label monthly metrics as run-rate where appropriate. Provisional leaderboard entries are visibly provisional and not mixed into final ranks. |
| Settlement | At day 90 freeze simulation; do not allow a new deal/advance or post-finish state mutation. Incomplete or eliminated runs retain a clearly marked result. |
| Prize | None specified. Prize-bearing or public events require separately approved rules, eligibility, moderation, disputes and operational readiness. |

Rationale: valuation alone can reward financing without regard for founder dilution. Founder equity value is a useful, understandable first hypothesis; it can still be gamed through financing or engine valuation behavior. Before publishing rules, run adversarial strategies (excessive borrowing/raising, extreme pricing, hiring/firing, acquisition, dividend timing, zero-risk tactics), assess fairness against alternatives and lock the selected scoring formula. Do not silently change scoring within a season.

### 3.3 Screen and interaction requirements

- Market nav: clearly separate **AI Market** and **Founder League**; show an empty state instead of fabricated real-player rows.
- League: season name, rules, verified/provisional status, last refresh, current player's rank/entry, pagination, sort for informational metrics and accessible mobile cards. Default official ordering uses the season's fixed score.
- Join: authenticate, review public visibility, accept published rules, handle already-joined/closed/unauthorized cases, then launch or resume the official run.
- Competition HUD: mode badge, day/horizon, UTC deadline in local time, connection/sync status, last confirmed metrics; disallow offline speculative advancement.
- Company profile: public metrics only. Clicking a row must open a profile without losing current navigation or active deal state.
- Event organizer: create/lock/open/close/finalize seasons; inspect flagged runs, reasoned disqualification with audit trail; export final standings. No player-facing administrative privileges.
- Keep usable with WebGL unavailable, reduced motion, touch, portrait, landscape and desktop; no mandatory full 3D canvas on leaderboard.

### 4. Competition architecture (proposed, not shipped)

Keep the current static career app on Vercel and its local storage saves. Add a separate authenticated server API and persistent transactional database (e.g., managed PostgreSQL; provider and auth choice pending). Use the pinned JS simulation module on the server for ranked state; the browser may render confirmed state and request allowed actions but must not be authoritative. Reuse engine interfaces, rather than duplicating finance math. Refactor any nondeterministic inputs (e.g., default time-based seed or timestamps) to explicit server-controlled dependencies for competitive execution.

### 4.1 Data model

| Record | Required fields / constraints |
| --- | --- |
| users | Opaque account ID, authenticated identity reference, public alias, created timestamp. Private identity kept separate from public profiles. |
| seasons | ID, slug/title, rules version, engine commit/hash, fixed scenario/seed, starts_at/ends_at UTC, horizon, scoring definition, status. Immutable rules after opening. |
| entries | Season + user unique, server-created company ID, display name, official state revision, status, public profile consent, join time. |
| run_states | Entry ID unique, schema version, engine version, validated authoritative state, revision, last accepted sequence. |
| action_log | Entry ID + sequence unique, action idempotency key unique within entry, allowlisted type/payload, pre/post revision, server timestamp, outcome, optional state digest; sufficient for audit/replay. |
| score_snapshots | Entry ID, season ID, revision, checkpoint day, score + approved metrics, provisional/final flag, computed server timestamp. |
| moderation_audit | Organizer ID, entry/season, decision, reason, previous/new state, timestamp. Restrict access. |

Use database transactions and unique constraints, not frontend checks alone. Concurrent requests with the same expected revision must not both commit. Store only necessary private data; limit access by account/season role and define retention/deletion. Public read models must not contain tokens, emails or raw game state.

### 4.2 API contract (initial shape)

| Method/path | Purpose |
| --- | --- |
| GET /api/seasons | Public active/upcoming/completed season metadata and rules |
| GET /api/seasons/:id/leaderboard?cursor=... | Paginated verified/provisional standings; return as-of time |
| POST /api/seasons/:id/join | Authenticated idempotent entry creation from fixed server scenario |
| GET /api/entries/:id/state | Owner-only confirmed career state and revision |
| POST /api/entries/:id/actions | Authenticated owner-only allowlisted action: type, validated payload, expectedRevision, idempotencyKey |
| GET /api/seasons/:id/companies/:entryId | Limited public company profile |
| POST /api/admin/seasons/:id/finalize | Organizer-only, idempotent season finalization under locked rules |

The action endpoint must dispatch server-owned `act`, `advance`, `beginDeal` and `dealTurn` operations; cap advance to horizon/deadline, enforce eligibility and allowed payload fields, protect against stale revision and duplicate/replayed requests, validate state, calculate metrics and save log/snapshot atomically. Never accept client-provided cash, score, seed, RNG, state or ranking as authoritative. Reject arbitrary save imports in ranked mode. Public and private routes use appropriate cache/security headers. Add input length/range controls, CSRF/session protections where applicable, rate limits, authorization and abuse moderation. No secrets in browser bundles.

### 4.3 Reliability and observability

- Safe retry after timeouts; return the existing outcome for a duplicate action, including deal awards; handle revision conflicts by reloading confirmed state.
- Server timestamps and a pinned engine/season rules version; determinism tests and audit replay from official initial state.
- Backups, restoration drill, privacy notice, name reporting, account support, organizer audit and incident/rollback playbook.
- Monitor client crashes, API latency/error rates, database availability and suspicious action frequency. Do not claim the static-host server log can detect browser rendering errors.
- Do not represent a missing leaderboard service as a valid empty competition or publish unofficial local results as verified.

### 5. Release criteria

### v2.2 invite-only pilot (all required)

- [ ] Two independent real user accounts join the same season; both see the other human-managed company and the same verified standings.
- [ ] Identical official start economics, pinned simulation version/seed, explicit rules and horizon; no duplicate official entries.
- [ ] Server persists validated state and computes the score; modified browser state, forged scores, imported careers and unauthorized cross-account writes are rejected.
- [ ] Simultaneous/duplicate submissions, repeated award attempts, stale revisions and network interruptions do not duplicate or lose accepted actions.
- [ ] Day limit and real deadline enforced server-side; finalization is repeatable without mutation; ties, elimination and incomplete entries handled.
- [ ] Scoring fairness reviewed against adversarial strategies; organizer approves rules before enrollment.
- [ ] Public company profiles expose only approved fields; moderation and organizer authorization tested.
- [ ] Desktop/mobile layout and interaction tests pass; physical Safari/Android smoke test, representative GPU performance, and reduced-motion/2D play verified.
- [ ] Original engine/integration/advisor/scene/loading regressions pass. Test database migration, rollback, backup restore and pilot load at agreed participant count.
- [ ] Changelog, spec, deployment notes and competition rules updated; controlled first online pilot completed with feedback.

### Future, out of MVP

Live shared economy between real companies, human-to-human sales and M&A, market supply/demand coupling, spectators, team competitions, multiple official cohorts, advanced scoring and matchmaking. Each requires a separate design review; no promise of synchronous multiplayer in v2.2.

### 6. Roadmap and status

| Phase | Deliverable | State |
| --- | --- | --- |
| v1.x | Original career and vector 2D game | Shipped |
| v2.1.3 | Living Enterprise 3D, stability/mobile polish | Shipped on main and production |
| v2.2 discovery | Competition requirements, threat model, rules/scoring, infrastructure choice | Proposed / specification baseline |
| v2.2 foundation | Account identity, database, server-authoritative action gateway, public standings | Planned |
| v2.2 pilot | Invite flow, fair fixed scenario, moderation, finalization, operational acceptance | Planned |
| v2.3+ | Iteration from real-user pilot; optional shared economy | Uncommitted |

A supervised first demo of v2.1.3 is suitable now; a scored multi-user event is not ready until the v2.2 criteria are met. For an immediate classroom/event exercise, use identical supervised starting conditions and collect results manually, clearly marked unofficial; local exported saves are not proof of integrity.

### 7. Engineering and documentation discipline

- `SPEC.md`: living product scope, shipped vs planned status, requirements, acceptance criteria, decisions and open questions.
- `CHANGELOG.md`: chronological user-visible release changes, fixes, limitations and Unreleased items.
- `CONTRACT.md`: technical state/action contract; update it alongside API/engine changes. It describes legacy local architecture at this baseline.
- `ASSET-DIRECTION.md`: procedural visual rules and character continuity.
- `QA.md` and `QA-3D.md`: test evidence and pending checks; distinguish CPU geometry mocks, real browser WebGL and physical-device verification.
- Every feature/fix PR updates the relevant spec and Unreleased changelog (or explicitly states no user-visible/spec change), includes tests, and preserves save compatibility or documents a tested migration. For release, version package and assets, record date/commit and promote the tested main revision.
- Do not mark Planned as Shipped until code, migration, tests and deployment exist. Maintain a decision log for scoring, backend, authentication, data retention and future multiplayer trade-offs.

### 8. Open decisions before implementation

1. Approve scoring formula, pilot horizon, starting scenario and participant cap.
