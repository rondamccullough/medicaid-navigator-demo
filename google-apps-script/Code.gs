/**
 * Radiant Motive Navigator — Google Workspace evaluation workflow.
 * Organization-only intake and nonbinding LOI. No patient data, PHI, or automatic billing.
 *
 * Script Properties required before public launch:
 * ADMIN_EMAIL, COMPANY_POSTAL_ADDRESS, PUBLIC_BASE_URL
 * PAYMENT_LINK is optional and remains unused until separate licensing terms are approved.
 */
const SHEET_NAME = 'Evaluations';
const HEADERS = [
  'Created At','Organization','Contact Name','Work Email','Role','Site Count',
  'State','Guide','Website','Evaluation Start','Evaluation End','Status',
  'LOI Status','LOI Token','Last Email Event','Last Email At','Signed At',
  'Signer Name','Signer Title','Signer Email','Email Consent'
];

function setup() {
  validateRequiredProperties_();
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SPREADSHEET_ID');
  let ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Radiant Motive Navigator — Organization Evaluations');
  if (!id) props.setProperty('SPREADSHEET_ID', ss.getId());

  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold').setBackground('#102b3f').setFontColor('#ffffff');
    sh.autoResizeColumns(1, HEADERS.length);
  } else {
    const existing = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), HEADERS.length)).getValues()[0];
    if (HEADERS.some((h, i) => existing[i] !== h)) {
      throw new Error('The existing evaluation sheet headers do not match this script. Do not overwrite the sheet; contact support for a safe migration.');
    }
  }

  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'processDailyTrials')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('processDailyTrials').timeBased().everyDays(1).atHour(9).create();
  Logger.log('Private evaluation register: ' + ss.getUrl());
  return ss.getUrl();
}

/** Run manually after setting Script Properties; sends no email and changes no records. */
function testConfiguration() {
  validateRequiredProperties_();
  const sh = getSheet_();
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google email quota is unavailable today.');
  return 'Configuration passed. Spreadsheet: ' + sh.getParent().getUrl() +
    '. Web app URL: ' + (ScriptApp.getService().getUrl() || 'Deploy the web app after setup.');
}

function doGet(e) {
  const p = e && e.parameter ? e.parameter : {};
  if (p.action === 'unsubscribe') return unsubscribeConfirmation_(String(p.token || ''));
  if (p.action === 'health') {
    return HtmlService.createHtmlOutput('Radiant Motive Navigator evaluation endpoint is available.');
  }
  return HtmlService.createHtmlOutput('Radiant Motive Navigator organization evaluation service.');
}

function doPost(e) {
  try {
    const p = e && e.parameter ? e.parameter : {};
    if (p.website_url) return htmlResult_('Thank you.');
    if (p.action === 'registerEvaluation') return registerEvaluation_(p);
    if (p.action === 'signLOI') return signLOI_(p);
    if (p.action === 'unsubscribe') return unsubscribe_(String(p.token || ''));
    return htmlResult_('This request could not be processed. Please contact Radiant Motive.');
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return htmlResult_('We could not complete this request. Please contact Contact@radiantmotivenavigator.com.');
  }
}

function registerEvaluation_(p) {
  validateRequiredProperties_();
  const required = ['organization','contact_name','email','role','site_count','state','guide'];
  required.forEach(k => { if (!String(p[k] || '').trim()) throw new Error('Missing required field: ' + k); });
  if (p.evaluation_terms !== 'yes' || p.email_consent !== 'yes') {
    throw new Error('Required acknowledgments were not accepted.');
  }

  const email = cleanEmail_(p.email);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_();
    const data = sh.getDataRange().getValues();
    const recentCutoff = Date.now() - 60 * 60 * 1000;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][3]).toLowerCase() === email &&
          new Date(data[i][0]).getTime() > recentCutoff) {
        throw new Error('A request for this email was already received recently. Check your inbox or contact us.');
      }
    }

    const now = new Date();
    const end = new Date(now.getTime() + 14 * 86400000);
    const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    const org = clean_(p.organization, 120);
    const name = clean_(p.contact_name, 100);
    const state = clean_(p.state, 50);
    const guide = clean_(p.guide, 80);
    const siteCount = clean_(p.site_count, 20);
    const row = [
      now, org, name, email, clean_(p.role, 100), siteCount, state, guide,
      clean_(p.website, 220), now, end, 'ACTIVE', 'PENDING', token,
      'CONFIRMATION', now, '', '', '', '', 'YES'
    ];
    sh.appendRow(row);

    sendEmail_(email, 'Your Radiant Motive Navigator evaluation request is confirmed',
      'Hello ' + name + ',\n\nWe received the organization evaluation request for ' + org +
      '. Your 14-day evaluation begins today and ends ' + formatDate_(end) + '.\n\n' +
      'Selected guide: ' + guide + '\nOrganization sites: ' + siteCount +
      '\n\nThe evaluation is for review only. It does not create a paid subscription and no payment method is collected or charged. ' +
      'We plan to send the nonbinding Letter of Interest invitation during the evaluation, with courtesy reminders if it has not been returned.\n\n' +
      'Evaluation access: ' + guideUrl_(state) + '\n\n' +
      'Do not submit patient names, Medicaid IDs, health information, or documents. The demonstration provides general navigation information and does not determine eligibility.\n\n' +
      footer_(token));

    notifyAdmin_('New organization evaluation request',
      'Organization: ' + org + '\nContact: ' + name + '\nEmail: ' + email +
      '\nRole: ' + clean_(p.role, 100) + '\nSites: ' + siteCount +
      '\nState: ' + state + '\nGuide: ' + guide + '\nEvaluation ends: ' + formatDate_(end));
    return htmlResult_('Your evaluation request has been received. Check your work email for confirmation and access details.', 'RMN_EVALUATION_SUBMITTED');
  } finally {
    lock.releaseLock();
  }
}

function signLOI_(p) {
  validateRequiredProperties_();
  if (p.electronic_signature_consent !== 'yes') throw new Error('Electronic signature acknowledgment is required.');
  const token = clean_(p.token, 100);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_();
    const data = sh.getDataRange().getValues();
    let row = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][13]) === token) { row = i + 1; break; }
    }
    if (row < 0) throw new Error('This invitation link is invalid or expired.');
    const r = sh.getRange(row, 1, 1, HEADERS.length).getValues()[0];
    if (String(r[12]) === 'SIGNED') {
      return htmlResult_('This acknowledgment has already been received.', 'RMN_LOI_SIGNED');
    }

    const org = clean_(p.organization, 120);
    const signer = clean_(p.signer_name, 100);
    const title = clean_(p.signer_title, 100);
    const email = cleanEmail_(p.signer_email);
    if (org.toLowerCase() !== String(r[1]).toLowerCase()) throw new Error('The organization name must match the evaluation request.');
    if (!signer || !title || !email) throw new Error('Complete all signature fields with a valid work email.');

    const signed = new Date();
    sh.getRange(row, 13).setValue('SIGNED');
    sh.getRange(row, 17, 1, 4).setValues([[signed, signer, title, email]]);
    sh.getRange(row, 15, 1, 2).setValues([['LOI_SIGNED', signed]]);

    const pdf = makeLoiPdf_(org, signer, title, email, signed);
    const body = 'Hello ' + signer + ',\n\nYour nonbinding Letter of Interest acknowledgment for ' + org +
      ' has been received. A PDF copy is attached. This records interest in further discussion only; it is not a purchase order, contract, pilot agreement, endorsement, or commitment to use or pay for the Navigator.\n\n' +
      footer_(token);
    sendEmail_(email, 'Copy of your nonbinding Letter of Interest', body, { attachments: [pdf] });
    notifyAdmin_('Nonbinding LOI received',
      'Organization: ' + org + '\nRepresentative: ' + signer + '\nTitle: ' + title +
      '\nEmail: ' + email + '\nSigned: ' + signed.toISOString(), [pdf]);
    return htmlResult_('Your nonbinding acknowledgment has been received. A PDF copy has been sent to your work email.', 'RMN_LOI_SIGNED');
  } finally {
    lock.releaseLock();
  }
}

function processDailyTrials() {
  validateRequiredProperties_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const sh = getSheet_();
    const data = sh.getDataRange().getValues();
    const today = new Date();
    for (let i = 1; i < data.length; i++) {
      const r = data[i], row = i + 1;
      if (String(r[11]) !== 'ACTIVE') continue;
      const start = new Date(r[9]);
      const age = Math.floor((dateOnly_(today) - dateOnly_(start)) / 86400000);
      const consent = String(r[20] || '').toUpperCase();
      const email = String(r[3]), name = String(r[2]), org = String(r[1]);
      const token = String(r[13]), loi = String(r[12]), lastEvent = String(r[14]);

      if (consent !== 'YES') {
        if (age >= 14) sh.getRange(row, 12).setValue('CLOSED');
        continue;
      }
      if (age >= 14) {
        sh.getRange(row, 12).setValue('CLOSED');
        if (lastEvent !== 'DAY14') {
          sendTouch_(sh, row, email, 'DAY14', 'Your 14-day evaluation has ended',
            'Hello ' + name + ',\n\nThe 14-day Radiant Motive Navigator evaluation for ' + org +
            ' has ended. No payment has been taken and no automatic subscription has been created. ' +
            'If your organization would like to discuss a license or future evaluation, reply to this email.\n\n' + footer_(token));
        }
        notifyAdmin_('Evaluation ended', org + ' evaluation ended. LOI status: ' + loi + '. No automatic charge.');
        continue;
      }
      if (loi === 'SIGNED') continue;

      // One scheduled message per daily run. The sequence advances on later runs,
      // so temporary email/quota failures do not mark an email as sent.
      if (age >= 12 && lastEvent === 'DAY11') {
        sendTouch_(sh, row, email, 'DAY12', 'Evaluation closeout and next steps',
          'Hello ' + name + ',\n\nYour 14-day evaluation for ' + org + ' ends ' +
          formatDate_(new Date(r[10])) + '. Reply if your organization wishes to discuss a separate license. ' +
          'Any paid license requires separate written terms and explicit payment authorization. No automatic charge will occur.\n\n' + footer_(token));
      } else if (age >= 11 && lastEvent === 'DAY9') {
        sendTouch_(sh, row, email, 'DAY11', 'Final courtesy reminder: nonbinding Letter of Interest',
          reminderBody_(name, org, token, r[10]));
      } else if (age >= 9 && lastEvent === 'DAY7') {
        sendTouch_(sh, row, email, 'DAY9', 'Reminder: your nonbinding Letter of Interest',
          reminderBody_(name, org, token, r[10]));
      } else if (age >= 7 && (lastEvent === 'CONFIRMATION' || !lastEvent)) {
        sendTouch_(sh, row, email, 'DAY7', 'Action requested: review your nonbinding Letter of Interest',
          'Hello ' + name + ',\n\nYour organization is on Day 7 of its 14-day evaluation. Please review the nonbinding Letter of Interest. ' +
          'It records interest in exploratory discussion only; it is not a contract, purchase order, pilot agreement, endorsement, or commitment to use or pay.\n\n' +
          'Review and sign if authorized: ' + signLink_(token) + '\n\nYour evaluation ends ' +
          formatDate_(new Date(r[10])) + '. No automatic charge will occur.\n\n' + footer_(token));
      } else if (age >= 12 && (lastEvent === 'DAY7' || lastEvent === 'DAY9')) {
        // Catch-up closeout if a prior reminder was delayed; do not send a burst of emails.
        sendTouch_(sh, row, email, 'DAY12', 'Evaluation closeout and next steps',
          'Hello ' + name + ',\n\nYour 14-day evaluation for ' + org + ' ends ' +
          formatDate_(new Date(r[10])) + '. Reply if your organization wishes to discuss a separate license. ' +
          'Any paid license requires separate written terms and explicit payment authorization. No automatic charge will occur.\n\n' + footer_(token));
      }
    }
  } finally {
    lock.releaseLock();
  }
}

function reminderBody_(name, org, token, endDate) {
  return 'Hello ' + name + ',\n\nA courtesy reminder that the nonbinding Letter of Interest for ' + org +
    ' is available for review. It does not commit your organization to purchase, pilot, pay, or deploy.\n\n' +
    'Review and sign if authorized: ' + signLink_(token) + '\n\nYour evaluation ends ' +
    formatDate_(new Date(endDate)) + '. No automatic charge will occur.\n\n' + footer_(token);
}

function sendTouch_(sh, row, email, event, subject, body) {
  if (String(sh.getRange(row, 15).getValue()) === event) return;
  sendEmail_(email, subject, body);
  sh.getRange(row, 15, 1, 2).setValues([[event, new Date()]]);
}

function unsubscribeConfirmation_(token) {
  if (!token) return htmlResult_('This opt-out link is incomplete. Reply to the email with your request and Radiant Motive will process it.');
  const safeToken = escapeHtml_(token);
  const actionUrl = ScriptApp.getService().getUrl() || getProp_('WEB_APP_URL');
  if (!actionUrl) return htmlResult_('The opt-out service is temporarily unavailable. Reply to the email with your request.');
  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="font:16px Arial,sans-serif;padding:24px;color:#17324d"><h2>Stop evaluation emails</h2>' +
    '<p>Confirm that you want to stop evaluation-related emails for this request.</p>' +
    '<form method="post" action="' + escapeHtml_(actionUrl) + '">' +
    '<input type="hidden" name="action" value="unsubscribe"><input type="hidden" name="token" value="' + safeToken + '">' +
    '<button type="submit" style="padding:12px 18px;background:#147d78;color:white;border:0;border-radius:6px">Confirm opt-out</button>' +
    '</form></body></html>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function unsubscribe_(token) {
  if (!token) return htmlResult_('This opt-out link is incomplete. Reply to the email with your request and Radiant Motive will process it.');
  const sh = getSheet_(), data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][13]) === token) {
      sh.getRange(i + 1, 21).setValue('NO');
      return htmlResult_('Your opt-out has been recorded. You will not receive further evaluation-related emails for this request.');
    }
  }
  return htmlResult_('This opt-out link could not be matched. Reply to the email with your request and Radiant Motive will process it.');
}

function makeLoiPdf_(org, signer, title, email, date) {
  const html = '<html><body style="font-family:Arial,sans-serif;color:#24313d;line-height:1.5;padding:35px">' +
    '<h2 style="color:#102b3f">RADIANT MOTIVE NAVIGATOR</h2><h1>Nonbinding Letter of Interest</h1>' +
    '<p><b>Organization:</b> ' + escapeHtml_(org) + '</p>' +
    '<p>This acknowledgment records interest in further exploratory discussion only. It is not a purchase order, contract, pilot agreement, endorsement, or commitment to use or pay for Radiant Motive Navigator.</p>' +
    '<p>The Navigator is a non-clinical navigation guide. It does not determine eligibility, diagnose medical conditions, certify exemptions, submit applications or documents, access patient accounts, or replace official agencies or clinic staff.</p>' +
    '<p>Any future evaluation or deployment requires separate written agreements and applicable organizational review. No purchase, payment, pilot, integration, data sharing, or operational support is required by this acknowledgment.</p><hr>' +
    '<p><b>Electronic signature:</b> ' + escapeHtml_(signer) + '</p><p><b>Title:</b> ' + escapeHtml_(title) +
    '</p><p><b>Work email:</b> ' + escapeHtml_(email) + '</p><p><b>Date/time:</b> ' +
    escapeHtml_(date.toISOString()) + '</p><p style="font-size:12px;color:#5d6b78">Typed electronic signature submitted with express intent to sign this nonbinding acknowledgment.</p><hr>' +
    '<p>' + escapeHtml_(getProp_('COMPANY_POSTAL_ADDRESS')) + '<br>Contact@radiantmotivenavigator.com</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'Nonbinding-Letter-of-Interest.html')
    .getAs('application/pdf').setName('Radiant-Motive-Nonbinding-LOI.pdf');
}

function getSheet_() {
  const id = getProp_('SPREADSHEET_ID');
  if (!id) throw new Error('Run setup() first.');
  const sh = SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Evaluation register missing.');
  return sh;
}

function validateRequiredProperties_() {
  ['ADMIN_EMAIL','COMPANY_POSTAL_ADDRESS','PUBLIC_BASE_URL'].forEach(k => {
    if (!getProp_(k)) throw new Error('Set ' + k + ' in Script Properties before setup or launch.');
  });
  cleanEmail_(getProp_('ADMIN_EMAIL'));
  if (!/^https:\/\/[^/]+/i.test(getProp_('PUBLIC_BASE_URL'))) {
    throw new Error('PUBLIC_BASE_URL must be a valid https:// site origin.');
  }
}

function sendEmail_(to, subject, body, options) {
  GmailApp.sendEmail(to, subject, body, Object.assign({
    name: 'Radiant Motive Navigator',
    replyTo: getProp_('ADMIN_EMAIL')
  }, options || {}));
}
function notifyAdmin_(subject, body, attachments) {
  sendEmail_(getProp_('ADMIN_EMAIL'), '[Navigator Evaluations] ' + subject, body, { attachments: attachments || [] });
}
function signLink_(token) {
  return getProp_('PUBLIC_BASE_URL').replace(/\/$/, '') + '/loi/sign/?token=' + encodeURIComponent(token);
}
function guideUrl_(state) {
  const base = getProp_('PUBLIC_BASE_URL').replace(/\/$/, '');
  if (/south carolina/i.test(state)) return base + '/sc/';
  if (/both/i.test(state)) return base + '/';
  return base + '/';
}
function unsubscribeUrl_(token) {
  const url = ScriptApp.getService().getUrl() || getProp_('WEB_APP_URL');
  return url ? url + '?action=unsubscribe&token=' + encodeURIComponent(token) : '';
}
function footer_(token) {
  const optOut = token ? '\nTo stop evaluation-related emails, use this link: ' + unsubscribeUrl_(token) :
    '\nTo stop evaluation-related emails, reply with “Stop evaluation emails.”';
  return 'Radiant Motive LLC\n' + getProp_('COMPANY_POSTAL_ADDRESS') +
    '\nContact@radiantmotivenavigator.com' + optOut;
}
function cleanEmail_(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) throw new Error('Enter a valid email address.');
  return email;
}
function clean_(value, max) {
  return String(value || '').replace(/[<>\r\n]/g, ' ').trim().slice(0, max || 200);
}
function formatDate_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'MMMM d, yyyy');
}
function dateOnly_(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function escapeHtml_(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function htmlResult_(message, event) {
  const safe = escapeHtml_(message);
  const script = event ? '<script>try{parent.postMessage({type:"' + event + '"},"*")}catch(e){}</script>' : '';
  return HtmlService.createHtmlOutput('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="font:16px Arial,sans-serif;padding:20px;color:#17324d"><p>' + safe + '</p>' + script + '</body></html>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
