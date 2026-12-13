import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('public-medicaid');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const exists = (name) => fs.existsSync(path.join(root, name));
const errors = [];
const warnings = [];
const warn = (condition, message) => { if (!condition) warnings.push(message); };
const check = (condition, message) => { if (!condition) errors.push(message); };

const data = JSON.parse(read('state-status.json'));
const states = data.states || [];
check(states.length === 51, 'Expected 50 states plus Washington, D.C.; found ' + states.length);
check(new Set(states.map(s => s.code)).size === states.length, 'State codes must be unique.');
const legacyStateGuides = new Set(['AZ','CA','CO','GA','MD','NC','OH','PA','SC','VA']);
for (const s of states) {
  const page = 'state-' + s.code.toLowerCase() + '.html';
  check(exists(page), s.code + ': missing individual state navigation page.');
  if (exists(page)) {
    const html = read(page);
    check(html.includes(s.name), s.code + ': state page must identify its state.');
    if (!legacyStateGuides.has(s.code)) {
      check(html.includes(s.agency_url), s.code + ': state page must include its official agency URL.');
      check(html.includes(s.cms_state_page_url), s.code + ': state page must include its CMS state URL.');
    }
    check(/appeal|fair hearing/i.test(html), s.code + ': state page must explain where to find appeal instructions.');
    check(/renew/i.test(html), s.code + ': state page must explain renewal steps.');
  }
}
const allowed = new Set(['unverified','announced','intent','declined','not_elected','not_applicable']);
for (const s of states) {
  check(Boolean(s.name && s.code), 'State record is missing a name or code.');
  check(allowed.has(s.status), s.code + ': unknown tracker status ' + s.status);
  check(/^https:\/\//.test(s.agency_url || ''), s.code + ': missing official agency HTTPS URL.');
  check(/^https:\/\//.test(s.cms_state_page_url || ''), s.code + ': missing CMS state-page HTTPS URL.');
  if (s.agency_directory_url) check(/^https:\/\//.test(s.agency_directory_url), s.code + ': invalid CMS agency-directory URL.');
}
check(/^\d{4}-\d{2}-\d{2}$/.test(data.last_reviewed || ''), 'Tracker last_reviewed must be YYYY-MM-DD.');
if (/^\d{4}-\d{2}-\d{2}$/.test(data.last_reviewed || '')) {
  const ageDays = Math.floor((Date.now() - Date.parse(data.last_reviewed + 'T00:00:00Z')) / 86400000);
  warn(ageDays <= 14, 'Tracker last_reviewed is ' + ageDays + ' days old; refresh official CMS and state sources before release.');
}
for (const s of states) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(s.reviewed_on || ''), s.code + ': reviewed_on must be YYYY-MM-DD.');
  if (/^\d{4}-\d{2}-\d{2}$/.test(s.reviewed_on || '') && s.reviewed_on !== data.last_reviewed) {
    const ageDays = Math.floor((Date.now() - Date.parse(s.reviewed_on + 'T00:00:00Z')) / 86400000);
    warn(ageDays <= 14, s.code + ': state transition record is ' + ageDays + ' days old; verify its official source before release.');
  }
}

const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
check(urls.length > 0, 'Sitemap contains no URLs.');
check(new Set(urls).size === urls.length, 'Sitemap contains duplicate URLs.');
for (const raw of urls) {
  let u;
  try { u = new URL(raw); } catch { errors.push('Invalid sitemap URL: ' + raw); continue; }
  check(u.origin === 'https://radiantmotivenavigator.com', 'Non-canonical sitemap host: ' + raw);
  const pathname = decodeURIComponent(u.pathname);
  const relative = pathname === '/' ? 'index.html' : pathname.endsWith('/') ? path.join(pathname.slice(1), 'index.html') : pathname.slice(1);
  const candidates = [relative, relative + '.html'];
  check(candidates.some(exists), 'Sitemap route has no matching published file: ' + pathname);
}
check(!urls.some(u => u.includes('investor-overview')), 'Noindex investor page must not be in sitemap.');
for (const s of states) {
  const stateUrl = 'https://radiantmotivenavigator.com/state-' + s.code.toLowerCase();
  check(urls.includes(stateUrl), s.code + ': individual state guide is missing from sitemap.');
}

for (const name of ['index.html','about.html','contact.html','privacy.html','terms.html','editorial-policy.html','guides.html','404.html']) {
  check(exists(name), 'Required public page missing: ' + name);
  if (exists(name)) {
    const html = read(name);
    check(/<html[^>]+lang=["']en["']/i.test(html), name + ': missing English language declaration.');
    check(/<meta[^>]+name=["']viewport["']/i.test(html), name + ': missing viewport metadata.');
    check(/<title>[^<]+<\/title>/i.test(html), name + ': missing title.');
  }
}
const privacy = read('privacy.html');
check(/third parties may place and read cookies/i.test(privacy), 'Privacy notice must disclose third-party cookies.');
check(/web beacons/i.test(privacy) && /IP addresses/i.test(privacy), 'Privacy notice must disclose web beacons and IP addresses.');
check(/How Google uses information from sites or apps/i.test(privacy), 'Privacy notice must link to Google data-use information.');
check(/does not claim that a particular consent platform is installed/i.test(privacy), 'Privacy notice must not overstate consent configuration.');
for (const name of ['privacy.html','terms.html','404.html']) {
  check(!/<script[^>]+adsbygoogle\.js/i.test(read(name)), name + ': legal and error pages must not load AdSense.');
}
const contact = read('contact.html');
check(contact.includes('mailto:contact@radiantmotivenavigator.com'), 'Contact page must provide the public contact email.');
check(/do not include personal case details/i.test(contact), 'Contact page must warn against sending sensitive case details.');
const stateDirectory = read('medicaid-state-resources.html');
check(stateDirectory.includes("fetch('./state-status.json'"), 'State directory must load the state registry.');
check(/states.length!==51/i.test(stateDirectory), 'State directory must guard against incomplete 50-state-plus-DC data.');
check(/Official state agency/i.test(stateDirectory) && /CMS state information/i.test(stateDirectory), 'State directory must link to state agencies and CMS.');
check(/not 51 completed state policy guides/i.test(stateDirectory), 'State directory must disclose that it is not a complete set of policy guides.');
check(/reviewAge>14/i.test(stateDirectory), 'State directory must visibly flag stale transition tracker records.');
const policyGuide = read('medicaid-2027-overview.html');
check(/former foster care youth/i.test(policyGuide) && /American Indian and Alaska Native/i.test(policyGuide) && /caregiver/i.test(policyGuide) && /veterans/i.test(policyGuide) && /pregnant/i.test(policyGuide), '2027 guide must explain key federal excluded groups.');
check(/six months/i.test(policyGuide) && /retroactive coverage/i.test(policyGuide) && /Nebraska/i.test(policyGuide), '2027 guide must cover six-month renewals, retroactive coverage, and verified early state implementation.');
const renewalGuide = read('medicaid-renewals-guide.html');
check(/January 1, 2027/i.test(renewalGuide) && /six months/i.test(renewalGuide), 'Renewal guide must explain six-month renewals.');
const noticeGuide = read('medicaid-notices-guide.html');
check(/fair hearing/i.test(noticeGuide) && /continuation of benefits/i.test(noticeGuide), 'Notices guide must explain fair hearings and continuation of benefits.');
const retroGuide = read('medicaid-retroactive-coverage-guide.html');
check(/one month/i.test(retroGuide) && /two months/i.test(retroGuide), 'Recent medical bills guide must explain new retroactive coverage limits.');
check(/id="medicaid-tools"/i.test(read('index.html')), 'Homepage must link directly to the tools section.');
check(/medicaid-retroactive-coverage-guide/i.test(read('guides.html')), 'Guide library must link to the retroactive coverage guide.');
check(/community_engagement_start_date/i.test(read('state-status.json')), 'State tracker schema must support verified state-specific start dates.');
const policyData = JSON.parse(read('state-policy-2027.json'));
const stateStatus = JSON.parse(read('state-status.json'));
check(policyData.states.length === 51, '2027 policy comparison must contain 50 states plus DC.');
check(new Set(policyData.states.map(s => s.code)).size === 51, '2027 policy comparison must have unique jurisdiction codes.');
check(policyData.states.every(s => s.name && s.program && s.expansion && s.start && s.state_source), 'Every jurisdiction must have a program/applicability record, implementation field, and state source link.');
check(policyData.states.filter(s => s.primary_source_reviewed_on === '2026-12-13').length >= 20, 'Policy comparison must record the current primary-source review work completed.');
check(policyData.states.filter(s => s.primary_source_review_status === 'verified_state_policy_source').length >= 18, 'Policy comparison must preserve the number of verified primary state sources.');
check(policyData.states.filter(s => s.primary_source_review_status === 'partial_source_review').length === 0, 'No state-source review may remain partial after the remaining primary-source records were resolved or unknown fields were marked not_published.');
check(policyData.states.filter(s => s.primary_source_review_status === 'verified_federal_scope_only').length === 7, 'Seven non-expansion states without an identified waiver population must be identified as federal-scope-only checks.');
check(policyData.states.every(s => s.primary_source_review_status), 'Every jurisdiction must have an explicit source-review status; no silent gaps.');
check(/Federal scope verified in CMS data/i.test(read('state-policy-2027.js')), 'Policy comparison must distinguish non-expansion scope checks from detailed state policy verification.');
check(/What to do next/i.test(read('state-policy-2027.js')) && /Keep copies of what you send/i.test(read('state-policy-2027.js')), 'Policy comparison must provide actionable plain-language next steps.');
check(/30 calendar days/i.test(read('state-policy-2027.js')), 'Policy comparison must explain the federal response period after a noncompliance notice.');
check(/Two different state options/i.test(read('state-policy-2027.html')) && /A state request alone is not approval/i.test(read('state-policy-2027.html')), 'Policy page must distinguish hold-harmless periods from good-faith exemption requests.');


check(policyData.states.some(s => s.code === 'RI' && /Pending CMS approval/i.test(s.hold_harmless_status || '')), 'Rhode Island delay must remain clearly marked pending CMS approval.');
check(policyData.states.some(s => s.code === 'MO' && s.notice_response_days === '35 calendar days'), 'Missouri state-specific 35-day response period must be recorded.');
check(policyData.states.some(s => s.code === 'CT' && /subject to CMS approval/i.test(s.hold_harmless_status || '')), 'Connecticut hold-harmless status must remain conditional on CMS approval.');

check(policyData.states.some(s => s.code === 'NJ' && /January 1, 2027 through June 30, 2027/i.test(s.hold_harmless_status || '')), 'New Jersey grace period must be reflected in the policy comparison.');
check(/Current hold-harmless status/i.test(read('state-policy-2027.js')), 'Policy comparison must display state grace-period status.');
for (const code of ['AL','FL','KS','MS','SC','TX','WY']) {
  const record = stateStatus.states.find(s => s.code === code);
  check(Boolean(record && record.status === 'not_applicable' && record.source_url), code + ': non-expansion scope must be distinguished from unverified hold-harmless status.');
}
const tnPolicy = policyData.states.find(s => s.code === 'TN');
check(Boolean(tnPolicy && tnPolicy.expansion === 'waiver' && tnPolicy.primary_source_review_status === 'verified_state_policy_source'), 'Tennessee must retain its limited potentially affected waiver population rather than being classified as scope-only.');
check(policyData.states.filter(s => s.primary_source_review_status === 'verified_state_policy_source').length === 44, 'Policy comparison must identify 44 state-source policy records verified.');
const nhPolicy = policyData.states.find(s => s.code === 'NH');
check(Boolean(nhPolicy && nhPolicy.application_lookback === '1 month immediately before application' && /quarterly/i.test(nhPolicy.renewal_lookback) && nhPolicy.self_attestation.startsWith('No')), 'New Hampshire state statute requirements must be accurately recorded.');
check(stateStatus.states.every(s => s.reviewed_on === '2026-12-13' && s.status_source_url && s.status_source_as_of === '2026-12-09'), 'Every jurisdiction implementation-status record must carry the December 13 review date and MACPAC snapshot provenance.');
check(stateStatus.states.filter(s => s.status === 'not_elected').length === 10, 'Ten jurisdictions must be identified as not electing hold-harmless in the MACPAC snapshot.');
check(stateStatus.states.filter(s => s.status === 'unverified').length === 7, 'Seven jurisdictions must remain TBD rather than being mislabeled as declining hold-harmless.');
check(stateStatus.states.filter(s => s.status === 'not_applicable').length === 7, 'Seven jurisdictions must be identified as no ACA expansion adult group.');
check(stateStatus.states.filter(s => s.good_faith_effort_request === 'requested').length === 21, 'Twenty-one jurisdictions must be identified as having requested a good-faith effort exemption in the MACPAC snapshot.');
check(/Good-faith implementation extension request/i.test(read('state-policy-2027.js')) && /A request is not an approval/i.test(read('state-policy-2027.js')), 'Policy page must distinguish a good-faith request from CMS approval.');
for (const code of ['AK','CT','DE','MI','NJ','RI','MN','WA','VT','PA','NM']) {
  const record = stateStatus.states.find(s => s.code === code);
  check(Boolean(record && record.source_url && record.reviewed_on === '2026-12-13'), code + ': current hold-harmless status must have an official source and review date.');
}

check(/state-policy-2027/i.test(read('medicaid-state-resources.html')), 'State resource directory must link to the 2027 policy comparison.');
check(/state-policy-2027\?state=/i.test(read('medicaid-state-resources.html')), 'Every state directory card must link directly to its selected 2027 policy record.');
check(/new URLSearchParams\(location\.search\)/i.test(read('state-policy-2027.js')), 'State policy comparison must support direct state-specific links.');

check(/state-policy-2027/i.test(read('sitemap.xml')), 'Sitemap must include the 2027 policy comparison.');
check(read('_redirects').includes('/state-policy-2027 /state-policy-2027.html 200!'), '2027 policy comparison must have a canonical route.');
check(/state-policy-2027\.js/i.test(read('state-policy-2027.js')), '2027 policy comparison page must load its external browser script.');
check(/state-policy-2027\.json/i.test(read('state-policy-2027.js')), '2027 policy browser script must load the shared 50-state policy dataset.');
check(/state-status\.json/i.test(read('state-policy-2027.js')), 'State policy guidance must load the refreshed implementation status tracker.');
check(/not_elected/i.test(read('state-policy-2027.js')) && /TBD is not the same as a refusal/i.test(read('state-policy-2027.js')), 'State guidance must distinguish no hold-harmless election from an unresolved decision.');

for (const code of ['NE','MT','IA']) {
  const record = stateStatus.states.find(s => s.code === code);
  check(Boolean(record && record.community_engagement_start_date && record.implementation_source_url), code + ': early implementation date must have an official source.');
}
check(read('_redirects').includes('/medicaid-retroactive-coverage-guide.html /medicaid-retroactive-coverage-guide 301'), 'New retroactive coverage guide must have a canonical redirect.');
check(/\/index\.html \/ 301!/.test(read('_redirects')), 'Homepage index.html must redirect to the canonical root.');
check(/id="medicaid-tools"/i.test(read('index.html')) && /medicaid-notice-action-planner\.html/i.test(read('index.html')), 'Homepage must expose core tools directly.');
check(/medicaid-2027-overview/i.test(read('medicaid-80-hour-tracker.html')), '80-hour planner must link to the eligibility and exclusions guide.');
check((read('index.html').match(/<aside class="sponsor-slot"/g) || []).length === 1, 'Homepage should contain one direct sponsor inquiry slot.');

check(/October 29, 2026/i.test(policyGuide) && /medically frail/i.test(policyGuide), '2027 policy guide must cover the October 2026 medically-frail court ruling.');
check(policyGuide.includes('https://litigationtracker.law.georgetown.edu/wp-content/uploads/2026/10/Commonwealth-of-Massachusetts_2026.10.29_ORDER-ON-MOTION-FOR-SUMMARY-JUDGMENT.pdf'), '2027 policy guide must link to the court decision source.');
const investor = read('investor-overview.html');
check(/name=["']robots["'][^>]*content=["']noindex,follow["']/i.test(investor), 'Investor page should remain noindex until owner chooses to publish it in search.');
check(/not the same as 50 completed state-specific Medicaid guides/i.test(investor), 'Investor page must distinguish directory coverage from completed policy guides.');
check(read('ads.txt').trim() === 'google.com, pub-3511813244755014, DIRECT, f08c47fec0942fa0', 'ads.txt seller record differs from the recorded publisher account.');
check(read('robots.txt').includes('https://radiantmotivenavigator.com/sitemap.xml'), 'robots.txt must reference the canonical sitemap.');
for (const file of ['app.js','tool-pages.js','extra-tools.js','glossary.js']) {
  check(exists(file), 'Required browser script missing: ' + file);
}

if (errors.length) {
  console.error('Public-site validation failed:');
  for (const e of errors) console.error('- ' + e);
  process.exitCode = 1;
} else {
  console.log('Public-site structural validation passed: ' + states.length + ' state/district records, ' + urls.length + ' sitemap URLs, required trust pages, investor disclosure, ads.txt, and browser scripts.');
}
if (warnings.length) {
  console.warn('CONTENT FRESHNESS WARNINGS:');
  for (const warning of [...new Set(warnings)]) console.warn('- ' + warning);
}