# FQHC onboarding — free-resource setup

## What this build uses

- **Tally Free:** FQHC LOI intake, simple electronic signature, signed submission PDF, and Google Sheets integration.
- **Google Sheets:** organization-level tracking and separate clinic-location rows.
- **Google Apps Script:** no-cost processing, evaluation start approval, 14-day reminders, and email notifications using the Google account already connected to the Sheet.
- **Existing Netlify Free project:** serves the FQHC pages and the Stripe webhook function.
- **Existing Stripe account:** recurring $200/month per participating clinic site. Stripe charges variable transaction and Billing fees when payments occur; this is not a new monthly software subscription.

No HubSpot, DocuSign, Zapier, Make, paid CRM, or new paid hosting subscription is required.

## 1. Create the Tally LOI form

Follow [TALLY_FORM_SETUP.md](TALLY_FORM_SETUP.md) exactly. The field labels are important because the Apps Script reads them from the Google Sheet.

Connect the published Tally form to a new Google Sheet using Tally's free Google Sheets integration. The spreadsheet will receive a row for each signed LOI.

## 2. Connect the Google Sheet to Apps Script

1. Open the Google Sheet created by the Tally integration.
2. Choose **Extensions → Apps Script**.
3. Replace the starter code with the contents of [google-apps-script/Code.gs](google-apps-script/Code.gs).
4. Open **Project Settings → Script Properties** and add:
   - `RMN_INTERNAL_EMAIL` = `Contact@radiantmotivenavigator.com`
   - `RMN_WEBHOOK_SHARED_SECRET` = a long random secret generated in your password manager
   - `RMN_DEMO_URL` = `https://app.radiantmotivenavigator.com/`
   - `RMN_ACTIVATION_URL` = `https://app.radiantmotivenavigator.com/fqhc/activate/`
5. Save the script. Select `setup` and click **Run** once. Authorize the requested Google Sheets and email permissions.
6. The script will:
   - Find the Tally response tab by its field headers.
   - Add the RMN workflow columns.
   - Create an `RMN Clinics` tab with one row per clinic site.
   - Create an `RMN Activity` log.
   - Install a 15-minute submission processor, a daily evaluation reminder, and an edit trigger.

### Starting an evaluation

A signed LOI does **not** start the evaluation automatically. This preserves the LOI's requirement for mutual coordination and confirmation of access and scope.

After reviewing the organization and clinic list, change that row's **RMN Admin Action** cell from `PENDING` to `APPROVE_START`.

- If the intended evaluation start date is today or earlier, the 14-day evaluation starts and the access email is sent.
- If the intended start date is in the future, the evaluation is scheduled and the access email is sent on that date.
- The script sends check-ins on day 7 and day 12, then an end-of-evaluation notice on day 14.
- The end notice links to the separate activation page. No automatic billing occurs.

The response row shows the workflow status and dates. The `RMN Clinics` tab lists clinic locations separately under their parent FQHC account ID.

## 3. Create the Stripe subscription product and pricing table

In the existing Stripe account:

1. Create a product named **Radiant Motive Navigator — FQHC**.
2. Create a recurring monthly price of **$200 USD per clinic site**.
3. Create a Stripe Pricing Table using that recurring price.
4. Enable customer quantity adjustment so the FQHC can select the number of clinic sites it elects to activate. Set an appropriate maximum quantity for your business.
5. Add an optional text custom field named **Clinic locations to activate** so the organization can identify the selected sites.
6. Set the pricing table's post-checkout redirect to:

   `https://app.radiantmotivenavigator.com/fqhc/activation-confirmed/?session_id={CHECKOUT_SESSION_ID}`

7. Copy the Pricing Table ID and publishable key into `fqhc/config.js`:
   - `stripePricingTableId`
   - `stripePublishableKey`

The activation page adds the FQHC's `RMN Account ID` as Stripe's `client-reference-id`. The Apps Script uses that ID to match the completed checkout to the parent organization.

### Stripe fees

Stripe Billing's pay-as-you-go price is currently 0.7% of Billing volume, in addition to standard payment processing fees (for example, 2.9% + $0.30 per successful domestic card charge). These are usage-based fees, not a fixed monthly software subscription. Confirm the current Stripe fee schedule in your own account before going live.

## 4. Configure the Stripe webhook

In Stripe Developers → Webhooks, add this endpoint:

`https://app.radiantmotivenavigator.com/.netlify/functions/stripe-webhook`

Subscribe to these events:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

Copy the endpoint's signing secret (starts with `whsec_`) for the Netlify environment variable below.

## 5. Add Netlify environment variables

In the existing Netlify project for `app.radiantmotivenavigator.com`, add these environment variables. Do not put secret keys in GitHub files or public JavaScript.

| Variable | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...` for testing, later `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the Stripe webhook endpoint |
| `APPS_SCRIPT_WEBHOOK_URL` | Apps Script Web App URL from the next step |
| `APPS_SCRIPT_SHARED_SECRET` | Same random secret as `RMN_WEBHOOK_SHARED_SECRET` in Script Properties |

The free Netlify project already has the Functions directory configured in `netlify.toml`. The new function verifies Stripe's signature before forwarding the event to Apps Script.

## 6. Deploy the Apps Script webhook

After adding the Script Properties:

1. In Apps Script, choose **Deploy → New deployment**.
2. Select **Web app**.
3. Execute as **Me**.
4. Set access so Stripe's Netlify webhook bridge can reach the endpoint (the bridge authenticates the payload using the shared secret).
5. Deploy and copy the Web App URL into Netlify as `APPS_SCRIPT_WEBHOOK_URL`.

The Apps Script endpoint does not accept unauthenticated updates. Use a long random shared secret and keep it only in Script Properties and Netlify environment variables.

## 7. Add the Tally form link

After publishing the Tally form, set `tallyFormUrl` in `fqhc/config.js` to the Tally share URL. The `/loi/` page will convert the share URL to an embed URL.

## 8. Test before using with a real FQHC

1. Submit a test LOI using a test organization and a test business email.
2. Confirm the signed submission appears in Google Sheets and a signed PDF is available in Tally.
3. Confirm the Apps Script processor creates an RMN Account ID and the clinic rows.
4. Change the test row's RMN Admin Action to `APPROVE_START`. Confirm the evaluation dates and welcome email.
5. Use Stripe **test mode** credentials and a test pricing table. Confirm that checkout passes the RMN Account ID through `client-reference-id` and that the webhook updates the correct row.
6. Only after testing should you replace test credentials with live Stripe credentials and configure the live pricing table/webhook.

## Important boundaries and free-tier limits

- No patient information is collected or stored. This is business onboarding only.
- The current app preview is display-only clinic branding, not a private tenant, EHR integration, or production service. Do not describe it as a private production deployment.
- Tally's free plan is subject to its fair-use terms. Tally's signature field is simple electronic signature capture; check legal requirements if a clinic requires stronger identity verification or a formal e-signature audit workflow.
- Google Apps Script quotas apply. The official quotas currently include 100 email recipients/day for consumer accounts or 1,500/day for Google Workspace accounts, and 90 minutes/day or 6 hours/day of trigger runtime, respectively. Quotas can change.
- Netlify Free currently includes 300 credits/month with a hard limit. Production deployments, bandwidth, web requests, and Functions compute consume credits. Free Netlify Forms submissions are unlimited, but this implementation does not need to reactivate the disabled public analytics endpoint.
- Stripe is not free to process payments. It has no fixed monthly Billing fee on the pay-as-you-go option, but transaction and Billing fees apply when a customer pays.
- Signing the LOI never starts billing. Paid activation happens only when the FQHC affirmatively completes Stripe checkout.
