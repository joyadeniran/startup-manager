# Analytics and privacy

## Website (live Cloudflare configuration)
Cloudflare Web Analytics (RUM) was enabled via the account API for startupmanager.app on 2026-12-10 with auto_install=true. Dashboard: https://dash.cloudflare.com/783c14aa1a933197f768a14e88a638e3/web-analytics . Real-visit ingestion still needs verification; CDN request counts are not player counts. This service measures traffic, broad geography, devices, sources and Core Web Vitals. No paid plan activated.

## Gameplay (beta.3 storage fix; deployment pending)
Cloudflare's first native build passed release tests but deployment failed with code 10089 (Analytics Engine not enabled). Dashboard dataset creation repeatedly failed for the owner, and the supported API has no dataset activation endpoint available to this connection. Rather than require billing access or a paid plan, use a separate named SQLite-backed Durable Object instance (gameplay-metrics-v1) in the existing LEAGUE namespace; the season-01 instance and its rows are unchanged. No new binding, namespace or migration. Store daily aggregate counts keyed by UTC day, mode, event, detail and viewport, not individual event records. Atomic increments, 5,000 accepted events per UTC day (maximum about 10,000 counter/budget row writes before index overhead and cleanup), 8 events per batch, 120 per page, 30 requests/min/IP, and rolling 30-day retention with expired counts deleted on next collection/read. Free quotas are shared across the account, so monitor usage. No guarantee against request-quota exhaustion. Analytics fails closed without affecting gameplay logic. No raw events, IP, credentials, IDs, names, free text or save contents are stored; transient IP is used only for rate limiting. Consent remains off by default and respects GPC/DNT. No synthetic production events or backfill.

## Player funnel (2.2.0-beta.6 candidate)
Aggregate counters cannot show unique players, drop-off or retention, and opt-in coverage was close to zero. The funnel adds one row per anonymous browser in the same isolated gameplay-metrics-v1 object (no new binding, namespace, migration or paid service).
- Client (dist/analytics.js): `DEFAULT_ON=true`, so analytics run unless the player switches them off or sends GPC/DNT. A random 128-bit hex ID lives in localStorage key `sm27:funnel:v1`; switching analytics off deletes it. Milestones: visit, career, tutorial, day7, day30, day90, day365, signin, cloud, ranked (fixed list in dist/analytics-events.js). Each milestone is sent once; `visit` is re-sent once per UTC day so the server sees return days.
- Endpoint: POST /api/funnel `{id,stages}`, same origin, GPC/DNT, rate limit (shared ANALYTICS_LIMIT) and size guards as /api/analytics.
- Storage (server/player-funnel.js): `funnel_players(pid,first_day,last_day,days,stages)` where pid is a truncated SHA-256 of the ID. 10,000 writes and 5,000 new players per UTC day; rows deleted 120 days after last seen. The Superadmin pause control also stops funnel writes.
- Read: superadmin snapshot `funnel` (30-day cohort by first-seen day): players per milestone, returned after 1/7/14/30 days (only players old enough count as eligible), new players by day, active today/7 days/30 days.
- Limits: one browser is one player, so a person on two devices or who clears storage counts twice. Players with analytics off or GPC/DNT are not counted. Not linked to sign-in accounts by design.
- To go back to strict opt-in, set `DEFAULT_ON=false` and restore the opt-in wording on privacy.html.

## Reports
The existing private organizer console /league-admin.html now has Load gameplay metrics. The authenticated POST /api/league/admin/gameplay returns seven UTC days of daily counts and fixed dimensions, including viewport. The gateway validates the organizer token and forwards only an internal request to the isolated object; internal paths are not publicly routed. No new read API token is required. These are aggregate opted-in event counts, not unique people, retention cohorts, precise average playtime or individual funnel conversion. Replays and repeated starts count. No-data and unavailable are distinct. Future superadmin UI can visualize these same counters without exposing private careers.

## Verified ranked participation
Organizer console /league-admin.html, Load participation metrics, authenticates through existing admin secret. Counts invitations, used invitations, grouped status, accepted action log count and distinct entries with accepted actions in last 24h. These are server records, not optional telemetry. No raw saves or identifiers returned. The same existing Durable Object is used; no schema or engine changes. The current production Worker has no organizer secret configured; configure it privately before using organizer features.

## Maintenance
Keep strict enumerations and minimization, no raw error stacks/recordings. Check privacy page and consent before adding events. Validate actual event ingestion after deployment, then review daily quotas and tune volume or disable optional events before considering paid tiers.

## Verification status

The release gate and local endpoint checks passed; no synthetic events were sent to production. Cloudflare Web Analytics configuration is enabled, but real visitor data is not verified. Gameplay instrumentation and organizer stats are not live until the Git integration is authorized and the tested release is deployed. A sandbox HTTP probe returned 403; that does not establish a general site outage. The legacy Zone Analytics REST endpoint is retired.

## Optional GA4 reporting
The Startup Manager Web stream only loads on startupmanager.app after a separate Google Analytics opt-in. Cloudflare traffic and the existing aggregate gameplay counters remain independent; neither is backfilled to Google. The tag emits a sanitized page view, career starts and action counts without action details, account identifiers, invites or save data. Enhanced Measurement and Google Signals stay off. Revocation disables the tag; browser Do Not Track and Global Privacy Control are respected by the loader. To stop the integration across new releases, clear GOOGLE_MEASUREMENT_ID in dist/google-analytics.js and regenerate the offline manifest.
