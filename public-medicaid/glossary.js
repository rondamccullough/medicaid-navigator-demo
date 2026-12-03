(() => {
  "use strict";
  const TERMS = [
    ["Centers for Medicare & Medicaid Services (CMS)", "CMS is the federal agency within HHS that runs Medicare and works with states to oversee Medicaid and CHIP.", "https://www.cms.gov/about-cms"],
    ["CMS", "The Centers for Medicare & Medicaid Services. CMS is part of HHS. It runs Medicare and works with states to oversee Medicaid and CHIP.", "https://www.cms.gov/about-cms"],
    ["Department of Health and Human Services (HHS)", "HHS is a department of the U.S. federal government. CMS is one of the agencies within HHS.", "https://www.hhs.gov/about/index.html"],
    ["HHS", "The U.S. Department of Health and Human Services. CMS is an agency within HHS.", "https://www.hhs.gov/about/index.html"],
    ["Children’s Health Insurance Program (CHIP)", "CHIP is a health coverage program for children in families whose income is too high for Medicaid but who may not be able to afford private coverage. States run CHIP under federal rules.", "https://www.medicaid.gov/chip"],
    ["Children's Health Insurance Program (CHIP)", "CHIP is a health coverage program for children in families whose income is too high for Medicaid but who may not be able to afford private coverage. States run CHIP under federal rules.", "https://www.medicaid.gov/chip"],
    ["CHIP", "The Children’s Health Insurance Program. It provides health coverage to eligible children through state programs.", "https://www.medicaid.gov/chip"],
    ["Medicaid expansion", "A state option under the Affordable Care Act to cover more low-income adults, generally adults up to 138% of the federal poverty level, under federal rules.", "https://www.medicaid.gov/medicaid/eligibility-policy"],
    ["Adult expansion group", "The Medicaid coverage group created by the Affordable Care Act for many low-income adults ages 19 to 64. The new federal community-engagement rule is focused on defined people in this group and certain similar waiver groups.", "https://www.medicaid.gov/medicaid/eligibility-policy"],
    ["Section 1115 demonstration", "A project approved by the federal government that lets a state test certain changes to its Medicaid program under specific terms. It does not let a state waive the new federal community-engagement law.", "https://www.medicaid.gov/medicaid/section-1115-demonstrations"],
    ["1115 waiver", "A common name for a Section 1115 demonstration. It lets a state test approved changes to Medicaid under federal oversight.", "https://www.medicaid.gov/medicaid/section-1115-demonstrations"],
    ["Minimum essential coverage (MEC)", "A federal term for health coverage that meets a basic standard under federal law. It matters when deciding which waiver coverage groups may be included in the new rule.", "https://www.healthcare.gov/glossary/minimum-essential-coverage/"],
    ["Community engagement requirement", "A federal rule that requires certain adults in certain Medicaid coverage groups to show qualifying work, education, service, or other approved activity, unless an exclusion or exception applies.", "https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement"],
    ["Applicable individual", "A legal term for a person in a Medicaid coverage group covered by the new community-engagement rule. It does not mean every person with Medicaid.", "https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement"],
    ["Qualifying activity", "An activity that federal rules allow a person to count toward the community-engagement requirement. Examples include certain paid work, approved work programs, community service, and education.", "https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement"],
    ["Medically frail", "A federal Medicaid term for a person with certain health conditions or needs that meet the rule’s definition. A diagnosis by itself may not settle whether the definition is met; the state reviews the facts.", "https://www.medicaid.gov/resources-for-states/working-families-tax-cut-legislation/community-engagement"],
    ["Mandatory exception", "A category of person who is treated as meeting the community-engagement rule under federal law. This is different from a person who is excluded from the rule.", "https://www.govinfo.gov/content/pkg/FR-2026-06-03/html/2026-11094.htm"],
    ["Specified excluded individual", "A person who is not treated as an applicable individual for the relevant month under the federal rule. The legal criteria are specific, so check the official rule or ask the state to review your case.", "https://www.govinfo.gov/content/pkg/FR-2026-06-03/html/2026-11094.htm"],
    ["Hardship exception", "A short-term exception a state may offer in certain situations listed in federal rules. It is not automatic in every state or situation.", "https://www.govinfo.gov/content/pkg/FR-2026-06-03/html/2026-11094.htm"],
    ["Federal poverty level (FPL)", "A yearly income measure set by the federal government. Medicaid and other programs use it to help set income limits.", "https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines"],
    ["State Medicaid agency", "The state office that runs Medicaid for people in that state. It handles applications, renewals, notices, and eligibility decisions.", "https://www.medicaid.gov/about-us/where-can-people-get-help-medicaid-chip"],
    ["Managed care", "A way some states organize Medicaid health coverage through health plans that arrange care and pay providers under state contracts.", "https://www.medicaid.gov/medicaid/managed-care"],
    ["Renewal", "A review by the state to check whether a person still meets Medicaid rules. You must answer requests and meet the deadline in your notice.", "https://www.medicaid.gov/renewals"],
    ["Eligibility", "The rules a person must meet to get or keep Medicaid. The state Medicaid agency reviews the information and makes the decision.", "https://www.medicaid.gov/medicaid/eligibility-policy"],
    ["Medicare", "A federal health insurance program mainly for people age 65 or older and some younger people with disabilities or certain conditions. Medicare is different from Medicaid.", "https://www.medicare.gov/what-medicare-covers"]
  ];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const byLength = TERMS.slice().sort((a,b) => b[0].length-a[0].length);
  const pattern = new RegExp("(^|[^\\p{L}\\p{N}])(" + byLength.map(t => esc(t[0])).join("|") + ")(?=$|[^\\p{L}\\p{N}])", "giu");
  function openTerm(term) {
    const [name, explanation, url] = term;
    const panel = document.getElementById("medicaid-glossary-panel");
    panel.querySelector("[data-glossary-title]").textContent = name;
    panel.querySelector("[data-glossary-definition]").textContent = explanation;
    const link = panel.querySelector("[data-glossary-source]");
    link.href = url; link.hidden = !url;
    panel.hidden = false;
    panel.querySelector("[data-glossary-close]").focus();
  }
  function addLinks(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || !node.nodeValue.trim() || p.closest("a,button,input,textarea,select,script,style,code,pre,summary,[data-no-glossary],#medicaid-glossary-panel")) return NodeFilter.FILTER_REJECT;
        pattern.lastIndex = 0;\n        const hasTerm = pattern.test(node.nodeValue);\n        pattern.lastIndex = 0;\n        return hasTerm ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text=node.nodeValue; pattern.lastIndex=0;
      const frag=document.createDocumentFragment(); let last=0, match;
      while((match=pattern.exec(text))) {
        const start=match.index+match[1].length, end=start+match[2].length;
        if(start<last) continue;
        frag.append(document.createTextNode(text.slice(last,start)));
        const found=byLength.find(t=>t[0].toLowerCase()===match[2].toLowerCase());
        if(found) {
          const button=document.createElement("button");
          button.type="button"; button.className="glossary-term"; button.textContent=match[2];
          button.setAttribute("aria-label","Explain "+match[2]);
          button.addEventListener("click",()=>openTerm(found)); frag.append(button);
        } else frag.append(document.createTextNode(match[2]));
        last=end;
      }
      if(last) { frag.append(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag,node); }
    });
  }
  function init() {
    if(document.getElementById("medicaid-glossary-panel")) return;
    const panel=document.createElement("section");
    panel.id="medicaid-glossary-panel"; panel.className="glossary-panel"; panel.hidden=true;
    panel.setAttribute("role","dialog"); panel.setAttribute("aria-modal","false"); panel.setAttribute("aria-labelledby","glossary-title");
    panel.innerHTML='<div class="glossary-panel-head"><span>MEDICAID WORD GUIDE</span><button type="button" data-glossary-close aria-label="Close explanation">×</button></div><h2 id="glossary-title" data-glossary-title></h2><p data-glossary-definition></p><a data-glossary-source target="_blank" rel="noopener noreferrer">Read the official source ↗</a>';
    document.body.append(panel);
    panel.querySelector("[data-glossary-close]").addEventListener("click",()=>{panel.hidden=true;});
    const launcher=document.createElement("button");
    launcher.type="button"; launcher.className="glossary-launcher"; launcher.textContent="What does this mean?";
    launcher.addEventListener("click",()=>{panel.hidden=false;panel.querySelector("[data-glossary-title]").textContent="Medicaid word guide";panel.querySelector("[data-glossary-definition]").textContent="Tap any dotted term on this page to see a plain-language explanation and an official source.";panel.querySelector("[data-glossary-source]").hidden=true;panel.querySelector("[data-glossary-close]").focus();});
    document.body.append(launcher);
    const main = document.querySelector("main") || document.body;\n    addLinks(main);\n    const observer = new MutationObserver((records) => {\n      records.forEach((record) => record.addedNodes.forEach((node) => {\n        if (node.nodeType === Node.ELEMENT_NODE && !node.closest("#medicaid-glossary-panel")) addLinks(node);\n        else if (node.nodeType === Node.TEXT_NODE && node.parentElement && !node.parentElement.closest("#medicaid-glossary-panel")) addLinks(node.parentElement);\n      }));\n    });\n    observer.observe(main, { childList: true, subtree: true });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();