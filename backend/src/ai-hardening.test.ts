import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { assertDemoTenant, DEMO_AI_ORG, DEMO_FORM_SHA256, LocalAiBudget, validateFictionalImage, providerText, parseVisionFields, projectCopilotFacts, extractDemoVision, generateDemoCopilot } from './ai-hardening';

const actor = { id: 'fictional-staff-a', organizationId: DEMO_AI_ORG };
const fixture = readFileSync(resolve(__dirname, '../../demo/fictional-paper-form.png'));
const fixtureBase64 = fixture.toString('base64');
const png = Buffer.from([137,80,78,71,13,10,26,10,0]);
const envelope = (text: string, finishReason = 'STOP') => ({candidates:[{finishReason,content:{parts:[{text:'hidden provider thought',thought:true},{text}]}}]});
const sample = {name:'Fictional Demo',phone:'DEMO-42',locality:'Fictional area',householdSize:4,type:'FOOD',quantity:4,notes:null};
const testKey = 'unit-test-noncredential-placeholder';
async function withFakeConfig(fn:()=>Promise<void>) {
  const key=process.env.GEMINI_API_KEY, model=process.env.GEMINI_MODEL;
  process.env.GEMINI_API_KEY=testKey; process.env.GEMINI_MODEL='test-model';
  try {await fn();} finally {if(key===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=key;if(model===undefined)delete process.env.GEMINI_MODEL;else process.env.GEMINI_MODEL=model;}
}

test('provider access is denied to independent and judge organizations',()=>{
  assert.doesNotThrow(()=>assertDemoTenant(actor));
  for(const org of ['khidmat-judge-demo','other-demo','real'])assert.throws(()=>assertDemoTenant({...actor,organizationId:org}),{name:'ForbiddenException'});
});
test('Vision forwards only byte-exact reviewed fixture and explicit reviewed hash; invalid image rejected',()=>{
  assert.equal(createHash('sha256').update(fixture).digest('hex'),DEMO_FORM_SHA256);
  assert.deepEqual(validateFictionalImage('image/png',fixtureBase64,''),{mime:'image/png',data:fixtureBase64});
  assert.throws(()=>validateFictionalImage('image/png',png.toString('base64'),''),/only sends reviewed fictional/);
  assert.throws(()=>validateFictionalImage('image/jpeg',fixtureBase64,''),/valid PNG/);
  assert.throws(()=>validateFictionalImage('image/png',fixtureBase64+'=',''),/valid PNG/);
  const reviewed=createHash('sha256').update(png).digest('hex');
  assert.doesNotThrow(()=>validateFictionalImage('image/png',png.toString('base64'),reviewed));
});
test('per-actor and per-org minute/day budgets are independent and reset without quota bypass',()=>{
  let now=30_000;
  const limiter=new LocalAiBudget(()=>now,{actorMinute:2,actorDay:3,orgMinute:3,orgDay:4,orgActive:2,totalActive:4});
  const other={...actor,id:'fictional-b'};
  limiter.reserve(actor)(); limiter.reserve(actor)();
  assert.throws(()=>limiter.reserve(actor),/request limit/);
  limiter.reserve(other)();
  assert.throws(()=>limiter.reserve(other),/request limit/);
  now+=60_000;
  limiter.reserve(actor)();
  assert.throws(()=>limiter.reserve(actor),/request limit/);
  assert.throws(()=>limiter.reserve(other),/request limit/);
  limiter.reserve({...other,organizationId:'tenant-two'})();
  now+=86_400_000; limiter.reserve(actor)();
});
test('AI concurrent calls capped per-org and globally, release is idempotent',()=>{
  const limiter=new LocalAiBudget(()=>0,{actorMinute:10,actorDay:20,orgMinute:20,orgDay:30,orgActive:2,totalActive:3});
  const a=limiter.reserve(actor), b=limiter.reserve(actor);
  assert.throws(()=>limiter.reserve(actor),/AI is busy/);
  const c=limiter.reserve({...actor,organizationId:'two'});
  assert.throws(()=>limiter.reserve({...actor,organizationId:'three'}),/AI is busy/);
  a();a(); limiter.reserve(actor)();b();c();
});
test('provider envelope rejects blocked, incomplete, tool, and oversized results without reporting success',()=>{
  assert.equal(providerText(envelope('usable response'),100),'usable response');
  for (const bad of [null,{},envelope('truncated','MAX_TOKENS'),envelope('','STOP'),{...envelope('no'),promptFeedback:{blockReason:'SAFETY'}},{candidates:[{finishReason:'STOP',content:{parts:[{functionCall:{name:'forbidden'}}]}}]}]) assert.throws(()=>providerText(bad,100));
  assert.throws(()=>providerText(envelope('x'.repeat(101)),100));
});
test('Vision fields are allowlisted, strictly typed and bounded, malformed values become explicit null',()=>{
  assert.deepEqual(parseVisionFields(JSON.stringify({...sample,privateInternalNote:'ignored'})),sample);
  const fields=parseVisionFields(JSON.stringify({...sample,name:'x',phone:'x'.repeat(36),householdSize:'4',quantity:-1,type:'FAKE',notes:{unsafe:true},locality:'\u0000bad'}));
  assert.deepEqual(fields,{name:null,phone:null,locality:null,householdSize:null,type:null,quantity:null,notes:null});
  for(const bad of ['[]','null','not json','{"unrelated":1}'])assert.throws(()=>parseVisionFields(bad));
});
test('Copilot projects explicit operational fact fields, strips unexpected identifiers and arbitrary strings',()=>{
  const projected=projectCopilotFacts({overview:{totalRequests:12,userEmail:'private@example.invalid',byType:[{type:'FOOD',count:4,phone:'private'},{type:'PRIVATE',count:2}],byStatus:[{status:'PENDING',count:9},{status:'hidden',count:2}]},centers:[{name:'private center name',center:'private location',byType:[{type:'FOOD',count:2,openQuantity:8,stock:2,shortage:6,id:'private-id'}]}],forecasts:[{center:'Center 1',date:'2026-12-25T00:00:00.000Z',expected:10,available:2,shortage:8,confidence:'NORMAL',method:'private method name'}],omittedCenters:0});
  assert.equal(projected.overview.totalRequests,12);assert.equal(projected.centers[0].byType[0].shortage,6);assert.equal(projected.centers[0].center,'Center 1');
  assert.equal(projected.forecasts[0].expected,10);assert.equal(projected.overview.totalBeneficiaries,null);assert.doesNotMatch(JSON.stringify(projected),/private|PRIVATE|hidden/);
});
test('Vision uses actual request contract with private header and bounded generation; blocks non-reviewed forms before fetch (test double only)',async()=>{
  await withFakeConfig(async()=>{
    let calls=0;
    const fake=async(url:string,options:RequestInit)=>{calls++;assert.match(url,/^https:\/\/generativelanguage.googleapis.com\/v1beta\/models\/test-model:generateContent$/);assert.doesNotMatch(url,/unit-test/);assert.equal((options.headers as Record<string,string>)['x-goog-api-key'],testKey);assert.equal(options.redirect,'error');const body=JSON.parse(String(options.body));assert.equal(body.contents[0].parts[1].inline_data.data,fixtureBase64);assert.equal(body.generationConfig.maxOutputTokens,2048);return new Response(JSON.stringify(envelope(JSON.stringify(sample))));};
    assert.deepEqual(await extractDemoVision(actor,'image/png',fixtureBase64,fake),sample);
    await assert.rejects(extractDemoVision(actor,'image/png',png.toString('base64'),fake),/reviewed fictional/);
    await assert.rejects(extractDemoVision({...actor,organizationId:'other'},'image/png',fixtureBase64,fake),/fictional demonstration/);
    assert.equal(calls,1);
  });
});
test('Copilot strips raw input, and provider errors, invalid or huge responses are honest unavailable errors (test doubles)',async()=>{
  await withFakeConfig(async()=>{
    const copy={...actor,id:'fictional-copilot'};
    const result=await generateDemoCopilot(copy,'Show stock for secret-person-name',{overview:{totalRequests:5,untrustedPrivateField:'private-value'}},async(_url,options)=>{
      assert.doesNotMatch(String(options.body),/secret-person-name|private-value/);assert.match(String(options.body),/stock deficits/);return new Response(JSON.stringify(envelope('Non-binding operational guidance.')));
    });
    assert.equal(result.answer,'Non-binding operational guidance.');assert.equal(result.facts.overview.totalRequests,5);
    await assert.rejects(generateDemoCopilot(copy,'show stock',{},async()=>new Response('provider account confidential details',{status:429})),(err:any)=>err.getStatus()===503 && /HTTP 429/.test(err.message) && !/confidential/.test(err.message));
    await assert.rejects(generateDemoCopilot(copy,'show stock',{},async()=>new Response(JSON.stringify(envelope('cut short','MAX_TOKENS')))),(err:any)=>err.getStatus()===503);
    await assert.rejects(generateDemoCopilot(copy,'show stock',{},async()=>new Response('x'.repeat(130*1024))),(err:any)=>err.getStatus()===503);
    await assert.rejects(generateDemoCopilot(copy,'show stock',{},async()=>{throw new Error('private provider network diagnostic');}),(err:any)=>err.getStatus()===503&&!/private/.test(err.message));
    await assert.rejects(generateDemoCopilot(copy,'show stock',{},async()=>new Response(JSON.stringify(envelope('private@example.invalid')))),(err:any)=>err.getStatus()===503&&!/private@example/.test(err.message));
  });
});

test('missing Gemini configuration fails unavailable without issuing a provider request',async()=>{
  const old=process.env.GEMINI_API_KEY;delete process.env.GEMINI_API_KEY;let calls=0;
  try {await assert.rejects(extractDemoVision(actor,'image/png',fixtureBase64,async()=>{calls++;return new Response();}),/key is not configured/);assert.equal(calls,0);} finally {if(old!==undefined)process.env.GEMINI_API_KEY=old;}
});
