# Contributing to Startup Manager 2027

Thank you for helping build Startup Manager. Founders all over the world play it, and contributions from anywhere are welcome: bug fixes, accessibility, performance, sound, art, new districts and characters, documentation and tests.

## Before you start

1. **Read [SPEC.md](SPEC.md).** It is the single source of truth for what the game does. If your change alters a rule, the spec changes in the same pull request.
2. **Open an issue first** for anything bigger than a small fix, so we can agree on the approach before you spend time on it.
3. **Sign the CLA.** The first time you open a pull request, a bot asks you to sign the [Contributor License Agreement](CLA.md) by posting a comment. It takes one minute and covers all your future contributions.

## What needs an owner decision first

These areas decide fairness, money and security. Pull requests that change them without an approved issue will be closed, however good the code is:

- Founder League scoring, rules and the server (`server/`, `wrangler.json`, `dist/league*.js`)
- Accounts, sign-in, cloud saves and anything that handles personal data
- Game economics and balance constants in `dist/engine.js` (prices, salaries, valuation, equity rules)
- Prizes, sponsorship, analytics and privacy text

Everything else (UI, 3D, sound, accessibility, docs, tests, bug fixes) is open for direct pull requests.

## Set up

The game is buildless: plain ES modules in `dist/`, served as static files, with a Cloudflare Worker in `server/`.

```bash
git clone https://github.com/<your-fork>/startup-manager.git
cd startup-manager
npm ci                     # Node 22
npx serve dist             # or any static server, then open the printed URL
npm test                   # core engine suite
npm run verify:release     # the full release gate (needs Playwright for browser checks)
```

Browser checks need Chromium: `npm install --no-save playwright@1.58.2 && npx playwright install chromium`.

## How we work

- **Branch from `main`** and open your pull request against `main`. `main` is what deploys to https://startupmanager.app/.
- **One change per pull request.** No drive-by refactors or renames.
- **Test first.** A bug fix includes a test that fails before the fix and passes after. A feature includes tests for its rules.
- **Keep the gate green.** `npm run verify:release` must pass. CI runs it on every pull request with no secrets.
- **Log it.** Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md), written for players.
- **Offline cache.** If you add or rename a file in `dist/`, run `npm run build:offline` so the service worker knows about it.
- **Plain English** in the game and the docs: short sentences, no em dashes, no jargon a first-time founder would not know.
- **Accessibility is not optional.** Everything works with a keyboard, at 360 px wide, with reduced motion and with a screen reader.

## Pull request checklist

- [ ] The issue is linked (or the change is small)
- [ ] Tests added or updated, and `npm run verify:release` passes
- [ ] CHANGELOG.md updated; SPEC.md updated if a rule changed
- [ ] Checked on a phone-sized screen
- [ ] CLA signed

## Reporting security problems

Do not open a public issue. Follow [SECURITY.md](SECURITY.md).

## Licence and name

Code is licensed under the [GNU AGPL v3.0](LICENSE). The Startup Manager name and logo are not covered by that licence: see [TRADEMARKS.md](TRADEMARKS.md). Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
