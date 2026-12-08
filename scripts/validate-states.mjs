#!/usr/bin/env node
/**
 * Radiant Motive Navigator — 50-state release gate.
 * Run from repository root: node scripts/validate-states.mjs
 *
 * This checks structural completeness only. It does NOT certify policy accuracy,
 * source freshness, translation quality, or real-world usability.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const registryPath = path.join(root, "data/states/registry.json");
const errors = [];
const warnings = [];
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

if (!fs.existsSync(registryPath)) {
  console.error("FAIL: data/states/registry.json is missing.");
  process.exit(1);
}
const registry = readJson(registryPath);
const states = registry.states || [];
const expected = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY"
]);
const codes = states.map(s => s.code);
if (states.length !== 50) errors.push(`Registry has ${states.length} entries; expected 50.`);
for (const code of expected) if (!codes.includes(code)) errors.push(`Missing state ${code}.`);
for (const code of codes) if (!expected.has(code)) errors.push(`Unexpected jurisdiction ${code}.`);
if (new Set(codes).size !== codes.length) errors.push("Duplicate state codes found.");

for (const state of states) {
  const code = String(state.code || "").toLowerCase();
  const rulesPath = path.join(root, "data", code, "rules.json");
  const sourcePath = path.join(root, "data", code, "SOURCES.md");
  const pagePath = path.join(root, code, "index.html");
  if (!fs.existsSync(rulesPath)) {
    warnings.push(`${state.code}: missing data/${code}/rules.json`);
    continue;
  }
  let rules;
  try { rules = readJson(rulesPath); }
  catch (e) { errors.push(`${state.code}: invalid rules JSON (${e.message})`); continue; }
  if (rules.state !== state.code) errors.push(`${state.code}: rules state code does not match registry.`);
  if (!rules.nodes || !Object.keys(rules.nodes).length) errors.push(`${state.code}: no workflow nodes.`);
  if (!rules.results || !Object.keys(rules.results).length) errors.push(`${state.code}: no workflow results.`);
  const nodeIds = new Set(Object.keys(rules.nodes || {}));
  const resultIds = new Set(Object.keys(rules.results || {}));
  for (const [nodeId, node] of Object.entries(rules.nodes || {})) {
    if (!Array.isArray(node.options) || node.options.length === 0) {
      errors.push(`${state.code}/${nodeId}: no options.`);
      continue;
    }
    for (const option of node.options) {
      if (!option.next || (!nodeIds.has(option.next) && !resultIds.has(option.next))) {
        errors.push(`${state.code}/${nodeId}: broken route to ${option.next || "(empty)"}.`);
      }
    }
  }
  if (!fs.existsSync(sourcePath)) warnings.push(`${state.code}: missing official source register.`);
  if (!fs.existsSync(pagePath)) warnings.push(`${state.code}: missing public route page / ${code}/index.html`);
  if (state.build_status === "verified") {
    if (!state.workflow_verified || !state.policy_reviewed || !state.links_verified || !state.last_reviewed) {
      errors.push(`${state.code}: marked verified without all verification flags and review date.`);
    }
  }
  if (state.official_application_or_enrollment_url === null) {
    warnings.push(`${state.code}: official application/enrollment URL not verified.`);
  }
}

console.log(`Registry states: ${states.length}/50`);
console.log(`Structural errors: ${errors.length}`);
console.log(`Outstanding warnings: ${warnings.length}`);
for (const e of errors) console.error("ERROR:", e);
for (const w of warnings) console.warn("WARN:", w);
if (errors.length) process.exit(1);
console.log("Structural checks passed. Policy, links, translations, and user testing still require separate evidence.");
