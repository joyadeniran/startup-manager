# Cloudflare operations and Mira onboarding

Development candidate; no Cloudflare deployment or paid upgrade performed by this change.

## Account access

Official Cloudflare OAuth MCP endpoint: https://mcp.cloudflare.com/mcp. ChatGPT web workspace admin: Plugins → + → Add custom MCP server, enter endpoint and OAuth, authorize, review tools and publish for intended users. An alternative is Wrangler OAuth login on a trusted terminal, or GitHub integration for builds and deployments. Never commit API tokens or store them in public browser code. Restrict access to the required account/zone and services.

## Tracing (approved 5% metadata only)

Source: https://developers.cloudflare.com/agent-setup/tracing.md. The deployable target is wrangler.json / server/worker.js; no Think, Flue, AI SDK or remote model calls are installed. Mira is a deterministic custom game advisor. The authenticated advisor endpoint and approved/requested recommendation command handlers are the server turn boundaries. server/agent-tracing.js prepares one invoke_agent and nested execute_tool span, opaque company-entry UUID for conversation identity, fixed agent identity. There are no model/chat spans or captured input/output messages or tool arguments/results. Browser-only offline advice cannot emit Worker traces.

Owner explicitly approved 5% sampling and metadata only on December 10, 2026. Wrangler now enables traces and Agents at 0.05 and sets MIRA_TRACING=enabled. Cloudflare MCP confirmed the claimed Worker and active startupmanager.app Free zone. A settings-only change enabled live Worker traces at 0.05 and URL query-string redaction; existing log settings and bindings were preserved. Agents settings were not returned by the live read-back. The instrumented source is not deployed by this tracing setup; no live Mira span has been verified. Metadata-only is recommended; never include credentials, private names, email addresses or recovery codes. If content recording is requested, review redaction and design separately. Consent is recorded. Do not deploy as part of tracing setup; validate with existing tests and Wrangler dry run. After separately authorized deployment, run an authenticated sampled advisor turn and verify agent spans in Cloudflare dashboard. No live trace has been verified.

## Email Service (free verified destination)

Cloudflare DNS domain ownership must be verified. In Compute → Email Service, onboard the sending domain and verify a destination address. Review provider-generated SPF/DKIM/DMARC records; do not overwrite existing mail routing or DMARC policies blindly. Set a runtime EMAIL send binding (see config/cloudflare-optional.example.json), runtime vars/secrets LEAGUE_EMAIL_FROM, LEAGUE_EMAIL_TO and LEAGUE_PUBLIC_ORIGIN (HTTPS game origin, no path). Keep the recipient limited to your verified operator address; configure a provider-side destination allowlist where available. Free plan can send to verified addresses; arbitrary participant transactional emails require Paid or another approved provider. For incoming hello/support mail, configure Email Routing to your verified mailbox after domain verification; no mailbox is provisioned by the repository.

Open /league-admin.html on an authorized deployment. Enter your private LEAGUE_ADMIN_TOKEN (memory only), configure dates, create private invitations, optionally send an organizer notification, test email or finalize after the deadline. Tokens and invitation codes are never included in outgoing email. No user-supplied recipient, message text or credentials. Email attempts limited to one/minute and 20/day per pilot. A failed notification does not invalidate the invitation. Provider acceptance is not confirmed delivery.

## Validation
npm run test:mira, npm run test:league, npm run test:league:http, npm test, npm run audit, npm run test:3d, npm run test:scene-status, npm run test:advisor and Wrangler dry run. No live email delivery, account/DNS ownership, or sampled Agent dashboard verification is implied.

### Verification — 2026-12-10

Mira unit tests, league unit tests, existing engine (12 groups), integration audit, 10 scene cases, 6 loading cases, advisor tests, and Wrangler dry run passed. The local two-player HTTP suite passed repeatedly; the additional advisor endpoint assertions are committed for regression testing. Browser QA reached ranked onboarding and the approval dialog at a 390px viewport, but the browser runner timed out before full interaction and offline-onboarding acceptance. Do not treat that as a completed browser pass. No actual email was sent; mocked provider contract and missing-binding behavior were checked. Tracing remains pending consent and live verification. No production deployment was made.

## Friends beta release policy

Public career play is free and requires no account. Private competition is separately gated by organizer configuration and individual invitations. Keep admin secrets out of the repository and chat. Do not share organizer credentials or populate the public league with test companies. No paid upgrade or prize-bearing competition is authorized by this release. Keep the original deployed version available for rollback.

## Continuous delivery and analytics

See [DEPLOY-CI.md](DEPLOY-CI.md) and [ANALYTICS.md](ANALYTICS.md). Cloudflare RUM auto-install is enabled; Git provider authorization is blocked at the account connection step (HTTP 404/8000008). Release gate and aggregate gameplay telemetry are prepared; source not yet published. Keep current production namespace and domain unchanged.

Release gate passed. Native Builds remains blocked by GitHub app authorization, not a paid-plan requirement. See DEPLOY-CI.md for evidence and setup.

Analytics recovery: the native build failed only at publication because Analytics Engine was not enabled. The new storage path uses an isolated existing-namespace object and the same free-tier account. See ANALYTICS.md and DEPLOY-CI.md; organizer token remains required, no production data tests or paid activation performed.
