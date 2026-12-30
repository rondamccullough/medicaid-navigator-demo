import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('public-medicaid');
const errors = [];
const htmlFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) htmlFiles.push(full);
  }
}
const fail = (message) => errors.push(message);
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

walk(root);
if (htmlFiles.length !== 84) {
  console.warn('HTML file count differs from the December 28 baseline of 84; reviewing every discovered file. Found: ' + htmlFiles.length);
}
let indexable = 0;
let adPages = 0;
let pagesWithoutAds = 0;

for (const file of htmlFiles) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const head = (html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i) || [''])[0];
  const title = (head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [,''])[1].trim();
  const metaTags = [...head.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0]);
  const description = metaTags.find(tag => /name=["']description["']/i.test(tag));
  const robotsTag = metaTags.find(tag => /name=["']robots["']/i.test(tag));
  const noindex = /content=["'][^"']*noindex/i.test(robotsTag || '');
  const canonicalTag = [...head.matchAll(/<link\b[^>]*>/gi)].map(m => m[0])
    .find(tag => /rel=["']canonical["']/i.test(tag));
  const canonical = (canonicalTag?.match(/href=["']([^"']+)["']/i) || [,''])[1];

  if (!title) fail(relative + ': missing document title');
  if (!noindex) {
    indexable++;
    if (title.length > 60) fail(relative + ': title exceeds 60 characters (' + title.length + ')');
    if (!description || !/content=["'][^"']+/.test(description)) fail(relative + ': indexable page missing meta description');
    else {
      const descriptionText = (description.match(/content=["']([^"']*)["']/i) || [,''])[1];
      if (descriptionText.length > 155) fail(relative + ': meta description exceeds 155 characters (' + descriptionText.length + ')');
    }
    if (!canonical) fail(relative + ': indexable page missing canonical URL');
    else {
      try {
        const url = new URL(canonical);
        if (url.origin !== 'https://radiantmotivenavigator.com') fail(relative + ': canonical host is ' + url.origin);
        const expectedPath = relative === 'index.html' ? '/' : relative.endsWith('/index.html') ? '/' + relative.slice(0, -'/index.html'.length) + '/' : '/' + (relative.endsWith('.html') ? relative.slice(0, -5) : relative);
        if (url.pathname !== expectedPath) fail(relative + ': canonical path ' + url.pathname + ' does not match published clean route ' + expectedPath);
      } catch {
        fail(relative + ': invalid canonical URL ' + canonical);
      }
    }
  }

  const adScripts = [...html.matchAll(/<script\b[^>]*src=["']([^"']*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"']*)["'][^>]*>/gi)];
  if (adScripts.length) {
    adPages++;
    if (adScripts.length !== 1) fail(relative + ': expected exactly one AdSense loader, found ' + adScripts.length);
    if (!adScripts.every(m => head.includes(m[0]))) fail(relative + ': AdSense loader must be inside <head>');
    if (!adScripts.every(m => m[1].includes('client=ca-pub-3511813244755014'))) fail(relative + ': AdSense publisher ID does not match the configured publisher');
    if (/<ins\b[^>]*class=["'][^"']*adsbygoogle/i.test(html) || /adsbygoogle\.push\s*\(/i.test(html)) {
      fail(relative + ': unexpected manual ad-unit markup or push call; this release uses the loader-only Auto Ads approach');
    }
  } else {
    pagesWithoutAds++;
  }
}

if (read('ads.txt').trim() !== 'google.com, pub-3511813244755014, DIRECT, f08c47fec0942fa0') {
  fail('ads.txt seller record does not match the configured publisher ID.');
}
const robots = read('robots.txt');
if (!/User-agent:\s*Mediapartners-Google[\s\S]*?Allow:\s*\//i.test(robots)) fail('robots.txt does not explicitly allow Mediapartners-Google.');
if (!/User-agent:\s*Google-Display-Ads-Bot[\s\S]*?Allow:\s*\//i.test(robots)) fail('robots.txt does not explicitly allow Google-Display-Ads-Bot.');
if (!/Sitemap:\s*https:\/\/radiantmotivenavigator\.com\/sitemap\.xml/i.test(robots)) fail('robots.txt does not identify the canonical sitemap.');

const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(m => m[1]);
if (!urls.length) fail('sitemap.xml contains no URLs.');
if (new Set(urls).size !== urls.length) fail('sitemap.xml contains duplicate URLs.');
for (const raw of urls) {
  try {
    const url = new URL(raw);
    if (url.origin !== 'https://radiantmotivenavigator.com') fail('Sitemap contains non-canonical host: ' + raw);
  } catch {
    fail('Sitemap contains invalid URL: ' + raw);
  }
}
if (urls.some(url => /404|investor-overview/i.test(url))) fail('Sitemap includes an error or noindex investor page.');

const stateGuideFiles = htmlFiles.filter(file => { const name = path.basename(file); return name.startsWith('state-') && name.length === 13 && name.endsWith('.html'); });
if (stateGuideFiles.length !== 51) fail('Expected 51 state guide HTML files (50 states plus DC); found ' + stateGuideFiles.length);
console.log('AdSense/SEO source audit: ' + htmlFiles.length + ' HTML files checked; ' + stateGuideFiles.length + ' state guides; ' + indexable + ' indexable; ' + adPages + ' pages with one AdSense loader; ' + pagesWithoutAds + ' without ad code; ' + urls.length + ' sitemap URLs.');
if (errors.length) {
  console.error('AdSense source audit failed:');
  for (const error of errors) console.error('- ' + error);
  process.exit(1);
}
console.log('AdSense source audit passed. This is a source-level check, not a live crawler or Google approval test.');
