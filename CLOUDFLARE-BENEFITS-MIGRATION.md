# Cloudflare Benefits site migration review

This branch prepares the separate Public Benefits Navigator deployment for Cloudflare Pages.

## Scope
- Preserve the separate Benefits hostname as its own site.
- Preserve the current Medicaid-first Public Benefits Navigator, state selector, browser tools, guides, About, Privacy, Terms and future program registry.
- Keep it separate from the FQHC clinic app and the main public-site Pages project.
- Do not redirect the Benefits hostname to the apex domain.

## Hosting
- Cloudflare Pages test project: `radiant-motive-benefits-test`
- GitHub source: `rondamccullough/medicaid-navigator-demo`
- Review branch: `cloudflare-benefits-migration-review-2026-12`
- Build command: `node scripts/build-cloudflare-benefits.mjs`
- Output directory: `dist-benefits`
- The build preserves the public HTML pages, program data, images, styles, scripts, redirects, robots.txt, sitemap.xml and ads.txt.
- Internal Markdown notes, policy-review reports, documentation and test scripts are excluded from published assets.
- Production deployments are disabled.
- Only the review branch is configured for preview deployment.
- No custom domain is attached; no DNS has been changed.

## Review before cutover
1. Compare the preview with the current Benefits site content and navigation.
2. Verify the state selector, program registry, Medicaid tools, guides, state pages, advertising disclosures, Privacy and Terms.
3. Test all page routes, redirects, 404 handling, mobile layout and keyboard accessibility.
4. Confirm canonical and social metadata for the Benefits hostname before production cutover.
5. Obtain explicit owner approval before adding `benefits.radiantmotivenavigator.com` as a custom domain or changing DNS.

This is a review deployment only. It is not production approval.
