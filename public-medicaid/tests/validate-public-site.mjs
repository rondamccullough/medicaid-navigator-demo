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
const legacyStateGuides = new Set();
for (const s of states) {
  const page = 'state-' + s.code.toLowerCase() + '.html';
  check(exists(page), s.code + ': missing individual state navigation page.');
  if (exists(page)) {
    const html = read(page);
    check(html.includes(s.name), s.code + ': state page must identify its state.');
    const substantive = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ');
    const words = substantive.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
    check(words.length >= 400, s.code + ': state guide must contain at least 400 substantive words; found ' + words.length + '.');
    if (!legacyStateGuides.has(s.code)) {
      check(html.includes(s.agency_url), s.code + ': state page must include its official agency URL.');
      check(html.includes(s.cms_state_page_url), s.code + ': state page must include its CMS state URL.');
    }
    check(/appeal|fair hearing/i.test(html), s.code + ': state page must explain where to find appeal instructions.');
    check(/renew/i.test(html), s.code + ': state page must explain renewal steps.');
  }
}
const allowed = new Set(['unverified','announced','intent','declined','not_applicable']);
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
check(/does not state that a particular consent banner or platform is installed/i.test(privacy), 'Privacy notice must not claim an unverified consent banner or platform.');
for (const name of ['privacy.html','terms.html','404.html']) {
  check(!/<script[^>]+adsbygoogle\.js/i.test(read(name)), name + ': legal and error pages must not load AdSense.');
}
const contact = read('contact.html');

check(/Ronda Marlene McCullough/i.test(read('editorial-policy.html')), 'Editorial standards must identify the founder and lead editor.');
check(/How we research, verify, and update Medicaid information/i.test(read('editorial-policy.html')) && /federal statutes/i.test(read('editorial-policy.html')) && /official state Medicaid agency/i.test(read('editorial-policy.html')), 'Editorial standards must explain the source-based update process.');
check(/Ronda Marlene McCullough/i.test(read('about.html')), 'About page must identify the founder and lead editor.');
check(/updated under the direction of RM McCullough/i.test(read('index.html')), 'Homepage must disclose who directs updates.');
for (const name of ['index.html','about.html','contact.html','privacy.html','terms.html','editorial-policy.html','guides.html']) {
  const html = read(name);
  check(/contact@radiantmotivenavigator\.com/.test(html), name + ': must show the lowercase public contact email.');
  check(!/Contact@radiantmotivenavigator\.com|CONTACT@radiantmotivenavigator\.com/.test(html), name + ': contact email must use lowercase c everywhere.');
}

check(contact.includes('mailto:contact@radiantmotivenavigator.com'), 'Contact page must provide the public contact email.');
check(/agencyLink.href="state-"\+code.toLowerCase\(\)/i.test(read('index.html')), 'Homepage state selector must route to the internal state guide.');
check(!/agencyLink.href=destination/i.test(read('index.html')), 'Homepage state selector must not route directly to an external agency URL.');
check(/Ronda Marlene McCullough/i.test(read('about.html')) && /Temple University/i.test(read('about.html')) && /Paralegal Institute/i.test(read('about.html')), 'About page must include the founder biography and education supplied for publication.');
check(/version-controlled rule records and logic trees/i.test(read('editorial-policy.html')), 'Editorial standards must explain structured, version-controlled rule auditing.');
check(/do not include personal case details/i.test(contact), 'Contact page must warn against sending sensitive case details.');
const stateDirectory = read('medicaid-state-resources.html');
check(stateDirectory.includes("fetch('./state-status.json'"), 'State directory must load the state registry.');
check(/states.length!==51/i.test(stateDirectory), 'State directory must guard against incomplete 50-state-plus-DC data.');
check(/Official Georgia resources/i.test(read('state-ga.html')), 'Georgia guide must contain a clearly labelled official-source section.');
check(/Choose a state to open its Radiant Motive navigation guide/i.test(stateDirectory), 'State directory must route readers to internal state guides.');
check(/guide.href='state-'/i.test(stateDirectory), 'State directory cards must link to internal state guide routes.');
check(!/agency.href=s.agency_url|cms.href=s.cms_state_page_url/i.test(stateDirectory), 'State directory cards must not send readers directly to external agency links.');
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

const stateStatus = JSON.parse(read('state-status.json'));
for (const record of stateStatus.states) {
  if (record.community_engagement_start_date) {
    check(/^\d{4}-\d{2}-\d{2}$/.test(record.community_engagement_start_date), record.code + ': invalid state implementation date.');
    check(/^https:\/\//.test(record.implementation_source_url || ''), record.code + ': state implementation date must have an official source.');
  }
}
check(read('_redirects').includes('/medicaid-retroactive-coverage-guide.html /medicaid-retroactive-coverage-guide 301'), 'New retroactive coverage guide must have a canonical redirect.');
const addedGuides = ['medicaid-community-engagement-who-is-affected','medicaid-community-engagement-exclusions','medicaid-qualifying-activities-80-hours','medicaid-gig-work-self-employment-records','medicaid-hold-harmless-period-2027','medicaid-six-month-renewals-guide','medicaid-retroactive-coverage-2027-medical-bills','medicaid-termination-notice-fair-hearing','medicaid-medicare-dual-eligible-dsnp-guide','lost-medicaid-coverage-next-steps'];
for (const slug of addedGuides) {
  check(exists(slug + '.html'), slug + ': article page is missing.');
  check(urls.includes('https://radiantmotivenavigator.com/' + slug), slug + ': article is missing from sitemap.');
  check(read('_redirects').includes('/' + slug + '.html /' + slug + ' 301'), slug + ': canonical route is missing.');
}
check(/\/index\.html \/ 301!/.test(read('_redirects')), 'Homepage index.html must redirect to the canonical root.');
check(/id="medicaid-tools"/i.test(read('index.html')) && /medicaid-notice-action-planner\.html/i.test(read('index.html')), 'Homepage must expose core tools directly.');
check(/medicaid-2027-overview/i.test(read('medicaid-80-hour-tracker.html')), '80-hour planner must link to the eligibility and exclusions guide.');
check((read('index.html').match(/<aside class="sponsor-slot"/g) || []).length === 0, 'Homepage must not display empty sponsored-placement placeholders.');

check(/October 29, 2026/i.test(policyGuide) && /medically frail/i.test(policyGuide), '2027 policy guide must cover the October 2026 medically-frail court ruling.');
check(policyGuide.includes('https://litigationtracker.law.georgetown.edu/wp-content/uploads/2026/10/Commonwealth-of-Massachusetts_2026.10.29_ORDER-ON-MOTION-FOR-SUMMARY-JUDGMENT.pdf'), '2027 policy guide must link to the court decision source.');
const investor = read('investor-overview.html');
check(/name=["']robots["'][^>]*content=["']noindex,follow["']/i.test(investor), 'Investor page should remain noindex until owner chooses to publish it in search.');
check(/51 individual internal state and district navigation guides/i.test(investor) && /more than 400 words of state-specific explanation/i.test(investor), 'Investor page must accurately describe the 51 substantive internal state guides.');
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