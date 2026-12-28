# Redemption Bank Preview — Completion Review

**Review branch:** \`redemption-bank-completion-review\`  
**Scope:** \`public-medicaid/redemption-preview/index.html\`, the \`/redemption-bank\` route rewrite, and this review record.  
**Deployment status:** GitHub-only. No Netlify build, deploy preview, production deployment, or form submission was initiated.

## Work completed in this branch

- Corrected the Medicaid community-engagement description: the 80-hour standard applies only to defined applicable adults, not all Medicaid members.
- Clarified the qualifying activity routes: qualifying work/community service/work-program hours may be combined; half-time educational enrollment is a separate pathway and must not be added into the 80-hour activity calculator.
- Clarified the caregiver and medical-frailty exclusions without promising automatic exemption based on a diagnosis or caregiver label.
- Added the federal 30-calendar-day response opportunity after a state noncompliance notice, while directing readers to follow the actual state notice.
- Clarified that the optional CMS hold-harmless transition through June 30, 2027 is a state election, not a nationwide automatic delay.
- Corrected 2027 HOTMA wording: $54,898 is the adjusted net-family-asset self-certification / imputed-income threshold; $109,797 is the adjusted net-family-asset limitation for specified covered programs.
- Added the important implementation distinction: PIH Notice 2026-15 generally requires covered PHAs to comply with HOTMA Sections 102 and 104 for covered transactions effective January 1, 2027, subject to exceptions; HUD Multifamily Housing's full compliance date was extended to January 1, 2028.
- Revised the English and Spanish privacy text so it no longer claims form submissions are not stored when a hosting-provider form service may process them.
- Removed Netlify Forms capture attributes and disabled the partner request submit control in this review build; the form cannot be used to submit live inquiries from this version.
- Removed wording that could imply a prepared or endorsed relationship with Redemption Bank or Redemption Foundation; the preview now explicitly states that no partnership or endorsement is represented.
- Preserved official CMS and HUD resource links when the language is switched.
- Added visible keyboard focus treatment, focus management on step changes, and a reduced-motion preference.
- Changed all three \`/redemption-bank\` rewrite aliases to the existing bilingual preview file at \`/redemption-preview/index.html\`, replacing the former missing \`/redemption-bank.html\` destination.

## Policy source register

### Medicaid community engagement
- CMS, Community Engagement overview and current implementation resources: https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement
- CMS, June 1, 2026 Interim Final Rule fact sheet: https://www.cms.gov/newsroom/fact-sheets/medicaid-community-engagement-requirement-certain-individuals-interim-final-rule-comment-period-cms
- CMS, November 13, 2026 optional hold-harmless announcement: https://www.cms.gov/newsroom/press-releases/cms-announces-hold-harmless-period-strengthen-medicaid-work-requirement-systems-improve-beneficiary

### HOTMA
- HUD, HOTMA resources and November 2026 implementation updates: https://www.hud.gov/hud-partners/hotma
- HUD, PIH Notice 2026-15 (PHA compliance timing): https://www.hud.gov/sites/default/files/hudclips/documents/PIH-2026-15.pdf
- HUD, Multifamily HOTMA implementation updates, including the January 1, 2028 extension: https://www.hud.gov/hud-partners/multifamily-hotma
- HUD, 2027 inflationary-adjustment and passbook-rate resources are linked from the HOTMA resource pages. Confirm the program applicability before applying a figure to a household.

## Verification status

| Requested check | Current status | Evidence / limitation |
|---|---|---|
| Navigation and decision paths | **Code-reviewed; runtime test pending** | Three-step state → prepare → connect flow, back buttons, change-state action, and featured-state shortcuts are present. No live browser session was run. |
| English and Spanish | **Content reviewed; runtime language test pending** | The English/Spanish copy dictionaries and key policy/privacy updates were inspected. Full visual review of every translated screen remains pending. |
| HOTMA and Medicaid policy | **Core federal statements corrected; state-specific review pending** | Official CMS/HUD sources listed above. No claim is made that all 50 state Medicaid implementation choices or individual PHA policies have been researched. |
| Mobile accessibility/usability | **Source-level improvements made; device test pending** | Responsive CSS, skip link, focus visibility and focus movement are present. Actual Android/iOS device testing remains pending. |
| Privacy/data handling | **Wording corrected; live form configuration unverified** | No participant PHI/PII should be entered. The form is disabled and has no Netlify Forms capture attribute in this review build. Before enabling it later, verify the recipient, retention, access controls and host-side processing. |
| \`/redemption-bank/\` route | **Configuration corrected; live route response unverified** | All three Netlify rewrite aliases now target the existing bilingual preview file. A live HTTP response cannot be confirmed without a deployment, which is intentionally prohibited. |
| Final browser testing | **Not completed** | Requires a local/browser preview that does not invoke Netlify. No deployment preview or production deployment was used. |

## Release blockers

Do not describe this demo as fully browser-tested or release-ready until:
1. A browser test is run against a local static copy or another non-Netlify preview.
2. The route rewrite is verified against the actual configured publish directory.
3. The English and Spanish screens are visually checked at mobile and desktop widths.
4. The live organization form's provider, recipient, access controls and retention policy are confirmed—or the form is disabled.
5. Any state-specific Medicaid policy or local PHA statements are verified against current official sources before being displayed as state-specific facts.

**Important:** This record distinguishes completed code changes from tests that cannot honestly be claimed without running them.