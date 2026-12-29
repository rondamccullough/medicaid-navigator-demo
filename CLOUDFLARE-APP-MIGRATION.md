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
- `functions/api/log-event.js` preserves the disabled API endpoint.
- `functions/.netlify/functions/log-event.js` preserves the legacy function URL during compatibility testing.
- Both function routes return HTTP 410 and do not collect, transmit, or store visitor or patient data.

## Required review before cutover
1. Confirm the Cloudflare preview serves the Maryland home page and South Carolina page.
2. Verify query-string clinic previews, language controls, state data JSON, logos, favicon, and all linked assets.
3. Verify both event endpoints return HTTP 410 with no data collection.
4. Test keyboard navigation, mobile and desktop layouts, and browser console/network errors.
5. Confirm no Netlify-only function, redirect, or build behavior remains necessary.
6. Obtain explicit owner approval before adding `app.radiantmotivenavigator.com` as a custom domain or changing DNS.

This is a review deployment only. It is not production approval.
