# Radiant Motive Public Benefits Navigator

A public-facing utility website separate from the paid FQHC Clinic Track. Medicaid is the first interactive program module. The program registry is configuration-driven so SNAP, Housing Choice Vouchers (Section 8), veterans' benefits, and additional public programs can be added over time.

## Current architecture
- index.html: responsive public Medicaid homepage, guided next-step builder, state selector, concise guide links, nationwide state directory, and reserved advertising placements.
- programs.json: program registry, official resource links, and rollout status. Add future programs here without rebuilding the homepage layout.
- state-status.json: state-level Medicaid announcement records, source links, summaries, review dates, and direct official agency URLs for all 50 states plus Washington, D.C.
- app.js: homepage rendering and Medicaid next-step builder. No backend, user account, or patient data store.
- tool-pages.js: browser-only logic for the original activity planner, renewal checklist, and notice deadline calculator.
- extra-tools.js: browser-only logic for the weekly-to-monthly hours converter, income frequency converter, notice response planner, and agency call preparation sheet.
- AdSense publisher code for `ca-pub-3511813244755014` is installed on eligible content pages. Three homepage ad spaces are reserved for direct sponsors; Google Auto Ads can operate separately. The `ads.txt` seller record is included at the public-site root; the old `adsense-loader.js` file is unused.
- Focused search landing pages: `medicaid-80-hour-tracker.html`, `medicaid-renewal-checklist.html`, `medicaid-notice-deadline-calculator.html`, `medicaid-hours-converter.html`, `medicaid-income-converter.html`, `medicaid-notice-action-planner.html`, and `medicaid-call-prep.html`.
- styles.css and components.css: responsive visual system, accessible controls, and print layout.
- guides.html: original Medicaid educational content and official references.
- about.html, editorial-policy.html, privacy.html, terms.html: trust, source, privacy, and use disclosures.
- ADSENSE-SETUP.md: owner-side AdSense deployment verification, site review, Auto Ads, consent, privacy, and `ads.txt` steps.
- ../social-bot/: approval-first social post generator; it creates draft content and does not publish to social networks.

## Utility tools in the current Medicaid module
1. State status lookup: shows the independent tracker's status, source links, review date, CMS state-specific page, and official Medicaid agency directory.
2. Next-step builder: creates a general checklist for preparation, notices, renewals, applications, or questions about applicability.
3. Monthly activity planner: totals user-entered hours across activity categories and displays the 80-hour planning reference, plus the earnings and education pathways currently described in CMS public guidance.
4. 80-hour planner page: standalone version of the monthly activity planner.
5. Hours converter: converts weekly, biweekly, twice-monthly, or monthly hours into a monthly estimate.
6. Income frequency converter: converts gross pay frequency into a monthly and annual estimate; it is not an eligibility calculator.
7. Renewal checklist: tracks common preparation steps and supports printing.
8. Notice deadline calculator: counts calendar days to the date entered by the visitor; it is not a legal deadline calculator.
9. Notice response planner: creates a general checklist based on the notice topic.
10. Agency call preparation sheet: builds a topic-specific list of questions to consider before calling.

The planner and calculator run only in the visitor's browser. The values are not transmitted to Radiant Motive or stored on a server. They are not eligibility, compliance, or deadline determinations.

## Program expansion
The programs.json registry currently contains:
- Medicaid — interactive module.
- SNAP — official USDA links; interactive module planned.
- Housing Choice Vouchers / Section 8 — official HUD links; interactive module planned.
- Veterans' benefits — official VA links; interactive module planned.

For each additional module, add a program record and its own verified content, source hierarchy, state/local routing, and tools. Do not reuse Medicaid rules or data fields for SNAP, housing, or veterans' programs.

## Medicaid state data
The initial state dataset is a partial research tracker. It distinguishes announced participation, announced intent, no election verified, a state-reported decision not to participate, and a current CMS state-page statement that the requirement does not apply. It is not a complete CMS approval database or a determination that the requirement applies to every Medicaid member in a state. Each record includes a CMS state-specific page URL. Always open that official page and the state agency's instructions. Never convert an unverified record to another status without a reliable official source and a new review date.

## Privacy and product boundaries
- Do not add patient names, Medicaid IDs, Social Security numbers, diagnoses, detailed income records, benefit documents, or other sensitive personal data.
- Do not add document uploads, eligibility determinations, application submissions, or patient accounts to this public MVP.
- The public utility site is not the FQHC Clinic Track and does not contain the paid clinic subscription flow.
- Official government websites remain the place for applications, notices, decisions, and submissions.

## Production domain and deployment

**Canonical public address:** https://radiantmotivenavigator.com/  
**Medicaid hub:** https://radiantmotivenavigator.com/medicaid/

The public-benefits site is a separate Netlify deployment from the FQHC Clinic Track. The primary custom domain is `radiantmotivenavigator.com`; `www.radiantmotivenavigator.com` redirects to the primary domain. The legacy `benefits.radiantmotivenavigator.com` host is retained as an alias and redirects visitors to the canonical root domain. The optional `medicaid.radiantmotivenavigator.com` alias is not required for the current setup.

### Existing Netlify deployment

- Netlify site: `luxury-nougat-349ccc`
- Repository: `rondamccullough/medicaid-navigator-demo`
- Production branch: `public-medicaid-ad-revenue-mvp-2026-11` (do not use `main`; that branch contains the separate FQHC experience).
- Base directory: repository root (blank/default).
- Build command: blank.
- Publish directory: `public-medicaid`.
- Static HTML/CSS/JavaScript; no server build is required.

Do not change the existing FQHC Netlify project, production branch, domain, or build settings. Do not alter Google Workspace MX/TXT records when managing domain DNS.

### Search readiness

- `robots.txt` and `sitemap.xml` use the canonical root domain.
- Public HTML pages use canonical URLs on `radiantmotivenavigator.com`.
- Verify the root domain property in Google Search Console and submit `https://radiantmotivenavigator.com/sitemap.xml` if that has not already been completed.
- If setting the social workflow repository variable `PUBLIC_MEDICAID_SITE_URL`, use `https://radiantmotivenavigator.com/`.

## Social distribution
The social generator is approval-first. It creates drafts from the state dataset; it does not authenticate to, or publish on, Facebook, Instagram, LinkedIn, Pinterest, or X. Platform publishing requires separate authorized developer apps, tokens, account permissions, and secure secret handling.
