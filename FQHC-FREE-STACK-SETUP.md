# Radiant Motive Navigator — FQHC onboarding (no new subscriptions)

This implementation adds an FQHC-only onboarding path to the existing app repository. It does not modify the separate public-benefits website or its Netlify deployment.

## What is included

- /fqhconboarding/ — FQHC intake page.
- /fqhconboarding/loi/?id=... — non-binding LOI review and typed-name electronic acknowledgment.
- /fqhconboarding/admin/ — private-by-token internal dashboard.
- /fqhconboarding/continue/?token=... — customer-specific secure clinic selection and continuation page; link is sent automatically on day 12.
- netlify/functions/fqhc-api.js — server-side intake, admin actions, and Stripe Checkout session creation.
- netlify/functions/fqhc-stripe-webhook.js — verifies Stripe webhook signatures and activates subscriptions after Stripe confirms checkout.
- google-apps-script/Code.gs — free Google Sheets / Drive / MailApp backend, signed PDF generation, and daily evaluation reminders.

No HubSpot account, CRM subscription, paid e-signature subscription, paid automation platform, or new monthly software plan is required.

## Customer journey

1. FQHC submits its organization, decision-maker, and clinic-location details.
2. The parent FQHC is stored as one organization row; every clinic location is stored as a separate child row linked by organizationId.
3. The 14-day no-charge evaluation starts automatically at submission. The contact receives the start/end dates and welcome email immediately.
4. On day 7, the daily Google Apps Script trigger emails the authorized representative the non-binding LOI link. Signing creates a dated PDF in the owner's private Drive folder and emails it to the signer, original contact, and Radiant Motive. Signing does not start, extend, or restart the evaluation.
5. If unsigned, automated LOI reminders are sent on days 9 and 11. On day 12, the organization receives the proposed $200-per-participating-clinic monthly price and instructions to confirm which sites it wants to continue with.
6. On day 14, the evaluation is marked complete and the contact receives an end-of-evaluation notice. No automatic conversion or billing occurs.
7. On day 12, the organization receives a unique, expiring secure link to its self-service continuation page. The decision-maker selects participating clinic locations and sees the monthly total before proceeding. The token is stored as a SHA-256 hash in the Google Sheet and expires 45 days after the scheduled evaluation end date.
8. After evaluation, the decision-maker can use that same link to create one consolidated Stripe-hosted subscription checkout for the parent FQHC. The server validates the token, clinic ownership, and evaluation end date before creating checkout. The founder can still use the internal dashboard as an administrative fallback.
8. Stripe's signed webhook updates subscription status and sends activation notices. The customer is charged only if it separately completes Stripe checkout.

The proposed ongoing price in this build is $200 per selected clinic per month. The customer is charged only if they complete Stripe checkout.

## Free / pay-as-you-go services

- **GitHub:** existing repository and a feature branch; no additional subscription.
- **Netlify:** the existing Free plan can host the static pages and serverless functions. Netlify's credit-based Free plan has a 300-credit monthly hard limit; function compute and requests consume credits. Do not enable paid auto-recharge or upgrade to a paid plan for this prototype.
- **Google Sheets, Apps Script, Drive, and MailApp:** used as the lightweight business CRM, PDF storage, mailer, and reminder scheduler. Apps Script has quotas: the current published MailApp recipient limit is 100 recipients/day for consumer Gmail accounts and 1,500/day for Google Workspace accounts. These are sufficient for a small pilot if usage remains low. Use an existing Google account; do not purchase a new Workspace plan for this build.
- **Stripe Standard:** hosted Checkout Sessions are created on demand. Standard payments have no monthly platform fee. Current published US domestic card pricing is 2.9% + $0.30 per successful charge; Stripe Billing pay-as-you-go adds 0.7% of recurring billing volume. These are transaction fees, not monthly software subscriptions. The customer subscription itself is the product being sold; it is not a subscription to CRM or automation software.

Free tiers and quotas can change. Keep Netlify on Free with its hard limit, monitor usage, and do not add paid services without explicit approval.

## One-time Google Apps Script setup

1. Open Google Apps Script while signed into the Google account that should own the FQHC spreadsheet and send the emails.
2. Create a standalone project named **Radiant Motive FQHC Onboarding**.
3. Replace Code.gs with google-apps-script/Code.gs.
4. In Project Settings, enable the display of appsscript.json, then replace it with google-apps-script/appsscript.json.
5. Save, select setup, and run it once. Approve the Google permissions. It creates:
   - a spreadsheet with FQHC Organizations, Clinic Sites, and Activity Log tabs;
   - a private Drive folder for signed LOI PDFs;
   - a daily reminder trigger at approximately 9:00 a.m. Eastern;
   - a random API_SECRET.
6. In the Apps Script execution log, copy the generated API_SECRET into Netlify as APPS_SCRIPT_SHARED_SECRET. Do not put it in GitHub, the website HTML, or a chat message.
7. In Apps Script **Project Settings → Script Properties**, set ADMIN_EMAIL to the address that should receive internal notifications. If you use a consumer Gmail account, messages will be sent from that account with the Radiant Motive Navigator sender name. If you already have an existing Workspace mailbox and use it as the script owner, messages can be sent from that mailbox; do not buy a new plan just for this.
8. Deploy → New deployment → Web app:
   - Execute as: **Me**
   - Who has access: **Anyone** (anonymous public access)
   - Copy the Web App URL. The Netlify server-side function calls it with the shared secret; the secret is never sent to the browser.
9. If your Google Workspace administrator blocks anonymous Apps Script web apps, do not weaken account security or buy a service. Use a Google account where you can authorize the web app or ask the Workspace administrator whether this deployment is permitted.

## One-time Netlify environment variables

In the existing **FQHC app Netlify project only**, add these environment variables for Deploy Previews and Production:

| Variable | Value |
|---|---|
| APP_ORIGIN | https://app.radiantmotivenavigator.com in Production; the Netlify Deploy Preview URL while testing a preview |
| APPS_SCRIPT_URL | The Apps Script Web App URL from step 8 |
| APPS_SCRIPT_SHARED_SECRET | The generated API_SECRET from step 6 |
| ADMIN_TOKEN | A long random password created by the owner; keep it private |
| STRIPE_SECRET_KEY | Stripe secret key; use a test-mode key while testing |
| STRIPE_PRICE_ID | The recurring monthly Price ID for $200 per clinic |
| STRIPE_WEBHOOK_SECRET | The signing secret for the Stripe webhook endpoint |

Never place Stripe keys, Apps Script secrets, or the admin token in GitHub files or browser code.

## One-time Stripe setup

1. In Stripe **test mode**, create a product such as **Radiant Motive Navigator — per clinic**.
2. Create a recurring monthly price of **$200 USD**. Copy its price_... ID into STRIPE_PRICE_ID.
3. Add a webhook endpoint:
   https://app.radiantmotivenavigator.com/.netlify/functions/fqhc-stripe-webhook
4. Subscribe to:
   - checkout.session.completed
   - checkout.session.async_payment_succeeded
   - customer.subscription.updated
   - customer.subscription.deleted
5. Copy the webhook signing secret into STRIPE_WEBHOOK_SECRET.
6. Test the full journey in Stripe test mode before replacing the test key, price ID, and webhook secret with live-mode values.

The app creates a Stripe-hosted Checkout Session with the selected clinic quantity. Stripe handles the card details; this app never receives or stores card numbers.

## Pages after deployment

- FQHC request: /fqhconboarding/
- LOI signing: /fqhconboarding/loi/?id=<organization-id> (the system emails the actual link)
- Internal dashboard: /fqhconboarding/admin/
- Checkout return: /fqhconboarding/success/

The dashboard asks for ADMIN_TOKEN. It is a lightweight owner-only access gate, not a full multi-user identity system. Do not share the token. The customer continuation link is a bearer link: send it only to the FQHC's authorized business contact and do not post or forward it publicly. Its raw token is not stored in the spreadsheet; only its SHA-256 hash and expiry are stored. The link expires 45 days after the scheduled evaluation end date. The signer email must match the primary work email submitted with the FQHC request; use the authorized representative as the primary contact when submitting. The Apps Script daily trigger sends the day-7 LOI, day-9/day-11 reminders, day-12 continuation/pricing email with the secure clinic-selection link, and day-14 evaluation-end notice. Set the Apps Script project time zone to America/New_York if 9:00 a.m. Eastern delivery is desired. The manual Start Evaluation action is retained only as a legacy/recovery action.

## Privacy and legal boundaries

- Store organization details, clinic names/locations, business contact details, LOI signature metadata, evaluation dates, and Stripe identifiers only.
- Do not collect patient names, Medicaid IDs, diagnoses, medical details, documents, or any patient-level analytics.
- The typed-name signature record stores the representative's name, title, email, timestamp, and terms version. It is not a third-party certified e-signature workflow. Have counsel review the LOI and electronic-signature process before relying on it for a binding agreement.
- The LOI is non-binding and is automatically sent on day 7 of the evaluation. The 14-day evaluation begins when the FQHC submits its request; signing does not start, extend, or restart it and does not create a purchase or payment obligation.
- The evaluation is no-charge for 14 days and has no automatic conversion or billing.
- A paid subscription requires a separate Stripe checkout completed by the FQHC.
- This is an early operational build, not a security certification, HIPAA determination, BAA, or production SLA.

## Deployment boundary

This branch is fqhconboarding-no-cost, based on the FQHC app's main branch. Review and test the Deploy Preview before merging. Do not merge these files into public-medicaid-ad-revenue-mvp-2026-11, and do not change the separate public-benefits Netlify project.
