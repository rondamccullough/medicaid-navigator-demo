# Cloudflare app migration review

This branch prepares an isolated Cloudflare Pages preview for the existing Maryland and South Carolina app demos.

## Scope
- Preserve the Maryland guide at `/`.
- Preserve the South Carolina guide at `/sc`.
- Preserve existing static assets and state data paths.
- Preserve the clinic-reporting endpoints as disabled HTTP 410 responses.
- Do not change app content or policy logic as part of the hosting migration.

## Hosting
- Cloudflare Pages test project: `radiant-motive-app-test`
- GitHub source: `rondamccullough/medicaid-navigator-demo`
- Review branch: `cloudflare-app-migration-review-2026-12`
- Build command: `exit 0`
- Output directory: repository root
- Production deployments are disabled.
- Only the review branch is configured for preview deployment.
- No custom domain is attached; no DNS has been changed.

## Routing and functions
- `_redirects` preserves `/sc` and the existing root-level clinic preview routes.
- `functions/api/fqhc-api.js` routes organizational inquiry, LOI retrieval/signing, evaluation access and Stripe checkout to the Cloudflare Pages Function implementation in `functions/_lib/fqhc-api.js`.
- `functions/api/log-event.js` returns HTTP 410 and does not collect, transmit, or store visitor or patient data.
- Both Maryland and South Carolina forms call `/api/fqhc-api`; no Netlify function URL is required.
- The backend requires secure Cloudflare configuration for `APPS_SCRIPT_URL`, `APPS_SCRIPT_SHARED_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and `ADMIN_TOKEN`. `APP_ORIGIN` and `ALLOWED_ORIGINS` are preview/production origin settings. These values are not stored in GitHub.

## Required review before cutover
1. Confirm the Cloudflare preview serves the Maryland home page and South Carolina page.
2. Verify query-string clinic previews, language controls, state data JSON, logos, favicon, and all linked assets.
3. Verify both event endpoints return HTTP 410 with no data collection.
4. Test keyboard navigation, mobile and desktop layouts, browser console/network errors, FQHC API validation, and the disabled reporting endpoint.
5. Add and verify all required backend variables and secrets in Cloudflare; test Apps Script and Stripe in test mode before production.
6. Obtain explicit owner approval before adding `app.radiantmotivenavigator.com` as a custom domain or changing DNS.

This is a review deployment only. It is not production approval.
