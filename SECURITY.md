# Security policy

Startup Manager handles player accounts, cloud saves and competition results. Please report security problems privately.

## How to report

Use GitHub's private reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Include what you found, the steps to reproduce it and the impact you expect. Please do not open a public issue, test against other players' accounts or data, or run load and denial-of-service tests against https://startupmanager.app/.

We aim to acknowledge reports within 3 days and to agree a fix and disclosure date with you. Reports made in good faith under this policy are welcome and we will credit you if you wish.

## In scope

The game at https://startupmanager.app/, its `/api/` endpoints, sign-in, cloud saves, the Founder League and the code in this repository.

## Never commit secrets

Keys, tokens and credentials go in Cloudflare secrets, never in Git, issues or pull requests. If you find one in the history, report it privately.
