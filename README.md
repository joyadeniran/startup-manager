# Startup Manager 2027

A browser business-management game about building a company, backing your people, and closing the deals that shape your career. The immersive edition combines a procedural 3D waterfront headquarters, animated people and cinematic deal rooms with the original deterministic operating-company simulation. A 2D compatibility renderer remains available.

## Product and release documentation

- [SPEC.md](SPEC.md) — living product scope, current release inventory, proposed competition mode and acceptance gates.
- [CHANGELOG.md](CHANGELOG.md) — release history and upcoming changes.
- [CONTRACT.md](CONTRACT.md) — engine/state interfaces; [QA.md](QA.md) and [QA-3D.md](QA-3D.md) — test evidence.

## Current release (read this first)

- **Play:** https://startupmanager.app/ (Cloudflare Worker with static assets).
- **Release branch:** `feature/founder-league`, deployed automatically by Cloudflare Native Builds. `main` is stale at 2.1.3.
- **Version:** 2.2.0-beta.4 (save safety, offline play, automatic cloud sync, open sign-in) is live. See [CHANGELOG.md](CHANGELOG.md).
- **Older hosts:** the Vercel and GitHub Pages links below serve the 2.1.3 edition from `main`. Saves are stored per site; to move a career, use Settings, Export JSON backup on the old site, then Import JSON save on startupmanager.app.
- **Offline:** once loaded, the game opens without a connection and solo careers play offline. Founder League needs a connection.
- **Scope and status of every feature:** [SPEC.md](SPEC.md) §0 and §2.

## Contributing and licence

Startup Manager is open source under the [GNU AGPL v3.0](LICENSE): you can read, run, change and share the code, and anyone who runs a modified version as an online service must publish their changes under the same licence. The name and logo are reserved: see [TRADEMARKS.md](TRADEMARKS.md). Contributions from anywhere are welcome: start with [CONTRIBUTING.md](CONTRIBUTING.md). Contributors sign a short [CLA](CLA.md) once. Report security problems privately: [SECURITY.md](SECURITY.md). Three.js is bundled under its own MIT licence.

The historical sections below describe the 2.1 editions.

## Immersive edition (2.1 — Living Enterprise)

- The living HQ is the default command centre; the Management menu preserves every existing department and the detailed CEO dashboard.
- Recruit live candidates, enter real negotiations, inspect real market rankings, and advance the actual company simulation from the world HUD.
- Drag to orbit, scroll or use the zoom buttons, and select people and rooms. Graphics offers Auto / High / Medium / Low / 2D; reduced motion is respected. All 3D assets are procedural and the Three.js runtime is vendored locally. No remote art, external CDN or new runtime dependencies.
- Five campus tiers grow from hiring and facility investments. Additional tower floors, a furnished terrace, extra crew slots and independent department upgrades are procedural geometry. The scene represents a limited number of employees; larger teams are managed through the existing detailed views.
- Twenty management workspaces include live, contextual 3D scenes that can be expanded or hidden. Ten location-inspired districts are stylized environments rather than literal geographic replicas. Live company metrics appear on an in-world boardroom screen.
- Portrait layouts reserve independent space for the HUD, 3D canvas, scrollable cards and touch controls. Landscape phones retain the side-panel cinematic layout. Meeting participants can be inspected from the roster even when projected labels are not visible. [Play the production edition](https://startupmanager-one.vercel.app/).

## Play

[Play on GitHub Pages](https://joyadeniran.github.io/startup-manager/)

The game starts in January 2027. Create a founder or quick-start Aster Labs in Lagos. Hire your team, launch products, grow revenue, manage cash and negotiate with customers, investors and business partners. Eight rival CEOs make their own decisions as the world advances.

**Controls:** Space advances time or the current negotiation; **I** opens the inbox; **H** returns to Overview; **Escape** closes a dialog or pauses automatic simulation. Use the Continue menu to advance a day, week, calendar month, or until a significant event. Sound and reduced motion are optional.

## Run locally

There are no dependencies to install and no build step. Serve the `dist` directory using an HTTP server, for example:

```sh
python3 -m http.server 8080 --directory dist
```

Then open `http://localhost:8080`. Native JavaScript modules require HTTP or HTTPS; opening the HTML file directly is not supported. The game has no runtime API keys, external image requests, paid services, or application-account requirements.

## 2D compatibility renderer and vector portraits

- Twelve distinct adult vector characters: individual facial features, hairstyles, skin tones, outfits and accessories, with a direct founder portrait selector.
- Shared path geometry for SVG portraits and animated Canvas figures, keeping identities consistent across profiles, recruitment, rival dossiers and Deal Day.
- A furnished isometric headquarters, drawn from shapes and paths, with selectable departments and animated staff.
- A vector boardroom with seated characters, furniture, tabletop occlusion and conversational gestures.
- Larger people profiles, richer recruiting and CEO dossiers, and vector product, company and department illustrations.
- Responsive desktop and mobile layouts, with optional reduced motion.

Characters and venues are drawn in code. No generated raster portraits, room backdrops, sprite atlases or embedded bitmap images are used. The visual system and rendering API are documented in `ASSET-DIRECTION.md`.

## Connected game systems

- Seeded simulation with developing employees, companies, rivals and market conditions.
- Journal-backed cash, receivables, payroll, operating costs, debt, equity and financial statements.
- Employee abilities, training, morale, contracts, promotion promises, and salary/equity negotiation.
- Product development, shared engineering capacity, pricing, retention and marketing.
- Deal Day negotiations for enterprise sales, investment, partnerships and acquisitions; selectable tactics, progressive dialogue, custom concessions and meaningful outcomes.
- Contextual events, macroeconomic changes, boards, geographic expansion and achievements.
- War Room starting conditions, shocks, repeatable baselines and saved strategy comparisons.
- Browser autosave, eight manual slots, JSON export and validated JSON import.

SaaS, Fintech and E-commerce have distinct unit economics. Additional industries share the general operating-company framework. All financial figures are game USD.

## Saves

Progress is stored locally in the current browser and website origin. Export a JSON save from Settings & saves to move a career between devices or deployments, or to keep a backup. The immersive edition retains the existing save format and stored avatar indices.

No gameplay or personal save data is sent to a server. Your career file is not part of the source repository.

## Deploy

Upload the contents of `dist` to a static host. All game asset paths are relative, so the same directory works at a domain root or inside a project subpath.

For GitHub Pages with a repository branch as the publishing source, the repository-root `index.html` redirects to `dist/`. Select the repository's main branch and root folder in **Settings → Pages**, or configure your chosen static host to publish `dist` directly. Hosting configuration can require repository-owner access.

## Verification

Node.js is required only for the checks:

```sh
npm test
npm run audit
npm run test:3d
```

The regression suite covers accounting reconciliation, product launch, hiring, training, promotion commitments, payment timing, dilution, deal settlement, cash crises, save restoration and three-year simulations. The independent integration audit checks multiple strategies, seeded replay, financial integrity and screen rendering.

## Source map

| File | Responsibility |
| --- | --- |
| `dist/engine.js` | Authoritative game state, simulation, finance, actions and negotiations |
| `dist/data.js` | Industries, locations, people, rivals and event definitions |
| `dist/app.js` | Application shell, founder setup, overview, Deal Day, controls and shared character identity |
| `dist/world3d-core.js` | Procedural waterfront, animated cast, camera rigs, lighting and postprocessing |
| `dist/world3d.js`, `dist/world3d.css` | Persistent 3D renderer, responsive command HUD and 2D fallback |
| `dist/vendor/three.min.js` | Locally bundled Three.js r160 (MIT license alongside) |
| `dist/views.js`, `dist/views.css` | Department screens, recruitment and detailed dossiers |
| `dist/characters.js` | Shared vector character geometry, SVG portraits and articulated Canvas figures |
| `dist/scenes.js`, `dist/scenes.css` | Vector headquarters and boardroom, room interactions, animation and responsive framing |
| `dist/persistence.js` | Autosave, manual saves, portable JSON import/export |
| `dist/audio.js` | Optional procedural sound |
| `tests/` | Simulation regression and integration audit |

## Current scope

This is a playable career release focused on one operating company. IPO execution, a public-company stock market, a simultaneous multi-company investment portfolio, and playable careers after board removal are not implemented. War Room outcomes are hypothetical game scenarios, not business forecasts. Character animation uses articulated vector shapes, procedural gestures and facial expressions.

### Cinematic Deal Day

The default negotiation view presents real engine dialogue, confidence, the offer, six tactics and concessions directly over the 3D boardroom. Switch to the detailed workspace for the complete commentary transcript, financial terms and automated negotiation speed, then return to the cinematic view without restarting the meeting.

### Browser acceptance suite

The release gate uses Playwright and Chromium (software WebGL is supported) and stores screenshots in `artifacts/3d-browser/`. No Playwright dependency is shipped with the game.

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

## Founder League development

The v2.2 branch adds an invite-only competition cockpit and Cloudflare Worker + SQLite Durable Object backend. Offline career still works on static hosts. See [DEPLOY-LEAGUE.md](DEPLOY-LEAGUE.md). No season opens before organizer provisioning.

**Founder League preview:** a temporary Cloudflare Worker was successfully deployed; permanent ownership and an organizer-configured season remain pending. See SPEC.md for verification status.

See [OPERATIONS.md](OPERATIONS.md) for Mira onboarding, the organizer console, Cloudflare OAuth connection, consent-gated tracing and free-tier email setup. All remain development-branch features until reviewed/deployed.

## Friends-and-family beta (2.2.0-beta.1)

Permanent game URL: https://startupmanager.app/. Local career requires no account; Founder League uses private invitations and server-confirmed game results. Mira's optional quick tour introduces the real controls. See SPEC.md for limitations and OPERATIONS.md for event setup.

## Delivery and analytics

[DEPLOY-CI.md](DEPLOY-CI.md) documents Cloudflare's test-gated deployment and one-time GitHub authorization. [ANALYTICS.md](ANALYTICS.md) describes the live Web Analytics configuration and optional gameplay telemetry candidate.
