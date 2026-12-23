# Reusable public-benefits guide template

## Purpose
A reusable structure for independent, plain-language public-benefit navigation websites. This is an editorial template, not agency endorsement.

## Standard page architecture
1. Unique title, concise search description, and canonical URL.
2. Publisher and substantive review date near the top.
3. A clear reader question answered immediately.
4. Program scope: who is covered and who is not.
5. Practical steps in chronological order.
6. Evidence or record checklist, where relevant.
7. What to do if a notice or decision seems wrong.
8. Direct links to official primary sources.
9. Related guides and official agency directory.
10. Educational disclaimer, publisher identity, and correction contact.

## Editorial requirements
- Prefer statutes, regulations, official agency guidance, and state/local agency publications.
- Separate federal requirements from state options and local procedures.
- Distinguish enacted law, proposed rule, final rule, agency guidance, state announcement, and formal approval.
- Never convert an announcement of intent into confirmed implementation.
- Do not invent effective dates, exceptions, deadlines, amounts, outcomes, or contact details.
- Date every substantive review; never refresh a date without checking sources.
- Use examples to explain process, not predict a reader's eligibility.
- Avoid repetitive boilerplate. Every article must answer a distinct question with original, useful explanation.

## Suggested article structure
- Reader question and short answer.
- What the rule or program does.
- Who is in scope and who is not.
- How the process works.
- Records or documents to prepare.
- Common mistakes and how to avoid them.
- What to do when a decision seems wrong.
- Official sources and further reading.
- Review date and scope disclaimer.

## Discovery and SEO
- One canonical URL per article.
- One distinct title and meta description per article.
- Add each indexable article to the XML sitemap.
- Add a redirect from legacy .html URL to the clean canonical route.
- Link each article from the hub and at least one relevant related page.
- Exclude noindex, duplicate, incomplete, and inaccessible pages from the sitemap.

## HOTMA adaptation — separate site only
HOTMA means the Housing Opportunity Through Modernization Act. A future HOTMA resource should be a separate site or clearly separated project with its own editorial review, navigation, privacy notice, sources, sitemap, and Public Housing Agency (PHA) directory. Do not copy Medicaid rules into HOTMA pages.

Research HUD regulations, HUD Federal Register notices, PIH guidance, HUD FAQs, and each PHA's official administrative plan and implementation notices. Explain which rules apply to public housing, Housing Choice Vouchers, project-based vouchers, or other programs. Do not imply a single national procedure where local PHA rules control.

## Reusable HTML page shell
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>[Distinct reader question] | [Publisher]</title>
  <meta name="description" content="[Specific, accurate summary]">
  <link rel="canonical" href="[Canonical URL]">
</head>
<body>
  <header><!-- consistent site navigation --></header>
  <main>
    <p class="eyebrow">[Topic] · Reviewed [date]</p>
    <h1>[Distinct reader question]</h1>
    <p><strong>Short answer:</strong> [Answer with scope and qualification.]</p>
    <h2>Who does this apply to?</h2>
    <p>[Verified rule and exclusions.]</p>
    <h2>What steps should a reader take?</h2>
    <ol><li>[Step]</li><li>[Step]</li></ol>
    <h2>What records may help?</h2>
    <p>[Officially supported documentation guidance.]</p>
    <h2>If you disagree or need help</h2>
    <p>[Official appeal, review, or contact route.]</p>
    <h2>Official sources</h2>
    <ul><li><a href="[Primary source]">[Agency and document name]</a></li></ul>
    <p>[Publisher, educational disclaimer, last-reviewed date.]</p>
  </main>
  <footer><!-- privacy, terms, editorial policy, contact --></footer>
</body>
</html>
```
