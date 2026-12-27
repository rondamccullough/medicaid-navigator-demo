# Cloudflare migration — public Medicaid site

This is a separate migration candidate for the public website only.

## Source and scope
- Source branch: `public-medicaid-ad-revenue-mvp-2026-11`
- Migration branch: `cloudflare-migration-review-2026-12`
- Static asset root: `public-medicaid/`
- Cloudflare Worker: `cloudflare/worker.js`
- Maryland and South Carolina app demos are outside this migration.

## Hosting design
Cloudflare Workers Static Assets serves the existing `public-medicaid/` directory.
Wrangler's `404-page` behavior preserves real 404 responses for unknown paths.
The Cloudflare-compatible `public-medicaid/_redirects` preserves path-level legacy URLs.
Hostname redirects (www and legacy benefits host) are intentionally deferred until the
domain is present in a Cloudflare zone and must be implemented as Cloudflare Redirect Rules.

## Netlify function compatibility
The only Netlify Function in the repository is `netlify/functions/log-event.js`.
It currently returns HTTP 410 and explicitly disables clinic reporting. The Worker
preserves that response at both the legacy Netlify function path and `/api/log-event`.
It does not collect, transmit, or persist visitor or patient data.

## Deploy a test version
From this branch, with Wrangler authenticated to the intended Cloudflare account:

```sh
npx wrangler deploy --config wrangler.toml
```

The test deployment uses a workers.dev hostname and does not require changing DNS.
Do not add a production custom domain or edit DNS as part of this test.

## Production cutover — not authorized by this branch
Before cutover:
1. Add `radiantmotivenavigator.com` to the correct Cloudflare account and confirm nameservers.
2. Preserve all Google Workspace MX/TXT records and verify mail delivery.
3. Add Cloudflare Redirect Rules for `www` and `benefits` to the canonical apex host.
4. Verify every route, redirect, 404, static asset, and the disabled event endpoint on workers.dev.
5. Record existing DNS records and keep Netlify available for rollback.
6. Obtain explicit owner approval before changing DNS or attaching the production hostname.

Never change the separate FQHC deployment or the Maryland/South Carolina app demos.
