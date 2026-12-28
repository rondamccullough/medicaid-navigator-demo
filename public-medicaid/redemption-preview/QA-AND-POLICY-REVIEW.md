# Redemption Bank Preview — QA and Policy Review

**Review branch:** `redemption-bank-completion-review`  
**Scope:** bilingual preview at `public-medicaid/redemption-preview/index.html`, route configuration in root `netlify.toml`, and local Playwright regression suite.  
**Latest verified commit before this record:** `2cdedb7007eedab3a2f13270ffbcd8d1b93dc33e`  
**Deployment status:** GitHub-only. No Netlify build, deploy preview, production deployment, merge, or live form submission was initiated.

## Completed code changes

- Corrected Medicaid community-engagement descriptions: the 80-hour standard applies only to defined applicable adults, not all Medicaid members.
- Clarified that qualifying work, community service, and work-program hours may be combined; half-time educational enrollment is a separate pathway and is not added to the 80-hour calculator.
- Clarified caregiver and medical-frailty exclusions without promising automatic exemption based only on a diagnosis or caregiver label.
- Added the federal 30-calendar-day response opportunity after a state noncompliance notice, while directing users to follow their actual state notice.
- Clarified that the optional CMS hold-harmless transition through June 30, 2027 is a state election, not a nationwide automatic delay.
- Corrected 2027 HOTMA thresholds: $54,898 is the adjusted net-family-asset self-certification / imputed-income threshold; $109,797 is the adjusted net-family-asset limitation for specified covered programs.
- Distinguished HUD implementation timing: PIH Notice 2026-15 generally requires covered PHAs to comply with HOTMA Sections 102 and 104 for covered transactions effective January 1, 2027, subject to exceptions; HUD Multifamily Housing's full compliance date was extended to January 1, 2028.
- Restored detailed English and Spanish policy explanations and preserved translated official resource links.
- Disabled every organization form input, select, textarea, and button; prevented form submission; removed Netlify Forms capture attributes.
- Removed wording that implied a partnership or endorsement by Redemption Bank, Redemption Foundation, HUD, CMS, Medicaid, or a government agency.
- Added official CMS and HUD reference links, visible keyboard focus, step focus management, and reduced-motion support.
- Corrected the `/redemption-bank`, `/redemption-bank/`, and nested route rewrites to serve the existing bilingual preview file.

## Automated browser verification

**GitHub Actions run:** https://github.com/rondamccullough/medicaid-navigator-demo/actions/runs/52300848410  
**Result:** SUCCESS — all job steps completed, including local Chromium installation, local static server startup, Playwright execution, and server shutdown. No Netlify deployment step exists in this workflow.

The suite contains eight passing browser tests:
1. All 50 state options and each state-selection/change-state path.
2. Four featured-state shortcuts.
3. 80-hour calculator arithmetic, threshold messaging, and negative-input clamping.
4. English/Spanish switching while preserving selected state and current step, including detailed policy text and official source links.
5. All eight organization form controls disabled and submission prevented.
6. Keyboard tab order and visible focus.
7. Mobile viewport (390 × 844) overflow and preparation-step rendering.
8. Desktop viewport (1440 × 900) overflow and preparation-step rendering.

## Remaining release checks — not represented as passed

- **Assistive technology:** no actual NVDA, JAWS, or VoiceOver screen-reader session was run. Automated keyboard and ARIA checks do not replace this.
- **Live route:** route rewrite configuration was inspected in GitHub, but the public URL was not requested or deployed; live HTTP behavior is unverified.
- **Hosting configuration:** the documented Netlify publish directory is `public-medicaid`; verify this still matches the active site's settings before release.
- **Form privacy:** this review build's form is inert. Before enabling a real form, confirm recipient, host-side processing, access controls, retention, deletion, and privacy disclosures. Do not collect participant PHI/PII.
- **Policy scope:** federal policy explanations were reviewed against the official references below. This is not a 50-state Medicaid implementation determination or a local PHA legal review. Confirm local/state-specific statements before adding them.

## Official policy source register

### Medicaid community engagement
- CMS: https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement
- CMS June 1, 2026 Interim Final Rule fact sheet: https://www.cms.gov/newsroom/fact-sheets/medicaid-community-engagement-requirement-certain-individuals-interim-final-rule-comment-period-cms
- CMS November 13, 2026 optional hold-harmless announcement: https://www.cms.gov/newsroom/press-releases/cms-announces-hold-harmless-period-strengthen-medicaid-work-requirement-systems-improve-beneficiary

### HOTMA
- HUD HOTMA resources: https://www.hud.gov/hud-partners/hotma
- HUD PIH Notice 2026-15: https://www.hud.gov/sites/default/files/hudclips/documents/PIH-2026-15.pdf
- HUD Multifamily HOTMA implementation updates: https://www.hud.gov/hud-partners/multifamily-hotma

**Release recommendation:** browser-regression checks pass for the review artifact. Treat it as a tested release candidate, not as a production deployment or as having completed the outstanding assistive-technology, live-route, and hosting-configuration checks.
