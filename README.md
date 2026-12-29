# Radiant Motive Navigator — Maryland Medicaid Preview

A browser-based, non-clinical navigation guide for Maryland Medicaid members, applicants, clinics and community helpers.

## Product purpose

Radiant Motive Navigator organizes public program information into guided pathways so people can:
- Understand common Medicaid notices and upcoming policy changes.
- Review possible state-listed exception pathways without receiving an eligibility determination.
- Understand how to follow official proof and renewal instructions.
- Find Maryland Health Connection and local enrollment assistance.
- Locate Maryland Medicaid appeal information.

The product is designed as a reusable navigation layer: a stable guided-workflow experience with program-specific content that can be reviewed and updated as official rules change.

## Current preview scope

- English, Spanish, Chinese, Korean and Vietnamese language controls. Detailed content is not fully translated in every language; the interface displays a notice when a language is selected.
- Guided member, clinic/provider and employer pathways.
- Maryland county assistance directory.
- Clinic-branded preview routes for configured demonstration organizations.
- Clinic branding is a display-only preview, not an endorsement, authenticated tenant, or private workspace.
- Public patient-level analytics and clinic reporting are disabled.
- No login, EHR integration, automated SMS delivery, document upload, eligibility transaction or state submission.

## Preview routes

Configured clinic aliases can be used as a query parameter:
- `?clinic=bmsi` or `?clinic=Baltimore+Medical+System`
- `?clinic=chase-brexton`
- `?clinic=cci-health`
- `?clinic=total-health-care`
- `?clinic=choptank-health`

An optional `clinic_name` parameter changes the display label only when a configured clinic ID is present. Example:
`?clinic=bmsi&clinic_name=Sample%20Clinic`

For a prospect name that is not one of the configured demo organizations, use the display-only preview:
`?clinic=preview&clinic_name=Prospective%20Clinic`

The generic preview does not create a tenant, private workspace or endorsement. The `?debug=true` parameter displays the simulated developer panel. It does not enable patient-level analytics.
For a South Carolina clinic-branded, display-only preview, append the same parameters to the state route: `/sc?clinic=preview&clinic_name=Prospective%20Rural%20Clinic`. This changes the display label only; it does not create a tenant, private workspace, endorsement or integration.

## Privacy and use boundaries

The preview does not request names, Medicaid IDs, diagnoses, health details or document uploads. The website host may process standard technical information such as IP address, browser/device details and request timestamps. Do not enter patient information.

The reporting function intentionally returns HTTP 410 and does not forward events. Do not reactivate it until authenticated access, rate limiting, retention controls, a documented data flow and clinic approval are in place.

The absence of patient-entered identifiers does not establish that HIPAA does not apply or that a Business Associate Agreement is unnecessary. Each clinic must assess the intended use and data flow with its privacy/security team and counsel.

## Policy maintenance

Policy content is general information, not legal advice or an eligibility determination. Maryland Health Connection and Maryland Medicaid are authoritative for individual eligibility, notices and deadlines. Review official guidance before each release and record the content review date.

## Go-to-market materials

- [Clinic one-pager](CLINIC-ONE-PAGER.md)
- [Security and privacy fact sheet](SECURITY-AND-PRIVACY-FACT-SHEET.md)
- [30-day pilot plan](30-DAY-PILOT-PLAN.md)
- [Go-to-market plan](GO-TO-MARKET-PLAN.md)

## Deployment

The app is configured for Cloudflare Pages static hosting. The Maryland experience is served from `/` and South Carolina from `/sc`. Hosting changes are reviewed on a dedicated branch and tested on an isolated Pages preview before any production domain cutover.

## Cloudflare Pages functions

- `/api/fqhc-api` handles organizational inquiries, LOI retrieval/signing, evaluation access and Stripe checkout through the configured Google Apps Script backend.
- `/api/log-event` intentionally returns HTTP 410; clinic reporting remains disabled.
- Configure `APP_ORIGIN` and `ALLOWED_ORIGINS` as preview/production environment variables. Configure `APPS_SCRIPT_URL`, `APPS_SCRIPT_SHARED_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and `ADMIN_TOKEN` in Cloudflare as encrypted secrets or protected variables appropriate to their sensitivity. Never commit these values to Git.
- The review preview has no live Apps Script or Stripe secrets configured; inquiry and checkout actions must not be treated as production-ready until secure configuration and end-to-end tests are complete.

## State routing

- Maryland remains the default experience at `/`; its existing policy/navigation content remains in the root application.
- South Carolina loads as a parallel module at `/sc` or `/?state=sc`.\n- Alabama loads as a separate state experience at `/al`; its navigation content is stored in `data/al/rules.json`, with a separate Spanish-language interface file at `data/al/locales/es.json` and official source register at `data/al/SOURCES.md`. Maryland at `/` and South Carolina at `/sc` remain separate and unchanged.
- South Carolina content is stored separately in `data/sc/rules.json`, `data/sc/locales/en.json`, and `data/sc/locales/es.json`.
- The repository did not contain a `data/md/` JSON module before this work; the existing Maryland rules and localization are embedded in the root `index.html`. They were not copied, moved, or rewritten as part of the SC module.
- Cloudflare Pages uses explicit `_redirects` rules for `/sc` and the configured clinic preview slugs. Unknown paths are not silently rewritten to the Maryland homepage.
- South Carolina's debug preview is simulated only. It displays `site_id=sc-hertc-orangeburg-01`, `state_module=SC_HEALTHY_CONNECTIONS_2027`, the active logic node and `phi_collected=false`; public reporting remains disabled.
- The South Carolina module includes a dedicated Medicare + Medicaid / D-SNP pathway for members and a separate clinic/CHW workflow. It distinguishes full-benefit from partial-benefit dual eligibility, HIDE from Coordination Only D-SNPs, and the conditional 2027 new-enrollment rule from the 2030 alignment requirement. It does not determine whether a specific member's plan is affected; see [data/sc/SOURCES.md](data/sc/SOURCES.md) for the official CMS and SCDHHS source basis.

## South Carolina policy references

See [data/sc/SOURCES.md](data/sc/SOURCES.md) for the official SCDHHS, CMS and DSS source basis and important policy qualifications.
