# AdSense readiness review — December 28, 2026

## Scope and release safety

- Review branch: `adsense-privacy-crawler-seo-review-dec-2026`
- Pull request: #37, targeting `public-site-adsense-release-dec-2026`
- This document and the associated source edits are review-only.
- No merge, Cloudflare production configuration change, or production deployment is authorized by this work.

## Source checks completed in this branch

| Check | Finding | Status |
|---|---|---|
| AdSense publisher ID | The site loader uses publisher ID `ca-pub-3511813244755014`. | Verified in sampled pages |
| ads.txt | `google.com, pub-3511813244755014, DIRECT, f08c47fec0942fa0` matches the publisher ID in the page code. | Verified in branch |
| robots.txt | Explicit allow groups added for `Mediapartners-Google` and `Google-Display-Ads-Bot`; wildcard group allows site crawling and disallows Cloudflare's internal `/cdn-cgi/` path. | Updated in branch; live response not verified |
| Privacy notice | Explains advertising cookies, identifiers, Google advertising information, Google Ads Settings, and the DAA opt-out page. Clarifies that Radiant Motive will not build audience/remarketing lists from visitor activity here or use Medicaid/health/benefits page activity to target personalized ads. | Updated in branch; publisher account control still must be set |
| Editorial credibility | Editorial policy, publisher identity, correction process, independent-resource disclaimer, and terms are present in the source. | Previously reviewed |
| Ad placement scope | The homepage and sampled long-form editorial pages load AdSense; sampled interactive checklist and Maryland state page do not. | Sampled only; not a full 84-page audit |
| Page metadata | Sampled state pages have distinct, state-specific descriptions. | Sampled only |

## Health-sensitive advertising requirement — account action still required

This is a Medicaid and health-related information website. Google Publisher Policies prohibit using Google advertising products to select or target personalized ads, or to collect/use audience data, based on sensitive information such as health or medical history.

Before approval, the publisher must sign in to AdSense and:

1. Open **Brand safety → Content → Blocking controls → Manage Ad serving**.
2. Under **Personalized ads**, opt out of **user-based ads** for AdSense for Content.
3. Confirm the setting is saved and provide a screenshot or written confirmation for this review.
4. Do not create or upload visitor audience lists, remarketing lists, or other audiences derived from visits, page views, or tool use on this site.
5. Review the limitation that the user-based ads opt-out does not disable ads based on a user's prior interaction with an advertiser. Do not represent that control as a complete block on all remarketing.

This account-level setting cannot be changed or verified from the repository or the connected Cloudflare account. Until the publisher confirms it, the health-sensitive advertising item remains **pending**, and this review is not ready for production approval.

## Consent and privacy messaging — account action still required

In AdSense **Privacy & messaging**, review and publish the messages/settings applicable to the site's actual visitor regions and ad-serving configuration:

- Set up a Google-certified CMP using the IAB TCF framework for EEA, UK, and Switzerland users where required.
- Review U.S. state privacy messaging and Global Privacy Control handling for applicable states.
- Verify that the consent experience is live, understandable, and respects the visitor's choices before the relevant advertising technologies operate.
- Keep the privacy notice aligned with the services actually enabled. The notice is disclosure, not a substitute for a consent message.

The connected tools do not expose the AdSense account's Privacy & messaging configuration. This remains **pending publisher verification**.

## Crawler access verification

### Source and configuration evidence

- Branch `robots.txt` explicitly allows `Mediapartners-Google` and `Google-Display-Ads-Bot`.
- Cloudflare zone is active.
- Cloudflare Bot Management read showed JavaScript detection off and Bot Fight Mode off.
- Cloudflare User Agent Blocking rules query returned zero rules.
- The zone had no `http_request_firewall_custom` entrypoint ruleset (Cloudflare returned 404: no entrypoint ruleset in that phase).

### What could not be verified

- The public web fetcher returned internal errors for the live `/robots.txt` and `/ads.txt` URLs, so the current public HTTP responses could not be confirmed.
- The Cloudflare edge log retrieval request returned HTTP 403 `auth.forbidden`. Therefore, there is no request-log evidence here showing an actual Google AdSense crawler request or its edge response.
- A branch robots.txt change does not affect production until merged and deployed; the live robots response is intentionally unchanged during this review.

### Required final crawler test

After the branch has been reviewed and the owner authorizes release, verify the deployed `https://radiantmotivenavigator.com/robots.txt` and `/ads.txt` over HTTPS, then inspect AdSense **Sites → Crawler access** (and the AdSense crawler report) for access errors and successful crawl status. Google identifies `Mediapartners-Google` as the AdSense ads crawler and `Google-Display-Ads-Bot` as a separate site-verification crawler. A successful robots.txt check alone does not prove the crawler can fetch ad-tagged pages.

Do not weaken Cloudflare bot protection or add broad allow rules based solely on a fetcher error. If AdSense reports a block, use the exact crawler error and Cloudflare Security Events/Logs to identify the specific rule before making a narrow exception.

## Automated validation status

- GitHub Actions returned no workflow runs for the current review-branch head.
- The GitHub commit status endpoint returned no checks (zero statuses; state reported as pending).
- This is **not** a passing CI result. No automated test suite or browser test was available through the repository checks for this review.
- Source-level checks above are verified from the branch files; live HTTP/crawler verification remains blocked as described above.

## Approval gate

Production remains blocked until all of the following are documented:

- [ ] AdSense user-based ads disabled and verified.
- [ ] No site-derived audience/remarketing lists are in use.
- [ ] Applicable Privacy & messaging / CMP configuration is published and tested.
- [ ] Live HTTPS `robots.txt` and `ads.txt` responses verified after authorized release.
- [ ] AdSense crawler access report shows no unresolved access errors.
- [ ] A representative set of ad-tagged content pages is fetched successfully by the AdSense crawler.
- [ ] Owner reviews the full pull request and explicitly approves merge/deployment.

## Official references

- Google Publisher Policies: https://support.google.com/adsense/answer/10502938
- AdSense crawler access and robots.txt: https://support.google.com/adsense/answer/10532
- About the AdSense ads crawler: https://support.google.com/adsense/answer/99376
- Manage ad serving settings / opt out of user-based ads: https://support.google.com/adsense/answer/3234887 and https://support.google.com/adsense/answer/142293
- Personalized and non-personalized ads: https://support.google.com/adsense/answer/9007336
