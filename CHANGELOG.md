# Changelog

All notable user-visible changes to Startup Manager 2027 are tracked here. Versions follow the repository's package version. Dates use WAT; older development commits are grouped by the recorded package version. Planned work is not a release. See [SPEC.md](SPEC.md) for the living scope and competition requirements.

## [Unreleased]

- Added optional Google sign-in and a private, user-controlled cloud copy of one solo career. Guest play and local saves remain available without an account.

- Added a skippable analytics choice, first accepted move counts, and a separate optional nickname check-in for shared playtests. Public careers remain account-free. Check-ins are private to the organizer, stored separately from gameplay and league data, and expire after 30 days.

- Recovery: remove unavailable Analytics Engine binding after native deploy error 10089; store capped daily aggregate gameplay counts in an isolated SQLite object and expose a private seven-day organizer report. No changes to ranked state, saves, rules or the existing namespace. Release gate verifies actual persistence, authorization and isolation.

### 2.2.0-beta.3 candidate
- Added and passed the release test gate for native Cloudflare Workers Builds (including local Worker analytics/competition HTTP checks and dry-run); pinned Wrangler 4.173.0. Repository authorization remains pending; no deployment claimed.
- Enabled Cloudflare Web Analytics auto-install on startupmanager.app; real visit ingestion pending.
- Added opt-in aggregate gameplay events with strict schemas, batch/rate limits and privacy controls, privacy page, organizer-only ranked participation totals and tests. No engine/save changes or new database migration.
- Preserved existing runtime variables, domain, Worker name and migration tag; see DEPLOY-CI.md and ANALYTICS.md.

- Release follow-up: validate real-account load, fairness, physical devices and invitation operations before a formal ranked event.

## [2.2.0-beta.2] — 2026-12-10

### Fixed
- Tutorial targets breathe with a gentle lime outline and glow; static highlight under operating-system or in-game reduced motion. No layout scaling or click-blocking overlay.
- Time-step selectors now show 1 wk and 1 mo; compact chevron/padding prevent mobile clipping. Time-step values unchanged.
- Frontend-only hotfix. Existing autosave format, tutorial progress keys, simulation engine, ranked state and backend contracts are unchanged. No migration or reset.

## [2.2.0-beta.1] — 2026-12-10

### Friends-and-family beta candidate
- Free local career, procedural living 3D world, mobile layouts and optional seven-stop Mira tour with field hints, pause, replay and real control highlights.
- Founder League invitation-only competition, persistent server state, public limited standings, authenticated advice and organizer console. No fake participants; no public registration or prize event.
- Social share metadata and beta branding on the game homepage. Permanent Cloudflare domain `startupmanager.app`; keep existing Vercel site as the older fallback.
- Consent recorded for 5% metadata-only tracing. Account-side Worker traces enabled; actual sampled Mira trace verification and outbound email delivery remain open.
- Previous verification: simulation regressions, local two-player HTTP tests including direct advisor action, and Chromium tutorial navigation on both career modes. Physical Safari/Android GPU performance, real-account load/anti-abuse, scoring review and season operations remain pilot gates.

Deployment status will be recorded after the live smoke test.

## Historical development notes

### Quick start and tracing
- Mira adds contextual signup/setup hints, a short first-career welcome and a seven-step interactive, skippable, resumable walkthrough of actual controls in both career modes. No automatic simulation actions. Mobile guide uses a dedicated layout region.
- Confirmed Cloudflare account and active game zone. Owner approved 5% metadata-only tracing; Wrangler config enabled, live Worker trace sampling and query redaction verified. Live agent spans and new code deployment pending.

### Mira and operations
- Validated simulation regressions, unit tests and Wrangler dry run; local two-player HTTP tests passed. Mobile browser acceptance remains incomplete; tracing activation and actual email delivery pending.
- First-run Mira field guide in offline and ranked modes; direct navigation, confirmed recommendation actions, current cash and runway.
- Organizer console for configuring a season, issuing private invitations, testing verified-address email and finalizing standings.
- Shared state-aware chief-of-staff onboarding and authenticated ranked briefing; use existing server-validated advice actions.
- Prepared custom Cloudflare metadata-only spans (activation pending explicit sampling/privacy consent).
- Organizer email test and invitation notifications, verified-recipient configuration, rate cap and safe provider-failure handling. No live email or deployment yet.

### Founder League v2.2 (development branch)
- Cloudflare Workers + SQLite Durable Object API, locked season, private invitations, server-owned state, revision/idempotency checks, public provisional/final standings.
- Responsive competition cockpit, public company profiles, engine-backed commands, procedural 3D reuse and separate offline career.
- Fixed 90-day scenario, 50-invitation pilot, organizer moderation/finalization, unit and HTTP integration tests. Temporary Cloudflare preview deployed; owner claim, configured season and complete acceptance pending.

### Documentation
- Establish the product specification, release history, explicit feature status and proposed Founder League MVP.
- Clarify that the Market/Competitors league is local AI competition, not a shared online player leaderboard.
- Record server-authoritative ranking, privacy, fairness, competition acceptance criteria and remaining release gates. No online functionality has shipped in this change.

## [2.1.3] — 2026-12-10

Production baseline: [merge 1286027](https://github.com/joyadeniran/startup-manager/pull/2); [mobile change 5a1315f](https://github.com/joyadeniran/startup-manager/commit/5a1315fc07b78add98b63eb3d3e19571ab8f9e6d).

### Changed
- Rebuilt mobile portrait layouts with dedicated HUD, 3D scene, scrollable action sheet and navigation regions; retained landscape cinematic panels.
- Improved safe-area handling, compact navigation, title screen, dialogs, touch targets, department previews and camera framing.
- Added meeting roster access even when 3D participant pins are out of view; reduced projected label overlap.
- Merged the immersive feature branch into main and deployed main to https://startupmanager-one.vercel.app/.

### Verification
- Engine (12 groups), integration (12), scene geometry (10), scene-status (6 host cases) and advisor regression tests passed in the Vercel QA sandbox.
- Final Chromium mobile audit: 91 compatibility-mode layout checks across seven phone/tablet sizes and 26 WebGL Low checks across portrait/landscape, with zero detected overlay collisions or final interaction failures. The audit was run as a temporary sandbox script; the repository's existing browser suite is separate.
- Production HTTP 200 verified for the v2.1.3 build. Physical iOS Safari, Android GPU performance and dedicated client-side crash monitoring remain outstanding. This is a controlled demo release, not an online competition release.

## [2.1.2] — 2026-12-10

Commits [6372d07](https://github.com/joyadeniran/startup-manager/commit/6372d07) and [40f099d](https://github.com/joyadeniran/startup-manager/commit/40f099d).

### Added
- Previous and next controls in cinematic talent market.
- Explicit Auto, High, Medium, Low and 2D quality settings, saved with career preferences.
- Actionable advisor recommendations from the inbox, executing existing engine transactions immediately with eligibility and affordability checks; scheduled consequences remain scheduled.
- Participant profile dialogs in Deal Day without navigating away from the meeting.

### Fixed
- Talent search and filters update results without remounting the scene; corrected filter bindings.
- Keyboard input handling, stale or duplicate recommendations, invalid investor selection and participant inspection navigation.

### Verification
- Engine, integration, advisor, scene and loading regressions passed. Chromium rendered five principal 3D scenes; production compatibility-mode navigation and search checks passed.

## [2.1.1] — 2026-12-10

Commit [6b6b170](https://github.com/joyadeniran/startup-manager/commit/6b6b170).

### Fixed
- Prevented shared scene-status updates from overwriting the canvas container, which caused frozen loading states on title, campus and management previews.
- Added dedicated scene labels, module-loading timeout and fallback behavior.
- Reframed Deal Day and replaced the central conversation panel with a translucent side panel; added hide/show controls, camera reset and department/participant links.
- Added six scene-host regression cases.

## [2.1.0] — 2026-12-09

Development milestone [99bb4bf](https://github.com/joyadeniran/startup-manager/commit/99bb4bf); initially deployed as the immersive branch preview.

### Added
- Five procedural campus growth tiers, facility-driven upgrades and ten stylized location districts.
- Twenty contextual 3D workspaces integrated with detailed management screens.
- Actual company metrics in the 3D world, quality adaptation, touch/pinch interaction and reduced motion.
- Repeatable 3D geometry tests and a Playwright browser acceptance suite.
- Vercel static deployment configuration; retained original engine and local save format.

## [2.0.0] — 2026-12-09

Development commits [7f03a60](https://github.com/joyadeniran/startup-manager/commit/7f03a60), [02587f4](https://github.com/joyadeniran/startup-manager/commit/02587f4), [8f229ec](https://github.com/joyadeniran/startup-manager/commit/8f229ec).

### Added
- Ported original procedural Three.js waterfront, character geometry, animation, furniture, lighting and camera rigs into the game.
- Living HQ command centre, live candidate/sales/market panels and cinematic Deal Day connected to actual simulation state.
- Persistent renderer, local bundled Three.js runtime, automatic 2D compatibility fallback.

## [1.3.0] — 2026-12-09

[Living office and smarter negotiations](https://github.com/joyadeniran/startup-manager/commit/211c4988caf41c52051979184aeb50f6359e32d5).

### Changed
- Extended original vector office, character consistency and negotiation behavior.
- Preserved deterministic company simulation, accounting, seeded rivals and browser saves.

## Earlier illustrated/vector edition — 2026-12-09

Commits [1a4f0d2](https://github.com/joyadeniran/startup-manager/commit/1a4f0d2), [4229348](https://github.com/joyadeniran/startup-manager/commit/4229348), [16331b0](https://github.com/joyadeniran/startup-manager/commit/16331b0).

### Added
- Initial playable browser career: founder setup, company operations, financial statements, recruitment, products, AI competitors, negotiations, events, War Room and saves.
- Original vector-drawn portraits and venues replaced generated artwork; established twelve character identities and furnished isometric headquarters.


### Preview verification — 2026-12-10 WAT

Cloudflare Wrangler dry-run passed. Temporary Workers deployment was created and returned HTTP 200 for `/league.html` and `/api/league/leaderboard`, with no configured season or player records. It requires the owner's Cloudflare claim to persist; do not rely on the temporary hostname as the permanent production URL. The two-invite HTTP test passed against actual local Wrangler/SQLite Durable Objects, including duplicate requests, concurrent revision conflicts, private state and public standings. All 12 engine and 12 integration groups and ten scene cases passed; league unit tests passed. The Chromium browser run reached negotiation after independent desktop/mobile joins, a confirmed infrastructure action, public standings/profile and hiring, but its sandbox stopped before the final test assertion. Full browser acceptance, live Cloudflare mutation/load tests, permanent auth/recovery, privacy/retention, scoring fairness and a completed official pilot remain gates. No paid plan or domain purchase was made.
