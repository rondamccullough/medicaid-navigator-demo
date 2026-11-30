/**
 * Radiant Motive Navigator — Google Workspace evaluation workflow.
 * Deploy as a Google Apps Script Web App: execute as owner, access anyone.
 * Stores organizational contact/evaluation data only. Never collect patient data.
 *
 * Required Script Properties:
 * ADMIN_EMAIL, COMPANY_POSTAL_ADDRESS, PUBLIC_BASE_URL
 * PAYMENT_LINK is optional; leave blank until the actual Stripe link is approved.
 */
const SHEET_NAME='Evaluations';
const HEADERS=['Created At','Organization','Contact Name','Work Email','Role','Site Count','State','Guide','Website','Evaluation Start','Evaluation End','Status','LOI Status','LOI Token','Last Email Event','Last Email At','Signed At','Signer Name','Signer Title','Signer Email','Email Consent'];

function setup(){
  const props=PropertiesService.getScriptProperties();
  const admin=props.getProperty('ADMIN_EMAIL')||Session.getEffectiveUser().getEmail();
  if(admin)props.setProperty('ADMIN_EMAIL',admin);
  let id=props.getProperty('SPREADSHEET_ID'),ss;
  if(id)ss=SpreadsheetApp.openById(id);
  else{ss=SpreadsheetApp.create('Radiant Motive Navigator — Organization Evaluations');props.setProperty('SPREADSHEET_ID',ss.getId());}
  let sh=ss.getSheetByName(SHEET_NAME)||ss.insertSheet(SHEET_NAME);
  if(sh.getLastRow()===0){sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);sh.setFrozenRows(1);sh.getRange(1,1,1,HEADERS.length).setFontWeight('bold').setBackground('#102b3f').setFontColor('#ffffff');sh.autoResizeColumns(1,HEADERS.length);}
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='processDailyTrials').forEach(t=>ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('processDailyTrials').timeBased().everyDays(1).atHour(9).create();
  Logger.log('Private evaluation register: '+ss.getUrl());
  return ss.getUrl();
}

function doPost(e){
  try{
    const p=e&&e.parameter?e.parameter:{};
    if(p.website_url)return htmlResult('Thank you.');
    if(p.action==='registerEvaluation')return registerEvaluation(p);
    if(p.action==='signLOI')return signLOI(p);
    return htmlResult('This request could not be processed. Please contact Radiant Motive.');
  }catch(err){console.error(err);return htmlResult('We could not complete this request. Please contact Contact@radiantmotivenavigator.com.');}
}

function registerEvaluation(p){
  requireMailConfig_();
  ['organization','contact_name','email','role','site_count','state','guide'].forEach(k=>{if(!String(p[k]||'').trim())throw new Error('Missing required field: '+k);});
  if(p.evaluation_terms!=='yes'||p.email_consent!=='yes')throw new Error('Required acknowledgments were not accepted.');
  const email=String(p.email).trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Invalid email address.');
  const cache=CacheService.getScriptCache(),key='intake_'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,email)).slice(0,32);
  if(cache.get(key))throw new Error('A request for this email was already received recently. Check your inbox or contact us.');
  cache.put(key,'1',3600);
  const now=new Date(),end=new Date(now.getTime()+14*86400000),token=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');
  const org=clean_(p.organization,120),name=clean_(p.contact_name,100),guide=clean_(p.guide,80);
  const row=[now,org,name,email,clean_(p.role,100),clean_(p.site_count,20),clean_(p.state,50),guide,clean_(p.website,220),now,end,'ACTIVE','PENDING',token,'CONFIRMATION',now,'','','','', 'YES'];
  const sh=getSheet_();sh.appendRow(row);
  sendEmail_(email,'Your Radiant Motive Navigator evaluation request is confirmed',
    'Hello '+name+',\n\nWe received the organization evaluation request for '+org+'. Your 14-day evaluation begins today and ends '+formatDate_(end)+'.\n\nSelected guide: '+guide+'\nOrganization sites: '+clean_(p.site_count,20)+'\n\nThe evaluation is for review only. It does not create a paid subscription and no payment method is collected or charged. We will send the nonbinding Letter of Interest on Day 7, with courtesy reminders if it has not been returned.\n\nEvaluation access: '+guideUrl_(p.state)+'\n\nDo not submit patient names, Medicaid IDs, health information, or documents. The demonstration provides general navigation information and does not determine eligibility.\n\n'+footer_());
  notifyAdmin_('New organization evaluation request','Organization: '+org+'\nContact: '+name+'\nEmail: '+email+'\nRole: '+clean_(p.role,100)+'\nSites: '+clean_(p.site_count,20)+'\nState: '+clean_(p.state,50)+'\nGuide: '+guide+'\nEvaluation ends: '+formatDate_(end));
  return htmlResult('Your evaluation request has been received. Check your work email for confirmation and access details.','RMN_EVALUATION_SUBMITTED');
}

function signLOI(p){
  requireMailConfig_();
  if(p.electronic_signature_consent!=='yes')throw new Error('Electronic signature acknowledgment is required.');
  const token=clean_(p.token,100),sh=getSheet_(),data=sh.getDataRange().getValues();
  let row=-1;for(let i=1;i<data.length;i++)if(String(data[i][13])===token){row=i+1;break;}
  if(row<0)throw new Error('This invitation link is invalid or expired.');
  const r=sh.getRange(row,1,1,HEADERS.length).getValues()[0];
  if(r[12]==='SIGNED')return htmlResult('This acknowledgment has already been received.','RMN_LOI_SIGNED');
  const org=clean_(p.organization,120),signer=clean_(p.signer_name,100),title=clean_(p.signer_title,100),email=String(p.signer_email||'').trim().toLowerCase();
  if(org.toLowerCase()!==String(r[1]).toLowerCase())throw new Error('The organization name must match the evaluation request.');
  if(!signer||!title||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Complete all signature fields with a valid work email.');
  const signed=new Date();sh.getRange(row,13).setValue('SIGNED');sh.getRange(row,17,1,4).setValues([[signed,signer,title,email]]);sh.getRange(row,15,1,2).setValues([['LOI_SIGNED',signed]]);
  const pdf=makeLoiPdf_(org,signer,title,email,signed),body='Hello '+signer+',\n\nYour nonbinding Letter of Interest acknowledgment for '+org+' has been received. A PDF copy is attached. This records interest in further discussion only; it is not a purchase order, contract, pilot agreement, endorsement, or commitment to use or pay for the Navigator.\n\n'+footer_();
  GmailApp.sendEmail(email,'Copy of your nonbinding Letter of Interest',body,{attachments:[pdf],name:'Radiant Motive Navigator',replyTo:getProp_('ADMIN_EMAIL')});
  notifyAdmin_('Nonbinding LOI received','Organization: '+org+'\nRepresentative: '+signer+'\nTitle: '+title+'\nEmail: '+email+'\nSigned: '+signed.toISOString(),[pdf]);
  return htmlResult('Your nonbinding acknowledgment has been received. A PDF copy has been sent to your work email.','RMN_LOI_SIGNED');
}

function processDailyTrials(){
  requireMailConfig_();
  const sh=getSheet_(),data=sh.getDataRange().getValues(),today=new Date();
  for(let i=1;i<data.length;i++){
    const r=data[i],row=i+1;if(String(r[11])!=='ACTIVE')continue;
    const start=new Date(r[9]),age=Math.floor((dateOnly_(today)-dateOnly_(start))/86400000);
    if(String(r[20])!=='YES'){if(age>=14)sh.getRange(row,12).setValue('CLOSED');continue;}
    const email=String(r[3]),name=String(r[2]),org=String(r[1]),token=String(r[13]),loi=String(r[12]);
    if(age>=14){
      sh.getRange(row,12).setValue('CLOSED');
      if(loi!=='SIGNED')sendTouch_(sh,row,email,'DAY14','Your 14-day evaluation has ended','Hello '+name+',\n\nThe 14-day Radiant Motive Navigator evaluation for '+org+' has ended. No payment has been taken and no automatic subscription has been created. If your organization would like to discuss a license or future evaluation, reply to this email.\n\n'+footer_());
      notifyAdmin_('Evaluation ended',org+' evaluation ended on Day 14. LOI status: '+loi+'. No automatic charge.');
      continue;
    }
    if(loi==='SIGNED')continue;
    if(age===7)sendTouch_(sh,row,email,'DAY7','Action requested: review your nonbinding Letter of Interest','Hello '+name+',\n\nYour organization is on Day 7 of its 14-day evaluation. Please review the nonbinding Letter of Interest. It records interest in exploratory discussion only; it is not a contract, purchase order, pilot agreement, endorsement, or commitment to use or pay.\n\nReview and sign if authorized: '+signLink_(token)+'\n\nYour evaluation ends '+formatDate_(new Date(r[10]))+'. No automatic charge will occur.\n\n'+footer_());
    else if(age===9||age===11)sendTouch_(sh,row,email,'DAY'+age,'Reminder: your nonbinding Letter of Interest','Hello '+name+',\n\nA courtesy reminder that the nonbinding Letter of Interest for '+org+' is available for review. It does not commit your organization to purchase, pilot, pay, or deploy.\n\nReview and sign if authorized: '+signLink_(token)+'\n\nYour evaluation ends '+formatDate_(new Date(r[10]))+'. No automatic charge will occur.\n\n'+footer_());
    else if(age===12)sendTouch_(sh,row,email,'DAY12','Evaluation closeout and next steps','Hello '+name+',\n\nYour 14-day evaluation for '+org+' ends '+formatDate_(new Date(r[10]))+'. Reply if your organization wishes to discuss a separate license. Any paid license requires separate written terms and explicit payment authorization. No automatic charge will occur.\n\n'+(getProp_('PAYMENT_LINK')?'Optional payment link, only after separate license approval: '+getProp_('PAYMENT_LINK')+'\n\n':'')+footer_());
  }
}

function sendTouch_(sh,row,email,event,subject,body){
  if(String(sh.getRange(row,15).getValue())===event)return;
  sendEmail_(email,subject,body);sh.getRange(row,15,1,2).setValues([[event,new Date()]]);
}
function makeLoiPdf_(org,signer,title,email,date){
  const html='<html><body style="font-family:Arial,sans-serif;color:#24313d;line-height:1.5;padding:35px"><h2 style="color:#102b3f">RADIANT MOTIVE NAVIGATOR</h2><h1>Nonbinding Letter of Interest</h1><p><b>Organization:</b> '+escapeHtml_(org)+'</p><p>This acknowledgment records interest in further exploratory discussion only. It is not a purchase order, contract, pilot agreement, endorsement, or commitment to use or pay for Radiant Motive Navigator.</p><p>The Navigator is a non-clinical navigation guide. It does not determine eligibility, diagnose medical conditions, certify exemptions, submit applications or documents, access patient accounts, or replace official agencies or clinic staff.</p><p>Any future evaluation or deployment requires separate written agreements and applicable organizational review. No purchase, payment, pilot, integration, data sharing, or operational support is required by this acknowledgment.</p><hr><p><b>Electronic signature:</b> '+escapeHtml_(signer)+'</p><p><b>Title:</b> '+escapeHtml_(title)+'</p><p><b>Work email:</b> '+escapeHtml_(email)+'</p><p><b>Date/time:</b> '+escapeHtml_(date.toISOString())+'</p><p style="font-size:12px;color:#5d6b78">Typed electronic signature submitted with express intent to sign this nonbinding acknowledgment.</p><hr><p>'+escapeHtml_(getProp_('COMPANY_POSTAL_ADDRESS'))+'<br>Contact@radiantmotivenavigator.com</p></body></html>';
  return Utilities.newBlob(html,'text/html','Nonbinding-Letter-of-Interest.html').getAs('application/pdf').setName('Radiant-Motive-Nonbinding-LOI.pdf');
}
function getSheet_(){const id=getProp_('SPREADSHEET_ID');if(!id)throw new Error('Run setup() first.');const sh=SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);if(!sh)throw new Error('Evaluation register missing.');return sh;}
function requireMailConfig_(){['ADMIN_EMAIL','COMPANY_POSTAL_ADDRESS','PUBLIC_BASE_URL'].forEach(k=>{if(!getProp_(k))throw new Error('Set '+k+' in Script Properties before launch.');});}
function sendEmail_(to,subject,body,options){GmailApp.sendEmail(to,subject,body,Object.assign({name:'Radiant Motive Navigator',replyTo:getProp_('ADMIN_EMAIL')},options||{}));}
function notifyAdmin_(subject,body,attachments){sendEmail_(getProp_('ADMIN_EMAIL'),'[Navigator Evaluations] '+subject,body,{attachments:attachments||[]});}
function signLink_(token){return getProp_('PUBLIC_BASE_URL').replace(/\/$/,'')+'/loi/sign/?token='+encodeURIComponent(token);}
function guideUrl_(state){const base=getProp_('PUBLIC_BASE_URL').replace(/\/$/,'');return /south carolina/i.test(state)?base+'/sc/':base+'/';}
function footer_(){return 'Radiant Motive LLC\n'+getProp_('COMPANY_POSTAL_ADDRESS')+'\nContact@radiantmotivenavigator.com\n\nYou are receiving this message because you requested an organization evaluation. To stop evaluation-related messages, reply with “Stop evaluation emails.”';}
function getProp_(k){return PropertiesService.getScriptProperties().getProperty(k)||'';}
function clean_(v,max){return String(v||'').replace(/[<>\r\n]/g,' ').trim().slice(0,max||200);}
function formatDate_(d){return Utilities.formatDate(d,Session.getScriptTimeZone(),'MMMM d, yyyy');}
function dateOnly_(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();}
function escapeHtml_(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function htmlResult(message,event){const safe=escapeHtml_(message),script=event?'<script>try{parent.postMessage({type:"'+event+'"},"*")}catch(e){}</script>':'';return HtmlService.createHtmlOutput('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font:16px Arial,sans-serif;padding:20px;color:#17324d"><p>'+safe+'</p>'+script+'</body></html>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);}
