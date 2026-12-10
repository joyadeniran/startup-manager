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
