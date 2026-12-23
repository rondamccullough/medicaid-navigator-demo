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
- Pull request #22 was merged on December 13, 2026 into `public-medicaid-ad-revenue-mvp-2026-11`. Subsequent candidate changes are being prepared on `public-site-adsense-release-dec-2026`; they are not live merely because CI passes.
- Before production, review the PR and its deploy preview, then deliberately update the Netlify production branch to the approved release commit (or merge through the agreed release process). Confirm the resulting production deployment is published and inspect live page source before clicking Verify in AdSense.
- `ads.txt` is present at the public-site root with the Google seller record for publisher `ca-pub-3511813244755014`. Verify it resolves at `https://radiantmotivenavigator.com/ads.txt` after deployment.

Follow `ADSENSE-SETUP.md` for the owner-side AdSense account connection, live deployment check, site verification, review, Auto Ads, consent, privacy disclosures, and optional recommended `ads.txt` setup. Approval and revenue are not guaranteed.


## Release candidate control (December 13, 2026)
- Release branch: `public-site-adsense-release-dec-2026`.
- Earlier release PR #22: merged December 13, 2026 into `public-medicaid-ad-revenue-mvp-2026-11`. The current release branch contains later updates and must still be reviewed and promoted through the documented release process.
- Validation workflow checks local state data, page files, sitemap routes, trust-page presence, privacy disclosures, publisher seller record, and browser-script syntax. It does not prove that the live domain is reachable, that external agency links work, that Netlify deployed the branch, or that AdSense approved the site.
- The state-transition tracker currently records November 27, 2026 as its last review. Treat state-election/status labels as provisional until each record is checked against a current official CMS or state source. Do not silently change the review date without doing that research.
- Owner-side release sign-off remains required for the Netlify deploy preview, mobile/keyboard/screen-reader review, live canonical redirects, `ads.txt`, Search Console, AdSense site status, and applicable consent configuration.
- Editorial responsibility is disclosed on the homepage, About page, and Editorial Standards page: Radiant Motive LLC maintains the website under the direction of RM McCullough. The editorial page describes source monitoring, verification, revision, review dating, and corrections.
- Do not change the separate FQHC site, Maryland app demo, or South Carolina app demo as part of this release.
