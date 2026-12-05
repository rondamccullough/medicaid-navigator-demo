const $=id=>document.getElementById(id);
let states=[],historyStack=[],federalSource="https://www.medicaid.gov/",federalSummary="";
const topics=[
 ["I have recent medical bills or need help understanding Medicaid coverage.","bills"],
 ["I have questions about my Medicare + Medicaid coverage, D-SNP plan, or waiver.","dual"],
 ["I am a clinic staff member or Community Health Worker (CHW)","clinic"],
 ["I need help with SNAP, housing, or Veterans benefits","benefits"],
 ["I heard about an 80-hour Medicaid requirement","rule"]
];
const topicCopy={
 renewal:{badge:"Medicaid renewal",title:"Get ready for your Medicaid renewal",subtitle:"Your state Medicaid agency controls your renewal process and deadline.",explain:"Keep your mailing address, phone number, and email current with the state. Open every letter. Complete the renewal by the date shown on your official notice. If you need help, contact your state Medicaid agency or a qualified local assister.",steps:["Check your mail and any online account for a renewal notice.","Confirm that your contact information is current with the state.","Follow the instructions and deadline on the official notice.","Keep a copy or confirmation of anything you submit."]},
 notice:{badge:"Medicaid notice",title:"Understand a letter or notice",subtitle:"The notice itself is the most reliable source for your personal deadline and instructions.",explain:"Look for the reason for the notice, what action is requested, the due date, and the contact details. If anything is unclear, contact the agency using the phone number or website printed on the notice.",steps:["Read the full notice, including the back and any enclosed pages.","Highlight the action requested and the due date.","Use the state agency contact link below if you need clarification.","Do not ignore a deadline while waiting for general information."]},
 changes:{badge:"Eligibility and coverage",title:"Understand Medicaid eligibility and coverage changes",subtitle:"Eligibility rules and coverage details vary by state and by Medicaid category.",explain:"A general guide cannot determine whether you qualify or whether a particular rule applies to your case. Check the official state Medicaid information and ask the agency how the rules apply to your coverage category.",steps:["Review the official state Medicaid information below.","Check any notice sent directly to you.","Ask the state agency which eligibility category and rules apply to you.","Keep records of agency instructions and submission confirmations."]},
 appeal:{badge:"Denied or ended coverage",title:"If your Medicaid was denied or ended",subtitle:"Your notice explains your appeal rights and the deadline that applies to your case.",explain:"Appeal deadlines vary. Do not rely on this general guide to calculate a deadline. Read the appeal instructions on your notice and contact your state agency or a qualified local assister promptly.",steps:["Find the decision notice and read the appeal instructions.","Note the deadline exactly as written on the notice.","Contact the state agency promptly if you need help understanding the process.","Keep copies of your request and any confirmation."]},
 contact:{badge:"Official state resources",title:"Contact your state Medicaid agency",subtitle:"Use official state and federal resources for current program instructions.",explain:"Your state Medicaid agency is the authoritative source for applications, renewals, eligibility decisions, coverage questions, and case-specific deadlines.",steps:["Open the official state Medicaid information page.","Use the state agency directory if you need a phone number or local office.","For a case-specific question, contact the agency directly."]},
 rule:{badge:"2027 rule",title:"The 2027 Medicaid 80-hour rule",subtitle:"Starting January 1, 2027, some adults may need to complete 80 hours of approved activities each month.",explain:"This rule does not apply to everyone. Your age, Medicaid coverage, and state rules matter. Ask your state Medicaid office if it applies to you.",steps:["Ask your state if your Medicaid coverage is covered by this rule.","If it applies, ask what activities count and what proof to keep.","Ask if you may qualify for an exception.","Keep reading your Medicaid letters and meet all deadlines."]},
 bills:{badge:"Medical bills",title:"Help with a medical bill",subtitle:"Your state and health plan decide what Medicaid pays.",explain:"Use these steps to find the right person to ask. ",steps:["Check if you had Medicaid on the date of care.","Call the billing office and ask if it billed your Medicaid plan.","Ask your health plan or state Medicaid office what to do next."]},
 dual:{badge:"Medicare + Medicaid",title:"Help with Medicare and Medicaid",subtitle:"Medicare and Medicaid may pay for different services.",explain:"Your plan and state Medicaid office can explain your coverage. ",steps:["Check the name of your Medicare plan.","Ask what Medicare pays and what Medicaid pays.","If you need home care, ask your state about waiver services.","Call the number on your plan card if you have plan questions."]},
 clinic:{badge:"Clinic and CHW help",title:"A simple guide for clinic staff and CHWs",subtitle:"Use this guide to help someone find the right place for benefits support.",explain:"",steps:["Ask what kind of help is needed: coverage, a letter, food, housing, or another benefit.","Choose the state where the person gets care or benefits.","Use the official agency or plan links below.","Keep any patient notes in your clinic's approved system."]},
 benefits:{badge:"Food, housing and Veterans help",title:"Find help with other benefits",subtitle:"Food, housing, and Veterans benefits have different rules.",explain:"Use the official agency links below to learn more or apply. This guide does not decide if you qualify.",steps:["For food help, contact your state SNAP office.","For housing help, contact your local housing office.","For Veterans help, visit VA.gov or contact an accredited Veterans group.","Follow the instructions from the agency."]},
};
function addLink(parent,url,label){if(!url)return;const a=document.createElement("a");a.className="resource-link";a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label+" ↗";parent.append(a)}
function setScreen({badge,title,subtitle,explain,items=[],select=false}){
 $("back").classList.toggle("hidden",historyStack.length===0);
 $("badge").textContent=badge;$("title").textContent=title;$("subtitle").textContent=subtitle;$("explain").textContent=explain;
 $("choices").replaceChildren();$("choices").hidden=false;$("explain").hidden=false;$("result").classList.add("hidden");$("result").hidden=false;
 if(select){const s=document.createElement("select");s.id="state-choice";s.className="state-select";s.setAttribute("aria-label","Choose your state");const first=new Option("Select your state","");s.add(first);states.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(st=>s.add(new Option(st.name,st.code)));$("choices").append(s);const b=document.createElement("button");b.className="primary";b.textContent="Continue";b.addEventListener("click",()=>{const st=states.find(x=>x.code===s.value);if(!st){s.focus();return}selectedState=st;const u=new URL(location.href);u.searchParams.set("state",st.code);if(pendingTopic)u.searchParams.set("topic",pendingTopic);history.replaceState({}, "",u);if(pendingTopic){const next=pendingTopic;pendingTopic=null;showTopic(next)}else{showTopics()}});$("choices").append(b);return}
 items.forEach(([label,action])=>{const b=document.createElement("button");b.className="choice";b.type="button";b.textContent=label;b.addEventListener("click",action);$("choices").append(b)});
}
let currentScreen="state",selectedState=null,pendingTopic=null;
function showState(push=false,topic=null){pendingTopic=topic&&topicCopy[topic]?topic:null;currentScreen="state";const isRule=pendingTopic==="rule";setScreen({badge:isRule?"2027 community-engagement requirement":"Start with your state",title:isRule?"First, choose your state for the 2027 rule guide":"Choose your state",subtitle:isRule?"Starting January 1, 2027, some adults with Medicaid may need to complete 80 hours of approved activities each month.":"Choose the state where you live.",explain:isRule?"Not everyone is affected. Your state and type of Medicaid coverage matter. Choose your state to see what to ask and where to get help.":"We will show information and official links for your state. ",select:true},push)}

const scenarioPaths={
 clinic:[
  ["Uninsured or recent hospital / ER bill",["Confirm whether the person had Medicaid on the date of service.","Ask the hospital or billing office whether a Medicaid application or presumptive-eligibility process is available.","If an application is needed, use the official state application route below.","Give the person a written list of the documents the agency—not this website—requests."]],
  ["Medicaid renewal or verification notice",["Ask whether the person has received an official renewal or verification notice.","Help them identify the action requested and the deadline printed on the notice.","Direct them to the state portal or agency contact listed below; do not submit credentials or documents through this guide.","Encourage the person to keep copies and confirmation of anything submitted."]],
  ["Coverage denied, ended, or interrupted",["Ask the person to locate the official decision notice.","Identify the appeal or review instructions and deadline exactly as printed.","Connect the person with the state agency or a qualified assister promptly.","Do not calculate a deadline or promise reinstatement; the agency decides the case."]],
  ["Medicare + Medicaid, D-SNP, or long-term services",["Confirm whether the question concerns Medicare, Medicaid, a D-SNP, or long-term services and supports.","Use the plan card and official agency contacts to identify the responsible organization.","Ask both plans how benefits, provider networks, authorizations, and services coordinate.","For independent Medicare counseling, use the official SHIP directory."]],
  ["Food, housing, or Veterans benefits referral",["Identify whether the referral is for SNAP, housing assistance, or Veterans benefits.","Use the official federal or state directory links below to locate the responsible agency.","Explain that each program has its own application and eligibility process.",""]],
  ["2027 community-engagement rule question",["Confirm the person's Medicaid coverage group with the state agency; the federal rule does not apply to everyone.","Ask whether the state has issued current implementation instructions or an approved transition period.","If the rule applies, ask which activities count, how to report them, and what exceptions may apply.","Continue following all existing renewal and reporting notices."]]
 ],
 bills:[
  ["I may not have had active coverage when I received care",["Check the date of service and the month coverage may have started.","Ask the state agency whether retroactive coverage is available for the person's eligibility category and application date.","Ask the provider billing office to pause or review billing while coverage is checked, if possible.","Do not assume a bill qualifies for payment; the state and plan make that determination."]],
  ["I had Medicaid but received a bill",["Check whether Medicaid was active on the date of service.","Ask the provider whether the claim was sent to the correct Medicaid plan.","Call the plan using the number on the member card and ask why the claim was not paid.","Keep the bill and claim explanation; do not upload them here."]],
  ["I am unsure whether coverage was active",["Use the official state portal or agency phone number to verify coverage dates.","Ask the provider billing office whether it can recheck eligibility and resubmit the claim if appropriate.","Ask the agency what proof or next step is required.",""]]
 ],
 dual:[
  ["I have both Medicare and Medicaid and need to understand my plans",["Identify the Medicare plan and Medicaid managed-care plan shown on the cards.","Ask each plan which services it covers and how referrals and authorizations are coordinated.","Ask whether any state-specific D-SNP alignment rule applies to these plans and this service area.","Use SHIP for free, independent Medicare counseling if needed."]],
  ["I need home care, waiver, nursing-facility, or hospice services",["Identify the service being requested without entering a diagnosis here.","Contact the state Medicaid agency or current care coordinator to ask which program administers the service.","Ask whether the service is fee-for-service or managed care in this state and whether a transition is planned.","Confirm authorizations and continuity of care directly with the responsible agency and plan."]],
  ["I have Medicare only or am unsure about Medicaid",["Use Medicare.gov to review Medicare coverage and plan information.","Contact the state Medicaid agency to ask about Medicaid programs that may be available.","For unbiased help comparing Medicare options, contact the State Health Insurance Assistance Program (SHIP).","Eligibility can only be determined by the responsible agencies."]]
 ],
 benefits:[
  ["SNAP / food assistance",["Open the USDA state SNAP agency directory.","Select the state and use its official application or local office information.","Ask the agency what documents and deadlines apply.","Keep application confirmations and notices."]],
  ["Housing assistance / Section 8",["Use HUD's Public Housing Agency directory to find the local housing authority.","Ask whether the Housing Choice Voucher or public-housing waitlist is open.","Confirm application requirements and waitlist status directly with the housing authority.","Use only official housing authority instructions."]],
  ["Veterans benefits",["Visit VA.gov to review benefit categories and official application routes.","For help with a claim, use an accredited Veterans Service Organization representative or VA-accredited professional.","Keep copies of submissions and follow VA notices.",""]]
 ],
 rule:[
  ["I want to know whether the rule applies to me",["Ask the state Medicaid agency which coverage group you are enrolled in.","Ask whether your group is included, excluded, or covered by an exception.","Ask when the state will begin applying the requirement and how it will notify members.","Keep following all existing Medicaid notices and renewal requirements."]],
  ["I need to understand approved activities and reporting",["Ask the state which activities qualify under its current implementation rules.","Ask how hours or activities must be reported and what proof is accepted.","Ask about exemptions, exceptions, good-cause provisions, and help correcting an error.","Use only the state's official reporting process."]],
  ["I think I may qualify for an exception",["Ask the state agency which exceptions apply to your coverage group and circumstances.","Ask what documentation, if any, the state requires and how it should be submitted securely.","Ask whether an exception can be recorded before any deadline.","Do not send medical or personal documents through this website."]]
 ],
 renewal:[
  ["I received a renewal packet",["Read the entire official notice and note the due date.","Check the state portal or contact the agency using the official details below.","Submit only the information requested through the agency's secure process.","Keep a copy and confirmation of submission."]],
  ["My contact information changed",["Update your mailing address, phone, and email through the official state portal or agency.","Ask whether a renewal notice or other request is already pending.","Check mail and online messages regularly.","Keep confirmation that your contact details were updated."]],
  ["I missed a renewal deadline",["Contact the state Medicaid agency immediately and explain that the renewal deadline was missed.","Ask whether the case can still be renewed or whether a new application is required.","Ask whether coverage can be reconsidered and what deadlines apply.","Follow the agency's written instructions; do not assume coverage has continued."]]
 ],
 notice:[
  ["I received a request for information",["Identify exactly what information the notice requests.","Note the response deadline and approved submission methods.","Contact the agency if the request is unclear or information is unavailable.","Keep copies and proof of submission."]],
  ["I received a denial or termination notice",["Read the reason and appeal or hearing instructions.","Record the deadline exactly as stated in the notice.","Contact the agency or a qualified legal/benefits assister promptly.","Do not rely on this general guide to calculate your deadline."]],
  ["I do not understand the notice",["Look for the agency name, case action, requested action, and due date.","Call the phone number printed on the notice or use the official agency link below.","Ask the agency to explain the action and how to respond.","Keep the notice and a record of the call."]]
 ],
 appeal:[
  ["My application was denied",["Locate the written denial notice.","Read the appeal or fair-hearing instructions and deadline.","Contact the agency or a qualified benefits assister promptly.","Keep a copy of the appeal request and submission confirmation."]],
  ["My coverage was terminated",["Locate the termination notice and effective date.","Read the notice for continuation-of-benefits and hearing instructions; timing can be important.","Contact the agency or qualified legal/benefits assistance promptly.","Do not assume coverage continues unless the agency confirms it."]],
  ["I disagree with a coverage decision",["Identify the decision you disagree with and find its official notice.","Follow the appeal or review instructions on that notice.","Ask the agency how to submit supporting information securely.","Keep copies of everything submitted."]]
 ],
 contact:[
  ["I need to apply or check eligibility",["Use the official state Medicaid agency website linked below.","Find the state's application portal or local enrollment assistance.","Ask the agency which program and application route fit your situation.","The state—not this guide—makes eligibility decisions."]],
  ["I need help with an existing case",["Use the phone number or secure portal listed on your official notice or member card.","Have the notice available when contacting the agency.","Ask for the status, requested action, and any applicable deadline.","Record the date and outcome of the contact."]]
 ],
 changes:[
  ["I want to understand a new state or federal rule",["Review the official state Medicaid agency information and CMS reference links below.","Ask whether the rule applies to your specific Medicaid coverage group.","Confirm the effective date and any state transition or exception instructions.","Follow official notices for your own case."]],
  ["I am unsure whether my coverage is affected",["Do not assume a general announcement applies to every Medicaid member.","Contact the state agency and ask which eligibility category you are enrolled in.","Ask whether any action is required from you and by what date.","Keep written agency instructions and continue required renewals."]]
 ]
};

const stateScenarioOverrides={
 AZ:{
  clinic:{
   "Medicare + Medicaid, D-SNP, or long-term services":{
    title:"Arizona clinic pathway: Medicare + AHCCCS",
    subtitle:"Identify the member's Medicare payer, AHCCCS program, and the correct claims or authorization contact.",
    steps:[
     "Verify AHCCCS eligibility and the member's assigned plan for the date of service in AHCCCS Online. For phone verification, AHCCCS lists 602-417-7200 for Maricopa County and 1-800-331-5090 elsewhere in Arizona.",
     "Identify Original Medicare versus Medicare Advantage/D-SNP, then verify the exact plan, network, authorization rules, and claim submission route. For AHCCCS managed-care claims, contact the member's AHCCCS health plan—not the AHCCCS FFS claims unit.",
     "If the member is enrolled in ALTCS-EPD and a D-SNP, verify the aligned ALTCS-EPD plan. AHCCCS has exclusive alignment rules for specified D-SNP/ALTCS-EPD combinations; do not assume ordinary ACC rules apply.",
     "For AHCCCS fee-for-service (FFS), bill Medicare first when Medicare is primary. For ordinary paid Medicare crossover claims, AHCCCS says not to submit a duplicate FFS claim. Denied or adjusted Medicare claims do not automatically cross over; submit the AHCCCS claim with required Medicare remittance/explanation documents and reason-code pages, within the applicable filing period.",
     "FQHC/RHC exception: do not apply the ordinary crossover instruction without checking the separate AHCCCS FQHC/RHC addendum. For Medicare-primary FQHC/RHC claims, the addendum instructs the clinic to void the electronic crossover claim and submit the specified 1500 claim with AHCCCS coding and the EOMB; Medicare deductible, coinsurance, and copayment totals are reported on the T1015 line in the designated Medicare fields. Follow the current addendum exactly.",
     "Check the member's QMB category before billing cost sharing. QMB protections prohibit billing the member for Medicare deductibles, coinsurance, and copayments for Medicare-covered services. Confirm the applicable QMB/Medicaid category and plan requirements; do not treat QMB Only, QMB Dual, and non-QMB dual categories as interchangeable.",
     "Before closing the account, reconcile the Medicare remittance, AHCCCS/plan remittance, authorization status, and any denial or dispute deadline. Keep the claim control number and submit each claim with its own required remittance documentation."
    ],
    links:[
     ["AHCCCS Online Provider Portal — eligibility, enrollment and FFS claim status","https://ao.azahcccs.gov/"],
     ["AHCCCS provider contacts — Provider Services 602-417-7670 / 1-800-794-6862","https://www.azahcccs.gov/shared/AHCCCScontacts.html"],
     ["AHCCCS Claims Customer Service — FFS claims and claim disputes","https://www.azahcccs.gov/PlansProviders/FeeForServiceHealthPlans/claimscustomerservice.html"],
     ["AHCCCS FFS Provider Billing Manual, Chapter 9 — Medicare and other insurance","https://www.azahcccs.gov/PlansProviders/Downloads/FFSProviderManual/FFS_Chap09Medicare.pdf"],
     ["AHCCCS FFS Provider Billing Manual, Chapter 10 Addendum — FQHC/RHC","https://www.azahcccs.gov/PlansProviders/Downloads/FFSProviderManual/FFS_Chap_10AddendumFQHC.pdf"],
     ["AHCCCS FQHC/RHC rates and provider information","https://www.azahcccs.gov/PlansProviders/RatesAndBilling/FFS/FQHC-RHC.html"],
     ["AHCCCS dual eligible coordination","https://www.azahcccs.gov/AHCCCS/Initiatives/CareCoordination/duals.html"],
     ["AHCCCS ALTCS-EPD / D-SNP alignment FAQ","https://www.azahcccs.gov/Members/Downloads/ALTCS_EDP_DSNP_Alignment_FAQ.pdf"],
     ["AHCCCS ACC provider resources and health-plan contacts","https://www.azahcccs.gov/AHCCCS/Initiatives/AHCCCSCompleteCare/ACC_Provider_Resources.html"]
    ],
    contact:{
     name:"AHCCCS Provider Services (provider/clinic inquiries)",
     phone:"602-417-7670",
     tollFree:"1-800-794-6862",
     hours:"Monday–Friday, 8:00 a.m.–5:00 p.m.",
     address:"AHCCCS Administration, 150 N. 18th Ave., Phoenix, AZ 85007",
     email:"No general Provider Services email is published on the AHCCCS contact page. Use the AHCCCS Solutions Center for a written provider inquiry.",
     portal:"https://www.azahcccs.gov/PlansProviders/ProviderServices/OnlineInquiries.html",
     ask:"For an FFS claim, give the representative the claim reference number (CRN/ICN) and ask whether the claim is FFS or managed care, whether Medicare crossover occurred, which remittance pages are required, and the applicable filing or dispute deadline. For an MCO claim, contact the plan shown in the member's enrollment record."
    },
    note:"Scope: these FFS billing instructions apply to providers billing AHCCCS FFS. They do not override an AHCCCS managed-care organization's contract, claims, network, or authorization rules. Confirm the actual payer and plan for the date of service. The FQHC/RHC addendum is a separate billing pathway and must be followed by FQHCs/RHCs."
   }
  }
 }
};
function showScenarioMenu(key,push=true){
 if(push)historyStack.push(currentScreen);
 currentScreen=key+"-scenarios";
 const paths=scenarioPaths[key]||[];
 setScreen({badge:selectedState.name+" • Guided pathway",title:"Which situation best describes your question?",subtitle:"Choose an option to see a focused set of next steps.",explain:"Choose the situation that best matches the question.",items:paths.map((x,i)=>[x[0],()=>showScenarioResult(key,i)])});
}
function showScenarioResult(key,index){
 historyStack.push(currentScreen);
 currentScreen=key+"-result";
 const t=topicCopy[key],path=(scenarioPaths[key]||[])[index];
 const override=stateScenarioOverrides[selectedState.code]?.[key]?.[path[0]];
 setScreen({badge:selectedState.name+" • "+t.badge,title:override?.title||path[0],subtitle:override?.subtitle||"Your guided next steps",explain:"Your next steps are below. Use the official resources for current instructions.",items:[]});
 renderGuide(key,{label:path[0],steps:override?.steps||path[1],links:override?.links||[],note:override?.note||""});
}

function showTopics(push=true){if(push)historyStack.push(currentScreen);currentScreen="topics";setScreen({badge:selectedState.name+" Medicaid",title:"What do you need help with?",subtitle:"Choose the question that fits best.",explain:"Choose a topic to see simple next steps.",items:topics.map(([label,key])=>[label,()=>showTopic(key)])})}
function showTopic(key,push=true){if(push)historyStack.push(currentScreen);showScenarioMenu(key,false)}
function renderGuide(key,question){const st=selectedState,t=topicCopy[key],box=$("result");box.replaceChildren();box.classList.remove("hidden");
 const h=document.createElement("h2");h.textContent=st.name+" — "+t.badge;box.append(h);const intro=document.createElement("p");intro.textContent=t.explain;box.append(intro);$("choices").hidden=true;$("explain").hidden=true;$("choices").before(box);if(question){const q=document.createElement("p");q.className="selected-question";q.textContent="Selected situation: "+question.label;box.append(q);}
 const p=document.createElement("p");p.textContent=key==="rule"?(st.status==="not_applicable"?"CMS says this rule does not apply in this state. Keep following your other Medicaid notices.":st.status==="announced"||st.status==="intent"?"The state has announced a possible temporary pause. Check whether CMS has approved it.":st.status==="declined"?"The state has not chosen the optional temporary pause. The rule still does not apply to everyone.":"No state decision about the optional temporary pause is confirmed here. This does not tell you whether the rule applies to you."):"Use the official state links below for current rules and help.";box.append(p);
 const cmsUrl=st.cms_state_page_url||("https://www.medicaid.gov/renew-info/"+st.code.toLowerCase());
 const agencyUrl=st.agency_url||st.agency_directory_url||"https://www.medicaid.gov/about-us/where-can-people-get-help-medicaid-chip";
 if(key==="benefits"){
   addLink(box,"https://www.fns.usda.gov/snap/state-directory","USDA directory of state SNAP agencies");
   addLink(box,"https://www.hud.gov/program_offices/public_indian_housing/pha/contacts","HUD directory of Public Housing Agencies");
   addLink(box,"https://www.va.gov/","Official Veterans benefits information");
 }else if(key==="dual"){
   addLink(box,"https://www.medicare.gov/","Official Medicare coverage and plan information");
   addLink(box,"https://www.medicaid.gov/medicaid/long-term-services-supports/home-community-based-services/index.html","Medicaid home- and community-based services information");
   addLink(box,agencyUrl,"Official "+st.name+" Medicaid agency");
 }else{
   const cmsLink=document.createElement("a");cmsLink.href=cmsUrl;cmsLink.target="_blank";cmsLink.rel="noopener noreferrer";cmsLink.textContent="CMS "+st.name+" state-specific page";p.append(document.createTextNode(" Check the "));p.append(cmsLink);
   const agencyLink=document.createElement("a");agencyLink.href=agencyUrl;agencyLink.target="_blank";agencyLink.rel="noopener noreferrer";agencyLink.textContent=st.agency_url?"official state Medicaid agency":"state Medicaid agency directory";p.append(document.createTextNode(" and your "));p.append(agencyLink);p.append(document.createTextNode(" for current applicability and instructions."));
 }
 const h3=document.createElement("h3");h3.textContent="Your Next Steps";box.append(h3);const ul=document.createElement("ul");(question&&question.steps?question.steps:t.steps).forEach(x=>{const li=document.createElement("li");li.textContent=x;ul.append(li)});box.append(ul);
 if(key==="rule"){const n=document.createElement("div");n.className="status-note";n.textContent=st.status==="not_applicable"?"CMS currently states that the new community-engagement requirement does not apply in this state. This statement is limited to that federal rule; continue to follow all other Medicaid notices and renewal requirements.":st.status==="announced"||st.status==="intent"?"A state announcement about a temporary federal option is recorded in this guide. An announcement is not the same as final CMS approval. Confirm current details with the state agency.":st.status==="declined"?"The state has not selected the optional temporary period according to the tracker. This does not mean the requirement applies to every Medicaid member. Coverage group and exceptions matter.":"No verified state-specific implementation decision is recorded in this guide. That does not mean the state declined or that the rule applies to every member.";box.append(n);if(federalSummary){const fs=document.createElement("p");fs.textContent="CMS says states may ask for a temporary pause on certain denials through June 30, 2027. A state must still check who is covered by the rule and who may be excused.";box.append(fs)}}
 const links=document.createElement("div");links.className="official-links";const lh=document.createElement("h3");lh.textContent="Official sources";links.append(lh);
 addLink(links,cmsUrl,"CMS "+st.name+" state-specific Medicaid page");
 addLink(links,agencyUrl,st.agency_url?"Official "+st.name+" Medicaid agency":"Find the official "+st.name+" Medicaid agency");
 if(key==="rule")addLink(links,federalSource,"Federal CMS guidance on the 2027 requirement");
 if(st.source_url)addLink(links,st.source_url,"State announcement referenced in this tracker");
 box.append(links);
 if(question&&question.links&&question.links.length){const section=document.createElement("div");section.className="official-links";const heading=document.createElement("h3");heading.textContent="Official Arizona resources";section.append(heading);question.links.forEach(([label,url])=>addLink(section,url,label));box.append(section)}
 if(question&&question.note){const note=document.createElement("p");note.className="plan-disclaimer";note.textContent=question.note;box.append(note)}
 if(question&&question.contact){const c=question.contact;const section=document.createElement("section");section.className="official-links";const heading=document.createElement("h3");heading.textContent="Who to contact";section.append(heading);const name=document.createElement("p");name.textContent=c.name;section.append(name);const details=document.createElement("ul");[["Phone",c.phone],["Toll-free",c.tollFree],["Hours",c.hours],["Mailing address",c.address],["Email",c.email]].forEach(([label,value])=>{if(value){const li=document.createElement("li");li.textContent=label+": "+value;details.append(li)}});section.append(details);if(c.portal)addLink(section,c.portal,"Submit a written provider inquiry through the AHCCCS Solutions Center");if(c.ask){const ask=document.createElement("p");ask.textContent="What to ask: "+c.ask;section.append(ask)}box.append(section)}else{const d=document.createElement("p");d.className="plan-disclaimer";d.textContent="For case-specific decisions, use the contact details on the official notice or member/provider card and confirm which state program or health plan is responsible.";box.append(d)}
 const again=document.createElement("button");again.className="primary";again.textContent="Choose another topic";again.addEventListener("click",()=>showTopics(false));box.append(again);const print=document.createElement("button");print.className="primary";print.textContent="Print this guide";print.addEventListener("click",()=>window.print());box.append(print);
}
$("back").addEventListener("click",()=>{if(!historyStack.length)return;const prev=historyStack.pop();if(prev==="state"){selectedState=null;showState(false)}else if(prev==="topics"){showTopics(false)}else if(prev.endsWith("-scenarios")){showScenarioMenu(prev.replace("-scenarios",""),false)}else if(prev.endsWith("-result")){showScenarioMenu(prev.replace("-result",""),false)}else showTopic(prev,false)});
fetch("./state-status.json").then(r=>{if(!r.ok)throw Error("State guide data unavailable");return r.json()}).then(data=>{states=data.states||[];federalSource=data.federal_source||"https://www.medicaid.gov/";federalSummary=data.federal_summary||"";const params=new URLSearchParams(location.search);const code=params.get("state");const requestedTopic=params.get("topic");if(code){const st=states.find(x=>x.code===code.toUpperCase());if(st){selectedState=st;$("state-guidance").hidden=false;if(requestedTopic&&topicCopy[requestedTopic]){showTopic(requestedTopic,false)}else{showTopics()}setTimeout(()=>$("state-guidance").scrollIntoView({behavior:"smooth",block:"start"}),80);return}}showState(false,requestedTopic)}).catch(()=>{$("title").textContent="State guides are temporarily unavailable";$("subtitle").textContent="Please refresh this page or use the official Medicaid agency directory.";});
