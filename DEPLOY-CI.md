# Continuous delivery — Startup Manager

## Status
2026-12-10: Native Cloudflare Workers Builds setup attempted on existing Worker startup-manager-league. Git connection API returned HTTP 404 / code 8000008 (disconnected Git account). No trigger or build token existed. GitHub owner must install and authorize Cloudflare Workers & Pages app for joyadeniran/startup-manager once. Do not create a new Worker or a different Durable Object namespace.

## One-time owner authorization
Open https://dash.cloudflare.com/783c14aa1a933197f768a14e88a638e3/workers/services/view/startup-manager-league/production/settings
Workers & Pages → startup-manager-league → Settings → Builds → Connect → GitHub. Authorize and grant access to joyadeniran/startup-manager only. Choose existing Worker, not Create application. Cloudflare manages its own scoped build token in the dashboard; never paste it into chat or source. Keep Free plan.

## Build settings
| Setting | Value |
| --- | --- |
| Repository | joyadeniran/startup-manager |
| Production branch | feature/founder-league (current release line until merge to main; never select stale main) |
| Root directory | / |
| Build command | npm run verify:release |
| Deploy command | npm run deploy:league |
| Non-production previews | Off initially; avoid any preview writing to the production ranked namespace |
| Watch paths | dist/**, server/**, tests/**, scripts/**, package.json, wrangler.json (or default all paths) |

The gate runs engine, integration, scene, advisor, league, Mira, tutorial, hotfix and analytics tests, plus real local Wrangler/SQLite HTTP and analytics checks, then Wrangler dry-run. Any failure must stop publication. Node 22+ required. Native build command runs before deploy. Existing live Worker migration tag league-v1 and namespace are retained; no migration added. keep_vars preserves existing runtime variables/secrets; the registered domain stays attached. Never use production admin secrets for tests. On successful setup push a release commit, inspect Cloudflare build status, verify deployment version, /, /api/league/leaderboard, /api/analytics and browser tutorial/saves. Record actual release evidence. Ensure log query-string redaction remains enabled after deployment; check trace sampling and analytics binding. Roll back through existing Worker's Deployments UI if necessary. Existing Vercel deployment is separate.

## Ongoing workflow
Feature PR → review/tests → merge into configured release branch → Cloudflare build → deploy only if tests pass → public smoke test. Once release line is merged to main and parity verified, change production branch to main; avoid deploying stale main. Do not commit runtime credentials or destructive migrations. No paid service needed for normal pilot usage subject to provider quotas. See ANALYTICS.md for dashboards.

## Verification — 2026-12-10

Release gate ran successfully on f96d07f in an isolated Node/Wrangler sandbox: engine, integration audit, 3D geometry, scene-status, advisor, league, Mira, tutorial, hotfix and analytics suites, real local Wrangler/SQLite two-player HTTP tests (including organizer participation stats), real local analytics endpoint HTTP 204, and Wrangler dry-run (32 assets, existing LEAGUE binding, analytics dataset and rate limiter). Wrangler 4.173.0 is now pinned in the release and deployment commands. Dry-run warned that the existing observability.agents field is not recognized by this Wrangler version; do not claim that Agent dashboard instrumentation is verified. Existing 5% Worker trace sampling is separately confirmed on the live account. Cloudflare Git connection is blocked by HTTP 404/code 8000008 until the owner authorizes the GitHub app. No build trigger or build token has been created. Public origin probe from the test sandbox returned HTTP 403; RUM beacon injection and real-visitor ingestion could not be confirmed there. Live Cloudflare site configuration read-back confirmed auto-install and enabled status. Legacy Zone Analytics REST endpoint returned code 1015 (retired); use the dashboard or supported GraphQL API for traffic reporting. Production deployment remains on its prior version; no database migration, ranked season or paid plan change was made.

## Publication blocker and recovery — 2026-12-10

Native GitHub integration was successfully connected and first build ran the release gate. Cloudflare refused publication with code 10089: Analytics Engine not enabled. Owner's dataset button failed repeatedly. The MCP account lacks billing scope; no upgrade was requested or attempted. The recovery removes only the Analytics Engine binding, stores bounded aggregate metrics in the existing SQLite namespace under a distinct instance name, and adds authenticated report tests. Existing league-v1 migration, season-01 state, namespace, domain, secrets and engine remain unchanged. The next push triggers the normal build; check actual outcome before claiming live.
