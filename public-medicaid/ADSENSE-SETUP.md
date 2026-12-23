# AdSense and Medicaid public-site release record

## Site scope
- Canonical public website: https://radiantmotivenavigator.com/
- Public-site content is Medicaid-only.
- The separate FQHC Clinic Track and state evaluation demos are not part of this public information website.
- Netlify publish directory recorded for this site: `public-medicaid`.
- Current release-candidate branch: `public-site-adsense-release-dec-2026`. Earlier PR #22 was merged on December 13, 2026 into the documented Netlify production branch; later changes on this release candidate still require promotion and live verification.
- Existing documented Netlify production branch: `public-medicaid-ad-revenue-mvp-2026-11`. Do not assume the release-candidate branch is live.

## Publisher code
The supplied publisher code is present in the homepage and selected editorial/content pages:
`ca-pub-3511813244755014`.

The code's presence in GitHub does not prove that the latest branch is deployed, that Google has verified ownership, or that AdSense has approved the site. Confirm the live page source and deployment status before relying on this record.

## Public-site content cleanup (December 3, 2026)
- Homepage and program directory narrowed to Medicaid.
- Non-Medicaid expansion references removed from the Medicaid hub.
- About page rewritten around the Medicaid-only resource.
- Privacy notice revised to disclose the presence of Google AdSense code and potential advertising technologies without claiming that ads are currently served.
- Terms and disclaimer narrowed to Medicaid.
- Editorial standards rewritten to prioritize CMS and official state Medicaid agency sources.
- Guide library replaced with individual Medicaid guide pages covering policy updates, renewals, notices, and state agency resources.
- Sitemap refreshed for the Medicaid-only content structure.

## Items that require live/account verification
1. Confirm Netlify deployed the intended branch and publish directory.
2. Open the live homepage and content pages; inspect source to confirm the publisher code is in the page head.
3. Check that the canonical domain in AdSense is the root domain and the account's site status is accurate.
4. Review AdSense policy center and site review status. A code installation is not approval.
5. Review Auto Ads preview on desktop and mobile. Disable placements that obscure navigation, interfere with interactive tools, or make official links appear to be ads.
6. Confirm any required privacy messaging/consent configuration for the site's actual audience and traffic locations.
7. Confirm `https://radiantmotivenavigator.com/ads.txt` returns the Google seller record `google.com, pub-3511813244755014, DIRECT, f08c47fec0942fa0`.
8. Test every navigation link, calculator, state selector, guide, and legal page after deployment.

## Homepage advertising inventory (December 4, 2026)
- Three homepage spaces are reserved for direct Medicaid-aligned advertisers.
- Google AdSense Auto Ads code remains installed separately from the direct-sponsor spaces.
- The homepage's redundant tool-card section was removed; the interactive Medicaid guide, concise learning-center links, and state directory remain.
- All 50 states and Washington, D.C. have direct official agency URLs in the state directory data.

## Important safeguards
- Do not state that Google approved the site until AdSense reports approval.
- Do not click the site's own ads or encourage visitors to click ads.
- Do not put ads on legal-policy pages or 404 pages.
- Do not claim privacy, cookie, analytics, or consent behavior that has not been checked against the live configuration.
- A cleaner site can improve clarity but cannot guarantee AdSense approval or revenue.


## Release candidate status (December 22, 2026)
The 50-state public-site candidate is maintained on `public-site-adsense-release-dec-2026` in pull request #25, which targets the Netlify production branch `public-medicaid-ad-revenue-mvp-2026-11`. PR #22 was merged on December 13, 2026; it is not the current draft. PR #25 remains a separate release candidate until its validation, preview, and production checks are complete. The latest production deploy is a different commit on the production branch; do not describe PR #25 content as live until the Netlify production deployment confirms it.

The publisher/update statement is present in the release candidate homepage, About, Privacy, Contact, and Editorial Standards pages. The editorial-process page was reviewed December 22, 2026. The Privacy Notice and Terms were also refreshed December 22, 2026. This review does not update or certify underlying state policy data.

The state transition tracker still has a recorded source-review date of November 27, 2026. It is stale for a December 22 release and must be rechecked against current official CMS and state agency sources before presenting state transition statuses as current. Do not change `last_reviewed` or individual `reviewed_on` values until the corresponding records and source links have actually been revalidated. A validation warning is now emitted when the tracker review date is more than 14 days old; the warning is intentional and must not be bypassed by changing dates without source review.


## Advertiser screening and legal review
- Keep direct sponsorship clearly labeled and visually separate from editorial guidance, state agency links, and browser tools.
- Do not accept sponsor payment for eligibility referrals, applications, member data, or guaranteed enrollment.
- Before accepting advertising from a health plan, Medicare Advantage organization, broker, agent, or enrollment assister, obtain qualified legal/compliance review of applicable federal and state Medicaid/Medicare marketing, broker, referral, and beneficiary-inducement rules. This repository checklist is not a legal opinion.
- Sponsors must not receive information entered into browser tools or influence policy content, source selection, or eligibility explanations.
- Keep one modest sponsor inquiry placement on the homepage; do not publish empty "placement available" boxes as if they were active advertisements.


## Editorial ownership disclosure (December 15, 2026)
- The homepage, About page, Privacy Notice, Contact page, and Editorial Standards identify Radiant Motive LLC as publisher/operator under the direction of RM McCullough.
- Editorial Standards describe the source-based update process: monitor federal statutes/CMS/state agency materials, verify and distinguish federal/state requirements, revise affected content, record review dates where available, and process corrections.
- Public website and related clinic/investor documents use `contact@radiantmotivenavigator.com` with a lowercase initial `c`.
- Automated validation checks the named owner, update-process disclosure, and lowercase email on the principal public trust pages.


## Content expansion and editorial controls (December 23, 2026)
- Added ten standalone, source-linked Medicaid articles covering community-engagement applicability, exclusions, qualifying activities, self-employment records, the optional hold-harmless period, six-month renewals, retroactive coverage, fair hearings, dual eligibility, and coverage alternatives.
- The Guides hub, canonical redirects, and XML sitemap include the new articles.
- Removed the homepage's empty "Sponsored placement available" inventory placeholder. AdSense code installation is not approval and does not establish that ads are being served.
- Privacy wording now explains visitor choices without claiming that a consent banner or consent-management platform is installed.
- The state transition tracker retains its actual November 27, 2026 review date. Its freshness warning is intentional; do not change the date until every affected state record has been checked against current official sources.
- Automated validation checks the new article files, sitemap entries, and clean routes. It no longer requires unverified early-implementation claims for selected states.

## Reusable HOTMA content template
The Medicaid editorial architecture is intended as a structural template only for a separate HOTMA public information site. Do not mix HOTMA content into the Medicaid site. The reusable schema and adaptation notes are in `docs/REUSABLE-PUBLIC-BENEFITS-GUIDE-TEMPLATE.md` and `docs/HOTMA-SITE-STARTER.md`.
