# Milestone 1 — Production Baseline and Release Control

**Audit date:** 2026-12-10  
**Repository:** `rondamccullough/medicaid-navigator-demo`  
**Baseline branch:** `main`  
**Baseline commit:** `699c5637a9913582557cc0dbbb8553af912c6889`  
**Production target stated in repository documentation:** Netlify static hosting, branch `main`

## Purpose

Establish the authoritative starting point for the 50-state completion work. This record distinguishes what is present in the production branch from work that exists only on feature branches or open pull requests. It is not a claim that the live deployment has passed browser QA.

## Confirmed repository facts

- The repository is public and its default branch is `main`.
- The repository README identifies `main` as the production branch and Netlify as the static hosting target.
- The README describes Maryland at `/`, South Carolina at `/sc`, and Alabama at `/al`.
- The root application is a large standalone HTML application (`index.html`, approximately 115 KB at the time of audit).
- The root README describes Maryland and South Carolina policy modules and documents important limitations: no login, EHR integration, automated SMS, document upload, eligibility transaction, or state submission.
- The README says patient-level analytics and clinic reporting are disabled. It also cautions that absence of patient-entered identifiers does not establish that HIPAA is inapplicable or that a BAA is unnecessary.
- The main branch contains product, clinic, security/privacy, pilot, and go-to-market documentation.

## State coverage and branch separation

- The main branch's documented state routes are Maryland, South Carolina, and Alabama.
- The repository contains a separate branch, `state-demos-45-build`, and open draft PR #20 titled **“Add initial official-routing demos for the remaining 45 states.”**
- PR #20 explicitly describes its pages as initial official-routing demonstrations, not full policy-parity guides. Its stated scope excludes eligibility calculations, income thresholds, category-specific policy guidance, state-specific appeals analysis, and 2027 implementation claims.
- PR #20 says it has not completed browser, screen-reader, mobile-device, end-to-end link, or eligibility-content testing and does not deploy the pages or update the public marketing site's state selector.
- Therefore, PR #20 must not be represented as completion of the remaining 45 state guides or as evidence that all 50 state routes are live in production.

## Deployment and verification boundary

- Repository documentation identifies Netlify and `main` as the deployment configuration.
- A live deployment record and end-to-end production verification were not established in this audit. Direct website inspection was not successful in the available browser check.
- No claim is made here that the current production site has been fully tested on mobile, with keyboard-only navigation, with a screen reader, or through every state route.
- The passing structural checks previously associated with the 45-state work validate repository structure and script syntax only; they do not establish policy accuracy or user-facing readiness.

## Release-control decisions

1. Treat `main` as the production baseline unless the hosting configuration proves otherwise.
2. Do not merge PR #20 as a “50-state completion” release. It may be reviewed separately as an initial routing layer, with its limitations visible to users.
3. Keep Maryland and South Carolina reference experiences intact. Do not replace their existing content with generic templates.
4. Bring Alabama to the documented parity standard before marking it Verified.
5. Build the remaining states through a shared shell and state-specific data modules. Do not duplicate UI code or publish placeholder policy.
6. Keep each state status honest: Not started, Researching, Building, Testing, or Verified.
7. A state may be marked Verified only after official source review, policy review, route/link checks, workflow walkthrough, accessibility and mobile checks, and a recorded review date.
8. Keep the privacy boundaries in the README and security fact sheet consistent across public pages and state demos. Do not imply HIPAA compliance, BAA availability, certifications, patient-level analytics, or secure clinic tenancy unless separately implemented and evidenced.

## Next milestone

**Milestone 2 — Shared state-guide architecture and state data contract.**

Before bulk policy entry, define and validate one reusable schema for:
- state/program identity and official agency contacts;
- eligibility populations and applicable rule summaries;
- application and renewal pathways;
- notices, appeals, filing deadlines, and continuation rules;
- managed-care enrollment and plan appeals;
- long-term services and supports;
- language access and disability accommodations;
- 2027 provisions with affected populations and effective dates;
- official source register, last-checked date, uncertainty notes, and review status;
- guided workflow nodes using the Understand → Prepare → Connect → Complete pattern.

The schema must allow a field to be explicitly pending or not applicable; it must not silently fill missing policy facts with generic text. Automated validation should fail a state marked Verified if required evidence, source dates, or workflow checks are missing.
