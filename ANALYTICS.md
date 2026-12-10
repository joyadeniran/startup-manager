# Analytics and privacy

## Website (live Cloudflare configuration)
Cloudflare Web Analytics (RUM) was enabled via the account API for startupmanager.app on 2026-12-10 with auto_install=true. Dashboard: https://dash.cloudflare.com/783c14aa1a933197f768a14e88a638e3/web-analytics . Real-visit ingestion still needs verification; CDN request counts are not player counts. This service measures traffic, broad geography, devices, sources and Core Web Vitals. No paid plan activated.

## Gameplay (beta.3 source; deployment pending)
Optional explicit opt-in via title, Management and ranked header; local preference is independent of saves. Honor GPC/DNT. No persistent player ID, cookie, precise location, name, alias, company ID, IP, free text, URL, payload or save is written. IP is a transient abuse-limit key only. Event dataset startup_manager_gameplay_v1; mode=offline/ranked, event and detail fixed allowlists, coarse viewport small/medium/large, server release version. Maximum 8 per request, 120 per page, 10s batching, approximate 30 requests/min/IP, fail closed on missing binding. Client network failures don't affect gameplay and no retries. Cloudflare Engine retains events three months. Free tier quotas apply; separate request quota also applies. No fingerprinting or session recordings. Client-reported events are directional, not audited official data. Session starts estimate opted-in tab/mode starts; returning flag is a local boolean, not retention cohorts or distinct people. Engagement thresholds use visible time. Career starts may include repeat attempts. No historic gameplay backfill.

## Report queries
Query Cloudflare Analytics Engine SQL API with an account Analytics Read permission or authorized MCP connector; do not embed read credentials in a browser. Table appears after first event. Queries account for provider sampling.

```sql
SELECT blob1 AS mode, blob2 AS event, blob3 AS detail, SUM(_sample_interval) AS events
FROM startup_manager_gameplay_v1
WHERE timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY mode, event, detail ORDER BY events DESC
```

```sql
SELECT blob4 AS viewport, blob3 AS error, SUM(_sample_interval) AS events
FROM startup_manager_gameplay_v1
WHERE blob2 = 'runtime_error' AND timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY viewport, error ORDER BY events DESC
```

Tutorial step counts, starts, pauses and completions indicate friction; do not describe them as individual funnel conversion because replay/skip and distinct sessions cannot be joined. Compare traffic to career-start events qualitatively; opt-in population differs from RUM. Use engagement thresholds and progress milestones to gauge play. Graphics selection and renderer observations are separate and incomplete. Inspect Worker logs/traces for API errors; report no data as unavailable, not zero.

## Verified ranked participation
Organizer console /league-admin.html, Load participation metrics, authenticates through existing admin secret. Counts invitations, used invitations, grouped status, accepted action log count and distinct entries with accepted actions in last 24h. These are server records, not optional telemetry. No raw saves or identifiers returned. The same existing Durable Object is used; no schema or engine changes. The current production Worker has no organizer secret configured; configure it privately before using organizer features.

## Maintenance
Keep strict enumerations and minimization, no raw error stacks/recordings. Check privacy page and consent before adding events. Validate actual event ingestion after deployment, then review daily quotas and tune volume or disable optional events before considering paid tiers.

## Verification status

The release gate and local endpoint checks passed; no synthetic events were sent to production. Cloudflare Web Analytics configuration is enabled, but real visitor data is not verified. Gameplay instrumentation and organizer stats are not live until the Git integration is authorized and the tested release is deployed. A sandbox HTTP probe returned 403; that does not establish a general site outage. The legacy Zone Analytics REST endpoint is retired.
