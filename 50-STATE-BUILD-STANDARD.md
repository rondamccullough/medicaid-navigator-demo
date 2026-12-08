# 50-State Medicaid Navigator Build Standard

## Non-negotiable parity requirement

Every state module must use the same visual design, interaction pattern, navigation depth, accessibility behavior, and quality standard as the existing Maryland and South Carolina demos. A directory of links or a static state information page is not a completed state module.

## Lean interface copy

Remove these redundant introductory lines wherever they appear in state demo interfaces:
- "Choose an option to see a focused set of next steps."
- "Choose the situation that best matches the question."
- "Plain-language information for common Medicaid situations, with links to official government resources."

Keep the section heading:
- "Which situation best describes your question?"

Keep the section heading:
- "Understand the process before you take the next step."

Do not add explanatory filler beneath those headings. Keep the guided pathway concise and action-oriented.

## Required state module content

Each of the 50 state modules must include:

1. State-specific Medicaid guidance: eligibility pathways, application and renewal processes, and relevant current program rules.
2. Guided navigation workflows: branching questions and actionable next steps using the Understand, Prepare, Connect, Complete pattern.
3. Verified state agency connections: official portals, agencies, contact information, and relevant resources.
4. Population-specific pathways where applicable: adults, families, children, seniors, people with disabilities, and other state-relevant groups.
5. State-specific rules and source register with official URLs, date checked, and clear notes where policy is pending or uncertain.
6. Privacy-minimizing interaction: no requests for names, Medicaid IDs, diagnoses, documents, or other unnecessary personal information.

## Reusable architecture

Use one shared state-demo shell and one consistent rules/workflow schema. State-specific content belongs in configuration/data modules, not duplicated UI code. Each state's module must define its own:
- welcome screen and intent choices;
- branching questions and deterministic next-node routes;
- result/checklist content and official action links;
- policy notices and caveats;
- source register and review date;
- translations are optional future enhancements; English is the required baseline for all state modules.

The shared shell must preserve the Maryland/South Carolina visual language: navy/teal/gold palette, branded header, compact language controls where supported, focused card layout, clear back navigation, result/checklist panel, contextual help, privacy notice, and mobile-responsive behavior.

## Completion and test gate

A state is not complete until:
- every visible choice routes to an existing node or result;
- every result has actionable steps and relevant official links;
- all external links are checked against official state/federal sources;
- no placeholder, copied generic policy, or unverified eligibility claim remains;
- keyboard navigation, mobile layout, back navigation, and English content and browser-translation-compatible semantic HTML work; additional translated language controls are optional and are not a release blocker;
- the module passes automated schema/link checks and a manual end-to-end walkthrough;
- its source register records the official references and review date.

Maryland and South Carolina are the design and workflow references. Preserve them; do not downgrade or replace their existing content. Alabama must be brought to the same standard before it is marked complete.

## Status discipline

Track every state as Not started, Researching, Building, Testing, or Verified. Never label a state or the 50-state site complete based only on a page existing.


## Language rollout decision (December 8, 2026)
- English is the required and complete baseline language for all 50 state modules.
- Spanish and other translations are deferred until after the English state modules are complete and verified.
- Browser translation may be used by visitors where their browser supports it. Build with semantic HTML, selectable text, meaningful headings, labels, and accessible controls; do not promise that browser translation is available or accurate on every device.
- A module must not be held from completion solely because a complete Spanish translation is not yet available.
