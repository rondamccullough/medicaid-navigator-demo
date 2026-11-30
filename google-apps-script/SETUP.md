# Radiant Motive Navigator — Google Workspace evaluation automation

This is the free/low-cost organization evaluation workflow intended to run under the company's existing Google Workspace account. It does not use HubSpot, paid CRM subscriptions, patient records, or automatic billing.

## What it does

- Accepts an organization-only 14-day evaluation request.
- Creates a private Google Sheet evaluation register.
- Sends a confirmation email with the selected guide.
- Installs one daily time trigger (approximately 9 a.m. in the project time zone) to process active evaluations.
- Provides a confirmation step for an unsubscribe link; only the explicit confirmation suppresses future evaluation emails.
- Uses a script lock to reduce duplicate submissions and overlapping daily processing.
- Sends the nonbinding LOI invitation on Day 7.
- Sends reminders on Days 9 and 11 if the LOI is unsigned.
- Sends a closeout email on Day 12.
- Closes the evaluation on Day 14, with no automatic charge.
- Accepts a typed electronic signature for the explicitly nonbinding LOI, generates a PDF copy, and emails it to the signer and company admin.

The system stores organization name, business contact details, selected state/guide, site count, dates, status, and signature audit details. It must never be used to collect patient names, Medicaid IDs, diagnoses, documents, or other patient information.

## One-time deployment — owner action required

1. Sign in to the company's Google Workspace account.
2. Open https://script.google.com/ and create a new Apps Script project named **Radiant Motive Navigator Evaluations**.
3. Replace the default Code.gs with the contents of this folder's Code.gs.
4. Open **Project Settings → Script Properties** and add:
   - ADMIN_EMAIL = monitored company inbox, such as Contact@radiantmotivenavigator.com
   - COMPANY_POSTAL_ADDRESS = valid business mailing address (required before commercial evaluation emails are sent)
   - PUBLIC_BASE_URL = https://app.radiantmotivenavigator.com
   - PAYMENT_LINK = leave blank until the actual Stripe Payment Link and separate licensing terms are approved (the current script does not initiate charges)
5. Save. Select `setup` in the function selector and click **Run**. Authorize Google Sheets, Gmail, and trigger access. This creates the evaluation spreadsheet and daily trigger. Keep the spreadsheet private to the company. The function returns the spreadsheet URL; retain it privately.
6. Select `testConfiguration` and click **Run**. It checks required properties, spreadsheet access, and available email quota without sending a test email.
7. Select **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Deploy and copy the Web App URL ending in /exec.
8. Test with an internal company email before opening the public form. Confirm that the row is added to the private register, the confirmation arrives, the LOI invitation can be signed, the PDF arrives, and the opt-out link displays a confirmation page before changing the Email Consent field to `NO`.
9. Add the Web App URL to the `ENDPOINT` constant in both `onboarding/index.html` and `loi/sign/index.html`.
10. Publish the website changes. The request and signature buttons remain disabled until an endpoint is configured.

## Required business details before launch

- A valid business postal address is required for commercial email footers. Do not publish or send evaluation outreach until it is entered in Script Properties.
- A real Stripe Payment Link and approved license terms are not included. Do not add a payment link until the owner supplies the exact URL and approves the offer. The system does not charge automatically.
- The public LOI is intentionally nonbinding. It is not a pilot contract, purchase order, service agreement, BAA, or deployment authorization.
- The logo field is a local browser preview only. The image is not uploaded or retained.

## Day schedule

- Day 0: request confirmation and access details.
- Day 7: LOI invitation.
- Day 9: reminder if unsigned.
- Day 11: final courtesy reminder if unsigned.
- Day 12: closeout and optional licensing discussion.
- Day 14: evaluation closed; no automatic payment.

The daily trigger runs at approximately 9 a.m. in the Apps Script project's time zone. It is a daily processor, not an exact-minute delivery guarantee. If a scheduled run is delayed, the processor advances through the next eligible reminder stage on subsequent runs; it does not promise delivery at an exact day/hour.

## Privacy, security, and operating boundaries

- Restrict the spreadsheet to the owner and authorized company personnel.
- Do not share the spreadsheet publicly or place it in a broadly shared folder.
- Each evaluation email includes an opt-out link. The recipient must confirm on the opt-out page; the script then sets that row's **Email Consent** field to `NO`. The daily processor checks this field and suppresses future evaluation emails. If someone opts out by replying instead, the owner must still set that row's field to `NO` manually.
- Do not collect patient data through this form.
- The form does not upload logos; the logo is read locally by the visitor's browser.
- Review Apps Script quotas and Google Workspace terms before scaling. This implementation is suitable for a small controlled evaluation cohort, not high-volume marketing.
- Do not represent this as an authenticated tenant, production integration, HIPAA determination, or clinic-approved system.
- Each clinic must perform its own privacy, security, legal, and procurement review before operational use.
