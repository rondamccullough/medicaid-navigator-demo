# Redemption Bank Demo — Deployment Handoff

## Candidate
- Repository: `rondamccullough/medicaid-navigator-demo`
- Review branch: `redemption-bank-completion-review`
- Candidate commit: `2cdedb7007eedab3a2f13270ffbcd8d1b93dc33e`
- Preview entry: `public-medicaid/redemption-preview/index.html`
- Intended public route: `/redemption-bank/`
- Netlify publish directory documented in the repository: `public-medicaid`
- Test run: https://github.com/rondamccullough/medicaid-navigator-demo/actions/runs/52300848410 — SUCCESS (8 Playwright tests).

## What is ready
- English and Spanish language switching with detailed policy explanations.
- 50-state selection flow and four featured shortcuts.
- 80-hour planning calculator with negative-input clamping.
- Organization request form is disabled at every control and blocks submit.
- No Netlify Forms capture attribute in this review artifact.
- Independent-preview / no-bank-endorsement disclaimers.
- CMS and HUD reference links.
- Keyboard focus and responsive mobile/desktop layouts.
- Route rewrites for `/redemption-bank`, `/redemption-bank/`, and nested paths.
- Local Chromium browser suite passed on GitHub Actions.

## Release caveats
- No Netlify build, deploy preview, production deployment, or live URL test has been run.
- No screen-reader session with NVDA, JAWS, or VoiceOver has been performed.
- The branch is 24 commits ahead and 1 commit behind `public-medicaid-ad-revenue-mvp-2026-11`; it is not a clean fast-forward of the documented Netlify production branch. Review the PR comparison and resolve the base-branch divergence before merging.
- Confirm Netlify's active publish directory remains `public-medicaid` and that root `netlify.toml` is used by that site.
- The organization form must remain disabled until the owner verifies the intended recipient, hosting/data processing, access controls, retention, deletion and privacy language.
- This demo is illustrative and is not a bank partnership, HUD/CMS endorsement, eligibility determination, or legal advice. Validate local program rules before presenting them as definitive.

## Owner release sequence
1. Review the proposed pull request and the one-commit base divergence.
2. Have a human reviewer perform an NVDA, JAWS, or VoiceOver pass and record any defects.
3. Confirm the Netlify project's actual publish directory and redirect precedence in its settings.
4. Review the exact GitHub commit intended for release.
5. Obtain the owner's explicit deployment authorization before any Netlify action.
6. After authorized deployment, verify the live `/redemption-bank/` route, English/Spanish flow, form inactivity, mobile rendering, HTTPS, and browser console.
7. Keep the form disabled unless the data-handling controls have been explicitly approved.

## Deployment authorization
**Not granted by this handoff.** No merge or Netlify action was performed.
