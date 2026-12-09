# Immersive Edition verification

## Latest release evidence — v2.1.3 (2026-12-10 WAT)

The 3D branch was merged into main at `1286027` (PR #2) and deployed to the production domain. The Node regression suites passed: 12 engine groups, 12 integration groups, 10 geometry cases, six loading-status host cases and advisor tests. Chromium rendered actual WebGL scenes with software rendering and completed the final mobile audit: 91 compatibility-mode layouts across seven phone/tablet viewports, plus 26 WebGL Low layouts in portrait/landscape. Zero detected collisions and zero final interaction failures. This temporary mobile-audit script was run in the QA sandbox; it is not yet committed as a reproducible suite. The repository contains `tests/browser-3d.mjs` separately. Physical-device Safari/Android GPU performance and client-side error telemetry are outstanding. The historical notes below describe early development, not the current deployment state.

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
