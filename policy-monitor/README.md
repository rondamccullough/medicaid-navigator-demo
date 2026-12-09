# Maryland and South Carolina Medicaid policy monitor

## What it does
- Runs automatically on weekdays at 12:15 UTC (7:15 a.m. Eastern during standard time; 8:15 a.m. during daylight time).
- Fetches six official CMS, Maryland Medicaid and South Carolina SCDHHS public pages.
- Extracts readable page text and compares a SHA-256 fingerprint with the prior successful check.
- On a changed page, opens a GitHub issue labelled `policy-review` with the state, source, URL, check time and a human-review checklist.
- Saves the latest successful fingerprints in `policy-monitor/state.json`.
- Supports manual execution with GitHub Actions' workflow_dispatch.

## What it deliberately does not do
- It does not decide that a policy changed merely because a page changed.
- It does not interpret legal or eligibility rules.
- It does not edit `index.html`, `data/sc/rules.json`, localized content, or any live demo.
- It does not publish content.
- It does not send email. Alerts are GitHub issues in the repository; email delivery would require a separately configured and tested notification integration.
- It does not guarantee that every agency document is detected. The monitor currently watches six landing pages; it does not yet crawl every linked PDF, provider manual, waiver, state plan amendment, regulation or mailing list.

## First run and ongoing operation
The first successful run establishes the baseline and intentionally does not open issues for all existing page content. Subsequent page fingerprint changes create review issues. A routine site redesign or non-policy content change can also trigger a review. A failed fetch causes the workflow to fail visibly rather than report a clean check.

## Human review protocol
For each issue:
1. Open the linked official source.
2. Find the new/changed notice or document and retain its exact title and URL.
3. Label it proposed, final, informational, correction, or implementation notice.
4. Record publication date and effective date separately.
5. Identify affected member, clinic or provider pathway(s).
6. Compare against the current state content and confirm the exact change with the official source.
7. Update the state module and source register in a separate reviewed code change.
8. Run state validation and browser QA before deployment.

## Scope and limitations
This is a source-page change detector, not a legal research engine or automatic policy interpreter. It is a first operational monitoring layer for Maryland and South Carolina, not full 50-state coverage. GitHub Actions must be enabled for the repository and the workflow must be present on the default branch or explicitly enabled as required by repository settings. The workflow is committed to a feature branch and is not yet active on the production branch.
