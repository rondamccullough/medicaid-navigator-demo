# Cloudflare migration — public Medicaid site

This is a separate migration candidate for the public website only.

## Source and scope
- Source branch: `public-medicaid-ad-revenue-mvp-2026-11`
- Migration branch: `cloudflare-migration-review-2026-12`
- Cloudflare test project: `radiant-motive-medicaid-test`
- Static asset root: `public-medicaid/`
- Pages Functions root: `functions/`
- Maryland and South Carolina app demos are outside this migration.

## Hosting design
The existing Cloudflare Pages test project is connected to the same GitHub repository.
It publishes `public-medicaid/` and creates preview deployments only; production deployments
are disabled. `wrangler.toml` declares `pages_build_output_dir = "./public-medicaid"`
so Wrangler and Pages use the same output directory.
The Cloudflare-compatible `public-medicaid/_redirects` preserves path-level legacy URLs.
Hostname redirects (www and legacy benefits host) are deferred until the domain is present
in a Cloudflare zone; configure those as Cloudflare Redirect Rules, not in `_redirects`.

## Netlify function compatibility
The only Netlify Function in the repository is `netlify/functions/log-event.js`.
It currently returns HTTP 410 and explicitly disables clinic reporting. The Pages Functions
at `/.netlify/functions/log-event` and `/api/log-event` preserve that HTTP 410 response.
They do not collect, transmit, or persist visitor or patient data.

## Test deployment
The Cloudflare Pages test project is `radiant-motive-medicaid-test`.
It is Git-connected to `rondamccullough/medicaid-navigator-demo`, uses
`public-medicaid/` as its output directory, and has production deployments disabled.
The Cloudflare Pages project is configured to create preview deployments for commits on this migration-review branch. Production deployments remain disabled. Its `pages.dev` URL is for testing only; it is not the production domain.

## Production cutover — not authorized by this branch
Before cutover:
1. Add `radiantmotivenavigator.com` to the correct Cloudflare account and confirm nameservers.
2. Preserve all Google Workspace MX/TXT records and verify mail delivery.
3. Add Cloudflare Redirect Rules for `www` and `benefits` to the canonical apex host.
4. Verify every route, redirect, 404, static asset, and both disabled event endpoints on the
   Cloudflare preview URL using an independent HTTP/browser check.
5. Record existing DNS records and keep Netlify available for rollback.
6. Obtain explicit owner approval before changing DNS or attaching the production hostname.

Never change the separate FQHC deployment or the Maryland/South Carolina app demos.

## Automated checks
Run `node scripts/validate-cloudflare-migration.mjs` locally or use the
`Cloudflare migration validation` GitHub Actions workflow. This checks all 51
state pages and records, required public assets, redirects, sitemap, advertising
files, browser scripts, Wrangler Pages configuration, and both disabled function routes.
