/**
 * Radiant Motive Navigator — FQHC onboarding automation
 *
 * Free stack:
 *   Tally Free -> Google Sheets (free integration) -> this Apps Script
 *   Stripe -> Netlify Function (signature verification) -> this Apps Script
 *
 * Run setup() once from the Google Sheet's Extensions > Apps Script editor.
 * Required Tally field labels are documented in automation/TALLY_FORM_SETUP.md.
 *
 * Do not put patient information, PHI, Medicaid IDs, diagnoses, or documents in this sheet.
 */

const RMN_CONFIG = {
  responseHeaderNames: {
    legalName: "Organization legal name",
    publicName: "Organization / public-facing name",
    contactName: "Primary contact name",
    contactTitle: "Primary contact title",
    email: "Business email",
    phone: "Phone",
    website: "Organization website",
    intendedStart: "Intended evaluation start date (if known)",
    programs: "Programs / navigation pathways of interest",
    site1: "Clinic/site 1",
    site2: "Clinic/site 2",
    site3: "Clinic/site 3",
    site4: "Clinic/site 4",
    site5: "Clinic/site 5",
    additionalSites: "Additional clinic locations",
    signer: "Authorized representative",
    signerTitle: "Authorized representative title",
    signature: "Signature"
  },
  workflowColumns: [
    "RMN Account ID",
    "RMN Workflow Status",
    "RMN Admin Action",
    "RMN Evaluation Start",
    "RMN Evaluation End",
    "RMN Day 7 Reminder Sent",
    "RMN Day 12 Reminder Sent",
    "RMN Day 14 Notice Sent",
    "RMN Stripe Customer ID",
    "RMN Stripe Subscription ID",
    "RMN Checkout Session ID",
    "RMN Subscription Status",
    "RMN Active Clinic Count",
    "RMN Activation Clinic List",
    "RMN Monthly Amount",
    "RMN Currency",
    "RMN Activation Date",
    "RMN Processed At",
    "RMN Admin Notes"
  ],
  clinicSheetName: "RMN Clinics",
  activitySheetName: "RMN Activity",
  adminActions: ["PENDING", "APPROVE_START", "APPROVED", "DECLINE"],
  defaultInternalEmail: "Contact@radiantmotivenavigator.com",
  defaultDemoUrl: "https://app.radiantmotivenavigator.com/",
  defaultActivationUrl: "https://app.radiantmotivenavigator.com/fqhc/activate/"
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Open this script from the Tally-linked Google Sheet.");
  PropertiesService.getScriptProperties().setProperty("RMN_SPREADSHEET_ID", ss.getId());

  const responseSheet = findResponseSheet_(ss);
  ensureWorkflowColumns_(responseSheet);
  ensureSheet_(ss, RMN_CONFIG.clinicSheetName, [
    "RMN Account ID", "Parent FQHC", "Clinic / Site Name",
    "Clinic Status", "Subscription Status", "Notes"
  ]);
  ensureSheet_(ss, RMN_CONFIG.activitySheetName, [
    "Timestamp", "RMN Account ID", "Event", "Details"
  ]);
  setAdminActionValidation_(responseSheet);
  installTriggers_(ss);

  SpreadsheetApp.getUi().alert(
    "Radiant Motive FQHC automation is installed. New signed LOIs will be queued for review. " +
    "Set the RMN_WEBHOOK_SHARED_SECRET script property before enabling Stripe webhooks."
  );
}

function installTriggers_(ss) {
  const handlers = ["processNewSubmissions", "dailyEvaluationAutomation", "handleEdit"];
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (handlers.indexOf(trigger.getHandlerFunction()) !== -1) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger("processNewSubmissions").timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger("dailyEvaluationAutomation").timeBased().everyDays(1).atHour(8).create();
  ScriptApp.newTrigger("handleEdit").forSpreadsheet(ss).onEdit().create();
}

function processNewSubmissions() {
  const ss = spreadsheet_();
  const sheet = findResponseSheet_(ss);
  ensureWorkflowColumns_(sheet);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;

  const headers = headerMap_(values[0]);
  const required = [
    RMN_CONFIG.responseHeaderNames.legalName,
    RMN_CONFIG.responseHeaderNames.email,
    RMN_CONFIG.responseHeaderNames.signature,
    "RMN Account ID"
  ];
  required.forEach(function(name) {
    if (headers[name] === undefined) throw new Error("Missing Tally field/header: " + name);
  });

  for (let rowNumber = 2; rowNumber <= values.length; rowNumber++) {
    const row = values[rowNumber - 1];
    const accountId = valueByHeader_(row, headers, "RMN Account ID");
    const signature = valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.signature);
    const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
    const legalName = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));

    if (accountId || !signature || !email || !legalName) continue;

    const newAccountId = "RMN-" + Utilities.getUuid().split("-")[0].toUpperCase();
    const now = new Date();
    setByHeader_(sheet, rowNumber, headers, "RMN Account ID", newAccountId);
    setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", "LOI_SIGNED_PENDING_REVIEW");
    setByHeader_(sheet, rowNumber, headers, "RMN Admin Action", "PENDING");
    setByHeader_(sheet, rowNumber, headers, "RMN Processed At", now);
    appendClinicRows_(ss, newAccountId, row, headers, legalName);
    logActivity_(ss, newAccountId, "LOI_SIGNED", "Signed nonbinding LOI received; evaluation is pending separate approval.");

    sendLoiReceivedEmail_(row, headers, newAccountId);
  }
}

function handleEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const ss = sheet.getParent();
  const responseSheet = findResponseSheet_(ss);
  if (sheet.getSheetId() !== responseSheet.getSheetId() || e.range.getRow() < 2) return;

  const headers = headerMap_(responseSheet.getRange(1, 1, 1, responseSheet.getLastColumn()).getValues()[0]);
  const adminActionCol = headers["RMN Admin Action"];
  if (adminActionCol === undefined || e.range.getColumn() !== adminActionCol + 1) return;

  const action = text_(e.value).toUpperCase();
  if (action === "APPROVE_START") startEvaluation_(responseSheet, e.range.getRow(), headers);
  if (action === "DECLINE") {
    setByHeader_(responseSheet, e.range.getRow(), headers, "RMN Workflow Status", "CLOSED_NO_EVALUATION");
    logActivity_(ss, text_(valueByHeader_(responseSheet.getRange(e.range.getRow(), 1, 1, responseSheet.getLastColumn()).getValues()[0], headers, "RMN Account ID")), "EVALUATION_DECLINED", "Evaluation was not started.");
  }
}

function startEvaluation_(sheet, rowNumber, headers) {
  const row = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
  const accountId = text_(valueByHeader_(row, headers, "RMN Account ID"));
  if (!accountId) return;

  const currentStatus = text_(valueByHeader_(row, headers, "RMN Workflow Status"));
  if (currentStatus === "EVALUATION_ACTIVE" || currentStatus === "EVALUATION_SCHEDULED" || currentStatus === "EVALUATION_COMPLETE") return;

  const requestedStart = parseDate_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.intendedStart));
  const today = dateOnly_(new Date());
  const startDate = requestedStart && requestedStart.getTime() > today.getTime() ? requestedStart : today;
  const endDate = addDays_(startDate, 14);
  const scheduled = startDate.getTime() > today.getTime();

  setByHeader_(sheet, rowNumber, headers, "RMN Evaluation Start", startDate);
  setByHeader_(sheet, rowNumber, headers, "RMN Evaluation End", endDate);
  setByHeader_(sheet, rowNumber, headers, "RMN Admin Action", "APPROVED");
  setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", scheduled ? "EVALUATION_SCHEDULED" : "EVALUATION_ACTIVE");

  const ss = sheet.getParent();
  logActivity_(ss, accountId, scheduled ? "EVALUATION_SCHEDULED" : "EVALUATION_STARTED",
    "14-day no-cost evaluation; start " + formatDate_(startDate) + "; end " + formatDate_(endDate) + ".");

  if (scheduled) {
    sendScheduledEvaluationEmail_(row, headers, startDate, endDate);
  } else {
    sendEvaluationStartEmail_(row, headers, accountId, startDate, endDate);
  }
}

function dailyEvaluationAutomation() {
  processNewSubmissions();

  const ss = spreadsheet_();
  const sheet = findResponseSheet_(ss);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;
  const headers = headerMap_(values[0]);
  const today = dateOnly_(new Date());

  for (let rowNumber = 2; rowNumber <= values.length; rowNumber++) {
    const row = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
    const accountId = text_(valueByHeader_(row, headers, "RMN Account ID"));
    if (!accountId) continue;

    let status = text_(valueByHeader_(row, headers, "RMN Workflow Status"));
    const startDate = parseDate_(valueByHeader_(row, headers, "RMN Evaluation Start"));
    const endDate = parseDate_(valueByHeader_(row, headers, "RMN Evaluation End"));
    if (!startDate || !endDate) continue;

    if (status === "EVALUATION_SCHEDULED" && today.getTime() >= dateOnly_(startDate).getTime()) {
      setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", "EVALUATION_ACTIVE");
      status = "EVALUATION_ACTIVE";
      sendEvaluationStartEmail_(row, headers, accountId, startDate, endDate);
      logActivity_(ss, accountId, "EVALUATION_STARTED", "Scheduled evaluation access began.");
    }

    if (status !== "EVALUATION_ACTIVE") continue;

    const elapsed = daysBetween_(dateOnly_(startDate), today);
    if (elapsed >= 7 && !valueByHeader_(row, headers, "RMN Day 7 Reminder Sent")) {
      sendEvaluationReminder_(row, headers, accountId, 7, endDate);
      setByHeader_(sheet, rowNumber, headers, "RMN Day 7 Reminder Sent", new Date());
      logActivity_(ss, accountId, "DAY_7_REMINDER", "Evaluation midpoint reminder sent.");
    }
    if (elapsed >= 12 && !valueByHeader_(row, headers, "RMN Day 12 Reminder Sent")) {
      sendEvaluationReminder_(row, headers, accountId, 12, endDate);
      setByHeader_(sheet, rowNumber, headers, "RMN Day 12 Reminder Sent", new Date());
      logActivity_(ss, accountId, "DAY_12_REMINDER", "Evaluation ends in two days reminder sent.");
    }
    if (elapsed >= 14 && !valueByHeader_(row, headers, "RMN Day 14 Notice Sent")) {
      setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", "EVALUATION_COMPLETE");
      setByHeader_(sheet, rowNumber, headers, "RMN Day 14 Notice Sent", new Date());
      sendEvaluationCompleteEmail_(row, headers, accountId);
      logActivity_(ss, accountId, "EVALUATION_COMPLETE", "14-day evaluation period ended; no automatic billing.");
    }
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("RMN_WEBHOOK_SHARED_SECRET") || "";
    if (!expected || payload.secret !== expected) {
      return jsonResponse_({ ok: false, error: "Unauthorized" }, 401);
    }
    if (payload.source !== "stripe" || !payload.event) {
      return jsonResponse_({ ok: false, error: "Unsupported webhook payload" }, 400);
    }
    processStripeEvent_(payload.event);
    return jsonResponse_({ ok: true });
  } catch (err) {
    logActivity_(spreadsheet_(), "", "WEBHOOK_ERROR", String(err));
    return jsonResponse_({ ok: false, error: String(err) }, 500);
  }
}

function processStripeEvent_(event) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = findResponseSheet_(ss);
  const headers = headerMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
  const type = event.type || "";
  const object = event.data && event.data.object ? event.data.object : {};
  const subscription = event.subscription_details || null;

  if (type === "checkout.session.completed") {
    const accountId = text_(object.client_reference_id);
    const rowNumber = findRowByHeaderValue_(sheet, headers, "RMN Account ID", accountId);
    if (!rowNumber) {
      logActivity_(ss, accountId, "STRIPE_CHECKOUT_UNMATCHED", "Checkout completed but no matching RMN Account ID was found.");
      return;
    }
    const subId = text_(object.subscription || (subscription && subscription.id));
    const customerId = text_(object.customer);
    const subStatus = text_((subscription && subscription.status) || "active").toUpperCase();
    const items = subscription && subscription.items && subscription.items.data ? subscription.items.data : [];
    const quantity = items.reduce(function(total, item) { return total + Number(item.quantity || 0); }, 0);
    const monthlyCents = items.reduce(function(total, item) {
      const price = item.price || {};
      const unit = Number(price.unit_amount || 0);
      const interval = price.recurring && price.recurring.interval;
      return total + (interval === "month" ? unit * Number(item.quantity || 0) : 0);
    }, 0);
    const currency = items.length && items[0].price ? text_(items[0].price.currency).toUpperCase() : text_(object.currency).toUpperCase();

    setByHeader_(sheet, rowNumber, headers, "RMN Stripe Customer ID", customerId);
    setByHeader_(sheet, rowNumber, headers, "RMN Stripe Subscription ID", subId);
    setByHeader_(sheet, rowNumber, headers, "RMN Checkout Session ID", text_(object.id));
    setByHeader_(sheet, rowNumber, headers, "RMN Subscription Status", subStatus);
    setByHeader_(sheet, rowNumber, headers, "RMN Active Clinic Count", quantity);
    const activationClinicList = getStripeCustomField_(object, "Clinic locations to activate");
    setByHeader_(sheet, rowNumber, headers, "RMN Activation Clinic List", activationClinicList);
    if (activationClinicList) markSelectedClinics_(ss, accountId, activationClinicList);
    setByHeader_(sheet, rowNumber, headers, "RMN Monthly Amount", monthlyCents / 100);
    setByHeader_(sheet, rowNumber, headers, "RMN Currency", currency);
    setByHeader_(sheet, rowNumber, headers, "RMN Activation Date", new Date());
    setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", subStatus === "ACTIVE" ? "SUBSCRIPTION_ACTIVE" : "SUBSCRIPTION_" + subStatus);
    logActivity_(ss, accountId, "SUBSCRIPTION_CHECKOUT_COMPLETED", "Stripe checkout completed; status " + subStatus + "; sites " + quantity + "; monthly amount " + (monthlyCents / 100) + " " + currency + ".");
    if (subStatus === "ACTIVE" || subStatus === "TRIALING") sendActivationEmail_(sheet, rowNumber, headers, quantity, monthlyCents / 100, currency);
    return;
  }

  const subscriptionId = text_(object.id || object.subscription || (object.parent && object.parent.subscription_details && object.parent.subscription_details.subscription));
  if (!subscriptionId) return;
  const rowNumber = findRowByHeaderValue_(sheet, headers, "RMN Stripe Subscription ID", subscriptionId);
  if (!rowNumber) {
    logActivity_(ss, "", "STRIPE_SUBSCRIPTION_UNMATCHED", type + " for " + subscriptionId + " did not match a stored subscription.");
    return;
  }

  if (type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
    const status = type === "customer.subscription.deleted" ? "CANCELED" : text_(object.status).toUpperCase();
    setByHeader_(sheet, rowNumber, headers, "RMN Subscription Status", status);
    setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", status === "ACTIVE" ? "SUBSCRIPTION_ACTIVE" : "SUBSCRIPTION_" + status);
    logActivity_(ss, text_(valueByHeader_(sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0], headers, "RMN Account ID")), "SUBSCRIPTION_STATUS_CHANGED", status);
    return;
  }

  if (type === "invoice.payment_failed") {
    setByHeader_(sheet, rowNumber, headers, "RMN Subscription Status", "PAST_DUE");
    setByHeader_(sheet, rowNumber, headers, "RMN Workflow Status", "SUBSCRIPTION_PAST_DUE");
    const row = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
    const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
    if (email) sendEmail_(email, "Action needed: Radiant Motive Navigator subscription payment", "Stripe reported a failed subscription payment. Please update the payment method through your Stripe customer portal or contact Contact@radiantmotivenavigator.com. No patient information is needed.");
    logActivity_(ss, text_(valueByHeader_(row, headers, "RMN Account ID")), "PAYMENT_FAILED", "Stripe invoice payment failed.");
  }
}

function sendLoiReceivedEmail_(row, headers, accountId) {
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  const contact = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.contactName));
  const internal = internalEmail_();
  const message = "We received the signed nonbinding Letter of Intent for " + org + ".\n\n" +
    "The LOI records interest only. No fees are due by signing, and the 14-day evaluation has not started. " +
    "Radiant Motive will separately coordinate and confirm the evaluation scope and start date.\n\n" +
    "Reference: " + accountId + "\n\nRadiant Motive Navigator";
  if (email) sendEmail_(email, "We received your Radiant Motive Navigator LOI", "Hello " + (contact || "there") + ",\n\n" + message);
  sendEmail_(internal, "New FQHC LOI signed — review evaluation request", org + "\nContact: " + contact + "\nEmail: " + email + "\nAccount reference: " + accountId + "\n\nReview the clinic list, coordinate access and scope, then set RMN Admin Action to APPROVE_START in the response sheet when ready. The evaluation does not start automatically when the LOI is signed.");
}

function sendScheduledEvaluationEmail_(row, headers, startDate, endDate) {
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  if (!email) return;
  sendEmail_(email, "Your Radiant Motive Navigator evaluation is scheduled",
    "Hello,\n\nYour no-cost 14-day organizational evaluation for " + org + " is scheduled to begin on " + formatDate_(startDate) +
    ". The planned end date is " + formatDate_(endDate) + ". We will send the preview link when the evaluation begins. No paid subscription or automatic billing is created by the LOI.\n\nRadiant Motive Navigator");
}

function sendEvaluationStartEmail_(row, headers, accountId, startDate, endDate) {
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  const siteName = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.site1)) ||
    text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.publicName)) || org;
  const url = demoUrl_(siteName);
  if (!email) return;
  const body = "Hello,\n\nYour no-cost 14-day Radiant Motive Navigator organizational evaluation is now active.\n\n" +
    "Organization: " + org + "\nStart date: " + formatDate_(startDate) + "\nEnd date: " + formatDate_(endDate) + "\n" +
    "Preview link: " + url + "\n\n" +
    "This is the current display-only clinic-branded preview, not an authenticated private tenant, EHR integration, or production service. " +
    "Please do not enter patient-identifiable or clinical information.\n\n" +
    "We will check in during the evaluation. The LOI is nonbinding, no fees are due by signing, and no paid subscription will begin unless your organization separately completes checkout.\n\n" +
    "Evaluation reference: " + accountId + "\nRadiant Motive Navigator";
  sendEmail_(email, "Your 14-day Radiant Motive Navigator evaluation is active", body);
}

function sendEvaluationReminder_(row, headers, accountId, day, endDate) {
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  if (!email) return;
  let subject = "Radiant Motive Navigator evaluation check-in";
  let message = "This is your day 7 midpoint check-in. Please share any usability feedback or questions.";
  if (day === 12) {
    subject = "Your Radiant Motive Navigator evaluation ends in two days";
    message = "Your 14-day evaluation is scheduled to end on " + formatDate_(endDate) + ". If your organization wishes to continue after evaluation, you may review the separate clinic-site subscription checkout. There is no automatic conversion or billing.";
  }
  const activation = activationUrl_(accountId);
  sendEmail_(email, subject, "Hello,\n\n" + message + "\n\n" + (day === 12 ? "Activation page: " + activation + "\n\n" : "") + "Radiant Motive Navigator");
}

function sendEvaluationCompleteEmail_(row, headers, accountId) {
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  if (!email) return;
  sendEmail_(email, "Your Radiant Motive Navigator evaluation period has ended",
    "Hello,\n\nThe no-cost 14-day evaluation for " + org + " has reached its planned end date. No subscription has been created and no payment has been charged.\n\n" +
    "If your organization elects to continue, review the participating clinic quantity and complete a separate Stripe checkout here: " + activationUrl_(accountId) +
    "\n\nThe proposed rate is $200 per participating clinic site per month. Only the clinic quantity selected at checkout is billed.\n\nRadiant Motive Navigator");
}

function sendActivationEmail_(sheet, rowNumber, headers, quantity, monthlyAmount, currency) {
  const row = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
  const email = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.email));
  const org = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.legalName));
  if (!email) return;
  sendEmail_(email, "Radiant Motive Navigator subscription confirmed",
    "Hello,\n\nStripe has confirmed the subscription for " + org + ".\n\n" +
    "Participating clinic quantity: " + quantity + "\nMonthly subscription amount: " + currency + " " + monthlyAmount.toFixed(2) +
    "\nSelected clinic locations: " + text_(valueByHeader_(row, headers, "RMN Activation Clinic List")) +
    "\n\nYour subscription is separate from the nonbinding LOI. For changes to clinic quantity or account setup, contact Contact@radiantmotivenavigator.com.\n\nRadiant Motive Navigator");
}


function getStripeCustomField_(session, label) {
  const fields = session && Array.isArray(session.custom_fields) ? session.custom_fields : [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    const customLabel = field.label && (field.label.custom || field.label);
    if (text_(customLabel).toLowerCase() === label.toLowerCase()) {
      return text_(field.text && field.text.value);
    }
  }
  return "";
}

function markSelectedClinics_(ss, accountId, selectedText) {
  const sheet = ss.getSheetByName(RMN_CONFIG.clinicSheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  const selected = selectedText.split(/[,;\n]+/).map(function(x) { return x.trim().toLowerCase(); }).filter(Boolean);
  const values = sheet.getDataRange().getValues();
  const headers = headerMap_(values[0]);
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (text_(valueByHeader_(row, headers, "RMN Account ID")) !== accountId) continue;
    const name = text_(valueByHeader_(row, headers, "Clinic / Site Name")).toLowerCase();
    const matched = selected.some(function(item) { return item === name || (name && item.indexOf(name) !== -1); });
    if (matched) {
      sheet.getRange(i + 1, headers["Clinic Status"] + 1).setValue("ACTIVE");
      sheet.getRange(i + 1, headers["Subscription Status"] + 1).setValue("ACTIVE");
    }
  }
}

function appendClinicRows_(ss, accountId, row, headers, legalName) {
  const clinicSheet = ss.getSheetByName(RMN_CONFIG.clinicSheetName);
  const fields = [
    RMN_CONFIG.responseHeaderNames.site1,
    RMN_CONFIG.responseHeaderNames.site2,
    RMN_CONFIG.responseHeaderNames.site3,
    RMN_CONFIG.responseHeaderNames.site4,
    RMN_CONFIG.responseHeaderNames.site5
  ];
  let sites = fields.map(function(field) { return text_(valueByHeader_(row, headers, field)); }).filter(Boolean);
  const additional = text_(valueByHeader_(row, headers, RMN_CONFIG.responseHeaderNames.additionalSites));
  if (additional) {
    additional.split(/\r?\n/).map(function(item) { return item.trim(); }).filter(Boolean).forEach(function(item) { sites.push(item); });
  }
  const seen = {};
  sites.forEach(function(site) {
    const key = site.toLowerCase();
    if (seen[key]) return;
    seen[key] = true;
    clinicSheet.appendRow([accountId, legalName, site, "EVALUATION_REQUESTED", "NOT_ACTIVE", ""]);
  });
}

function findResponseSheet_(ss) {
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    if (sheet.getName() === RMN_CONFIG.clinicSheetName || sheet.getName() === RMN_CONFIG.activitySheetName) continue;
    if (sheet.getLastColumn() < 3) continue;
    const headers = headerMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
    if (headers[RMN_CONFIG.responseHeaderNames.legalName] !== undefined &&
        headers[RMN_CONFIG.responseHeaderNames.email] !== undefined &&
        headers[RMN_CONFIG.responseHeaderNames.signature] !== undefined) return sheet;
  }
  throw new Error("Could not find the Tally response tab. Confirm that the Tally form is connected to this spreadsheet and that the required field labels match automation/TALLY_FORM_SETUP.md.");
}

function ensureWorkflowColumns_(sheet) {
  let lastColumn = Math.max(sheet.getLastColumn(), 1);
  let headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(text_);
  RMN_CONFIG.workflowColumns.forEach(function(name) {
    if (headers.indexOf(name) === -1) {
      lastColumn++;
      sheet.getRange(1, lastColumn).setValue(name);
      headers.push(name);
    }
  });
  setAdminActionValidation_(sheet);
}

function setAdminActionValidation_(sheet) {
  const headers = headerMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
  const col = headers["RMN Admin Action"];
  if (col === undefined) return;
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(RMN_CONFIG.adminActions, true).setAllowInvalid(false).build();
  if (sheet.getMaxRows() > 1) sheet.getRange(2, col + 1, sheet.getMaxRows() - 1, 1).setDataValidation(rule);
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  return sheet;
}

function findRowByHeaderValue_(sheet, headers, header, target) {
  if (!target || headers[header] === undefined || sheet.getLastRow() < 2) return 0;
  const values = sheet.getRange(2, headers[header] + 1, sheet.getLastRow() - 1, 1).getDisplayValues();
  for (let i = 0; i < values.length; i++) if (text_(values[i][0]) === target) return i + 2;
  return 0;
}

function setByHeader_(sheet, rowNumber, headers, header, value) {
  if (headers[header] === undefined) return;
  sheet.getRange(rowNumber, headers[header] + 1).setValue(value);
}

function valueByHeader_(row, headers, header) {
  return headers[header] === undefined ? "" : row[headers[header]];
}

function headerMap_(row) {
  const map = {};
  row.forEach(function(value, index) {
    const name = text_(value);
    if (name) map[name] = index;
  });
  return map;
}

function logActivity_(ss, accountId, eventName, details) {
  if (!ss) return;
  let sheet = ss.getSheetByName(RMN_CONFIG.activitySheetName);
  if (!sheet) sheet = ensureSheet_(ss, RMN_CONFIG.activitySheetName, ["Timestamp", "RMN Account ID", "Event", "Details"]);
  sheet.appendRow([new Date(), accountId || "", eventName, details || ""]);
}

function sendEmail_(to, subject, body) {
  if (!to) return;
  const internal = internalEmail_();
  MailApp.sendEmail({
    to: to,
    subject: subject,
    body: body,
    name: "Radiant Motive Navigator",
    replyTo: internal
  });
}


function spreadsheet_() {
  const properties = PropertiesService.getScriptProperties();
  const id = properties.getProperty("RMN_SPREADSHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  throw new Error("Spreadsheet ID is not configured. Run setup() from the Tally-linked Google Sheet first.");
}

function internalEmail_() {
  return PropertiesService.getScriptProperties().getProperty("RMN_INTERNAL_EMAIL") || RMN_CONFIG.defaultInternalEmail;
}

function demoUrl_(clinicName) {
  const base = PropertiesService.getScriptProperties().getProperty("RMN_DEMO_URL") || RMN_CONFIG.defaultDemoUrl;
  return base + "?clinic=preview&clinic_name=" + encodeURIComponent(clinicName || "Prospective FQHC");
}

function activationUrl_(accountId) {
  const base = PropertiesService.getScriptProperties().getProperty("RMN_ACTIVATION_URL") || RMN_CONFIG.defaultActivationUrl;
  return base + "?account_id=" + encodeURIComponent(accountId);
}

function addDays_(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return dateOnly_(result);
}

function dateOnly_(date) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseDate_(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return null;
  return dateOnly_(d);
}

function daysBetween_(start, end) {
  return Math.floor((dateOnly_(end).getTime() - dateOnly_(start).getTime()) / 86400000);
}

function formatDate_(date) {
  return Utilities.formatDate(new Date(date), Session.getScriptTimeZone(), "MMMM d, yyyy");
}

function text_(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ").trim();
  return String(value).trim();
}

function jsonResponse_(data, statusCode) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
