import test from 'node:test';
import assert from 'node:assert/strict';
import {requireLocalConfig,hostedRouteAllowed,scopedUser,JUDGE_ORG,isJudgeRoute} from './security';
import {judgeBeneficiary,judgeRequest,judgeDuplicate,hostedReadOnly} from './hosted-demo';
const demoEnv={NODE_ENV:'production',KHIDMAT_PUBLIC_DEMO:'true',KHIDMAT_DEMO_DB_HOST:'db.example.invalid',KHIDMAT_PUBLIC_ORIGIN:'https://demo.example.invalid',DATABASE_URL:'postgresql://fictional:dummy@db.example.invalid/khidmat_public_demo?sslmode=require&sslaccept=strict',JWT_SECRET:'fictional-test-strong-0123456789-abcdef',PORT:'5371'};
function withEnv(changes:Record<string,string|undefined>,fn:()=>void){const old={...process.env};try{for(const [k,v] of Object.entries(changes)){if(v===undefined)delete process.env[k];else process.env[k]=v;}fn()}finally{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old)}}
test('hosted mode requires exact dedicated database, approved host, verified TLS and HTTPS origin',()=>{
 withEnv({...demoEnv,GEMINI_API_KEY:undefined,KHIDMAT_JUDGE_DEMO:undefined},()=>assert.equal(requireLocalConfig(),5371));
 for(const change of [{DATABASE_URL:demoEnv.DATABASE_URL.replace('khidmat_public_demo','khidmat_ai')},{DATABASE_URL:demoEnv.DATABASE_URL.replace('strict','accept_invalid_certs')},{DATABASE_URL:demoEnv.DATABASE_URL+'&host=/tmp'},{DATABASE_URL:demoEnv.DATABASE_URL+'&sslaccept=accept_invalid_certs'},{KHIDMAT_DEMO_DB_HOST:'wrong.invalid'},{KHIDMAT_PUBLIC_ORIGIN:'http://demo.example.invalid'},{GEMINI_API_KEY:'fake-fixture-key'},{NODE_ENV:'test'},{KHIDMAT_PUBLIC_DEMO:'false'}])withEnv({...demoEnv,GEMINI_API_KEY:undefined,KHIDMAT_JUDGE_DEMO:undefined,KHIDMAT_LOCAL_PRODUCTION:undefined,...change},()=>assert.throws(requireLocalConfig));
});
test('host mode denies all non-judge identities even if mistakenly present',()=>{
 withEnv(demoEnv,()=>{assert.equal(scopedUser({organizationId:'other',role:'ADMIN',active:true,sessionVersion:0},{org:'other',version:0}),false);assert.equal(scopedUser({organizationId:JUDGE_ORG,role:'DEMO_VIEWER',active:true,sessionVersion:0},{org:JUDGE_ORG,version:0}),true)});
});
test('hosted allowlist accepts public login only POST and explicit GET judge paths',()=>{
 for(const p of ['/api/v1/public/apply','/api/v1/public/track','/api/v1/finance/donations','/api/v1/finance/donations/x/reverse','/api/v1/ai/intake/extract','/api/v1/ai/copilot','/api/v1/requests/x/allocate'])assert.equal(hostedRouteAllowed('POST',p),false);
 assert.equal(hostedRouteAllowed('POST','/api/v1/auth/login'),true);
 for(const p of ['/api/v1/finance/overview','/api/v1/finance/donors/abc-123','/api/v1/requests','/api/v1/analytics/demand-map'])assert.equal(isJudgeRoute('GET',p),true);
 for(const p of ['/api/v1/audit','/api/v1/analytics/export','/api/v1/finance/donors/abc/extra','/api/v1/requests/123/recommendations'])assert.equal(hostedRouteAllowed('GET',p),false);
 withEnv(demoEnv,()=>{let status=0,called=false;const res={status:(x:number)=>{status=x;return res},json:()=>{}};hostedReadOnly({method:'POST',path:'/api/v1/public/apply'},res,()=>{called=true});assert.equal(status,403);assert.equal(called,false)});
});
test('judge welfare projections never include submitted contact, notes, QR, tracking hash or reviewer',()=>{
 const b={id:'fixture',name:'Fictional person',locality:'Demo',householdSize:2,phone:'PRIVATE_PHONE',secret:'PRIVATE_SECRET'};
 const req={id:'request',reference:'JUDGE-1',type:'FOOD',quantity:1,status:'PENDING',notes:'PRIVATE_NOTE',trackingHash:'PRIVATE_HASH',allocation:{token:'PRIVATE_TOKEN'},beneficiary:b,location:{id:'loc',name:'Demo center',area:'Demo',privateField:'PRIVATE_FIELD'}};
 const dup={id:'d',score:50,status:'NEEDS_REVIEW',reasons:['Similar name','PRIVATE_NOTE'],beneficiary:b,candidate:b,reviewer:'PRIVATE_REVIEWER',decisionReason:'PRIVATE_REASON'};
 for(const view of [judgeBeneficiary(b),judgeRequest(req),judgeDuplicate(dup)])assert.doesNotMatch(JSON.stringify(view),/PRIVATE_/);
});
