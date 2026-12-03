const $ = (id) => document.getElementById(id);
let stateData = null;
let programData = null;

function makeElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}
function addLink(parent, href, label) {
  if (!href) return;
  const link = makeElement("a", "resource-link", label);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  parent.appendChild(link);
}
function getStatePageUrl(state) {
  return state.cms_state_page_url || ("https://www.medicaid.gov/renew-info/" + state.code.toLowerCase());
}
function renderPrograms() {
  const container = $("program-cards");
  if (!container || !programData) return;
  container.replaceChildren();
  programData.programs.forEach((program) => {
    const card = makeElement("article", "program-card " + (program.status === "active" ? "program-active" : "program-preview"));
    const top = makeElement("div", "program-card-top");
    top.appendChild(makeElement("span", "program-status " + program.status, program.statusLabel));
    top.appendChild(makeElement("span", "program-icon", program.icon));
    card.appendChild(top);
    card.appendChild(makeElement("h3", "", program.name));
    card.appendChild(makeElement("p", "", program.description));
    const links = makeElement("div", "program-links");
    addLink(links, program.primaryUrl, program.primaryLabel || "Open official Medicaid resources ↗");
    if (program.secondaryUrl) addLink(links, program.secondaryUrl, program.secondaryLabel || "More official information ↗");
    card.appendChild(links);
    container.appendChild(card);
  });
}
function addList(parent, title, items) {
  parent.appendChild(makeElement("h3", "", title));
  const list = document.createElement("ul");
  items.forEach(item => list.appendChild(makeElement("li", "", item)));
  parent.appendChild(list);
}
function renderState(state) {
  const result = $("state-result");
  result.replaceChildren();
  const card = makeElement("article", "state-demo-card");
  card.appendChild(makeElement("p", "eyebrow", "STATE MEDICAID GUIDE"));
  card.appendChild(makeElement("h2", "", state.name + " Medicaid"));
  card.appendChild(makeElement("p", "state-summary", state.summary || "Use the official state and CMS links below to confirm current Medicaid information."));
  if (state.status === "not_applicable") {
    card.appendChild(makeElement("div", "state-guidance-highlight", "CMS’s current state page says the new community-engagement requirement does not apply to this state. This statement is limited to the coverage described by CMS. Keep following all other Medicaid rules and notices."));
    addList(card, "What to do now", [
      "Keep your contact information current with your state Medicaid agency.",
      "Read and respond to every renewal or other notice by its deadline.",
      "Use the official state links below if your coverage or household information changes.",
      "Check this page and the official sources again before relying on a future rule update."
    ]);
  } else if (state.status === "announced" || state.status === "intent") {
    card.appendChild(makeElement("div", "state-guidance-highlight", "Your state has made a public statement about a temporary federal option. That announcement is not the same as a final coverage decision for you. Check the official state and CMS pages for the current terms."));
    addList(card, "What to do now", [
      "Do not assume that every person with Medicaid is affected by the 2027 community-engagement rules.",
      "Find the name of your Medicaid coverage group on your card, account, or notice.",
      "Ask your state whether that coverage group is included and what proof or steps are required.",
      "Keep your address current and follow every renewal and notice deadline."
    ]);
  } else if (state.status === "declined") {
    card.appendChild(makeElement("div", "state-guidance-highlight", "The state has said it will not use the optional temporary federal period. That does not mean the new federal requirement applies to every Medicaid member. Your coverage group and any exclusions or exceptions matter."));
    addList(card, "What to do now", [
      "Ask the state whether your Medicaid coverage group is subject to the new requirement.",
      "Ask what activities, documents, and reporting dates apply if the rule covers you.",
      "Ask the agency to review any exclusion or exception that may fit your situation.",
      "Continue to follow all regular renewal and notice deadlines."
    ]);
  } else {
    card.appendChild(makeElement("div", "state-guidance-highlight", "This independent guide does not have a verified state-specific implementation decision to report. That is not a statement that the state has declined or that the rule applies to you."));
    addList(card, "What to do now", [
      "Use the official CMS state page and state Medicaid agency links below for current instructions.",
      "Ask whether your Medicaid coverage group is included in the 2027 community-engagement requirement.",
      "If it applies, ask which activities count, what proof is accepted, and when information must be submitted.",
      "Keep your contact information current and follow all renewal and notice deadlines."
    ]);
  }
  const links = makeElement("div", "state-official-links");
  links.appendChild(makeElement("h3", "", "Official information for " + state.name));
  addLink(links, getStatePageUrl(state), "CMS " + state.name + " Medicaid page ↗");
  addLink(links, state.agency_url || "https://www.medicaid.gov/about-us/where-can-people-get-help-medicaid-chip", "Find " + state.name + " Medicaid agency ↗");
  addLink(links, stateData.federal_source, "Federal CMS guidance ↗");
  if (state.source_url) addLink(links, state.source_url, "Read the state’s public announcement ↗");
  card.appendChild(links);
  card.appendChild(makeElement("p", "micro", "State information last reviewed " + (state.reviewed_on || stateData.last_reviewed) + ". Check the official sources for later changes."));
  card.appendChild(makeElement("p", "plan-disclaimer", "This is general information, not an eligibility decision or legal advice. Your official notice and state Medicaid agency control your case."));
  const print = makeElement("button", "button secondary", "Print this state guide");
  print.type = "button";
  print.addEventListener("click", () => window.print());
  card.appendChild(print);
  result.appendChild(card);
  $("plan-result").hidden = true;
  const url = new URL(window.location.href);
  url.searchParams.set("state", state.code);
  window.history.replaceState({}, "", url);
}
function init() {
  Promise.all([
    fetch("./state-status.json", { cache: "no-store" }).then(r => { if (!r.ok) throw new Error("State data unavailable"); return r.json(); }),
    fetch("./programs.json", { cache: "no-store" }).then(r => { if (!r.ok) throw new Error("Program data unavailable"); return r.json(); })
  ]).then(([states, programs]) => {
    stateData = states;
    programData = programs;
    const select = $("state-select");
    stateData.states.slice().sort((a,b) => a.name.localeCompare(b.name)).forEach(state => {
      const option = makeElement("option", "", state.name);
      option.value = state.code;
      select.appendChild(option);
    });
    renderPrograms();
    select.addEventListener("change", () => {
      const state = stateData.states.find(item => item.code === select.value);
      if (state) renderState(state);
      else $("state-result").innerHTML = '<div class="empty-state"><h3>Select your state above</h3><p>Your state’s Medicaid information and official links will appear here.</p></div>';
    });
    $("build-plan").addEventListener("click", () => {
      const state = stateData.states.find(item => item.code === select.value);
      if (!state) {
        $("plan-result").hidden = false;
        $("plan-result").textContent = "Please choose your state to see its Medicaid information.";
        select.focus();
        return;
      }
      renderState(state);
      $("medicaid-tools").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const initialCode = new URLSearchParams(window.location.search).get("state");
    if (initialCode) {
      select.value = initialCode.toUpperCase();
      const initial = stateData.states.find(item => item.code === select.value);
      if (initial) renderState(initial);
    }
  }).catch(() => {
    $("program-cards").replaceChildren(makeElement("p", "validation-message", "Medicaid information could not be loaded. Please refresh or use the official Medicaid agency directory."));
    $("state-result").replaceChildren(makeElement("p", "validation-message", "State information could not be loaded. Please refresh or use the official CMS state pages."));
  });
}
document.addEventListener("DOMContentLoaded", init);
