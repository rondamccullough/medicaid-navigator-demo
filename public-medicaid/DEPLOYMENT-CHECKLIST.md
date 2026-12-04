# Public Benefits Navigator — deployment checklist

## Selected host
- Canonical primary: https://radiantmotivenavigator.com/
- Medicaid hub: https://radiantmotivenavigator.com/medicaid/
- `www.radiantmotivenavigator.com` redirects to the canonical primary domain.
- Legacy `benefits.radiantmotivenavigator.com` remains an alias that redirects to the canonical primary domain.
- The optional `medicaid.radiantmotivenavigator.com` alias is not required for the current deployment.

## Keep the two products separate
The public-benefits site is a separate Netlify deployment. Do not change the existing FQHC site's Netlify project, production branch, domain, or build settings.

## Existing Netlify build settings
- Netlify site: `luxury-nougat-349ccc`
- Repository: `rondamccullough/medicaid-navigator-demo`
- Production branch: `public-medicaid-ad-revenue-mvp-2026-11`
- Base directory: repository root (blank/default)
- Build command: blank
- Publish directory: `public-medicaid`
- Static HTML/CSS/JavaScript; no Node build, database, server, or patient-data service is required.

## Domain and DNS
The root domain is the canonical host. The `www` host redirects to it, and the legacy `benefits` host is retained as an alias that redirects to it. Do not change the existing Google Workspace MX/TXT records. The optional `medicaid` host alias is not needed for AdSense or the current canonical setup.

## Pre-launch and maintenance checks
- Open the homepage, Medicaid hub, guides, each tool page, About, Editorial Standards, Privacy, and Terms.
- Test the state selector and next-step builder.
- Test the hours planner, renewal checklist, and deadline calculator on mobile and desktop.
- Confirm that state data and official links are current.
- Confirm HTTPS works for the canonical domain and its configured aliases.
- Check `/robots.txt` and `/sitemap.xml`.
- Verify the canonical root domain in Google Search Console and submit the sitemap if not already done.
- If setting `PUBLIC_MEDICAID_SITE_URL` for the social workflow, use `https://radiantmotivenavigator.com/`.

## AdSense readiness
- Three homepage advertising placements are reserved for direct Medicaid-aligned sponsors; Google AdSense Auto Ads remains separately installed.
- The homepage state directory has direct official agency URLs for all 50 states and Washington, D.C.
- The exact publisher code for `ca-pub-3511813244755014` is installed directly in the `<head>` of all 12 public-benefits content pages.
- The 404, Privacy, and Terms pages do not load the AdSense script.
- Old references to `adsense-loader.js` were removed from eligible pages; the legacy file remains unused.
- The FQHC Clinic Track deployment was not changed.
- Code is committed to production branch `public-medicaid-ad-revenue-mvp-2026-11` (latest commit: `739a53719b006e29e12c36797dca4227dcc863fd`).
- Confirm the latest Netlify deployment is published and inspect the live page source before clicking Verify in AdSense.
- `ads.txt` is present at the public-site root with the Google seller record for publisher `ca-pub-3511813244755014`. Verify it resolves at `https://radiantmotivenavigator.com/ads.txt` after deployment.

Follow `ADSENSE-SETUP.md` for the owner-side AdSense account connection, live deployment check, site verification, review, Auto Ads, consent, privacy disclosures, and optional recommended `ads.txt` setup. Approval and revenue are not guaranteed.
