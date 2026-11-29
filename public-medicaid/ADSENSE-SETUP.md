# Google AdSense setup — site code prepared; account activation pending

## Correct site to add in AdSense

**Canonical site:** https://radiantmotivenavigator.com/  
**Medicaid hub:** https://radiantmotivenavigator.com/medicaid/

Add the canonical root domain to AdSense. Do not add the legacy `benefits.radiantmotivenavigator.com` alias as a separate site, and do not add the separate FQHC Clinic Track site as part of this setup.

The public-benefits site is deployed separately on Netlify from GitHub branch `public-medicaid-ad-revenue-mvp-2026-11`, with `public-medicaid` as its publish directory. The shared `adsense-loader.js` is included on the public content pages. The 404, Privacy, and Terms pages intentionally do not load AdSense.

## Current implementation status

- Shared AdSense loader: present on the public content pages.
- Publisher ID: intentionally blank; no AdSense ad request is made yet.
- Google AdSense account connection: not visible in the repository; account status must be checked in the owner's AdSense dashboard.
- Site verification and review request: not confirmed.
- Auto Ads and Privacy & messaging configuration: account-side steps; not confirmed.
- `ads.txt`: not yet created because the exact publisher record has not been supplied.
- Privacy notice: currently states that advertising is not enabled. Update it before ads are activated.

Do not publish a placeholder publisher ID, invent an `ads.txt` line, or copy another publisher's code.

## Step-by-step owner workflow

1. Sign in to the owner's Google account at https://adsense.google.com/ and complete the AdSense account onboarding.
2. In AdSense, choose **Add site** and add `radiantmotivenavigator.com` as the site. Complete the account information and payment setup requested by Google.
3. Open the site's **Connect your site to AdSense** flow. Choose the AdSense code snippet verification method, or use the Google-provided meta-tag method if AdSense offers it for this site.
4. Copy the publisher ID from the code Google generates. It has the format `ca-pub-` followed by 16 digits. Send only that publisher ID here so it can be inserted into `public-medicaid/adsense-loader.js`. Do not send passwords, payment details, tax information, or account recovery codes.
5. **Install the code before requesting review.** The publisher ID must be added to the live site before you click Verify and Request review. Do not wait for approval to add the code. Google requires the code in the page head on pages where ads will appear.
6. After the site code is updated and deployed, return to AdSense, confirm that the code is installed, click **Verify**, and then click **Request review**.
7. Google reviews the site for policy compliance. Google says this usually takes a few days, but can take 2–4 weeks. Check the Sites area and respond to any review feedback. Do not describe the site as approved until Google confirms it is ready to show ads.
8. After the code is live, use the AdSense Auto Ads preview to inspect mobile and desktop placements. Apply and save the settings only after reviewing the preview. Exclude placements that interrupt the tools or could be mistaken for official Medicaid application, renewal, or agency links.
9. Configure the appropriate consent messages in **Privacy & messaging** before serving ads to visitors in jurisdictions where consent or opt-out messaging is required.

## Consent and privacy configuration

### United States

Create a **US state regulations** message in AdSense Privacy & messaging. For broad U.S. coverage, select **All current and future supported US States**. Google's November 16, 2026 update added support for Oklahoma, Louisiana, Alabama, and Vermont as new state privacy laws take effect in 2027. Review the targeting again if Google updates the supported-state list.

Google's CMP can display the relevant privacy choice to visitors in supported states. The publisher remains responsible for ensuring the message and settings fit the site's actual practices and legal obligations.

### European Economic Area, United Kingdom, and Switzerland

If the site serves users in the EEA, UK, or Switzerland, Google requires a Google-certified CMP integrated with the IAB Transparency and Consent Framework when serving personalized ads in those regions. Configure a European regulations message or use another certified CMP as appropriate. Do not assume a U.S. state message replaces the European consent flow.

### Privacy policy

Before Auto Ads are activated, update `privacy.html` so it accurately describes the actual advertising setup. Google's publisher policies require a privacy policy that discloses data collection, sharing, and use connected with Google products, including relevant technologies such as cookies, web beacons, IP addresses, and other identifiers. The disclosure should explain that third-party vendors, including Google, may place and read cookies or use web beacons/IP addresses as a result of ad serving. Include links to Google's explanation of data use on partner sites/apps and to Ads Settings for ad-personalization controls. Do not state that advertising is enabled until the code and account settings actually make it so.

### Medicaid-related privacy guardrail

This site provides Medicaid and public-benefits navigation information. Google prohibits using personalized advertising to target people based on sensitive information such as health or medical history or sensitive financial status. Do not build audiences or remarketing segments from visits to Medicaid pages, tool selections, or visitor-entered values. As a conservative setting, review **Brand safety → Content → Blocking controls → Manage ad serving → Personalized ads** and consider opting out of user-based ads for AdSense for Content. This may reduce potential earnings and the control may affect other AdSense content sites in the same account, so check its scope before changing it. Contextual advertising may still be available.

## ads.txt

Google says `ads.txt` is not mandatory, but recommends it. After the publisher ID is known, copy the exact Ads.txt record shown in the AdSense account and place it in a plain-text file at:

`public-medicaid/ads.txt`

It should then be publicly available at:

`https://radiantmotivenavigator.com/ads.txt`

The usual AdSense record format is:

`google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`

Replace the example publisher number with the exact `pub-...` value supplied by the account. Never publish the example or a guessed ID.

## Content and placement guardrails

- Keep original, useful explanations and clear navigation on the site. Google reviews the whole site, not just the homepage.
- Do not place ads on 404 or legal-policy pages; those pages are excluded from the shared loader.
- Review Auto Ads on the interactive calculator and checklist pages. If an ad blocks a task, interrupts a form-like workflow, or makes an official agency link look like an advertisement, exclude that URL or placement.
- Ads must remain clearly distinguishable from the site's own content and navigation.
- Never click your own ads, ask visitors to click ads, buy traffic from paid-to-click services, or use artificial impressions/clicks.

## Important distinction

Installing the code and requesting review does not guarantee approval or revenue. Ads will not be served until Google approves the site and the account is otherwise eligible. Revenue depends on eligible traffic, visitor geography, advertiser demand, viewability, policy compliance, and account status.
