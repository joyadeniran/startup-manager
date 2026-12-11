# Superadmin Command Centre — v1 candidate

## Access
Open /superadmin.html on the league Worker only after approval and deployment. The static shell is public; all operational data and control APIs require a separate 32-byte random lowercase hexadecimal SUPERADMIN_TOKEN Worker secret. Generate it privately (for example openssl rand -hex 32) and store it only in the Cloudflare Worker secret settings and a private password manager. Never reuse LEAGUE_ADMIN_TOKEN or commit either secret. Browser credential stays in memory; explicit lock, page exit and ten minutes of inactivity clear it and the displayed data. No persistent client session. Use a private device. Add named identities and Cloudflare Access/MFA before inviting more administrators. The existing organizer console still requires its own credential.

## Mira for Superadmin
The initial Mira is a deterministic, read-only operations advisor, separate from the player advisor. Her five topics are overview, activity, tutorial, health and league. She reads seven days of opted-in gameplay event counts, ranked aggregate participation and current telemetry control state. She distinguishes unavailable data from zero and explains repeat events and consent bias. She does not receive private careers, tokens or individual identifiers, does not call an LLM, and cannot act autonomously. Traffic, geography, latency, deployments and billing are not yet connected; use the provider links. No claim of unique players, retention or true tutorial funnel conversion.

## Player funnel
"Where players drop off" shows the anonymous player funnel (see ANALYTICS.md): new players in 30 days, how many reached each milestone and dropped at each step, return rates after 1, 7, 14 and 30 days, and new players by day. Mira's daily briefing names the largest drop-off on the main path. No raw or hashed IDs are returned to the browser.

## Approval and isolation
The only new write action is pausing/resuming optional gameplay telemetry. Collection remains explicitly opt-in and subject to privacy signals and the existing rate and daily caps. Paused submissions are silently discarded (204); no player gameplay or ranked state changes. Existing counters remain. A single proposal expires after five minutes, is superseded by the next proposal, binds the expected control revision, requires the exact PAUSE/RESUME word and is consumed atomically with its audit entry. The most recent 100 changes are retained. Dismissing the UI does not revoke the server proposal, which expires or is superseded; lock clears local data, but cannot undo an already submitted approval. No destructive player controls are added. The existing metrics object and namespace are retained; no migration or production dataset is created.

## Release
- Source branch: feature/superadmin-command-centre. Production branch: feature/founder-league. Do not merge or deploy until tests, review and authentication setup are complete.
- Run npm run test:superadmin and npm run verify:release with Node 22+. The latter starts isolated Wrangler/SQLite, seeds disposable organizer data, runs HTTP regressions and performs a dry run. Never run HTTP regression tests against production.
- Verify the browser on desktop and mobile and test failure, lock, expiry, replay, and cross-role access. Verify the real production secret and actual analytics read-back privately after deployment.
- Future phases: named identities/MFA and per-admin audit, actual Cloudflare traffic and health data integrations, approved moderation, more reversible feature flags and optionally a separately secured conversational AI provider.
