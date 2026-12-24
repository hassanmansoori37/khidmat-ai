import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const base=process.env.QA_API_URL ?? 'http://127.0.0.1:5341/api/v1';
const demoEnv=parseEnv(await readFile(new URL('../backend/.env',import.meta.url),'utf8'));
const password = demoEnv.DEMO_PASSWORD;
assert(password,'Fictional seed password is not configured');
const out=[];
const nonce=Date.now().toString(36);
let token,locations,request,tracking,duplicate,passToken,stockId;
const rows=x=>Array.isArray(x)?x:x?.items??x?.data??[];
const id=x=>x?.id??x?._id;
const reqId=x=>id(x?.request??x);
async function call(method,path,body,t=token) {
 const headers={'Content-Type':'application/json'};
 if (t) headers.Authorization='Bearer '+t;
 const res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
 const data=await res.json().catch(()=>null);
 return {status:res.status,data};
}
function ok(r,label='request'){assert(r.status>=200&&r.status<300,`${label}: HTTP ${r.status}`);return r.data}
async function step(name, fn){
 try{await fn();out.push({name,status:'PASS'});console.log('PASS',name)}
 catch(e){out.push({name,status:'FAIL',reason:e instanceof Error?e.message:'unexpected failure'});console.log('FAIL',name,e instanceof Error?e.message:'unexpected failure')}
}
async function skip(name, reason){out.push({name,status:'UNVERIFIED',reason});console.log('UNVERIFIED',name,reason)}
await step('Anonymous requests API denied',async()=>{
 const r=await call('GET','/requests',undefined,null); assert([401,403].includes(r.status),`expected 401/403, got ${r.status}`)
});
await step('Admin fictional login and identity',async()=>{
 const r=ok(await call('POST','/auth/login',{email:'admin@khidmat.example',password},null),'login');token=r.token;
 assert(typeof token==='string'&&token.length>20,'missing auth token');ok(await call('GET','/auth/me'),'identity');
});
if(!token){process.exitCode=1;console.log('Blocked by login, no write tests attempted');}
else {
await step('Staff role isolation across four real logins',async()=>{
 for(const [role,path] of [['intake','/audit'],['verifier','/audit'],['distribution','/beneficiaries']]){
   const u=ok(await call('POST','/auth/login',{email:role+'@khidmat.example',password},null),'role login');
   assert(u.token,'role token missing');
   const who=ok(await call('GET','/auth/me',undefined,u.token));assert(JSON.stringify(who).toLowerCase().includes(role),'wrong role');
   const denied=await call('GET',path,undefined,u.token);assert([401,403].includes(denied.status),role+' accessed forbidden '+path+' HTTP '+denied.status);
 }
});
await step('Database-driven lists and analytics',async()=>{
 locations=rows(ok(await call('GET','/locations')));assert(locations.length>=1,'no centers');
 for(const endpoint of ['/beneficiaries','/requests','/duplicates','/forecasts','/inventory','/audit','/analytics/overview','/analytics/demand-map'])ok(await call('GET',endpoint),endpoint)
});
await step('Invalid request rejected',async()=>{
 const r=await call('POST','/requests',{name:'',locality:'',householdSize:-1,type:'NOT_AN_AID_TYPE',quantity:-3});
 assert([400,422].includes(r.status),`invalid request HTTP ${r.status}`)
});
if(locations?.length){
const data={name:'QA Fictional '+nonce,locality:locations[0].locality??locations[0].area??'Gulshan-e-Iqbal',householdSize:4,locationId:id(locations[0]),type:'FOOD',quantity:2,notes:'Synthetic automated acceptance test. Not a real beneficiary.'};
await step('Public food application and private tracking',async()=>{
 tracking=ok(await call('POST','/public/apply',data,null),'apply');
 assert(tracking.reference&&tracking.trackingSecret,'missing tracking credential');
 const tracked=ok(await call('POST','/public/track',{reference:tracking.reference,trackingSecret:tracking.trackingSecret},null),'track');
 request=tracked.request??tracked;assert(!('beneficiary' in tracked) && !('phone' in tracked) && !('name' in tracked),'public tracking leaked private beneficiary fields'); 
 const bad=await call('POST','/public/track',{reference:tracking.reference,trackingSecret:tracking.trackingSecret+'invalid'},null);
 assert(![200,201].includes(bad.status),'wrong tracking secret accepted');
});
await step('Staff ration and medical requests',async()=>{
 for(const type of ['RATION','MEDICAL'])ok(await call('POST','/requests',{...data,name:'QA Fictional '+type+' '+nonce,type,quantity:1}),type)
});
await step('Exact fictional duplicate detected and human review',async()=>{
 const same=ok(await call('POST','/requests',data),'duplicate input');
 const list=rows(ok(await call('GET','/duplicates')));
 duplicate=list.find(x=>JSON.stringify(x).includes(nonce)||JSON.stringify(x).includes(reqId(same)??'impossible-identifier'));
 assert(duplicate,'no candidate associated with test request');
 ok(await call('POST','/duplicates/'+id(duplicate)+'/review',{decision:'DIFFERENT'}),'review')
});
await step('Generate tomorrow forecast from actual history',async()=>{
 ok(await call('POST','/forecasts/generate',{bufferPercent:10}),'forecast generation');
 const forecasts=rows(ok(await call('GET','/forecasts')));
 assert(forecasts.length>=locations.length,'missing center forecasts'); for(const f of forecasts){assert(f.expected===null || f.shortage===Math.max(0,f.expected-f.available),'forecast shortage mismatch');assert(f.method,'forecast method missing');}
});
await step('Approve fictional food request and recommend stock',async()=>{
 if(!reqId(request)){const list=rows(ok(await call('GET','/requests')));request=list.find(x=>x.reference===tracking?.reference)}
 assert(reqId(request),'cannot identify application');
 ok(await call('PATCH','/requests/'+reqId(request)+'/status',{status:'APPROVED',reason:'Fictional QA approval'}),'approval');
 const rec=rows(ok(await call('GET','/requests/'+reqId(request)+'/recommendations')));
 assert(rec.length>0,'no eligible stock recommendation');
 stockId=rec[0].inventoryId??id(rec[0].inventory??rec[0]);assert(stockId,'missing stock id');
 const before=rows(ok(await call('GET','/inventory'))).find(x=>id(x)===stockId).quantity; ok(await call('POST','/requests/'+reqId(request)+'/allocate',{inventoryId:stockId}),'allocate');const after=rows(ok(await call('GET','/inventory'))).find(x=>id(x)===stockId).quantity;assert.equal(before-after,2,'inventory reservation not reconciled');
 const t=ok(await call('POST','/public/track',{reference:tracking.reference,trackingSecret:tracking.trackingSecret},null));
 passToken=t.passToken??t.request?.passToken??t.pass?.token??t.qrToken;
 assert(passToken,'no delivery token after allocation');
 const double=await call('POST','/requests/'+reqId(request)+'/allocate',{inventoryId:stockId});
 assert(double.status>=400,'duplicate allocation accepted');
});
await step('Cross-organization read and mutation isolation',async()=>{
 const other=ok(await call('POST','/auth/login',{email:'isolation@khidmat.example',password},null),'isolated organization login');
 const otherRequests=rows(ok(await call('GET','/requests',undefined,other.token)));
 assert(!otherRequests.some(x=>x.reference===tracking?.reference||id(x)===reqId(request)),'cross-organization request exposed');
 const candidates=rows(ok(await call('GET','/requests')));const target=candidates.find(x=>x.status==='PENDING'&&JSON.stringify(x).includes('QA Fictional RATION '+nonce));assert(id(target),'missing pending cross-org test target');const denied=await call('PATCH','/requests/'+id(target)+'/status',{status:'APPROVED'},other.token);
 assert(denied.status>=400,'cross-organization request mutation succeeded');
});
if(passToken)await step('QR delivery once and replay rejected',async()=>{
 ok(await call('POST','/distributions/verify',{token:passToken}),'deliver');
 const replay=await call('POST','/distributions/verify',{token:passToken});assert(replay.status>=400,'QR replay accepted');
});else await skip('QR delivery once and replay rejected','allocation did not produce token');
}
await step('Dashboard totals reconcile with real API records',async()=>{const reqs=rows(ok(await call('GET','/requests')));const o=ok(await call('GET','/analytics/overview'));assert.equal(o.totalRequests,reqs.length);assert.equal(o.delivered,reqs.filter(x=>x.status==='DELIVERED').length);assert.equal(o.pending,reqs.filter(x=>x.status==='PENDING').length)});
await step('Gemini real fictional paper extraction',async()=>{
 const bytes=await readFile(new URL('./fictional-paper-form.png',import.meta.url));
 const result=ok(await call('POST','/ai/intake/extract',{imageBase64:bytes.toString('base64'),mimeType:'image/png'}),'Gemini extract');
 assert(JSON.stringify(result).toLowerCase().includes('saira'),'expected applicant missing from real extraction');
});
}
console.log(JSON.stringify({suite:'Khidmat AI fictional integration',results:out,totals:{pass:out.filter(x=>x.status==='PASS').length,fail:out.filter(x=>x.status==='FAIL').length,unverified:out.filter(x=>x.status==='UNVERIFIED').length}},null,2));
if(out.some(x=>x.status==='FAIL'))process.exitCode=1;






