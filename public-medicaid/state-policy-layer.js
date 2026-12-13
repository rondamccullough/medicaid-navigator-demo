/* Public Medicaid state policy layer. Data is sourced in state-policy-2027.json. */
(() => {
  "use strict";
  const escapeText = (value) => String(value ?? "");
  const link = (href, label) => {
    const a = document.createElement("a");
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = label + " ↗"; return a;
  };
  const row = (label, value) => {
    if (!value) return null;
    const wrapper = document.createElement("div");
    wrapper.className = "state-policy-row";
    const dt = document.createElement("dt"); dt.textContent = label;
    const dd = document.createElement("dd"); dd.textContent = value;
    wrapper.append(dt, dd); return wrapper;
  };
  const render = async () => {
    const match = location.pathname.match(/state-([a-z]{2})(?:\.html)?\/?$/i);
    if (!match) return;
    const code = match[1].toUpperCase();
    const response = await fetch("./state-policy-2027.json", { credentials: "same-origin" });
    if (!response.ok) throw new Error("State policy data could not be loaded");
    const data = await response.json();
    const state = data.states.find(item => item.code === code);
    if (!state) return;
    const main = document.querySelector("main");
    if (!main) return;
    const section = document.createElement("section");
    section.className = "state-policy-layer";
    section.id = "state-community-engagement";
    const heading = document.createElement("h2");
    heading.textContent = "2027 community-engagement rules in " + state.name;
    section.append(heading);
    const intro = document.createElement("p");
    if (state.expansion === "no") {
      intro.textContent = state.name + " does not have a Medicaid expansion adult group. The federal community-engagement condition is therefore not applicable to an expansion adult group in this state. This does not decide eligibility for other Medicaid groups or any separate waiver population. Do not assume every Medicaid member is affected.";
    } else if (state.expansion === "waiver") {
      intro.textContent = state.name + " has a Medicaid coverage pathway identified as a section 1115 waiver population relevant to the federal law. The federal rules may apply to the specific covered population described by CMS and the state; the state agency's current instructions control.";
    } else {
      intro.textContent = state.name + " has an expansion adult coverage group. The federal community-engagement condition is scheduled to begin no later than January 1, 2027, unless an authorized earlier state start applies. It affects only certain nonpregnant adults ages 19–64 who are not entitled to or enrolled in Medicare, and it has exclusions and exceptions.";
    }
    section.append(intro);
    const program = document.createElement("p");
    program.textContent = "State program: " + state.program;
    section.append(program);
    const list = document.createElement("dl");
    list.className = "state-policy-facts";
    const values = [
      ["State implementation timing", state.start],
      ["Application lookback", state.application_lookback],
      ["Renewal lookback", state.renewal_lookback],
      ["Self-attestation", state.self_attestation],
      ["Optional hardship exceptions", state.hardship_exemptions],
      ["More frequent compliance checks", state.quarterly_checks],
      ["First-year renewal approach", state.year_one_renewal]
    ];
    for (const [label, value] of values) {
      const item = row(label, value);
      if (item) list.append(item);
    }
    if (list.children.length) section.append(list);
    if (state.note) {
      const note = document.createElement("p");
      note.className = "state-policy-note";
      note.textContent = state.note;
      section.append(note);
    }
    const rule = document.createElement("p");
    rule.textContent = "The federal standard generally requires 80 hours per month of qualifying work, community service, or a qualifying work program; at least half-time education; a combination of qualifying activities; or qualifying earnings. Federal exclusions and exceptions apply. A state may have additional procedures. A notice from the Medicaid agency and current CMS rules control your case.";
    section.append(rule);
    const sources = document.createElement("p");
    sources.className = "state-policy-sources";
    sources.append(document.createTextNode("State policy source: "));
    if (state.state_source) sources.append(link(state.state_source, state.name + " official Medicaid information"));
    sources.append(document.createTextNode(" · Federal source: "));
    sources.append(link(data.federal_baseline.cms_source, "CMS community-engagement guidance"));
    section.append(sources);
    const caveat = document.createElement("p");
    caveat.className = "state-policy-caveat";
    caveat.textContent = "Research note: State-specific details are a dated public-source snapshot, not a legal determination. A value shown as not published means the public comparison source did not report a final value; it is not a zero, waiver, or exemption. Confirm current details with the state agency before acting.";
    section.append(caveat);
    const anchor = main.querySelector("h2");
    if (anchor && anchor.nextSibling) main.insertBefore(section, anchor.nextSibling);
    else main.append(section);
  };
  render().catch(error => {
    const main = document.querySelector("main");
    if (main) {
      const note = document.createElement("p");
      note.className = "state-policy-caveat";
      note.textContent = "The state-specific 2027 policy panel could not load. Use the official state and CMS links on this page.";
      main.append(note);
    }
  });
})();