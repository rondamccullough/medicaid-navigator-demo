import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve('public-medicaid');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'state-status.json'), 'utf8'));
const states = registry.states || [];
const errors = [];
const warnings = [];
const rows = [];

if (states.length !== 51) errors.push(`Expected 51 locations; found ${states.length}`);
if (new Set(states.map(s => s.code)).size !== states.length) errors.push('Duplicate state codes detected.');

for (const state of states) {
  const file = `state-${String(state.code).toLowerCase()}.html`;
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`${state.code}: missing ${file}`);
    rows.push({code:state.code,name:state.name,file,exists:false});
    continue;
  }
  const html = fs.readFileSync(fullPath, 'utf8');
  const main = (html.match(/<main[\\s\\S]*?<\\/main>/i) || html.match(/<body[\\s\\S]*?<\\/body>/i) || ['',html])[0];
  const text = main.replace(/<script[\\s\\S]*?<\\/script>/gi,' ')
    .replace(/<style[\\s\\S]*?<\\/style>/gi,' ')
    .replace(/<[^>]+>/g,' ').replace(/&nbsp;|&amp;|&mdash;|&#\\d+;/g,' ')
    .replace(/\\s+/g,' ').trim();
  const words = text ? text.split(' ').length : 0;
  const title = (html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i)||[])[1] || '';
  const h1 = (main.match(/<h1[^>]*>([\\s\\S]*?)<\\/h1>/i)||[])[1] || '';
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)||[])[1] || '';
  const links = [...main.matchAll(/href=["'](https?:\\/\\/[^"'#]+)/gi)].map(m=>m[1]);
  const agencyHost = new URL(state.agency_url).hostname.replace(/^www\\./,'');
  const hasAgency = links.some(u => { try { const h=new URL(u).hostname.replace(/^www\\./,''); return h===agencyHost || h.endsWith('.'+agencyHost); } catch { return false; } });
  const hasCms = links.some(u => { try { return new URL(u).hostname.endsWith('medicaid.gov'); } catch { return false; } });
  if (!title.trim()) errors.push(`${state.code}: missing title`);
  if (!h1.trim()) errors.push(`${state.code}: missing H1`);
  if (!main.includes(state.name) && !title.includes(state.name)) warnings.push(`${state.code}: state name not obvious in main content/title`);
  if (!canonical) warnings.push(`${state.code}: missing canonical URL`);
  if (!/renew/i.test(main)) warnings.push(`${state.code}: no renewal guidance detected`);
  if (!/appeal|fair hearing/i.test(main)) warnings.push(`${state.code}: no appeal/fair-hearing guidance detected`);
  if (!hasAgency) warnings.push(`${state.code}: agency URL from registry not detected among main-content links; inspect manually`);
  if (!hasCms) warnings.push(`${state.code}: no CMS link detected among main-content links`);
  if (words < 500) warnings.push(`${state.code}: short main-content page (${words} words); assess whether state-specific help is sufficient`);
  rows.push({code:state.code,name:state.name,file,exists:true,words,title,h1:h1.replace(/<[^>]+>/g,' ').trim(),canonical,externalLinks:new Set(links).size,hasAgency,hasCms});
}

const report = {
  generated_at: new Date().toISOString(),
  total_locations: states.length,
  pages_found: rows.filter(r=>r.exists).length,
  word_count_range: rows.filter(r=>r.exists).length ? [Math.min(...rows.filter(r=>r.exists).map(r=>r.words)),Math.max(...rows.filter(r=>r.exists).map(r=>r.words))] : null,
  errors,warnings,states:rows
};
console.log(JSON.stringify(report,null,2));
if (errors.length) process.exit(1);
