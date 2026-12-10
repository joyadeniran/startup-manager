# Immersive Edition verification

## Latest release evidence — v2.1.3 (2026-12-10 WAT)

The 3D branch was merged into main at `1286027` (PR #2) and deployed to the production domain. The Node regression suites passed: 12 engine groups, 12 integration groups, 10 geometry cases, six loading-status host cases and advisor tests. Chromium rendered actual WebGL scenes with software rendering and completed the final mobile audit: 91 compatibility-mode layouts across seven phone/tablet viewports, plus 26 WebGL Low layouts in portrait/landscape. Zero detected collisions and zero final interaction failures. This temporary mobile-audit script was run in the QA sandbox; it is not yet committed as a reproducible suite. The repository contains `tests/browser-3d.mjs` separately. Physical-device Safari/Android GPU performance and client-side error telemetry are outstanding. The historical notes below describe early development, not the current deployment state.

---

## Reproducible mobile browser QA (proposed suite)

The 117 checks recorded above are historical results from an uncommitted script, not results from this suite. `tests/browser-3d.mjs` now runs the mobile matrix in `tests/browser-mobile.mjs` before its existing desktop scenarios. The suite serves the checked-in `dist/` over an ephemeral loopback server and uses isolated browser contexts; it does not access production or existing player saves.

### Run locally

```sh
npm install --no-save --package-lock=false playwright@1.57.0
npx playwright install chromium webkit
# On Linux, if system dependencies are missing: npx playwright install-deps chromium webkit
npm run test:browser -- --mobile-only --require-webkit
npm run test:browser -- --require-webkit
# Optional synthetic-fixture test of the layout checker, independent of the game:
node tests/browser-mobile-harness-test.mjs
```

Set `BROWSER_CHROMIUM_EXECUTABLE` only if using an explicitly chosen system Chromium instead of Playwright's pinned browser; record its version. `--mobile-only` excludes the pre-existing desktop/growth tests. Without `--require-webkit`, missing WebKit installation/dependencies are reported as skipped; with it, unavailable WebKit fails the run. WebKit WebGL cases may still explicitly skip if a capability probe cannot create a context. Chromium Low cases must render actual WebGL or fail, rather than passing in compatibility mode.

### Planned matrix (CSS viewport pixels)

| Profile | Viewport | Chromium forced 2D | Chromium WebGL Low | WebKit forced 2D | WebKit Low if available |
| --- | --- | --- | --- | --- | --- |
| Small phone | 320 × 568 | Yes | — | — | — |
| iPhone portrait | 390 × 844 | Yes | Yes | Yes | Yes |
| Android portrait | 412 × 915 | Yes | — | — | — |
| Compact landscape | 667 × 375 | Yes | — | — | — |
| iPhone landscape | 844 × 390 | Yes | Yes | Yes | Yes |
| Tablet portrait | 768 × 1024 | Yes | — | Yes | — |
| Tablet landscape | 1024 × 768 | Yes | — | Yes | — |

Nine mandatory Chromium cases and up to six WebKit cases. Each traverses the title, help, new-career setup, headquarters, first-run inbox and Mira recommendation, talent, market, sales, negotiation/participant dialogs, detailed deal workspace, management menu, finance workspace and saved-career reload. The suite verifies real touch taps, state changes, actual renderer and frame counters where applicable, layout bounds and overlap, navigation hit targets, and console/page/network errors. Low cases also switch manually to 2D and recover, rotate the emulated viewport, and validate preserved state. Chromium Low includes a CDP touch drag. Intentional vertical scrolling within cards and workspaces is allowed; native keyboard, select-picker, and physical gestures are not simulated as device-level tests. Forced 2D intercepts WebGL context creation rather than only setting a preference.

Results are written to `artifacts/3d-browser/report.json`, with separate case, check and layout counts (`pass`, `fail`, `skip`, `running`), browser version, renderer evidence, geometry, failure stages and browser errors. Per-case pass/failure screenshots are saved beside the report. A failing case is recorded and the remaining cases continue; the command exits nonzero for any failed mandatory case. Report counts reflect checkpoints actually reached; they are not required to match the historical 117. Do not claim full coverage from a partial or skipped run.

### Review-time evidence and remaining release gate

The proposed changes were syntax-checked and the independent synthetic fixture ran on Chromium 144.0.7559.96: seven passed, one WebGL capability check skipped (no context available). WebKit was not installed in the review environment. The full repository could not be materialized there, so no new end-to-end game results are claimed. Run the matrix against the full checkout and review the report before considering the new suite green.

All of the above browser profiles are emulation, not physical iPhone/iPad or Android hardware. Browser-engine compatibility is not GPU, thermal, memory, actual Safari UI, safe-area, or device-touch certification. Before broad release, manually check iPhone Safari and Android Chrome on physical hardware (portrait/landscape, onboarding, negotiation, advisor, renderer preference/fallback, and reload), plus an iPad if available. Record OS/browser versions, device, rendering mode, findings and performance separately. Client-side error telemetry is also outstanding.

---

## Historical implementation notes

## Checks completed during implementation

- All 12 engine test groups and 12 integration test groups passed using the repository source in a V8 test harness with compatibility shims for Node-specific facilities.
- Seven procedural geometry cases passed using actual Three.js r160 geometry, projection and raycasting with mocked WebGL rendering: title, headquarters, talent, negotiations, market, portrait/mobile dimensions and landscape dimensions. Across the cases, 1,673 mesh observations were checked. The reproducible geometry suite is `npm run test:3d`.
- Ten application smoke checks passed using actual application and simulation source with a mocked DOM: world modes, live candidate and rank, enterprise deal, negotiation workspace, and company/roster options.
- Modified JavaScript source parsed successfully.

## Run locally

```sh
npm test
npm run audit
npm run test:3d
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080 in a WebGL-capable browser.

## Remaining acceptance checks

Real GPU/browser rendering, pixel-level visual comparison with the source cinematic demo, performance and memory profiling on physical iOS/Android devices, and touch/navigation testing require a browser with access to the branch. The source-code test harness used for this change did not provide actual GPU rendering. No production deployment or merge has been performed. The headquarters is a fixed procedural waterfront location with limited visible crew slots; it does not yet generate geographically distinct offices or one avatar per employee for arbitrarily large companies.
