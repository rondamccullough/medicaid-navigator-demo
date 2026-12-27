# Public Medicaid Navigator — Cloudflare production checklist

## Production hosting
- Canonical site: https://radiantmotivenavigator.com/
- Production host: Cloudflare Pages project `radiant-motive-medicaid-prod`.
- GitHub repository: `rondamccullough/medicaid-navigator-demo`.
- Production branch: `public-site-adsense-release-dec-2026`.
- Repository root: `/`; build command: `exit 0`; publish directory: `public-medicaid`.
- The separate Cloudflare migration review project remains an isolated test project.
- Netlify is retired for this public Medicaid site. Do not deploy or configure Netlify.

## Domain and DNS
- Cloudflare zone: `radiantmotivenavigator.com`.
- Apex and `www` are staged as proxied CNAMEs to `radiant-motive-medicaid-prod.pages.dev`.
- The `app` CNAME remains unchanged to preserve the separate Maryland and South Carolina app demos.
- Google Workspace MX, SPF, and DKIM records were imported from the live Squarespace DNS scan and retained.
- DMARC is set to monitoring-only (`p=none`); it does not reject mail.
- Cloudflare Pages production deployment is verified. The remaining activation step is to change the registrar nameservers at Squarespace to the two Cloudflare nameservers below. The Cloudflare zone already contains the apex and www Pages CNAMEs, Google Workspace MX/SPF/DKIM/DMARC records, and the existing app, benefits, and clinics subdomain destinations.
- Before changing nameservers, disable DNSSEC at Squarespace if it is enabled. Do not delete or alter the Google Workspace mail records or the app, benefits, and clinics records. After saving the new nameservers, wait for delegation, then verify the Cloudflare zone is active, both Pages custom domains are active, and HTTPS/canonical redirects work.
- Cloudflare nameservers assigned to the zone: `meiling.ns.cloudflare.com` and `vern.ns.cloudflare.com`.

## Pre-launch and maintenance checks
- Confirm a successful production Pages deployment from the approved release branch.
- Verify homepage, Medicaid hub, guides, each tool page, About, Editorial Standards, Privacy, and Terms.
- Test state selector, next-step builder, hours planner, renewal checklist, and deadline calculator on mobile and desktop.
- Confirm state data and official links are current.
- Confirm HTTPS and canonical redirects for apex and `www`.
- Check `/robots.txt`, `/sitemap.xml`, and `/ads.txt`.
- Verify the canonical root domain in Google Search Console and submit the sitemap if not already done.

## AdSense readiness
- Publisher code for `ca-pub-3511813244755014` is installed in eligible public content pages.
- The 404, Privacy, and Terms pages do not load the AdSense script.
- Approval and revenue are not guaranteed; confirm the live deployment and account status in AdSense after DNS cutover.

## Product boundaries
- Do not change the separate FQHC clinic product.
- Do not modify the Maryland or South Carolina app demos at `app.radiantmotivenavigator.com`.
- HOTMA remains a separate future site and is not part of this Medicaid deployment.


## Cloudflare Pages release note
Production project provisioning is tracked in Cloudflare Pages under `radiant-motive-medicaid-prod`; deploy only after the release branch passes the public-site validation workflow.
