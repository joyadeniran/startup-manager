# Founder League pilot — Cloudflare deployment

Development candidate on `feature/founder-league`. A temporary Cloudflare preview was deployed; it must be claimed by the owner within the provider's 60-minute window. Existing Vercel career is unchanged. No season was opened.

## Local verification
Use Node 22+ and Wrangler 4. Run `npm run test:league`, `npm test`, `npm run audit` and `npm run test:3d`.
Create an ignored private `.dev.vars` with a random 64-character hex token (`openssl rand -hex 32`), key `LEAGUE_ADMIN_TOKEN`. Never commit it.

```sh
npx wrangler@4 dev --local --port 8787
```

In another terminal, export the same local secret and run `npm run test:league:http` against fresh disposable local storage. It creates test entries and verifies concurrent/duplicate actions and privacy. Browse http://127.0.0.1:8787/league.html.

## Deploy to Cloudflare Free
1. Create/log into Cloudflare, authorize Wrangler via `npx wrangler@4 login` on your machine (never paste credentials into chat).
2. Clone and check out `feature/founder-league`. Review rules and tests. Committed `wrangler.json` serves dist and binds a SQLite Durable Object.
3. Run `npx wrangler@4 deploy --dry-run`, then `npx wrangler@4 deploy`. Keep Workers Free; do not enable paid plan without authorization.
4. Set a new organizer secret with `npx wrangler@4 secret put LEAGUE_ADMIN_TOKEN` (private prompt). No default season is open.
5. Test the resulting workers.dev hostname, then optionally attach custom domain in Cloudflare Dashboard. API and assets share an origin.
6. After rules/dates are approved, authenticated JSON POST to `/api/league/admin/configure` with integer UTC milliseconds `startsAt`, `endsAt` and integer `seed`. Rules lock.
7. Issue individual private invitations via authenticated POST `/api/league/admin/invite` with body `{}`. Random 256-bit code also serves as recovery credential. At most 50, one official run per code. Never log or publish.
8. At deadline authenticated POST `/api/league/admin/finalize` with `{}`. Before finalization, `/api/league/admin/disqualify` accepts entryId and reason, recorded in private moderation log.
9. Verify unrelated users, WebGL/2D, mobile, budget/load, anti-abuse, backup/restore and finalization before a formal event.

Organizer routes require `Authorization: Bearer <private admin token>` and `Content-Type: application/json`. Invite is a bearer credential, not verified natural-person identity; losing/sharing it can lose/share account access. Public standings expose limited game metrics. No prize-bearing event yet.

## Scope
One season, 50 invitations, 500 accepted actions per entry, 90 game days, 1 MB state limit. Browser submits allowlisted commands with expected revision/idempotency key; server-owned state and score update in SQLite transaction. No imported saves or client scores. Score is founder equity value in cents, tie-break net cash then equal rank. Cumulative-profit tie-break deferred. Separate responsive cockpit uses existing procedural 3D and subset of engine operations, not every offline screen. Offline career remains independent.

Cloudflare Free quotas apply. Actual deployed CPU/load, rate limiting, stronger account recovery, audit replay, privacy/retention, moderation workflow, scoring fairness and backup/restore remain launch gates. Future seasons require explicit versioned namespace management; never change active rules/engine. See SPEC.md.

## Dashboard Git integration

After claiming the Worker, connect GitHub in Workers & Pages → startup-manager-league → Settings → Builds. Select `joyadeniran/startup-manager`, production branch `feature/founder-league` for this separate pilot, root `/`, no build command, deploy command `npx wrangler@4 deploy`. Keep the existing Vercel deployment on main. Set `LEAGUE_ADMIN_TOKEN` as a runtime **secret** in the Cloudflare dashboard, not a Git build variable. Do not configure the season until review and staging tests complete. The provider may expire the temporary deployment if it is not claimed.


### Preview verification — 2026-12-10 WAT

Cloudflare Wrangler dry-run passed. Temporary Workers deployment was created and returned HTTP 200 for `/league.html` and `/api/league/leaderboard`, with no configured season or player records. It requires the owner's Cloudflare claim to persist; do not rely on the temporary hostname as the permanent production URL. The two-invite HTTP test passed against actual local Wrangler/SQLite Durable Objects, including duplicate requests, concurrent revision conflicts, private state and public standings. All 12 engine and 12 integration groups and ten scene cases passed; league unit tests passed. The Chromium browser run reached negotiation after independent desktop/mobile joins, a confirmed infrastructure action, public standings/profile and hiring, but its sandbox stopped before the final test assertion. Full browser acceptance, live Cloudflare mutation/load tests, permanent auth/recovery, privacy/retention, scoring fairness and a completed official pilot remain gates. No paid plan or domain purchase was made.
