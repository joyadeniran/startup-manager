# Startup Manager 2027 — Product specification

**Status:** Living document · baseline v2.1.3, December 10, 2026 (WAT)  
**Production:** https://startupmanager-one.vercel.app/  
**Source of truth for shipped behavior:** `main` at `1286027` (the v2.1.3 merge), plus subsequent documented changes.  
**Next proposed milestone:** v2.2 Competition MVP. Requirements below marked Planned are not implemented or approved as final competition rules.

## 1. Product vision

An immersive founder simulation in which business decisions change a functioning company. Players recruit and manage people, develop products, sell to customers, raise capital, negotiate, allocate resources and see consequences in their financial statements and evolving headquarters. The 3D world must reflect simulation state; it must not be a separate game or a static backdrop.

**Target experiences:** aspiring founders, business students, entrepreneurship communities, startup events and competitive strategy players. The simulation uses fictional operating companies and game USD; it is not a financial forecast or a representation of real-world company accounts.

**Design pillars**
- Decisions have meaningful, explainable consequences; the ledger and simulation are authoritative.
- Playable on desktop and mobile, with procedural 3D characters and environments, readable controls and a functional 2D compatibility mode.
- Competitive results must reward strategy rather than manipulated client state, device speed, extra attempts or a more generous starting scenario.
- Keep the existing offline career independent of online availability.

## 2. Current release inventory (v2.1.3)

| Area | Status | Scope |
| --- | --- | --- |
| Career setup | Shipped | Founder and company configuration, difficulty, seed, quick start, industry/location choices; different initial conditions are permitted in career mode. |
| Business simulation | Shipped | Seeded economy and rivals, cash/receivables/debt/equity ledger, financial statements, customers, product lifecycle, team, marketing, research, facilities and geographic expansion. |
| Negotiations | Shipped | Enterprise, investment, partnership, acquisition; dialogue, tactics, concessions, settlement; inspection cards and meeting roster. |
| Advisor/inbox | Shipped | Immediate eligible actions, decision outcomes, cost and eligibility checks, stale/repeated recommendation rejection; some effects occur on later simulated dates. |
| Living HQ | Shipped | Procedural Three.js r160 world, 12 character identities, five campus tiers, ten location-inspired districts, 20 contextual workspaces; limited visible crew slots. |
| Accessibility and mobile | Shipped, device validation pending | Portrait region layout, scrollable sheets, landscape panel layout, safe areas, camera reset, touch, reduced motion, Auto/High/Medium/Low/2D graphics. |
| Market league | Shipped, local only | One player and eight initial simulated rivals; current active rivals and local metrics sorted by chosen ranking key. |
| Persistence | Shipped, local only | Origin-scoped browser autosave, up to eight manual slots, JSON import/export, save schema v1. |
| War Room | Shipped | Repeatable hypothetical scenarios, shocks and strategy comparisons; not predictions. |
| Online identity, cloud state, shared ranks, competition seasons | Planned | No backend or cross-player synchronization exists at this baseline. |
| IPO execution, public stock market, multi-company portfolio, post-removal career | Not implemented | Outside competition MVP. |

### 2.1 Existing leaderboard

The Market overlay and detailed Competitors/Market League view use `rankings(state, by)` in `dist/engine.js`. The function combines the current company's metrics with active simulated rivals from `state.competitors`, then sorts the resulting array. Revenue is the default. The detailed league allows revenue, profit, valuation, market share, quality, innovation, growth, morale and reputation rankings. Rival bankruptcies/acquisitions can reduce the field. The existing calendar-year season label is not an online tournament. No other user's records are queried, and no real-world startup financial data is collected.

## 3. Next milestone — Founder League (proposed v2.2)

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

## 4. Competition architecture (proposed, not shipped)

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

## 5. Release criteria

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

## 6. Roadmap and status

| Phase | Deliverable | State |
| --- | --- | --- |
| v1.x | Original career and vector 2D game | Shipped |
| v2.1.3 | Living Enterprise 3D, stability/mobile polish | Shipped on main and production |
| v2.2 discovery | Competition requirements, threat model, rules/scoring, infrastructure choice | Proposed / specification baseline |
| v2.2 foundation | Account identity, database, server-authoritative action gateway, public standings | Planned |
| v2.2 pilot | Invite flow, fair fixed scenario, moderation, finalization, operational acceptance | Planned |
| v2.3+ | Iteration from real-user pilot; optional shared economy | Uncommitted |

A supervised first demo of v2.1.3 is suitable now; a scored multi-user event is not ready until the v2.2 criteria are met. For an immediate classroom/event exercise, use identical supervised starting conditions and collect results manually, clearly marked unofficial; local exported saves are not proof of integrity.

## 7. Engineering and documentation discipline

- `SPEC.md`: living product scope, shipped vs planned status, requirements, acceptance criteria, decisions and open questions.
- `CHANGELOG.md`: chronological user-visible release changes, fixes, limitations and Unreleased items.
- `CONTRACT.md`: technical state/action contract; update it alongside API/engine changes. It describes legacy local architecture at this baseline.
- `ASSET-DIRECTION.md`: procedural visual rules and character continuity.
- `QA.md` and `QA-3D.md`: test evidence and pending checks; distinguish CPU geometry mocks, real browser WebGL and physical-device verification.
- Every feature/fix PR updates the relevant spec and Unreleased changelog (or explicitly states no user-visible/spec change), includes tests, and preserves save compatibility or documents a tested migration. For release, version package and assets, record date/commit and promote the tested main revision.
- Do not mark Planned as Shipped until code, migration, tests and deployment exist. Maintain a decision log for scoring, backend, authentication, data retention and future multiplayer trade-offs.

## 8. Open decisions before implementation

1. Approve scoring formula, pilot horizon, starting scenario and participant cap.
2. Select transactional database/auth, hosting cost ceiling and regional/privacy requirements.
3. Decide invitation flow, public alias and season visibility.
4. Specify organizer permissions, disqualification/dispute process, and whether any prize will exist.
5. Set measurable latency/load/performance targets and physical-device test matrix.

## 9. v2.2 implementation decision — development branch

Selected Cloudflare Workers static assets + SQLite Durable Objects for free-tier pilot. Individual random 256-bit invitation credentials (digest at rest, HttpOnly SameSite cookie) serve as pilot identity and recovery. One official run per invite, not verified person-level identity. Dedicated cockpit exposes curated engine operations and reuses procedural 3D. Fixed seed/economics, strict command schemas, transactional revision/idempotency checks, public-only standings, organizer deadline/finalization/disqualification and 90-day horizon. Pilot limits: 50 invites, 500 accepted actions per entry, 1 MB state. Score: founder equity value in cents, net cash tie-break then equal rank (cumulative-profit tie-break deferred). Offline Career stays independent. See [DEPLOY-LEAGUE.md](DEPLOY-LEAGUE.md). Development candidate, not deployed or approved for public competition. CPU/load, abuse/recovery, fairness, physical-device and operational checks remain open. Full offline feature parity is not assumed.


### Preview verification — 2026-12-10 WAT

Cloudflare Wrangler dry-run passed. Temporary Workers deployment was created and returned HTTP 200 for `/league.html` and `/api/league/leaderboard`, with no configured season or player records. It requires the owner's Cloudflare claim to persist; do not rely on the temporary hostname as the permanent production URL. The two-invite HTTP test passed against actual local Wrangler/SQLite Durable Objects, including duplicate requests, concurrent revision conflicts, private state and public standings. All 12 engine and 12 integration groups and ten scene cases passed; league unit tests passed. The Chromium browser run reached negotiation after independent desktop/mobile joins, a confirmed infrastructure action, public standings/profile and hiring, but its sandbox stopped before the final test assertion. Full browser acceptance, live Cloudflare mutation/load tests, permanent auth/recovery, privacy/retention, scoring fairness and a completed official pilot remain gates. No paid plan or domain purchase was made.

## 10. Mira chief-of-staff onboarding and operations (development)

Mira is a deterministic game advisor (no Think, Flue, AI SDK or LLM calls). Shared read-only brief derives the first-day checklist and prioritized suggestions from actual state. Ranked briefing is authenticated and revision-bound; approved actions reuse server-validated engine commands. No tutorial bonuses, automatic spending or time advancement. Cloudflare custom harness metadata instrumentation is prepared; enabling traces/sampling requires explicit user choice per Cloudflare's agent setup guide. No message/tool payload attributes are stored. Email is organizer-only to a configured verified address, with a rate cap and no recovery credentials or arbitrary recipients. Domain onboarding, verified recipient, binding and runtime secrets must be configured in the real Cloudflare account. See OPERATIONS.md. Not yet deployed.

Mira opens on first offline career creation and on first ranked sign-in. A dedicated responsive field guide, state-driven next action, direct workspace shortcuts and explicit confirmation for costed recommendations are available. The organizer console supports season configuration, private invitations, optional email notifications, test email and finalization. Runtime account-specific email/tracing configuration remains disabled or absent until authorization and consent. [OPERATIONS.md](OPERATIONS.md) records exact activation and verification steps.

### Verification — 2026-12-10

Mira unit tests, league unit tests, existing engine (12 groups), integration audit, 10 scene cases, 6 loading cases, advisor tests, and Wrangler dry run passed. The local two-player HTTP suite passed repeatedly; the additional advisor endpoint assertions are committed for regression testing. Browser QA reached ranked onboarding and the approval dialog at a 390px viewport, but the browser runner timed out before full interaction and offline-onboarding acceptance. Do not treat that as a completed browser pass. No actual email was sent; mocked provider contract and missing-binding behavior were checked. Tracing remains pending consent and live verification. No production deployment was made.

## 11. Getting started: Mira quick tour (development)

Signup and offline career creation show inline, accessible field explanations; ranked joining remains invitation-based, not public email registration. New offline careers open a brief welcome with Start quick tour or Explore myself. Ranked Mira offers the same optional seven-stop tour: HQ, talent, product, sales, inbox, league, and time. It opens real workspaces, highlights controls, offers Back/Show me/Next/Skip, and resumes or replays from Mira. The tour uses local-only presentation preferences scoped to each career/entry, never changes official state, never hires/spends/advances, and pauses navigation during an active negotiation. Mobile guide sits in its own layout region rather than an overlapping modal. Explicit 5% metadata-only tracing consent recorded; source configuration updated, live Worker tracing settings confirmed but instrumented code and Agents-tab verification pending deployment. No new paid service.

## 12. Friends-and-family beta release candidate — 2.2.0-beta.1

The public homepage is intended for friends to play local careers free, with optional Mira onboarding; competition remains private and invite-only. No promise of production-scale multiplayer, email signup, real-world company financial data or cash prizes. No upgrade to a paid hosting plan. The first public feedback round focuses on onboarding, mobile controls, 3D performance, clarity of business decisions, crashes and save/resume. Record the permanent deployment and live checks in release notes after verification. Do not open a formal ranked event before the approved scoring and security gates.

## 13. Friends beta UI hotfix — 2.2.0-beta.2

Tutorial target emphasis uses a slow non-layout-shifting lime pulse with static reduced-motion fallback. Compact time labels use wk and mo, preserve existing time-step values, and remain readable in the mobile select. UI-only update: no game rules, persistence format, tutorial storage keys, ranked state or server module changes. Cache-bust updated static assets; preserve the live Worker, bindings, namespace and rollback version.

## 14. Release automation and analytics — beta.3 candidate

Native Cloudflare Builds must use the existing startup-manager-league Worker and current release branch feature/founder-league until parity merge to main. Tests and local Worker integration gate publication. GitHub app installation/authorization is an owner-only prerequisite; not configured yet. Cloudflare Web Analytics is enabled on the production zone. Optional gameplay analytics is off by default, accepts only bounded enumerations, no person IDs or saves, honors privacy signals, rate limits transient IP, and fails without affecting gameplay. Server-authenticated organizer counts use existing ranked database rows. No migration or engine rule change. [DEPLOY-CI.md](DEPLOY-CI.md) and [ANALYTICS.md](ANALYTICS.md) specify settings, metrics, privacy and verification gates.

Release evidence: the beta.3 gate passed in a disposable Wrangler/SQLite environment; see DEPLOY-CI.md for details, including the outstanding GitHub authorization, live verification and tracing warning. Pinned Wrangler 4.173.0 for CI/CD. No production rollout.

## 15. Analytics deployment recovery

First native build passed tests but failed on unactivated Analytics Engine (10089). Replace that dependency with daily aggregate SQLite counters in a separate named instance of the already provisioned LEAGUE namespace, not season-01. No new migrations or paid services. 5,000 events/day cap, 30-day rolling retention, seven-day authenticated organizer report. Opt-in, strict schema and rate limit unchanged. No user identities or raw event payloads stored. Keep website RUM independent. Verify native build and live version before declaring published.
