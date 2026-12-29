# Changelog

All notable user-visible changes to Startup Manager 2027 are tracked here. Versions follow the repository's package version. Dates use WAT; older development commits are grouped by the recorded package version. Planned work is not a release. See [SPEC.md](SPEC.md) for the living scope and competition requirements.

## [Unreleased]

### Added
- Mira wishes you a merry Christmas once, on 25 or 26 December, in solo play and in the league. It is only a message: it never counts as a move and changes nothing in your company.

### Founders League
- Your league run now plays in the full game: the same 3D headquarters, every department screen, Deal Day, rivals, the market wire, the calendar, trophies and Mira. Time can move by a day, a week, a month or to the next event, and decisions can be put off for seven days, exactly as in solo play.
- Every solo move works in the league: scouting, assignments, promises and renewals, product launches and retirements, campaigns, budgets, compliance, research, press, partnerships, acquisitions, expansion, dividends, rescue rounds and winding down. Saves, imports, War Room and new careers stay solo-only.
- Reading your inbox and changing sound, motion or graphics never count as moves. Each run allows 3,000 moves.
- If your connection drops before a move is confirmed, the game asks you to retry that same move. It can never count twice.
- Running out of cash before day 90 now pauses your company until you fix it, as in solo play, instead of ending your run. Runs that ended this way are reopened.
- New in-game Founders League standings and a Run & settings page (recovery, Google link, sign out). The league rules page lists these changes, dated 13 December 2026.
- The Founders League is open to everyone for the December 2026 season (closes 31 December 2026 at 23:59 Lagos time). No invitation code is needed: new founders fill in a short sign-up form (full name as on their bank account, email, Nigerian mobile number, state, 18+ and Nigeria residence, and agreement to the League Rules, Terms and Privacy Policy) and start playing straight away.
- Sign-up details are stored privately for prize payment and are never shown publicly. One entry per email and per phone number. An organizer-only export lists them for payouts.
- After joining, players get a recovery code to continue their run on another device. Entry is capped at 1,000 players for the season.
- The public league table stays open to everyone.
- New pages: League Rules, Terms and Conditions, and a new Privacy Policy (the earlier analytics detail is kept as an annex). Operator: Berth Technologies (BN 3084349).

### Analytics
- Added independently opt-in Google Ads measurement for server-confirmed new Founders League registrations only; no page-view conversions, enhanced conversions, contact details or personalized advertising. Consented click context survives home-to-league navigation for up to 30 minutes in the same tab only.
- Added a separately opt-in Google Analytics web stream for visits, career starts and gameplay action counts. Existing gameplay analytics consent does not enable Google Analytics.
- New player funnel: see how many new players start a career, finish the tutorial, reach game day 7, 30, 90 and 365, sign in, turn on cloud save and join Founder League, and how many come back after 1, 7, 14 and 30 days. Shown in the Command Centre under "Where players drop off", with Mira naming the biggest drop-off.
- Anonymous gameplay analytics are now on by default, with the same on/off switch and a one-time notice on first visit that offers Turn off. Global Privacy Control and Do Not Track still turn it off. Each browser gets a random ID that is never linked to an account, name or save, and only its hash is stored. The privacy page explains what is kept and for how long.

### Fixed
- Saving or replacing your cloud copy no longer asks you to type DELETE. The box was meant only for deleting your cloud account, but a style rule kept it on screen in every confirmation. The replace prompt now shows both copies with when each was saved, and warns when the cloud copy is a different career or further ahead.
- Google sign-in for cloud saves works again. Every sign-in was failing after the Google account screen because the server's request to confirm the sign-in with Google was refused by Cloudflare.

### Changed
- The Cloud saves page looks different once you're signed in: it shows that you're signed in with Google and the email you used, which career is syncing, when it last synced and what's on this device, with Sign out beside your account. The guest pitch only shows when you're signed out.
- Privacy: the Google email you sign in with is now kept with each sign-in session, only to show which account is signed in. It goes when you sign out on that device or delete your cloud account. Sessions from before this change show no email until you sign in again.
- Actions that delete or end something are red everywhere: deleting a save, deleting your cloud account, dismissing an employee (also in Founder League), discontinuing a product and winding down the company. Confirmations that don't delete anything, like a rescue round or a large equity offer, are no longer red.

### Open source
- Startup Manager is now open source under the GNU AGPL v3.0. The name and logo stay reserved (TRADEMARKS.md).
- New contributor guide, contributor licence agreement signed in the pull request, security policy, code of conduct, issue and pull request templates, and owner review on every change.
- The release gate now runs on pull requests to `main` as well, with no secrets, so forks are tested safely.

## [2.2.0-beta.5] (candidate, 2026-12-11)

Owner balance decisions of 11 December 2026. See SPEC.md §4 and §9.

### Hiring
- Founders now choose how much equity to offer a hire, from 0% to 25% (was capped at 5%). More equity still lowers the salary a candidate will accept, and every grant dilutes all existing shareholders, including the founder's league score.
- The offer form cautions as you type when a grant is above what three in four startups give their first hire (about 4.3%), when it reaches co-founder level (10% or more), or when the whole team would hold more than 20% of the company. Offers like these ask you to confirm before they are sent. Thresholds follow Carta's 2026 startup compensation data.
- Founder League accepts the same 0 to 25% range.

### Decided, no change
- Advancing sales leads stays instant: there are no waiting periods between pipeline stages.
- Founders can promote any employee at any time.

## [2.2.0-beta.4.1] (2026-12-11, released)

### Fixed
- Title screen on laptop and desktop widths (761 px and up): the links under the menu buttons no longer break into single-word columns or run into the 3D scene, the headline no longer spills onto the office, and the bright strip along the scene's left edge is gone. A browser check now covers nine screen sizes.

## [2.2.0-beta.4] (2026-12-11, released)

Save safety, offline play and automatic cloud sync. Built on `feature/founder-league` at `e311fd7`. Merged in PR #5 and deployed on 11 December 2026. Each fix below has a regression test that failed before the change. See SPEC.md §8 for the full quality register.

### Saves never lost or overwritten silently
- Careers now live in IndexedDB instead of localStorage, so long careers no longer run out of browser storage. Existing saves migrate automatically on first load and are verified before the old copies are removed.
- Every autosave carries a revision. An older tab can no longer overwrite newer progress from another tab; it pauses saving and offers to load the latest progress or keep its own copy as a backup (F01).
- Saving happens only when something changed, shortly after each action and when you leave or hide the tab. The unconditional save on page unload is gone.
- Starting, loading, importing or restoring a career backs up the current one in the same step. If that backup cannot be stored, nothing changes and you are told why (F02).
- Your own saves (up to 8) are never deleted automatically. Up to 6 automatic backups rotate separately. Load career now lists both, with Export and a confirmed Delete that reports failures honestly (F26).
- Damaged or incompatible saves are rejected before they replace anything. A damaged autosave opens a recovery screen with export, new career, import and any other save (F03).
- A failed save now shows a visible notice on every screen size. Settings shows the last save result.
- Actions and time steps run on a copy of the career and apply only if they complete.

### Offline play and cloud sync
- The game is cached by a service worker and opens without a connection. Solo careers and War Room play offline; Founder League stays online-only.
- Signed-in players who have saved or loaded a career through the cloud once now get automatic background sync whenever they are online. Offline progress uploads when the connection returns.
- If the career changed on this device and on another device since the last sync, the game shows both and asks which to keep. The other is kept as a backup. A newer cloud copy with no local changes is offered, never forced.
- Cloud saves can now be up to 8 MB (was 750 KB), stored in chunks under the 2 MB Durable Object value limit (F19). The status response adds `careerId`.
- Cloud sign-in opens to every player (`PLAYER_SIGNIN_AUDIENCE=public`); it was limited to the owner pilot.
- Account page: "Keep this career synced automatically" toggle. Privacy page and PLAYER-ACCOUNTS.md updated to match.

### Gameplay rules
- A pending critical decision now stops Continue, autoplay and the Space key until you resolve or postpone it, and Continue opens it (F05). The stop reason is reported even on the last day of a step.
- Management actions are refused during an active negotiation, matching ranked play and Mira (F07).
- Decisions about an employee who has left close as "No longer relevant" instead of affecting another employee.
- A cash crisis can no longer freeze a career: take a rescue round (heavy dilution, terms shown first) or wind the company down. Mira routes a cash crisis to Finance instead of calling the career concluded (F06).
- Board removal is final: a later cash change no longer reinstates the CEO, and management actions are closed.
- Dismissing an employee, discontinuing a product, rescue rounds and winding down now ask for confirmation with the exact outcome.
- Negotiation "Live" mode is now Autopilot: it listens first, then answers the counterparty's real concern, and waits for each exchange to finish.

### Fixes and polish
- Boot guard: if a game file fails to load, a retry screen replaces the endless loading screen (F12).
- Sound: device failures fall back to silence without errors (F13); added a master gain and compressor.
- 2D mode respects the operating system's reduced-motion setting (F09) and hides zoom controls it cannot use (F20).
- Notices no longer block taps on the controls beneath them and sit clear of the Continue bar (F08).
- Focus moves to the new screen's heading after navigation (F10, partial). In-world text below 9 px raised to 9 px.
- The fundraising card names the investor its button opens. Sales lists lost customers as lost. Acquisition results link to the League. The calendar shows decision deadlines instead of blank rows. Space no longer advances time while the 3D view has focus. Negative amounts no longer wrap after the minus sign.
- Module cache-busting unified, so one engine instance loads per page.

### Release process
- New suites: `tests/engine-safety-test.mjs`, `tests/save-safety-test.mjs`, `tests/offline-sync-browser.mjs`; offline cache freshness check. The 3D browser suite was repaired (welcome dialog and hidden graphics control) and now runs in browser-enabled gates and CI (F11).
- SPEC.md rewritten as the single source of truth with release identity, rules, storage and sync guarantees, quality register and open decisions. README now leads with the current release block.

### Known open items
- F04 organizer credential (owner action), F14 to F18, F21, F23, F24, contrast and touch-target sizes, WebGL context-loss recovery, ledger compaction, security headers, balance decisions. Physical iOS Safari and Android checks and real Google sign-in remain manual.

- Added optional Google sign-in and a private, user-controlled cloud copy of one solo career. Guest play and local saves remain available without an account.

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
