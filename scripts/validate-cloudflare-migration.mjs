import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve("public-medicaid");
const required = ["index.html","404.html","state-status.json","sitemap.xml","robots.txt","ads.txt","_redirects","styles.css","components.css","app.js","tool-pages.js","extra-tools.js","privacy.html","terms.html"];
for (const file of required) assert.ok(fs.existsSync(path.join(root,file)), `Missing required public asset: ${file}`);

const stateData = JSON.parse(fs.readFileSync(path.join(root,"state-status.json"),"utf8"));
assert.equal(stateData.states.length,51,"Expected 50 states plus Washington, D.C.");
const codes = new Set(stateData.states.map(s=>s.code));
assert.equal(codes.size,51,"State codes must be unique");
for (const code of ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"]) {
  assert.ok(codes.has(code), `Missing state guide data: ${code}`);
  assert.ok(fs.existsSync(path.join(root,`state-${code.toLowerCase()}.html`)), `Missing state page: ${code}`);
}

const redirects = fs.readFileSync(path.join(root,"_redirects"),"utf8").split(/\r?\n/).filter(x=>x.trim() && !x.trim().startsWith("#"));
for (const line of redirects) {
  const fields=line.trim().split(/\s+/);
  assert.ok(fields.length>=2 && fields.length<=3, `Invalid redirect syntax: ${line}`);
  const status = fields[2]?.replace(/!$/, "");
  assert.ok(!status || ["301","302","303","307","308","200"].includes(status), `Unsupported redirect status: ${line}`);
}
assert.ok(!redirects.some(x=>x.includes("radiantmotivenavigator.com")), "Host redirects belong in Cloudflare zone rules, not _redirects");
assert.ok(!redirects.some(x=>/\s404$/.test(x)), "Cloudflare static asset redirects do not support 404 rewrites");

const sitemap=fs.readFileSync(path.join(root,"sitemap.xml"),"utf8");
assert.ok(sitemap.includes("https://radiantmotivenavigator.com/"),"Sitemap canonical domain missing");
assert.ok((sitemap.match(/<loc>/g)||[]).length>=51,"Sitemap unexpectedly omits many pages");
assert.ok(fs.readFileSync(path.join(root,"ads.txt"),"utf8").includes("pub-3511813244755014"),"AdSense seller record missing");
assert.ok(fs.readFileSync(path.join(root,"robots.txt"),"utf8").includes("/sitemap.xml"),"Robots sitemap reference missing");

for (const file of ["app.js","tool-pages.js","extra-tools.js","glossary.js"]) {
  const full=path.join(root,file);
  if (fs.existsSync(full)) execFileSync(process.execPath,["--check",full],{stdio:"inherit"});
}
const wrangler=fs.readFileSync("wrangler.toml","utf8");
assert.ok(wrangler.includes('pages_build_output_dir = "./public-medicaid"'),"Wrangler Pages output directory must match Cloudflare Pages project");
for (const file of ["functions/.netlify/functions/log-event.js","functions/api/log-event.js"]) {
  const full=path.resolve(file);
  assert.ok(fs.existsSync(full), `Missing Pages Function compatibility route: ${file}`);
  execFileSync(process.execPath,["--check",full],{stdio:"inherit"});
}
const fn=fs.readFileSync("functions/api/log-event.js","utf8");
assert.ok(fn.includes("status: 410"),"Disabled clinic analytics endpoint must remain HTTP 410");
assert.ok(fn.includes("Clinic reporting is not enabled"),"Disabled clinic analytics message must be preserved");

console.log("Cloudflare Pages migration validation passed: 51 state records/pages, required site assets, redirect syntax, sitemap, ads.txt, robots.txt, browser-script syntax, Wrangler output configuration, and both disabled Pages Function routes.");
