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
    check(html.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3511813244755014'), s.code + ': state guide must include the standard AdSense publisher loader.');
    if (!legacyStateGuides.has(s.code)) {
      check(html.includes(s.agency_url), s.code + ': state page must include its official agency URL.');
      check(html.includes(s.cms_state_page_url), s.code + ': state page must include its CMS state URL.');
    }
    check(/appeal|fair hearing/i.test(html), s.code + ': state page must explain where to find appeal instructions.');
    check(/renew/i.test(html), s.code + ': state page must explain renewal steps.');
    const stateMain = (html.match(/<main[\s\S]*?<\/main>/i) || ['', html])[0];
    const stateText = stateMain.replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&amp;|&mdash;|&#\d+;/g, ' ')
      .replace(/\s+/g, ' ').trim();
    check(stateText.split(' ').length >= 450, s.code + ': state guide falls below the 450-word internal editorial benchmark (not a Google word-count rule).');
    check(/<h1\b/i.test(stateMain), s.code + ': state guide is missing its main heading.');
    check(/name=["']description["']/i.test(html), s.code + ': state guide is missing its search description.');

  }
}
const allowed = new Set(['unverified','announced','intent','delayed','declined','not_applicable']);
for (const s of states) {
  const authorPage = read('state-' + s.code.toLowerCase() + '.html');
  check(authorPage.includes('author-byline') && authorPage.includes('Ronda Marlene McCullough'), s.code + ': state guide must display the full author byline.');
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
  const pageFile = candidates.find(exists);
  if (pageFile) {
    const pageHtml = read(pageFile);
    const header = (pageHtml.match(/<header\b[\s\S]*?<nav\b[^>]*>[\s\S]*?<\/nav>[\s\S]*?<\/header>/i) || [''])[0];
    const isNestedHelper = /^(housing|snap|veterans)\//.test(pageFile);
    const expectedNav = pageFile === path.join('medicaid', 'index.html')
      ? [['/','Home'],['/guides','Guides'],['/medicaid-state-resources','State Resources'],['/#medicaid-tools','Free Tools'],['/about','About']]
      : isNestedHelper
        ? [['/index.html','Home'],['/guides.html','Guides'],['/medicaid-state-resources.html','State Resources'],['/index.html#medicaid-tools','Free Tools'],['/about.html','About']]
        : [['index.html','Home'],['guides.html','Guides'],['medicaid-state-resources.html','State Resources'],['index.html#medicaid-tools','Free Tools'],['about.html','About']];
    for (const [href,label] of expectedNav) {
      check(header.includes('href="' + href + '"') && header.includes('>' + label + '<'), pageFile + ': missing standardized ' + label + ' navigation link.');
    }
  }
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
check(/Google-certified consent management platform/i.test(privacy) && /does not claim that a CMP is currently active/i.test(privacy), 'Privacy notice must explain the Google-certified CMP requirement without claiming an unverified installation.');
for (const name of ['privacy.html','terms.html','404.html']) {
  check(!/<script[^>]+adsbygoogle\.js/i.test(read(name)), name + ': legal and error pages must not load AdSense.');
}
const contact = read('contact.html');

check(/under the direction of <strong>RM McCullough<\/strong>/i.test(read('editorial-policy.html')), 'Editorial standards must identify RM McCullough as the public author directing site updates.');
check(/How information is researched and updated/i.test(read('editorial-policy.html')) && /federal statutes/i.test(read('editorial-policy.html')) && /official state Medicaid agency/i.test(read('editorial-policy.html')), 'Editorial standards must explain the source-based update process.');
check(/RM McCullough/i.test(read('about.html')) && /not a licensed attorney/i.test(read('about.html')), 'About page must identify the approved public author identity and include the professional-scope disclosure.');
check(/updated under the direction of RM McCullough/i.test(read('index.html')), 'Homepage must disclose who directs updates using the approved public author identity.');
for (const name of ['index.html','about.html','contact.html','privacy.html','terms.html','editorial-policy.html','guides.html']) {
  const html = read(name);
  check(/contact@radiantmotivenavigator\.com/.test(html), name + ': must show the lowercase public contact email.');
  check(!/Contact@radiantmotivenavigator\.com|CONTACT@radiantmotivenavigator\.com/.test(html), name + ': contact email must use lowercase c everywhere.');
}

check(contact.includes('mailto:contact@radiantmotivenavigator.com'), 'Contact page must provide the public contact email.');
check(/do not include personal case details/i.test(contact), 'Contact page must warn against sending sensitive case details.');
const stateDirectory = read('medicaid-state-resources.html');
check((stateDirectory.match(/class="state-card"/g) || []).length === 51, 'State directory must render all 50 states plus Washington, D.C. in crawlable HTML.');
check(/href="state-[a-z]{2}"/i.test(stateDirectory), 'State directory must link directly to canonical individual state navigation routes.');
check(/Official state Medicaid agency/i.test(stateDirectory) && /CMS state information/i.test(stateDirectory), 'State directory must link to state agencies and CMS.');
check(!/not 51 completed state policy guides/i.test(stateDirectory), 'State directory must not undermine the individual state navigation guides.');
check(!/fetch\(['"]\.\/state-status\.json/i.test(stateDirectory), 'State directory must not depend on client-side fetching to render its primary content.');
check(/state-search.*addEventListener/i.test(stateDirectory), 'State search should progressively enhance the static directory.');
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
  if (exists(slug + '.html')) check(read(slug + '.html').includes('author-byline') && read(slug + '.html').includes('Ronda Marlene McCullough'), slug + ': article must display the full author byline.');
  check(urls.includes('https://radiantmotivenavigator.com/' + slug), slug + ': article is missing from sitemap.');
  check(read('_redirects').includes('/' + slug + '.html /' + slug + ' 301'), slug + ': canonical route is missing.');
  check(read('guides.html').includes('href="' + slug + '"'), slug + ': article is missing from the learning-center hub.');
  if (exists(slug + '.html')) {
    const article = read(slug + '.html');
    const main = (article.match(/<main[\s\S]*?<\/main>/i) || ['', article])[0];
    const readable = main.replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&amp;|&mdash;|&#\d+;/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const wordCount = readable ? readable.split(' ').length : 0;
    const officialLinks = [...main.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)]
      .map(match => match[1])
      .filter(url => { try { return new URL(url).hostname.endsWith('.gov'); } catch { return false; } });
    check(wordCount >= 600, slug + ': article falls below the 600-word internal editorial depth benchmark (not a Google word-count rule).');
    check(officialLinks.length >= 2, slug + ': article must render at least two clickable official .gov source links.');
    check(!/\[[^\]]+\]\(https?:\/\//.test(main), slug + ': raw Markdown source links remain unrendered in HTML.');
    check(/<title>[^<]+<\/title>/i.test(article), slug + ': missing page title.');
    check(/<h1\b/i.test(main), slug + ': missing article heading.');
    check(/reviewed|updated/i.test(main), slug + ': missing visible review/update date.');
  }
}
check(read('_redirects').split(/\r?\n/).some(line => line.trim() === '/index.html / 301'), 'Homepage index.html must redirect to the canonical root.');
check(/id="medicaid-tools"/i.test(read('index.html')) && /medicaid-notice-action-planner\.html/i.test(read('index.html')), 'Homepage must expose core tools directly.');
check(/medicaid-2027-overview/i.test(read('medicaid-80-hour-tracker.html')), '80-hour planner must link to the eligibility and exclusions guide.');
check((read('index.html').match(/<aside class="sponsor-slot"/g) || []).length === 0, 'Homepage must not display empty sponsored-placement placeholders.');

check(/October 29, 2026/i.test(policyGuide) && /medically frail/i.test(policyGuide), '2027 policy guide must cover the October 2026 medically-frail court ruling.');
check(policyGuide.includes('https://litigationtracker.law.georgetown.edu/wp-content/uploads/2026/10/Commonwealth-of-Massachusetts_2026.10.29_ORDER-ON-MOTION-FOR-SUMMARY-JUDGMENT.pdf'), '2027 policy guide must link to the court decision source.');

const coreGuides = ['medicaid-renewals-guide','medicaid-notices-guide','medicaid-retroactive-coverage-guide'];
for (const slug of coreGuides) {
  check(exists(slug + '.html'), slug + ': core guide page is missing.');
  if (exists(slug + '.html')) {
    const article = read(slug + '.html');
    const main = (article.match(/<main[\s\S]*?<\/main>/i) || ['', article])[0];
    const readable = main.replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&amp;|&mdash;|&#\d+;/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const wordCount = readable ? readable.split(' ').length : 0;
    const officialLinks = [...main.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)]
      .map(match => match[1])
      .filter(url => { try { return new URL(url).hostname.endsWith('.gov'); } catch { return false; } });
    check(wordCount >= 600, slug + ': core guide falls below the 600-word internal editorial benchmark (not a Google word-count rule).');
    check(officialLinks.length >= 2, slug + ': core guide must have at least two clickable official .gov sources.');
    check(/<title>[^<]+<\/title>/i.test(article), slug + ': missing page title.');
    check(/<h1\b/i.test(main), slug + ': missing main heading.');
    check(/reviewed|updated/i.test(main), slug + ': missing visible review/update date.');
  }
}
for (const file of ['medicaid-80-hour-tracker.html','medicaid-renewal-checklist.html','medicaid-notice-deadline-calculator.html','medicaid-hours-converter.html','medicaid-income-converter.html','medicaid-notice-action-planner.html','medicaid-call-prep.html','medicaid-state-resources.html']) {
  const html = read(file);
  check(!/<script[^>]+adsbygoogle\.js/i.test(html), file + ': utility/directory page must not load AdSense ad code.');
  check(!/class=["']ad-panel["']/i.test(html), file + ': empty advertisement placeholder must not remain on a page without ads.');
  const main = (html.match(/<main[\s\S]*?<\/main>/i) || ['', html])[0];
  const readable = main.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&amp;|&mdash;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ').trim();
  check(readable.split(' ').length >= 400, file + ': utility page falls below the 400-word internal content benchmark (not a Google word-count rule).');
  const expectedReviewDate = file === 'medicaid-state-resources.html' ? 'December 30, 2026' : 'December 28, 2026';
  check(main.toLowerCase().includes('content reviewed ' + expectedReviewDate.toLowerCase()), file + ': missing visible content review date.');
}

const helperNavigators = [
  ['housing/index.html','housing/','housing'],
  ['housing/prepare.html','housing/prepare.html','housing'],
  ['snap/index.html','snap/','snap'],
  ['snap/prepare.html','snap/prepare.html','snap'],
  ['veterans/index.html','veterans/','veterans'],
  ['veterans/prepare.html','veterans/prepare.html','veterans'],
  ['housing/section-8-guide.html','housing/section-8-guide.html','housing'],
  ['snap/snap-application-guide.html','snap/snap-application-guide.html','snap'],
  ['veterans/va-decision-review-guide.html','veterans/va-decision-review-guide.html','veterans']
];
for (const [file, route, family] of helperNavigators) {
  check(exists(file), file + ': helper navigator page is missing.');
  if (!exists(file)) continue;
  const html = read(file);
  const main = (html.match(/<main[\s\S]*?<\/main>/i) || ['', html])[0];
  const readable = main.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&amp;|&mdash;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ').trim();
  const wordCount = readable ? readable.split(' ').length : 0;
  const officialLinks = [...main.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)]
    .map(match => match[1])
    .filter(url => /\.gov(?:\/|$)/i.test(url.split('/')[2] || ''));
  check(wordCount >= 600, file + ': helper guide falls below the 600-word internal editorial depth benchmark (not a Google word-count rule).');
  check(officialLinks.length >= 2, file + ': helper guide must contain at least two clickable official .gov links.');
  check(/<title>[^<]+<\/title>/i.test(html), file + ': missing page title.');
  check(/<meta name=["']description["'] content=["'][^"']{70,160}["']/i.test(html), file + ': missing or out-of-range meta description.');
  check(/<h1\b/i.test(main), file + ': missing main heading.');
  check(/By Ronda Marlene McCullough/.test(main), file + ': missing approved full author byline.');
  check(/Source review: December 31, 2026|Source review: January 1, 2027/i.test(main), file + ': missing visible source review date.');
  check(html.includes('https://radiantmotivenavigator.com/' + route), file + ': canonical URL does not match the public route.');
  check(/adsbygoogle\.js\?client=ca-pub-3511813244755014/i.test(html), file + ': missing the standard AdSense publisher loader.');
  check(!/<form\b/i.test(main), file + ': helper checklist must not submit personal data through an HTML form.');
  if (file.endsWith('prepare.html')) check(/type=["']checkbox["']/.test(main), file + ': preparation page must provide a private browser-side checklist.');
}
for (const route of ['housing/','snap/','veterans/']) {
  check(read('index.html').includes('href="' + route + '"'), route + ': homepage must link to the helper navigator.');
  check(read('sitemap.xml').includes('https://radiantmotivenavigator.com/' + route), route + ': landing page must be in the sitemap.');
  check(read('sitemap.xml').includes('https://radiantmotivenavigator.com/' + route + 'prepare.html'), route + ': preparation page must be in the sitemap.');
}
check(/href="housing\/"/.test(read('index.html')) && /href="snap\/"/.test(read('index.html')) && /href="veterans\/"/.test(read('index.html')), 'Homepage must expose all three helper navigators as crawlable links.');

check(read('housing/section-8-guide.html').includes('between 60 and 120 days'), 'Section 8 guide must explain HUD’s PHA-set voucher search period.');
check(read('housing/section-8-guide.html').includes('https://www.hud.gov/contactus/public-housing-contacts'), 'Section 8 guide must use the current HUD PHA directory URL.');
check(read('snap/snap-application-guide.html').includes('within 30 days') && read('snap/snap-application-guide.html').includes('within 7 days'), 'SNAP guide must distinguish regular and expedited federal processing standards.');
check(read('snap/snap-application-guide.html').includes('https://www.ecfr.gov/current/title-7/subtitle-B/chapter-II/subchapter-C/part-273/subpart-A/section-273.2'), 'SNAP guide must link to the current federal processing regulation.');
check(read('veterans/va-decision-review-guide.html').includes('1 year') && read('veterans/va-decision-review-guide.html').includes('60 days'), 'VA review guide must flag ordinary and contested-claim deadline distinctions.');
check(read('veterans/index.html').includes('HUD-VASH') && read('veterans/index.html').includes('SSVF'), 'Veterans Navigator must distinguish veteran rental support pathways from home loans.');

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