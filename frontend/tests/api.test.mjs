import assert from 'node:assert/strict';
import test from 'node:test';
const values=new Map();
globalThis.sessionStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
const {api,rows,setToken,hasToken,errorText}=await import('../src/api.ts');
test('session token only in session storage; logout clears token',()=>{setToken('fictional-test-token');assert.equal(hasToken(),true);assert.equal(values.get('khidmat-session'),'fictional-test-token');setToken('');assert.equal(hasToken(),false);assert.equal(values.size,0)});
test('request uses same-origin API path with POST JSON and authenticated header',async()=>{setToken('fictional-token');globalThis.fetch=async (path,options)=>{assert.equal(path,'/api/v1/requests');assert.equal(options.method,'POST');assert.equal(options.headers.Authorization,'Bearer fictional-token');assert.deepEqual(JSON.parse(options.body),{type:'FOOD'});return new Response(JSON.stringify({id:'fictional'}),{headers:{'content-type':'application/json'}})};assert.deepEqual(await api('/requests',{type:'FOOD'}),{id:'fictional'});setToken('')});
test('validation error is thrown rather than falsely reporting success',async()=>{globalThis.fetch=async()=>new Response(JSON.stringify({message:['Invalid name','Invalid quantity']}),{status:400,headers:{'content-type':'application/json'}});await assert.rejects(api('/requests',{}),/Invalid name, Invalid quantity/)});
test('network or non-JSON server errors cannot report false success',async()=>{globalThis.fetch=async()=>new Response('gateway failure',{status:502});await assert.rejects(api('/health'),/502/);globalThis.fetch=async()=>{throw new Error('offline')};await assert.rejects(api('/health'),/offline/)});
test('list helper handles arrays, paginated objects, and missing values',()=>{assert.deepEqual(rows(null),[]);assert.deepEqual(rows({items:[1]}),[1]);assert.deepEqual(rows([2]),[2]);assert.equal(errorText(new Error('failed')),'failed')});


test('CSV export validates content type and authenticates, never treats JSON as CSV',async()=>{const {apiText}=await import('../src/api.ts');setToken('fixture-token');globalThis.fetch=async(path,options)=>{assert.equal(path,'/api/v1/analytics/export?type=FOOD');assert.equal(options.headers.Authorization,'Bearer fixture-token');return new Response('center,count\nFictional,1',{headers:{'content-type':'text/csv'}})};assert.equal(await apiText('/analytics/export?type=FOOD'),'center,count\nFictional,1');globalThis.fetch=async()=>new Response('{}',{headers:{'content-type':'application/json'}});await assert.rejects(apiText('/analytics/export'),/Unexpected export format/);globalThis.fetch=async()=>new Response('forbidden',{status:403});await assert.rejects(apiText('/analytics/export'),/403/);setToken('')});

test('finance decimal amounts are exact positive strings and display without binary rounding', async()=>{
 const {validMoney,moneyDisplay,campaignProgress}=await import('../src/finance-helpers.ts');
 assert.equal(validMoney('0.00'),false); assert.equal(validMoney('000.00'),false); assert.equal(validMoney('1.001'),false); assert.equal(validMoney('1e3'),false); assert.equal(validMoney('-1'),false); assert.equal(validMoney('9999999999999999.99'),true);
 assert.equal(moneyDisplay('9999999999999999.99'),'PKR 9,999,999,999,999,999.99');
 assert.equal(moneyDisplay('-0.10'),'PKR -0.10'); assert.equal(moneyDisplay(null),'—');
 assert.deepEqual(campaignProgress('9000000000000000.00','9999999999999999.99'),{percent:'90',meter:90});
 assert.deepEqual(campaignProgress('120.00','100.00'),{percent:'120',meter:100});
 assert.equal(campaignProgress('10.00','0.00'),null);
});
test('finance CSV escapes commas, quotes and formula prefixes while retaining exact negative decimals',async()=>{
 const {financeCsv}=await import('../src/finance-helpers.ts');
 const output=financeCsv([['Month','Balance'],['2026-12','-0.10'],['=SUM(A1:A2)','x,"y"'],[' @malicious','10.00']]);
 assert.match(output,/"2026-12","-0.10"/); assert.match(output,/"'=SUM\(A1:A2\)","x,""y"""/); assert.match(output,/"' @malicious","10.00"/);
});

test('monthly chart uses exact decimal magnitudes on one scale including negative reversals',async()=>{
 const {monthlyBarRatios}=await import('../src/finance-helpers.ts');
 const got=monthlyBarRatios([{donations:'9999999999999999.99',expenses:'4999999999999999.99'},{donations:'-1999999999999999.99',expenses:'0.00'}]);
 assert.deepEqual(got,[[{negative:false,percent:100},{negative:false,percent:49.99}],[{negative:true,percent:19.99},{negative:false,percent:0}]]);
 assert.deepEqual(monthlyBarRatios([{donations:'0.00',expenses:'0.00'}]),[[{negative:false,percent:0},{negative:false,percent:0}]]);
 assert.deepEqual(monthlyBarRatios([{donations:'missing',expenses:'0.01'}]),[[{negative:null,percent:null},{negative:false,percent:100}]]);
});

test('hosted API origin rejects credentials, paths, unencrypted and misleading alternate origins',async()=>{
 const {validateApiOrigin}=await import('../src/api.ts');
 assert.equal(validateApiOrigin(undefined),'');assert.equal(validateApiOrigin('https://api.example.test'),'https://api.example.test');
 for(const bad of ['http://api.example.test','https://api.example.test/path','https://api.example.test/','https://user:secret@api.example.test','https://api.example.test?query=1','https://api.example.test#fragment','//api.example.test'])assert.throws(()=>validateApiOrigin(bad),/origin/i);
});
test('successful HTML or malformed JSON cannot be accepted as a successful API operation',async()=>{
 globalThis.fetch=async()=>new Response('<html>SPA fallback</html>',{headers:{'content-type':'text/html'}});
 await assert.rejects(api('/health'),/Unexpected API response/);
 globalThis.fetch=async()=>new Response('{malformed',{headers:{'content-type':'application/json'}});
 await assert.rejects(api('/health'),/Unexpected API response/);
});

test('Urdu interface catalog translates known labels without changing unknown names, records or English',async()=>{
 const {localizeUiLabel}=await import('../src/ui-copy.ts');
 assert.equal(localizeUiLabel('Khidmat Intelligence Engine',true),'خدمت کا ذہین نظام');
 assert.equal(localizeUiLabel('Match score',true),'مماثلت کا اسکور');
 assert.equal(localizeUiLabel('Requested',true),'درخواست کردہ');
 assert.equal(localizeUiLabel('Requests',false),'Requests');
 assert.equal(localizeUiLabel('Saira Demo',true),'Saira Demo');
 assert.equal(localizeUiLabel('constructor',true),'constructor');
});

test('Vercel public demo uses same-origin API proxy only with exact approved backend',async()=>{
 const {resolveApiEndpoint}=await import('../src/api.ts');
 const direct={VITE_PUBLIC_DEMO:'true',VITE_API_ORIGIN:'https://khidmat-ai-pakistan-api.vercel.app'};
 const proxy={...direct,VITE_PUBLIC_API_PROXY:'true'};
 assert.equal(resolveApiEndpoint('/public/demo',proxy),'/api/v1/public/demo');
 assert.equal(resolveApiEndpoint('/auth/login',proxy),'/api/v1/auth/login');
 assert.equal(resolveApiEndpoint('/analytics/demand-map?type=FOOD',proxy),'/api/v1/analytics/demand-map?type=FOOD');
 assert.equal(resolveApiEndpoint('/health',direct),'https://khidmat-ai-pakistan-api.vercel.app/api/v1/health');
 assert.equal(resolveApiEndpoint('/health',{}),'/api/v1/health');
 assert.throws(()=>resolveApiEndpoint('/health',{...proxy,VITE_API_ORIGIN:'https://untrusted.example'}),/approved/);
 assert.throws(()=>resolveApiEndpoint('/health',{...proxy,VITE_PUBLIC_DEMO:'false'}),/approved/);
 assert.throws(()=>resolveApiEndpoint('//untrusted.example',proxy),/Invalid/);
});


test('public access deadline is bounded, route-specific, excludes private builds and never auto-retries',async()=>{
 const {accessDeadlineFor,ApiDeadlineError}=await import('../src/api.ts');
 assert.equal(accessDeadlineFor('/public/demo',true),35000);assert.equal(accessDeadlineFor('/auth/login',true),35000);assert.equal(accessDeadlineFor('/public/demo',false),undefined);assert.equal(accessDeadlineFor('/auth/login',false),undefined);assert.equal(accessDeadlineFor('/requests',true),undefined);
 let calls=0;globalThis.fetch=async(path,options)=>{calls++;assert.ok(options.signal);return await new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')),{once:true}));};
 await assert.rejects(api('/public/demo',undefined,undefined,25),ApiDeadlineError);assert.equal(calls,1);
 globalThis.fetch=async()=>new Response(JSON.stringify({enabled:true}),{headers:{'content-type':'application/json'}});assert.deepEqual(await api('/public/demo',undefined,undefined,500),{enabled:true});
});
test('public deadline covers stalled JSON bodies and does not hide ordinary status errors',async()=>{
 const {ApiDeadlineError}=await import('../src/api.ts');
 globalThis.fetch=async(path,options)=>({ok:true,status:200,headers:new Headers({'content-type':'application/json'}),json:()=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')),{once:true}))});
 await assert.rejects(api('/auth/login',{},undefined,25),ApiDeadlineError);
 globalThis.fetch=async()=>new Response(JSON.stringify({message:'Invalid credentials'}),{status:401,headers:{'content-type':'application/json'}});
 await assert.rejects(api('/auth/login',{},undefined,500),/Invalid credentials/);
});


test('public center locator searches only recorded names or areas literally, bounded and case insensitive',async()=>{const {filterRecordedCenters}=await import('../src/public-center-locator.ts');const data=[{id:'a',name:'Gulshan Learning Center',area:'Gulshan-e-Iqbal'},{id:'b',name:'Korangi Outreach',area:'Korangi'}];assert.deepEqual(filterRecordedCenters(data,'  GULSHAN '),[data[0]]);assert.deepEqual(filterRecordedCenters(data,'korangi'),[data[1]]);assert.deepEqual(filterRecordedCenters(data,'[.*]'),[]);assert.equal(data.length,2)});
test('center reference distances are bounded, ordered, ignore invalid coordinates and exclude reference',async()=>{const {recordedPosition,nearbyRecordedCenters}=await import('../src/public-center-locator.ts');const data=[{id:'a',name:'A',latitude:'24.90',longitude:'67.10'},{id:'b',name:'B',latitude:24.91,longitude:67.10},{id:'c',name:'C',latitude:25.0,longitude:67.2},{id:'x',name:'X',latitude:null,longitude:67}];assert.equal(recordedPosition(data[3]),null);assert.equal(recordedPosition({id:'bad',name:'bad',latitude:' ',longitude:67}),null);assert.equal(recordedPosition({id:'bad',name:'bad',latitude:100,longitude:67}),null);const got=nearbyRecordedCenters(data,'a');assert.deepEqual(got.map(x=>x.center.id),['b','c']);assert.ok(got[0].km>1&&got[0].km<1.2);assert.deepEqual(nearbyRecordedCenters(data,'foreign'),[])});


test('public demo report exports only fresh aggregate counters and rejects mismatched or incomplete totals',async()=>{
 const {demoReport}=await import('../src/demo-report.ts');
 const overview={totalRequests:18,totalBeneficiaries:18,pending:9,approved:6,delivered:3,duplicateCases:3,byType:[{type:'MEDICAL',count:6},{type:'FOOD',count:6,privateName:'not-for-export'},{type:'RATION',count:6}],byStatus:[{status:'PENDING',count:9},{status:'APPROVED',count:6},{status:'DELIVERED',count:3},{status:'ALLOCATED',count:0},{status:'REJECTED',count:0}],privateField:'not-for-export'};
 const snapshot={overview,beneficiaries:[{name:'not-for-export'}],privateNotes:'not-for-export'};
 const date=new Date('2027-01-01T00:00:00Z');
 const csv=demoReport(snapshot,date);
 assert.match(csv,/Fictional read-only portfolio demo/);
 assert.match(csv,/"Total requests","18"/);
 assert.match(csv,/"Assistance category","FOOD","6"/);
 assert.doesNotMatch(csv,/not-for-export/);
 assert.equal(demoReport({overview:{...overview,totalRequests:19}},date),null);
 assert.equal(demoReport({overview:{...overview,byType:[{type:'=unsafe',count:18}]}},date),null);
 assert.equal(demoReport({overview:{...overview,byStatus:[...overview.byStatus,{status:'PENDING',count:9}]}},date),null);
 assert.equal(demoReport({overview:{...overview,pending:'9'}},date),null);
 assert.equal(demoReport(snapshot,new Date('bad')),null);
});
