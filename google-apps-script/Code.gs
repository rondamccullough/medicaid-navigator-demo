const TERMS_VERSION = "RMN-FQHC-LOI-2026-11-v1";
const SHEETS = {
  organizations: {
    name: "FQHC Organizations",
    headers: [
      "organizationId","createdAt","organizationName","website","headquarters","state",
      "contactName","contactTitle","contactEmail","contactPhone","reportedClinicCount",
      "clinicSitesProvided","clinicLocationsText","stage","loiStatus","loiSignedAt",
      "loiSignerName","loiSignerTitle","loiSignerEmail","loiAuthorized","loiElectronicConsent","loiTermsVersion","loiPdfFileId",
      "loiPdfUrl","evaluationStatus","evaluationStart","evaluationEnd","reminder7Sent",
      "reminder2Sent","reminderEndSent","selectedClinicCount","selectedClinicIds","monthlyPricePerClinic",
      "checkoutSessionId","checkoutUrl","stripeCustomerId","stripeSubscriptionId",
      "subscriptionStatus","lastStripeEventId","updatedAt"
    ]
  },
  clinics: {
    name: "Clinic Sites",
    headers: [
      "clinicId","organizationId","organizationName","clinicName","clinicAddress",
      "state","participationStatus","createdAt"
    ]
  },
  activity: {
    name: "Activity Log",
    headers: ["eventId","organizationId","eventType","createdAt","details"]
  }
};

function setup() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty("SPREADSHEET_ID");
  let ss;
  if (spreadsheetId) {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } else {
    ss = SpreadsheetApp.create("Radiant Motive Navigator - FQHC Onboarding");
    spreadsheetId = ss.getId();
    props.setProperty("SPREADSHEET_ID", spreadsheetId);
  }
  Object.keys(SHEETS).forEach(function(key) {
    ensureSheet_(ss, SHEETS[key].name, SHEETS[key].headers);
  });

  if (!props.getProperty("DRIVE_FOLDER_ID")) {
    const folder = DriveApp.createFolder("Radiant Motive Navigator - Signed FQHC LOIs");
    props.setProperty("DRIVE_FOLDER_ID", folder.getId());
    Logger.log("Signed LOI folder: " + folder.getUrl());
  }
  if (!props.getProperty("API_SECRET")) {
    const secret = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
    props.setProperty("API_SECRET", secret);
    Logger.log("Copy this API_SECRET into Netlify as APPS_SCRIPT_SHARED_SECRET: " + secret);
  }
  if (!props.getProperty("APP_ORIGIN")) {
    props.setProperty("APP_ORIGIN", "https://app.radiantmotivenavigator.com");
  }
  const ownerEmail = Session.getEffectiveUser().getEmail();
  if (ownerEmail && !props.getProperty("ADMIN_EMAIL")) {
    props.setProperty("ADMIN_EMAIL", ownerEmail);
  }

  const triggers = ScriptApp.getProjectTriggers();
  const hasReminderTrigger = triggers.some(function(t) {
    return t.getHandlerFunction() === "sendDailyReminders";
  });
  if (!hasReminderTrigger) {
    ScriptApp.newTrigger("sendDailyReminders").timeBased().everyDays(1).atHour(9).create();
  }

  Logger.log("FQHC onboarding spreadsheet: " + ss.getUrl());
  Logger.log("Setup complete. Set ADMIN_EMAIL in Script Properties if it was not detected automatically.");
}

function doGet() {
  return json_({ ok: true, service: "Radiant Motive FQHC onboarding API" });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e && e.postData && e.postData.contents ? e.postData.contents : "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("API_SECRET");
    if (!expected || !constantTimeEquals_(String(payload.secret || ""), expected)) {
      return json_({ ok: false, error: "Unauthorized" });
    }
    const action = String(payload.action || "");
    let result;
    switch (action) {
      case "create_inquiry":
        result = createInquiry_(payload);
        break;
      case "get_loi":
        result = getLoi_(payload);
        break;
      case "sign_loi":
        result = signLoi_(payload);
        break;
      case "start_evaluation":
        result = startEvaluation_(payload);
        break;
      case "list_records":
        result = listRecords_();
        break;
      case "prepare_checkout":
        result = prepareCheckout_(payload);
        break;
      case "record_checkout":
        result = recordCheckout_(payload);
        break;
      case "payment_confirmed":
        result = paymentConfirmed_(payload);
        break;
      case "subscription_updated":
        result = subscriptionUpdated_(payload);
        break;
      default:
        throw new Error("Unsupported action.");
    }
    return json_(result);
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: err && err.message ? err.message : "Request failed." });
  }
}

function createInquiry_(p) {
  const organizationName = clean_(p.organizationName, 180);
  const contactName = clean_(p.contactName, 120);
  const contactEmail = clean_(p.contactEmail, 180).toLowerCase();
  if (!organizationName || !contactName || !validEmail_(contactEmail)) {
    throw new Error("Organization, contact name, and valid work email are required.");
  }
  const clinicCount = Math.max(1, Math.min(500, parseInt(p.clinicCount, 10) || 1));
  const locationsText = clean_(p.clinicLocations, 5000);
  const locationLines = locationsText.split(/\r?\n/).map(function(line) {
    return line.trim();
  }).filter(Boolean);
  if (locationLines.length !== clinicCount) {
    throw new Error("Please list one clinic location per line. The number of clinic lines must match the clinic count.");
  }
  const organizationId = Utilities.getUuid();
  const now = new Date().toISOString();
  const appOrigin = clean_(p.appOrigin || PropertiesService.getScriptProperties().getProperty("APP_ORIGIN"), 300).replace(/\/+$/, "");
  if (appOrigin) PropertiesService.getScriptProperties().setProperty("APP_ORIGIN", appOrigin);

  appendObject_("FQHC Organizations", {
    organizationId: organizationId,
    createdAt: now,
    organizationName: organizationName,
    website: clean_(p.website, 250),
    headquarters: clean_(p.headquarters, 250),
    state: clean_(p.state, 80),
    contactName: contactName,
    contactTitle: clean_(p.contactTitle, 120),
    contactEmail: contactEmail,
    contactPhone: clean_(p.contactPhone, 50),
    reportedClinicCount: clinicCount,
    clinicSitesProvided: locationLines.length,
    clinicLocationsText: locationsText,
    stage: "New FQHC Inquiry",
    loiStatus: "Sent",
    loiSignedAt: "",
    loiSignerName: "",
    loiSignerTitle: "",
    loiSignerEmail: "",
    loiAuthorized: "",
    loiElectronicConsent: "",
    loiTermsVersion: TERMS_VERSION,
    loiPdfFileId: "",
    loiPdfUrl: "",
    evaluationStatus: "Not Started",
    evaluationStart: "",
    evaluationEnd: "",
    reminder7Sent: "",
    reminder2Sent: "",
    reminderEndSent: "",
    selectedClinicCount: "",
    monthlyPricePerClinic: 200,
    checkoutSessionId: "",
    checkoutUrl: "",
    stripeCustomerId: "",
    stripeSubscriptionId: "",
    subscriptionStatus: "Not Started",
    lastStripeEventId: "",
    updatedAt: now
  });

  locationLines.forEach(function(line, index) {
    const parts = line.split("|");
    appendObject_("Clinic Sites", {
      clinicId: Utilities.getUuid(),
      organizationId: organizationId,
      organizationName: organizationName,
      clinicName: clean_(parts[0], 180) || ("Clinic site " + (index + 1)),
      clinicAddress: clean_(parts.slice(1).join("|"), 250),
      state: clean_(p.state, 80),
      participationStatus: "Proposed",
      createdAt: now
    });
  });

  const signingUrl = appOrigin + "/fqhconboarding/loi/?id=" + encodeURIComponent(organizationId);
  logEvent_(organizationId, "INQUIRY_RECEIVED", "Inquiry submitted; LOI link issued.");
  sendEmail_(
    contactEmail,
    "Radiant Motive Navigator — non-binding letter of interest",
    "Thank you for your interest in Radiant Motive Navigator. Your non-binding letter of interest is ready to review and sign: " + signingUrl + "\n\nSigning records interest only. It does not start an evaluation, create a purchase obligation, or authorize billing.",
    "<p>Thank you for your interest in Radiant Motive Navigator.</p><p><a href=\"" + escapeHtml_(signingUrl) + "\">Review and sign the non-binding letter of interest</a></p><p>Signing records interest only. It does not start an evaluation, create a purchase obligation, or authorize billing.</p>"
  );
  const adminEmail = getAdminEmail_();
  if (adminEmail) {
    sendEmail_(
      adminEmail,
      "New FQHC inquiry — " + organizationName,
      "A new FQHC inquiry was received.\nOrganization: " + organizationName + "\nContact: " + contactName + "\nEmail: " + contactEmail + "\nReported clinic count: " + clinicCount + "\nLOI: " + signingUrl,
      "<p><strong>New FQHC inquiry</strong></p><p>" + escapeHtml_(organizationName) + "<br>" + escapeHtml_(contactName) + " · " + escapeHtml_(contactEmail) + "<br>Reported clinic count: " + clinicCount + "</p><p><a href=\"" + escapeHtml_(signingUrl) + "\">Open LOI signing page</a></p>"
    );
  }
  return { ok: true, organizationId: organizationId, signingUrl: signingUrl, message: "Inquiry saved and LOI link emailed." };
}

function getLoi_(p) {
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("This LOI link could not be found.");
  return {
    ok: true,
    organizationId: record.object.organizationId,
    organizationName: record.object.organizationName,
    contactName: record.object.contactName,
    contactEmail: record.object.contactEmail,
    state: record.object.state,
    reportedClinicCount: record.object.reportedClinicCount,
    loiStatus: record.object.loiStatus,
    termsVersion: TERMS_VERSION
  };
}

function signLoi_(p) {
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("This LOI link could not be found.");
  if (record.object.loiStatus === "Signed") throw new Error("This letter has already been signed.");
  const signatureName = clean_(p.signatureName, 120);
  const signatureTitle = clean_(p.signatureTitle, 120);
  const signatureEmail = clean_(p.signatureEmail, 180).toLowerCase();
  if (!signatureName || !signatureTitle || !validEmail_(signatureEmail)) {
    throw new Error("Signer name, title, and valid email are required.");
  }
  if (signatureEmail !== String(record.object.contactEmail || "").toLowerCase()) {
    throw new Error("For security, the signer email must match the work email provided with the FQHC request. Submit an updated request if the authorized representative uses a different email.");
  }
  if (p.authorized !== true || p.consent !== true) {
    throw new Error("Both authorization and electronic-signature acknowledgments are required.");
  }
  const signedAt = new Date().toISOString();
  const pdfFile = createLoiPdf_(record.object, {
    signatureName: signatureName,
    signatureTitle: signatureTitle,
    signatureEmail: signatureEmail,
    signedAt: signedAt
  });
  updateOrganization_(record.object.organizationId, {
    loiStatus: "Signed",
    loiSignedAt: signedAt,
    loiSignerName: signatureName,
    loiSignerTitle: signatureTitle,
    loiSignerEmail: signatureEmail,
    loiAuthorized: "Yes",
    loiElectronicConsent: "Yes",
    loiTermsVersion: TERMS_VERSION,
    loiPdfFileId: pdfFile.getId(),
    loiPdfUrl: pdfFile.getUrl(),
    stage: "LOI Signed",
    updatedAt: signedAt
  });
  logEvent_(record.object.organizationId, "LOI_SIGNED", "Electronic acknowledgment recorded; terms version " + TERMS_VERSION + ".");
  const pdfBlob = pdfFile.getBlob();
  const recipients = uniqueEmails_([signatureEmail, record.object.contactEmail, getAdminEmail_()]);
  if (recipients.length) {
    try {
      MailApp.sendEmail({
        to: recipients.join(","),
        subject: "Signed non-binding LOI — " + record.object.organizationName,
        body: "Attached is the signed non-binding letter of interest for " + record.object.organizationName + ". The requested 14-day no-charge evaluation starts now. There is no automatic conversion or billing.",
        htmlBody: "<p>Attached is the signed non-binding letter of interest for <strong>" + escapeHtml_(record.object.organizationName) + "</strong>.</p><p>The requested 14-day no-charge evaluation starts now. There is no automatic conversion or billing.</p>",
        attachments: [pdfBlob],
        name: "Radiant Motive Navigator",
        replyTo: getAdminEmail_() || undefined
      });
    } catch (mailError) {
      logEvent_(record.object.organizationId, "LOI_EMAIL_FAILED", "Signed LOI saved, but email delivery failed: " + String(mailError.message || mailError));
    }
  }
  let evaluation = null;
  try {
    evaluation = startEvaluation_({ organizationId: record.object.organizationId });
  } catch (evaluationError) {
    logEvent_(record.object.organizationId, "EVALUATION_START_FAILED", String(evaluationError.message || evaluationError));
  }
  return {
    ok: true,
    signedAt: signedAt,
    evaluationStarted: !!evaluation,
    evaluationStart: evaluation ? evaluation.evaluationStart : "",
    evaluationEnd: evaluation ? evaluation.evaluationEnd : "",
    message: evaluation ? "The signed LOI PDF has been emailed and the requested 14-day no-charge evaluation has started." : "The LOI was signed and saved. Radiant Motive must manually start the evaluation from the admin dashboard."
  };
}

function startEvaluation_(p) {
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("Organization not found.");
  if (record.object.loiStatus !== "Signed") throw new Error("The non-binding LOI must be signed before an evaluation can start.");
  if (record.object.evaluationStatus === "Active") throw new Error("The evaluation is already active.");
  const start = new Date();
  const end = new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);
  const startIso = start.toISOString();
  const endIso = end.toISOString();
  updateOrganization_(record.object.organizationId, {
    evaluationStatus: "Active",
    evaluationStart: startIso,
    evaluationEnd: endIso,
    reminder7Sent: "",
    reminder2Sent: "",
    reminderEndSent: "",
    stage: "14-Day Evaluation Active",
    updatedAt: startIso
  });
  logEvent_(record.object.organizationId, "EVALUATION_STARTED", "14-day no-charge evaluation started.");
  const dateText = formatDate_(end);
  const message = "Your 14-day no-charge Radiant Motive Navigator evaluation has started. It is scheduled to end on " + dateText + ". There is no automatic conversion or billing. If you choose to continue after evaluation, a separate subscription checkout is required.";
  sendEmail_(record.object.contactEmail, "Your Radiant Motive Navigator evaluation has started", message, "<p>" + escapeHtml_(message) + "</p>");
  const adminEmail = getAdminEmail_();
  if (adminEmail) sendEmail_(adminEmail, "FQHC evaluation started — " + record.object.organizationName, message, "<p>" + escapeHtml_(message) + "</p>");
  return { ok: true, evaluationStart: startIso, evaluationEnd: endIso, message: "The 14-day evaluation is active. No automatic billing is scheduled." };
}

function listRecords_() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName("FQHC Organizations");
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return { ok: true, records: [] };
  const clinicSheet = ss.getSheetByName("Clinic Sites");
  const clinicValues = clinicSheet.getDataRange().getValues();
  const clinicMap = {};
  if (clinicValues.length > 1) {
    for (let i = 1; i < clinicValues.length; i++) {
      const row = clinicValues[i];
      if (!row[1]) continue;
      if (!clinicMap[row[1]]) clinicMap[row[1]] = [];
      clinicMap[row[1]].push({
        clinicId: row[0],
        clinicName: row[3],
        clinicAddress: row[4],
        participationStatus: row[6]
      });
    }
  }
  const headers = values[0];
  const records = values.slice(1).filter(function(row) { return row[0]; }).map(function(row) {
    const obj = rowToObject_(headers, row);
    return {
      organizationId: obj.organizationId,
      organizationName: obj.organizationName,
      state: obj.state,
      contactName: obj.contactName,
      contactTitle: obj.contactTitle,
      contactEmail: obj.contactEmail,
      contactPhone: obj.contactPhone,
      reportedClinicCount: obj.reportedClinicCount,
      clinicSitesProvided: obj.clinicSitesProvided,
      clinicSites: clinicMap[obj.organizationId] || [],
      stage: obj.stage,
      loiStatus: obj.loiStatus,
      loiSignedAt: obj.loiSignedAt,
      loiPdfUrl: obj.loiPdfUrl,
      evaluationStatus: obj.evaluationStatus,
      evaluationStart: obj.evaluationStart,
      evaluationEnd: obj.evaluationEnd,
      selectedClinicCount: obj.selectedClinicCount,
      selectedClinicIds: obj.selectedClinicIds,
      checkoutUrl: obj.checkoutUrl,
      subscriptionStatus: obj.subscriptionStatus,
      stripeSubscriptionId: obj.stripeSubscriptionId,
      createdAt: obj.createdAt
    };
  });
  records.sort(function(a,b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  return { ok: true, records: records };
}

function prepareCheckout_(p) {
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("Organization not found.");
  const clinicIds = Array.isArray(p.clinicIds) ? p.clinicIds.map(function(id) { return clean_(id, 80); }).filter(Boolean) : [];
  const uniqueIds = clinicIds.filter(function(id, index) { return clinicIds.indexOf(id) === index; });
  const clinicCount = uniqueIds.length;
  if (!clinicCount) throw new Error("Select at least one named clinic location before creating checkout.");
  const clinicSheet = getSpreadsheet_().getSheetByName("Clinic Sites");
  const clinicValues = clinicSheet.getDataRange().getValues();
  const organizationClinicIds = [];
  for (let i = 1; i < clinicValues.length; i++) {
    if (String(clinicValues[i][1]) === String(record.object.organizationId)) organizationClinicIds.push(String(clinicValues[i][0]));
  }
  if (!organizationClinicIds.length) throw new Error("Add clinic site names to this FQHC record before checkout.");
  const invalidIds = uniqueIds.filter(function(id) { return organizationClinicIds.indexOf(id) < 0; });
  if (invalidIds.length) throw new Error("One or more selected clinic locations do not belong to this FQHC.");
  if (record.object.evaluationStatus !== "Completed") {
    const end = record.object.evaluationEnd ? new Date(record.object.evaluationEnd) : null;
    if (!end || end.getTime() > Date.now()) {
      throw new Error("Checkout is available after the 14-day evaluation is complete.");
    }
    updateOrganization_(record.object.organizationId, { evaluationStatus: "Completed", stage: "Evaluation Completed", updatedAt: new Date().toISOString() });
  }
  return {
    ok: true,
    organizationId: record.object.organizationId,
    organizationName: record.object.organizationName,
    contactEmail: record.object.contactEmail,
    clinicCount: clinicCount,
    clinicIds: uniqueIds,
    monthlyPricePerClinic: 200,
    monthlyTotal: clinicCount * 200
  };
}

function recordCheckout_(p) {
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("Organization not found.");
  const clinicIds = Array.isArray(p.clinicIds) ? p.clinicIds.map(function(id) { return clean_(id, 80); }).filter(Boolean) : [];
  const clinicCount = clinicIds.length;
  const checkoutUrl = clean_(p.checkoutUrl, 1000);
  const sessionId = clean_(p.checkoutSessionId, 180);
  if (!checkoutUrl || !sessionId || !clinicCount) throw new Error("Checkout details are incomplete.");
  updateOrganization_(record.object.organizationId, {
    selectedClinicCount: clinicCount,
    selectedClinicIds: JSON.stringify(clinicIds),
    monthlyPricePerClinic: 200,
    checkoutSessionId: sessionId,
    checkoutUrl: checkoutUrl,
    stage: "Stripe Checkout Sent",
    subscriptionStatus: "Incomplete",
    updatedAt: new Date().toISOString()
  });
  updateClinicStatuses_(record.object.organizationId, clinicIds, "Checkout Sent");
  logEvent_(record.object.organizationId, "CHECKOUT_CREATED", "Stripe checkout created for " + clinicCount + " selected clinic(s); $" + (clinicCount * 200) + " per month.");
  const message = "Your Radiant Motive Navigator subscription checkout is ready. Selected clinics: " + clinicCount + ". Monthly price: $" + (clinicCount * 200) + ". No charge occurs unless you complete Stripe checkout. Checkout: " + checkoutUrl;
  sendEmail_(record.object.contactEmail, "Radiant Motive Navigator — subscription checkout", message, "<p>" + escapeHtml_(message) + "</p><p><a href=\"" + escapeHtml_(checkoutUrl) + "\">Continue to secure Stripe checkout</a></p>");
  const adminEmail = getAdminEmail_();
  if (adminEmail) sendEmail_(adminEmail, "Stripe checkout sent — " + record.object.organizationName, message, "<p>" + escapeHtml_(message) + "</p>");
  return { ok: true, checkoutUrl: checkoutUrl, monthlyTotal: clinicCount * 200, clinicCount: clinicCount };
}

function paymentConfirmed_(p) {
  const eventId = clean_(p.eventId, 180);
  if (eventId && eventExists_(eventId)) return { ok: true, duplicate: true };
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("Organization not found for Stripe checkout.");
  const now = new Date().toISOString();
  const clinicCount = parseInt(p.clinicCount, 10) || parseInt(record.object.selectedClinicCount, 10) || 1;
  let selectedClinicIds = [];
  try { selectedClinicIds = JSON.parse(record.object.selectedClinicIds || "[]"); } catch (e) {}
  updateClinicStatuses_(record.object.organizationId, selectedClinicIds, "Active");
  updateOrganization_(record.object.organizationId, {
    selectedClinicCount: clinicCount,
    stripeCustomerId: clean_(p.stripeCustomerId, 180),
    stripeSubscriptionId: clean_(p.stripeSubscriptionId, 180),
    subscriptionStatus: "Active",
    stage: "Subscription Active",
    updatedAt: now,
    lastStripeEventId: eventId
  });
  logEvent_(record.object.organizationId, "PAYMENT_CONFIRMED", "Stripe subscription activated for " + clinicCount + " clinic(s).", eventId);
  const message = "Your Radiant Motive Navigator subscription is active for " + clinicCount + " clinic(s) at $" + (clinicCount * 200) + " per month. Radiant Motive will follow up with activation instructions.";
  sendEmail_(record.object.contactEmail, "Radiant Motive Navigator subscription activated", message, "<p>" + escapeHtml_(message) + "</p>");
  const adminEmail = getAdminEmail_();
  if (adminEmail) sendEmail_(adminEmail, "Subscription activated — " + record.object.organizationName, message, "<p>" + escapeHtml_(message) + "</p>");
  return { ok: true, subscriptionStatus: "Active" };
}

function subscriptionUpdated_(p) {
  const eventId = clean_(p.eventId, 180);
  if (eventId && eventExists_(eventId)) return { ok: true, duplicate: true };
  const record = findOrganization_(clean_(p.organizationId, 80));
  if (!record) throw new Error("Organization not found for subscription update.");
  const status = clean_(p.subscriptionStatus, 40) || "Unknown";
  const now = new Date().toISOString();
  updateOrganization_(record.object.organizationId, {
    subscriptionStatus: status,
    stripeSubscriptionId: clean_(p.stripeSubscriptionId, 180) || record.object.stripeSubscriptionId,
    updatedAt: now,
    lastStripeEventId: eventId
  });
  let selectedClinicIds = [];
  try { selectedClinicIds = JSON.parse(record.object.selectedClinicIds || "[]"); } catch (e) {}
  if (status === "active" || status === "trialing") {
    updateClinicStatuses_(record.object.organizationId, selectedClinicIds, "Active");
  } else if (status === "canceled" || status === "unpaid") {
    updateClinicStatuses_(record.object.organizationId, selectedClinicIds, "Inactive");
  } else if (status === "past_due") {
    updateClinicStatuses_(record.object.organizationId, selectedClinicIds, "Past Due");
  }
  logEvent_(record.object.organizationId, "SUBSCRIPTION_" + status.toUpperCase(), "Stripe subscription status changed to " + status + ".", eventId);
  const adminEmail = getAdminEmail_();
  if (adminEmail) sendEmail_(adminEmail, "Subscription status changed — " + record.object.organizationName, "Subscription status: " + status, "<p>Subscription status: " + escapeHtml_(status) + "</p>");
  return { ok: true, subscriptionStatus: status };
}

function sendDailyReminders() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName("FQHC Organizations");
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;
  const headers = values[0];
  const today = dateOnly_(new Date());
  values.slice(1).forEach(function(row) {
    const obj = rowToObject_(headers, row);
    if (!obj.organizationId || obj.evaluationStatus !== "Active" || !obj.evaluationEnd) return;
    const end = dateOnly_(new Date(obj.evaluationEnd));
    const daysLeft = Math.round((end.getTime() - today.getTime()) / 86400000);
    if (daysLeft === 7 && !obj.reminder7Sent) {
      sendEvaluationReminder_(obj, 7);
      updateOrganization_(obj.organizationId, { reminder7Sent: new Date().toISOString(), updatedAt: new Date().toISOString() });
    } else if (daysLeft === 2 && !obj.reminder2Sent) {
      sendEvaluationReminder_(obj, 2);
      updateOrganization_(obj.organizationId, { reminder2Sent: new Date().toISOString(), updatedAt: new Date().toISOString() });
    } else if (daysLeft <= 0 && !obj.reminderEndSent) {
      sendEvaluationReminder_(obj, 0);
      updateOrganization_(obj.organizationId, {
        reminderEndSent: new Date().toISOString(),
        evaluationStatus: "Completed",
        stage: "Evaluation Completed",
        updatedAt: new Date().toISOString()
      });
    }
  });
}

function sendEvaluationReminder_(org, daysLeft) {
  let subject;
  let message;
  if (daysLeft === 7) {
    subject = "Radiant Motive Navigator — 7 days left in your evaluation";
    message = "Your 14-day no-charge evaluation has 7 days remaining. Please share any staff feedback or questions with Radiant Motive. There is no automatic conversion or billing.";
  } else if (daysLeft === 2) {
    subject = "Radiant Motive Navigator — evaluation ends in 2 days";
    message = "Your 14-day no-charge evaluation is scheduled to end in 2 days. If you would like to continue, Radiant Motive can confirm participating clinic locations and provide a separate subscription checkout. Nothing renews or bills automatically.";
  } else {
    subject = "Radiant Motive Navigator — evaluation period completed";
    message = "Your 14-day no-charge evaluation period has ended. No automatic conversion or billing has occurred. If you wish to continue, please contact Radiant Motive to confirm participating clinics and request a separate subscription checkout.";
  }
  sendEmail_(org.contactEmail, subject, message, "<p>" + escapeHtml_(message) + "</p>");
  const adminEmail = getAdminEmail_();
  if (adminEmail) sendEmail_(adminEmail, subject + " — " + org.organizationName, message, "<p>" + escapeHtml_(message) + "</p>");
  logEvent_(org.organizationId, "EVALUATION_REMINDER", daysLeft + " days remaining / evaluation-end reminder sent.");
}

function createLoiPdf_(org, signer) {
  const doc = DocumentApp.create("Radiant Motive Navigator - Nonbinding LOI - " + safeFileName_(org.organizationName));
  const body = doc.getBody();
  const title = body.appendParagraph("RADIANT MOTIVE NAVIGATOR");
  title.setHeading(DocumentApp.ParagraphHeading.TITLE);
  const heading = body.appendParagraph("NON-BINDING LETTER OF INTEREST");
  heading.setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph("Organization: " + org.organizationName);
  body.appendParagraph("Date signed: " + formatDateTime_(new Date(signer.signedAt)));
  body.appendParagraph("");
  body.appendParagraph("Purpose. This letter records the organization's non-binding interest in exploring Radiant Motive Navigator, a browser-based, non-clinical navigation guide designed to organize public program information into clear, repeatable steps and direct users to official resources and enrollment assistance.");
  body.appendParagraph("");
  body.appendParagraph("Exploratory evaluation. The organization requests a no-charge, 14-day evaluation of the Navigator at the clinic locations identified in its FQHC request. When the authorized representative submits this electronic acknowledgment, the 14-day evaluation begins and the start and end dates are emailed to the organization contact.");
  body.appendParagraph("");
  body.appendParagraph("Non-binding status. This letter is an expression of interest only. It is not a purchase order, contract, pilot agreement, procurement approval, endorsement, or commitment to purchase, license, deploy, or continue using the Navigator. Either party may end exploratory discussions at any time.");
  body.appendParagraph("");
  body.appendParagraph("No automatic billing. The 14-day evaluation is no-charge. It does not automatically convert into a paid service. Any continued service requires the organization to confirm the participating clinic count and separately complete a subscription checkout. The proposed price is $200 per participating clinic per month, subject to separate acceptance.");
  body.appendParagraph("");
  body.appendParagraph("Product boundaries. The Navigator does not determine eligibility, diagnose medical conditions, certify exceptions, submit applications or documents, access patient accounts, replace official government systems, or replace clinic staff. The organization should not submit patient names, Medicaid identifiers, diagnoses, medical records, or other patient information through this evaluation workflow.");
  body.appendParagraph("");
  body.appendParagraph("Future work. Any future deployment, data exchange, integration, procurement, service-level commitment, or business associate arrangement requires separate written agreements and the organization's normal privacy, security, legal, compliance, clinical, and procurement review, as applicable.");
  body.appendParagraph("");
  body.appendParagraph("Electronic acknowledgment. The representative typed their name below and affirmatively selected the electronic-signature acknowledgment on the signing page. This signature starts the requested no-charge 14-day evaluation but does not authorize billing. The signature record includes the signer name, title, email, timestamp, and this document version.");
  body.appendParagraph("Authorized representative: " + signer.signatureName);
  body.appendParagraph("Title: " + signer.signatureTitle);
  body.appendParagraph("Email: " + signer.signatureEmail);
  body.appendParagraph("Electronic signature: " + signer.signatureName);
  body.appendParagraph("Representative authority acknowledgment: Yes");
  body.appendParagraph("Electronic signature intent and consent: Yes");
  body.appendParagraph("Signature timestamp (UTC): " + signer.signedAt);
  body.appendParagraph("Terms version: " + TERMS_VERSION);
  body.appendParagraph("");
  body.appendParagraph("Radiant Motive LLC · Radiant Motive Navigator · Contact@radiantmotivenavigator.com");
  doc.saveAndClose();
  const pdfBlob = DriveApp.getFileById(doc.getId()).getAs(MimeType.PDF).setName("Signed-Nonbinding-LOI-" + safeFileName_(org.organizationName) + ".pdf");
  const folderId = PropertiesService.getScriptProperties().getProperty("DRIVE_FOLDER_ID");
  const folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  const pdfFile = folder.createFile(pdfBlob);
  DriveApp.getFileById(doc.getId()).setTrashed(true);
  return pdfFile;
}

function updateClinicStatuses_(organizationId, clinicIds, status) {
  const sheet = getSpreadsheet_().getSheetByName("Clinic Sites");
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;
  const idSet = {};
  (clinicIds || []).forEach(function(id) { idSet[String(id)] = true; });
  for (let i = 1; i < values.length; i++) {
    const rowOrgId = String(values[i][1] || "");
    const clinicId = String(values[i][0] || "");
    if (rowOrgId === String(organizationId) && (!clinicIds || !clinicIds.length || idSet[clinicId])) {
      sheet.getRange(i + 1, 7).setValue(status);
    }
  }
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#17324d").setFontColor("#ffffff");
    sheet.autoResizeColumns(1, headers.length);
  }
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("Run setup() in Apps Script before using the onboarding API.");
  return SpreadsheetApp.openById(id);
}

function appendObject_(sheetName, obj) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  sheet.appendRow(headers.map(function(h) { return obj[h] !== undefined ? obj[h] : ""; }));
}

function findOrganization_(organizationId) {
  if (!organizationId) return null;
  const sheet = getSpreadsheet_().getSheetByName("FQHC Organizations");
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;
  const headers = values[0];
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === organizationId) {
      return { sheet: sheet, rowNumber: i + 1, object: rowToObject_(headers, values[i]) };
    }
  }
  return null;
}

function updateOrganization_(organizationId, patch) {
  const record = findOrganization_(organizationId);
  if (!record) throw new Error("Organization not found.");
  const headers = record.sheet.getRange(1, 1, 1, record.sheet.getLastColumn()).getValues()[0];
  Object.keys(patch).forEach(function(key) {
    const index = headers.indexOf(key);
    if (index >= 0) record.sheet.getRange(record.rowNumber, index + 1).setValue(patch[key]);
  });
}

function rowToObject_(headers, row) {
  const obj = {};
  headers.forEach(function(h, i) { obj[h] = row[i]; });
  return obj;
}

function logEvent_(organizationId, eventType, details, eventId) {
  appendObject_("Activity Log", {
    eventId: eventId || Utilities.getUuid(),
    organizationId: organizationId,
    eventType: eventType,
    createdAt: new Date().toISOString(),
    details: details || ""
  });
}

function eventExists_(eventId) {
  const sheet = getSpreadsheet_().getSheetByName("Activity Log");
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === eventId) return true;
  }
  return false;
}

function sendEmail_(to, subject, body, htmlBody) {
  if (!to) return false;
  try {
    if (MailApp.getRemainingDailyQuota() < 1) {
      console.warn("Daily email quota exhausted; queued message not sent: " + subject);
      return false;
    }
    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body,
      htmlBody: htmlBody || "<p>" + escapeHtml_(body) + "</p>",
      name: "Radiant Motive Navigator",
      replyTo: getAdminEmail_() || undefined
    });
    return true;
  } catch (mailError) {
    console.error("Email delivery failed for " + subject + ": " + String(mailError.message || mailError));
    return false;
  }
}

function getAdminEmail_() {
  const props = PropertiesService.getScriptProperties();
  return props.getProperty("ADMIN_EMAIL") || Session.getEffectiveUser().getEmail() || "";
}

function validEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function clean_(value, maxLength) {
  return String(value === null || value === undefined ? "" : value).replace(/[<>]/g, "").trim().slice(0, maxLength || 500);
}

function safeFileName_(value) {
  return String(value || "FQHC").replace(/[^a-z0-9-_]+/gi, "-").replace(/-+/g, "-").slice(0, 70);
}

function escapeHtml_(value) {
  return String(value === null || value === undefined ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function uniqueEmails_(emails) {
  const seen = {};
  return emails.map(function(x) { return String(x || "").trim().toLowerCase(); }).filter(function(x) {
    if (!validEmail_(x) || seen[x]) return false;
    seen[x] = true;
    return true;
  });
}

function constantTimeEquals_(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function dateOnly_(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDate_(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "MMMM d, yyyy");
}

function formatDateTime_(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "MMMM d, yyyy 'at' h:mm a z");
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
