# Tally form setup — FQHC nonbinding LOI

This form uses the existing Radiant Motive FQHC LOI terms. Do not turn it into a purchase agreement or payment authorization.

## Create the form

1. Sign in to Tally and create a new form named **Radiant Motive Navigator — Maryland FQHC Nonbinding LOI**.
2. Use the following description:

   > This nonbinding Letter of Intent records an organization's interest in independently evaluating Radiant Motive Navigator. It is not a purchase order, paid pilot agreement, subscription, or payment authorization. No fees are due by signing.

3. Add the LOI text blocks below in the same order. The form's PDF export must include these terms before the signature field.
4. Add the fields using the exact labels shown below. The Google Sheets automation matches these labels.
5. Add a required Tally **Signature** field with the exact label **Signature**.
6. Add a required checkbox: **I confirm that I am authorized to sign on behalf of this organization.**
7. Add a required checkbox: **I understand that this LOI is nonbinding, no fees are due by signing, and any evaluation start or paid deployment requires separate written confirmation.**
8. In Tally settings, connect the form to Google Sheets. The Google Sheets integration is free. Use a new spreadsheet for this form.
9. In Tally email notifications, notify Contact@radiantmotivenavigator.com. If the respondent notification option is available, send the respondent a copy and attach the signed submission PDF.
10. Publish the form and copy its share URL (for example, https://tally.so/r/AbCd12). Add it to `window.RMN_FQHC_CONFIG.tallyFormUrl` in `fqhc/config.js`.

## Exact LOI text blocks

### Opening

**RADIANT MOTIVE NAVIGATOR — LETTER OF INTENT — Maryland FQHC Navigator Evaluation**

This nonbinding Letter of Intent (“LOI”) records the undersigned organization's interest in independently evaluating Radiant Motive Navigator, a digital navigation platform designed to help individuals understand program pathways, prepare for next steps, and connect with relevant resources. The Navigator is intended to complement—not replace—the organization's existing services, staff, or official government and healthcare systems.

### 1. Organization and Contact Information

Add the fields:

- **Organization legal name** — required
- **Organization / public-facing name** — optional
- **Primary contact name** — required
- **Primary contact title** — required
- **Business email** — required, email validation
- **Phone** — optional
- **Organization website** — optional

### 2. Evaluation Interest

Add this text:

The organization expresses interest in a proposed no-cost, 14-day organizational evaluation of Radiant Motive Navigator, subject to mutual coordination and confirmation of evaluation access and scope.

Intended evaluation start date (if known): optional date field.

Programs / navigation pathways of interest: optional long-text field.

### 3. Participating Clinic Locations

Add this text:

The organization may identify one or more clinic locations for evaluation or potential future subscription. Listing locations in this LOI does not activate paid service or create a payment obligation.

Add optional fields with these exact labels:

- **Clinic/site 1**
- **Clinic/site 2**
- **Clinic/site 3**
- **Clinic/site 4**
- **Clinic/site 5**
- **Additional clinic locations**

For Additional clinic locations, ask the respondent to list one clinic per line. They may add a city/state after a vertical bar, for example: `Northside Clinic | Baltimore, MD`.

### 4. Proposed Subscription Framework (For Planning Only)

Add this exact text:

The proposed subscription rate following evaluation is $200 per participating clinic site per month. The subscription is calculated by the number of clinic sites the organization elects to activate—not as one flat fee for the entire organization.

Illustrative examples: 1 site = $200/month; 5 sites = $1,000/month; 10 sites = $2,000/month.

The organization may begin with selected locations and expand to additional locations later, subject to the applicable subscription arrangement. Any paid subscription, activation date, billing frequency, scope, and additional features will be governed only by a separate written agreement or order form accepted by both parties.

### 5. Nonbinding Nature; No Purchase Commitment

Add this exact text:

This LOI is an expression of interest only. It is nonbinding and does not require either party to enter into an evaluation, subscription, purchase, partnership, or other commercial relationship. It does not reserve capacity, guarantee product availability, establish service levels, create exclusivity, or authorize access to organizational systems or data. No fees are due by signing this LOI. Any evaluation or paid deployment will require separate written confirmation and, where applicable, a separate agreement.

### 6. Privacy, Security, and Product Boundaries

Add this exact text:

Radiant Motive Navigator is a non-clinical navigation tool. It does not make eligibility determinations, certify benefits, provide clinical care, replace official systems, or serve as an electronic health record. No patient-identifiable, clinical, or other sensitive information should be entered into the public preview. Any organizational tracking, analytics, data exchange, or production use involving organizational or individual-level information must be separately scoped, reviewed, and approved before activation, including appropriate security, privacy, access, and data-retention controls.

### 7. Authorized Representative

Add this exact text:

By signing below, the representative confirms only the organization's interest in exploring the proposed evaluation. The signature does not create a purchase commitment.

Add these fields:

- **Authorized representative** — required
- **Authorized representative title** — required
- **Signature** — required Tally signature block
- **Signature date** — required date field
- Required checkbox: **I confirm that I am authorized to sign on behalf of this organization.**
- Required checkbox: **I understand that this LOI is nonbinding, no fees are due by signing, and any evaluation start or paid deployment requires separate written confirmation.**

Add the closing text:

**Radiant Motive LLC | Radiant Motive Navigator**  
Contact@radiantmotivenavigator.com

## Important settings

- Do not add a patient name, Medicaid ID, diagnosis, clinical details, notice upload, or medical-document upload field.
- Do not add a card or payment field to the LOI form.
- Do not describe the LOI as a paid agreement or a binding subscription.
- Keep the Tally signature field and the signed-submission PDF enabled.
- Tally describes this as simple electronic signature capture and advises users to check applicable legal requirements. The LOI is nonbinding; seek legal review if the organization requires a more formal signature process or stronger identity verification.
