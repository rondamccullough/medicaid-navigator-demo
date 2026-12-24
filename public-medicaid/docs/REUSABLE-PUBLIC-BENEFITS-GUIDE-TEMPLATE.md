# Reusable public-benefits state-guide template

## Purpose and publishing standard
Use this template for original, state-specific public-benefit navigation guides. A state selector labelled “Browse all 50 states and DC Medicaid navigation guides” must open an internal Radiant Motive guide for the selected state. Do not send the reader directly away to a .gov site from the selector. The internal guide explains the process in plain language and then provides clearly labelled official agency and federal sources for verification and action.

Each state guide must contain at least 400 words of substantive, state-specific explanation. The word count is a minimum editorial floor, not a target for padding and not an AdSense approval rule. The page must answer real reader questions with original explanations, useful steps, verified contact routes, and clear limits. Do not clone generic text and merely swap state names.

## Required page architecture
1. **Unique title and search description.** Name the state and the relevant Medicaid program or pathway. Use one canonical URL.
2. **Audit metadata.** Show “Last audited” or “Last reviewed” with the actual date checked and identify the editor/reviewer accurately.
3. **Immediate reader orientation.** Explain who administers Medicaid, which agency handles applications and eligibility, and which official portal or local office is used.
4. **Program scope.** Distinguish traditional Medicaid categories, expansion coverage where applicable, CHIP/children's coverage, waivers, demonstrations, long-term services, and other state-specific pathways. Explain who a rule does and does not cover.
5. **Apply and manage coverage.** Give chronological steps for applications, renewals, address changes, verification requests, and secure document submission.
6. **Current policy and notice updates.** Separate federal law, final regulations, CMS approvals, state plan or waiver authority, agency announcements, proposed policy, and media reporting. State effective dates and transition periods precisely.
7. **Special populations and related programs.** Include only state-relevant pathways supported by official sources. Explain geographic or program limits.
8. **Prepare and connect.** Give a practical record checklist, questions to ask, verified agency contacts, and links to relevant Radiant Motive tools or related guides where useful.
9. **Denials, appeals, and hearings.** Direct readers to the notice's actual deadline and official filing route. Explain that deadlines and continuation-of-benefits rules vary; do not calculate a personal deadline.
10. **Official resources.** Keep external .gov, state portal, CMS, and official program links inside the internal state guide. Label each destination so readers know whether it is an application portal, agency contact page, policy notice, or federal overview.
11. **Editorial and scope disclosure.** Identify Radiant Motive LLC as an independent publisher; disclose that the guide is educational, not legal/clinical advice, not an eligibility decision, and not agency-affiliated. Do not claim attorney, clinician, or independent expert review unless it actually occurred.
12. **Related navigation.** Link back to the 50-state-plus-DC guide directory and to relevant internal guides.

## Research and verification methodology
- Start with primary sources: federal statutes and regulations, CMS approval letters and implementation guidance, state Medicaid manuals, state plan and waiver documents, official agency notices, and official state portals.
- Use a source hierarchy. A statute or regulation controls over a general FAQ; a current CMS approval or state agency instruction controls over a press summary; a notice sent to an individual controls for that individual's deadline and case action.
- Verify each material statement against the source that supports it. Record the source title, issuing agency, publication or effective date, URL, and date checked in the working source record.
- Distinguish what is enacted, proposed, approved, announced, operational, paused, or not yet verified. Never convert an announced intention into confirmed implementation.
- Audit the actual rule structure: population in scope, exclusions, exceptions, qualifying activities, thresholds, time periods, reporting frequency, documentation, effective dates, appeal rights, and transition provisions.
- Use version-controlled, structured rule records and logic trees to track changes. Keep the stable navigation structure separate from state-specific and date-sensitive policy content. A changed rule should trigger review of the state guide, linked articles, tool language, directory data, and citations.
- Do not invent amounts, eligibility outcomes, dates, exemptions, deadlines, office hours, or contact details. If a point cannot be verified, say so and direct the reader to the agency.
- Record the audit date only after the substantive source review is complete. Never refresh a date merely because a page was edited for style.
- Keep a correction channel visible. Evaluate corrections against primary sources and document material changes.

## State directory and routing requirements
- The nationwide selector routes to the matching internal page, for example `state-ga`, not directly to a state agency website.
- Each state card links to the internal state guide as its primary and only navigation action.
- Official external links appear within the relevant guide, under an “Official [State] resources” heading.
- Ensure clean canonical state routes work for all 50 states and Washington, D.C.; maintain redirects from legacy `.html` paths.
- Include all 51 state/district guides in the XML sitemap and link each guide from the directory.
- Do not describe the directory as merely a list of government links or imply that every rule has been independently certified.

## Reusable HTML page shell
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>[State] Medicaid Navigation Guide | Radiant Motive</title>
  <meta name="description" content="[Accurate state-specific summary]">
  <link rel="canonical" href="[Canonical state guide URL]">
</head>
<body>
  <header><!-- consistent internal navigation --></header>
  <main>
    <p class="eyebrow">[State] · [Programs]</p>
    <h1>[State] Medicaid Navigation Guide</h1>
    <p><strong>Last audited:</strong> [date] · <strong>Reviewed by:</strong> [editor]</p>
    <p><strong>Start here:</strong> [Short, accurate scope explanation.]</p>
    <h2>Which program applies?</h2>
    <p>[State-specific coverage groups and boundaries.]</p>
    <h2>Apply, renew, and manage coverage</h2>
    <ol><li>[Verified step]</li><li>[Verified step]</li></ol>
    <h2>Current policy and program updates</h2>
    <p>[Verified rule, population, date, exceptions, and transition.]</p>
    <h2>Notices, appeals, and hearings</h2>
    <p>[Notice-first process and official appeal route.]</p>
    <h2>Official [State] resources</h2>
    <ul><li><a href="[official source]">[Agency and purpose]</a></li></ul>
    <p>[Publisher, independence, educational scope, correction contact.]</p>
  </main>
  <footer><!-- privacy, terms, editorial standards, contact --></footer>
</body>
</html>
```

## HOTMA adaptation — separate project only
HOTMA means the Housing Opportunity Through Modernization Act. A future HOTMA resource must remain a separate site/project with its own navigation, source review, privacy notice, editorial policy, sitemap, and Public Housing Agency directory. Do not mix HOTMA content into the Medicaid site or alter the Maryland and South Carolina app demos as part of this template work.

For HOTMA, research HUD regulations, Federal Register notices, PIH guidance, HUD FAQs, and each Public Housing Agency's official administrative plan and implementation notices. Distinguish public housing, Housing Choice Vouchers, project-based vouchers, and other programs. Do not imply that a single national procedure overrides local PHA rules.
