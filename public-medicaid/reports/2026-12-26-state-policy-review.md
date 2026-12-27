# Medicaid State Guide and 2027 Policy Tracker Review

**Review date:** December 26, 2026  
**Scope:** Public Medicaid website release candidate only  
**Production status:** No Netlify deployment, production merge, DNS change, or app-demo modification was performed.

## 1. State guide inventory and structural review

- 51 of 51 expected state and District of Columbia guide files exist.
- All 51 inspected files have a page title and H1.
- All 51 contain renewal guidance and an appeal/fair-hearing reference.
- Main-content word counts range from approximately 492 to 928 words.
- Eight pages are below 550 words and should receive additional state-specific depth review: District of Columbia, Tennessee, Texas, Virginia, Washington, Wisconsin, West Virginia, and Wyoming.
- The strongest examples by depth include North Carolina (about 928 words) and Missouri (about 776 words).
- The state pages are navigation guides, not full legal or eligibility manuals. They direct readers to official agencies and explain applications, renewals, contacts, appeals, and relevant 2027 changes.

The counts are manual source inspections and approximate word counts, not Google ranking or AdSense thresholds. The new automated structural audit will produce a machine-readable per-page report when its GitHub Actions workflow runs.

## 2. CMS state-page review

All 51 CMS state-specific community-engagement pages were checked on December 26, 2026. Seven pages explicitly state that the new federal community-engagement requirement does not apply to the named state Medicaid program:

- Alabama
- Florida
- Kansas
- Mississippi
- South Carolina
- Texas
- Wyoming

These are applicability findings for the named Medicaid program, not state hold-harmless elections. Other federal Medicaid changes and ordinary eligibility/renewal rules may still apply.

The Alabama, Florida, and Kansas state guides were revised to reflect the current CMS state-specific pages. Mississippi, South Carolina, Texas, and Wyoming already distinguished the non-applicability status.

## 3. State transition tracker refreshed

The tracker now distinguishes different concepts instead of treating them as interchangeable:

- announced: a primary state source confirms use of the CMS hold-harmless option.
- intent: a state has announced intent, but approval or final status is not confirmed.
- delayed: CMS-approved good-faith implementation delay, distinct from hold harmless.
- not_applicable: CMS says the new requirement does not apply to the named Medicaid program.
- unverified: this tracker has not confirmed a primary-source hold-harmless decision. It does not mean the state declined.

Current record counts:

| Status | Records |
|---|---:|
| Hold-harmless announced | 23 (includes D.C.) |
| Intent announced; approval not confirmed | 1 |
| CMS-approved implementation delay | 1 |
| CMS says new requirement does not apply | 7 |
| Hold-harmless decision not verified | 19 |
| **Total** | **51** |

Primary-source decisions newly added include Delaware, D.C., Georgia Pathways, Illinois, Kentucky, Maine, Michigan, Minnesota, New Jersey, New Mexico, Ohio, Pennsylvania, Rhode Island, Vermont, Virginia, Washington, West Virginia, and Wisconsin.

Other timing distinctions recorded:
- Arizona: CMS approved additional implementation time; AHCCCS says the requirement will not apply before April 1, 2027. This is a good-faith delay, not a hold-harmless election.
- Virginia: the state bulletin now identifies March 1, 2027 as the phased start, with hold-harmless protection through June 30.
- Rhode Island: the state opted into hold harmless and requested approval for an April 1 start; the April date remains conditional on CMS approval.
- Maine: state guidance distinguishes January 1 new applications from March 1 renewals.
- Iowa, Montana, and Nebraska retain their earlier implementation records, each linked to a state or CMS source.

The overall last-reviewed date is December 26, 2026. Individual state records retain their official source URLs and review dates. No unverified state was reclassified as declining.

## 4. Federal source updates

The federal source reference now points to the CMS Community Engagement hub, which includes the December 16, 2026 MAGI verification supplement and the November 13, 2026 State Medicaid Director Letter SMD 26-006.

CMS SMD 26-006 explains that hold harmless is optional, runs no later than June 30, 2027, and requires states to continue assessing compliance and exclusions while suspending specified denials/disenrollments during the approved period.

## 5. Automatic source monitoring added

Two Node.js scripts were added:

- public-medicaid/tests/audit-state-guides.mjs: checks the 51 guide files for required structure, title/H1, renewal and appeals content, official-source links, and short-page warnings.
- public-medicaid/tests/monitor-policy-sources.mjs: checks the CMS federal page, each state CMS page, each official state Medicaid agency URL, state announcement sources, and early-implementation sources.

A GitHub Actions workflow was added to run weekly and on manual dispatch. It:
1. Restores a cached baseline of official-source fingerprints.
2. Fetches the source pages.
3. Flags changed or unavailable sources for human review.
4. Uploads JSON audit artifacts.
5. Fails visibly when a source becomes unavailable or changes.

**Safety boundary:** the automation does not edit state statuses, infer legal applicability, or publish/deploy content. A changed source creates a review task; a person must inspect the source and approve any policy edit.

The weekly schedule code was staged separately in pull request #29. That PR was closed after GitHub's PR integration triggered four Netlify deploy-preview builds on the app-demo project. Those were preview builds only, not production deployments. The weekly schedule is not active. The monitoring scripts remain staged; activating a recurring schedule requires an isolated non-Netlify execution path or separate owner approval for a safe default-branch integration. The state-guide and tracker work remains in pull request #28.

## 6. Outstanding items before production or AdSense submission

1. Review the eight shorter state pages for additional state-specific examples and detailed next steps.
2. Manually review any source changes flagged by the first monitoring run.
3. Resolve the release-branch conflicts and complete the GitHub Actions checks.
4. Inspect the candidate preview and confirm every affected state page and tracker label.
5. Obtain explicit owner approval before any production merge or Netlify deployment.

**This report certifies source review and repository inspection only. It does not certify a production deployment, a live-site crawl, legal advice, or AdSense approval.**
