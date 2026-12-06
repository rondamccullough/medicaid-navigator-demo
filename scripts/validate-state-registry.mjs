import fs from "node:fs";

const file = new URL("../data/states/registry.json", import.meta.url);
const registry = JSON.parse(fs.readFileSync(file, "utf8"));
const errors = [];
const states = registry.states || [];
const codes = states.map((s) => s.code);

if (states.length !== 50) errors.push(`Expected 50 states; found ${states.length}`);
if (new Set(codes).size !== 50) errors.push("State codes must be unique");
for (const s of states) {
  for (const key of ["code", "name", "program", "official_agency_url", "official_contact_phone", "build_status", "enrollment_route_status"]) {
    if (!s[key]) errors.push(`${s.code || "UNKNOWN"}: missing ${key}`);
  }
  for (const key of ["official_agency_url"]) {
    try {
      const u = new URL(s[key]);
      if (u.protocol !== "https:") errors.push(`${s.code}: ${key} must use HTTPS`);
    } catch {
      errors.push(`${s.code}: invalid ${key}`);
    }
  }
}
for (const required of ["MD", "SC", "AL"]) {
  if (!codes.includes(required)) errors.push(`Missing required state ${required}`);
}
for (const s of states) {\n  if (s.official_application_or_enrollment_url) {\n    try { if (new URL(s.official_application_or_enrollment_url).protocol !== "https:") errors.push(`${s.code}: enrollment URL must use HTTPS`); }\n    catch { errors.push(`${s.code}: invalid enrollment URL`); }\n  }\n}\nif (errors.length) {
  console.error("STATE REGISTRY CHECK FAILED");
  for (const e of errors) console.error("- " + e);
  process.exit(1);
}
console.log(`STATE REGISTRY CHECK PASSED: ${states.length} unique state records; required reference states present.`);
console.log("Note: this structural check does not verify policy accuracy, external-link availability, workflow behavior, accessibility, or state-demo parity.");
