# Radiant Motive hosting and recovery runbook

## Permanent hosting policy

- Netlify is the primary host for `radiantmotivenavigator.com`.
- Cloudflare Pages is the synchronized backup.
- GitHub is the only source of truth.
- Both hosts must serve the same approved release artifact generated from one Git commit SHA.
- Deploy Netlify first. Deploy Cloudflare only after Netlify deployment and smoke checks succeed.
- Never edit production content directly in either hosting dashboard.
- A failed deployment must stop the release. A partially updated backup is marked out of sync; do not switch traffic to it.

## Current project identities

| Role | Project |
|---|---|
| Netlify primary | `luxury-nougat-349ccc` |
| Cloudflare production/backup | `radiant-motive-medicaid-prod` |
| Cloudflare isolated test project | `radiant-motive-medicaid-test` |
| Static site directory | `public-medicaid` |
| Git repository | `rondamccullough/medicaid-navigator-demo` |

The Cloudflare production Pages project currently has the custom domains `radiantmotivenavigator.com` and `www.radiantmotivenavigator.com`. Keep these configured, but do not change DNS or production routing without explicit owner approval.

## Verified configuration snapshot (December 28, 2026)

### Netlify public site

- Site: `luxury-nougat-349ccc`; site ID: `f3b23dea-e88e-4cab-8db7-1369f1e7f3ae`.
- Primary domain: `https://radiantmotivenavigator.com`.
- The latest published production deploy inspected was from branch `public-medicaid-ad-revenue-mvp-2026-11`, commit `3166bfe29c45c95c21cadd056e215ea4c260ba08`.
- The latest inspected Deploy Preview was from `public-site-adsense-release-dec-2026`, commit `9c3209f8ef77050cba6298c4a707eea5bae50c31`.
- The Netlify project API connector did not expose its build settings. Exact configured production branch, base directory, publish directory, build command, and functions directory remain unverified until the authenticated Netlify site API audit in the workflow runs.
- The latest inspected preview processed 45 redirect rules and deployed one function. It did not process header rules.

### Cloudflare Pages production/backup project

- Project: `radiant-motive-medicaid-prod`.
- Git source: `rondamccullough/medicaid-navigator-demo`.
- Production branch: `public-site-adsense-release-dec-2026`.
- Root directory: `/`; destination directory: `public-medicaid`; build command: `exit 0`.
- Production deployments from the connected Git source are currently enabled.
- Custom domains: `radiantmotivenavigator.com` and `www.radiantmotivenavigator.com`.
- Canonical production deployment inspected: commit `6fde674e9e5c5ae64652a1dab26f4fb17dafefaf`.
- The review branch is not included in the configured preview-branch allowlist. Do not assume Git-triggered previews from that branch will run automatically.

### Cloudflare Pages test project

- Project: `radiant-motive-medicaid-test`.
- Git source: `rondamccullough/medicaid-navigator-demo`.
- Configured production branch: `main`, but production deployments are disabled.
- Root directory: `/`; destination directory: `public-medicaid`; build command: `exit 0`.
- Its preview allowlist currently names `cloudflare-migration-review-2026-12`; its path filters include `public-medicaid/**`, `functions/**`, `wrangler.toml`, `CLOUDFLARE-MIGRATION.md`, and `scripts/**`.
- The most recent successful manual test deployment inspected contains review commit `2120fd92a8e4f424535e335dbbb5062b8b348eec`.

### Synchronization gap and next configuration gate

The current Netlify production deployment, Cloudflare production deployment, and Cloudflare test deployment do not yet represent one synchronized release. Cloudflare production's Git-triggered production deployments must be coordinated with or disabled before the production workflow is enabled; otherwise they can race the Netlify-first workflow. Do not change this production setting or DNS until the review pipeline is proven and the owner approves the production release plan.

## GitHub Actions configuration

Add these repository Actions secrets (never commit or paste their values into source code or chat):

- `NETLIFY_AUTH_TOKEN`: Netlify personal access token with deployment access.
- `CLOUDFLARE_API_TOKEN`: Cloudflare API token scoped to the required Pages deployment permissions.

Add these repository Actions variables:

- `NETLIFY_SITE_ID`: the existing public-site Netlify site ID.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.
- `CLOUDFLARE_PAGES_TEST_PROJECT`: `radiant-motive-medicaid-test` for review runs.

The review workflow is manual and must be run from `adsense-privacy-crawler-seo-review-dec-2026`. It validates the source, stamps the Git commit and artifact digest into `release-manifest.json`, deploys to Netlify first, checks the Netlify URL, then deploys the same directory to the Cloudflare test project and verifies the same commit and digest.

The GitHub connector used for this project cannot create or read Actions secret values. A repository administrator must add the two secret values through GitHub Settings → Secrets and variables → Actions. Do not send the tokens through ChatGPT.

## Review release procedure

1. Review the proposed GitHub branch and its checks.
2. Confirm all required Actions secrets and variables exist.
3. Open GitHub Actions → Synchronized hosting review deployment.
4. Select Run workflow and choose branch `adsense-privacy-crawler-seo-review-dec-2026`.
5. Require the workflow to finish successfully.
6. Confirm the Netlify and Cloudflare preview URLs both serve the same `release-manifest.json` Git commit and artifact SHA-256.
7. Manually inspect the homepage, privacy, about, Maryland and South Carolina state pages, `ads.txt`, and `robots.txt`.
8. Do not promote either host to production as part of a review run.

## Production release gate

Production deployment is not enabled by the review workflow. Before production automation is activated:

- Verify Netlify's connected repository, production branch, base directory, publish directory, build command, functions directory, and deploy-context settings in the Netlify dashboard.
- Decide and document how Netlify's Git auto-publishing is prevented from racing the GitHub Actions release workflow.
- Configure a protected GitHub Environment named `production` with required human approval.
- Configure the production Cloudflare project to accept only the approved release process; prevent independent Git-triggered production deploys from racing the Netlify-first sequence.
- Ensure both production deploys use the same artifact directory and release manifest.
- Confirm the exact same commit SHA and artifact digest on both hosts.
- Obtain explicit owner approval before the first production cutover or DNS change.

## Netlify outage / Cloudflare recovery

This is a controlled manual failover procedure. It is not automatic DNS failover.

1. **Declare the incident.** Confirm Netlify is unavailable or materially impaired. Record the time and affected URLs.
2. **Freeze releases.** Stop new production deployments. Do not allow a new Cloudflare deployment from a different commit.
3. **Verify backup freshness.** Check the latest Cloudflare production deployment and its `release-manifest.json`. It must match the last approved Netlify production commit and artifact digest. If it does not match, do not route users to it.
4. **Check backup health.** Verify homepage, privacy, about, state guides, assets, redirects, `ads.txt`, `robots.txt`, HTTPS and expected response codes on the Cloudflare production hostname.
5. **Authorize traffic switch.** Obtain explicit owner approval before changing DNS. Preserve all mail-related DNS records (MX, SPF, DKIM, DMARC) and unrelated records.
6. **Switch web traffic only.** In the authoritative DNS provider, change only the apex and `www` web records to the already-verified Cloudflare Pages custom-domain configuration. Do not alter nameservers or mail records. Use the pre-incident DNS snapshot and provider's current target/flattening requirements; do not guess target values.
7. **Verify failover.** Test apex and `www` over HTTPS from more than one resolver/network. Confirm certificates, canonical redirects, page content, forms/functions if applicable, and crawler files.
8. **Communicate and monitor.** Record the DNS changes and monitor errors, traffic, and content integrity.
9. **Return to Netlify only after recovery.** Verify Netlify is healthy and redeploys the exact approved commit. Confirm both hosts match again.
10. **Obtain approval for DNS restoration.** Switch apex and `www` back to Netlify's verified DNS targets. Recheck HTTPS and redirects.
11. **Close the incident.** Record start/end times, commit SHA, deployment IDs, DNS changes, validation results, and any corrective actions.

Never delete the Cloudflare Pages project or its custom-domain configuration during an outage. Never change MX, SPF, DKIM, or DMARC records as part of web failover.
