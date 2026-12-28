import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(process.env.POLICY_SITE_ROOT || 'public-medicaid');
function readJsonFile(file, label) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim();
  // Older Actions cache entries may contain a literal escaped newline after the JSON object.
  // Ignore only that trailing artifact; malformed JSON elsewhere must still fail visibly.
  const normalized = raw.replace(/(?:\\r?\\n)+\\s*$/, '');
  try {
    return JSON.parse(normalized);
  } catch (error) {
    throw new Error(label + ' is not valid JSON: ' + error.message);
  }
}
const data = readJsonFile(path.join(root,'state-status.json'), 'State status registry');
const baselinePath = process.env.POLICY_MONITOR_BASELINE || '.policy-monitor-cache/source-baseline.json';
const reportPath = process.env.POLICY_MONITOR_REPORT || 'source-monitor-report.json';
const previous = fs.existsSync(baselinePath) ? readJsonFile(baselinePath, 'Cached policy source baseline') : {};
const acceptChanges = process.env.POLICY_MONITOR_ACCEPT_CHANGES === 'true';
const sources = new Map();
const add = (url, label, code='FEDERAL') => {
  if (!url) return;
  if (!sources.has(url)) sources.set(url,{url,labels:[]});
  sources.get(url).labels.push({code,label});
};
add(data.federal_source,'CMS community-engagement policy hub');
for (const doc of data.federal_source_documents || []) add(doc.url,doc.title);
for (const s of data.states || []) {
  add(s.agency_url,'Official state Medicaid agency',s.code);
  add(s.cms_state_page_url,'CMS state-specific page',s.code);
  add(s.source_url,s.status==='not_applicable'?'CMS applicability source':s.status==='delayed'?'CMS-approved implementation delay':'State hold-harmless announcement',s.code);
  add(s.implementation_source_url,'State implementation source',s.code);
}
const queue=[...sources.values()];
const results=[];
let cursor=0;
async function worker(){
  while(cursor<queue.length){
    const item=queue[cursor++];
    let result={url:item.url,labels:item.labels,checked_at:new Date().toISOString()};
    try{
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      const response=await fetch(item.url,{redirect:'follow',signal:controller.signal,headers:{'user-agent':'RadiantMotive-PolicySourceMonitor/1.0 (+https://radiantmotivenavigator.com/contact)','accept':'text/html,application/pdf;q=0.9,*/*;q=0.8'}});
      clearTimeout(timer);
      const bytes=Buffer.from(await response.arrayBuffer());
      const contentType=response.headers.get('content-type')||'';
      const digest=crypto.createHash('sha256').update(bytes).digest('hex');
      const prior=previous[item.url];
      const changed=Boolean(prior && prior.sha256!==digest);
      result={...result,status:response.status,ok:response.ok,final_url:response.url,content_type:contentType,last_modified:response.headers.get('last-modified'),etag:response.headers.get('etag'),sha256:digest,bytes:bytes.length,change_detected:changed,previous_checked_at:prior?.checked_at||null};
      if(!response.ok) result.review_required=true;
      if(changed) result.review_required=true;
      if(!prior) result.baseline_created=true;
    }catch(error){
      result={...result,ok:false,error:error.name==='AbortError'?'Request timed out':String(error),review_required:true};
    }
    results.push(result);
  }
}
await Promise.all(Array.from({length:5},()=>worker()));
const ordered=results.sort((a,b)=>a.url.localeCompare(b.url));
const next={};
for(const item of ordered) {
  const prior=previous[item.url];
  if(item.sha256 && prior && item.change_detected && !acceptChanges) next[item.url]=prior;
  else if(item.sha256) next[item.url]={sha256:item.sha256,checked_at:item.checked_at,final_url:item.final_url,status:item.status};
  else if(prior) next[item.url]=prior;
}
fs.mkdirSync(path.dirname(baselinePath),{recursive:true});
fs.writeFileSync(baselinePath,JSON.stringify(next,null,2)+'\n');
const report={
 generated_at:new Date().toISOString(),
 purpose:'Detect availability/content changes in official source pages; this does not interpret policy or update state statuses.',
 state_count:(data.states||[]).length,
 source_count:ordered.length,
 reachable:ordered.filter(x=>x.ok).length,
 failed:ordered.filter(x=>!x.ok).length,
 changed:ordered.filter(x=>x.change_detected).length,
 first_run:ordered.filter(x=>x.baseline_created).length,
 review_required:ordered.filter(x=>x.review_required),
 sources:ordered
};
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({generated_at:report.generated_at,state_count:report.state_count,source_count:report.source_count,reachable:report.reachable,failed:report.failed,changed:report.changed,first_run:report.first_run,review_required:report.review_required},null,2));
if(report.failed||report.changed) process.exit(2);
