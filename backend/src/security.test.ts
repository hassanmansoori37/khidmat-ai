import {test} from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {claims,authToken,validLogin,passwordHash,passwordMatches,scopedUser,isPublic,isJudgeRoute,JUDGE_ORG,validSecret} from './security';
const secret='isolated-test-0123456789-abcdefgh-ABCDEFG';
const u={id:'one',organizationId:'org-a',role:'ADMIN',active:true,sessionVersion:2};
test('JWT is bound to issuer, audience, organization and session version',()=>{
 const p=claims(authToken(u,secret),secret);assert.deepEqual(p,{id:'one',org:'org-a',version:2});
 assert.equal(claims(jwt.sign({sub:'one'},secret,{algorithm:'HS256'}),secret),null);
 assert.equal(claims(authToken(u,secret),'incorrect'),null);
 assert.equal(scopedUser(u,p!),true);assert.equal(scopedUser({...u,sessionVersion:3},p!),false);assert.equal(scopedUser({...u,organizationId:'org-b'},p!),false);
 assert.equal(scopedUser({...u,active:false},p!),false);
});
test('judge account cannot confer privileges and public routes bind method',()=>{
 assert.equal(scopedUser({...u,organizationId:JUDGE_ORG},{org:JUDGE_ORG,version:2}),false);
 assert.equal(scopedUser({...u,role:'DEMO_VIEWER'},{org:'org-a',version:2}),false);
 assert.equal(isJudgeRoute('GET','/api/v1/analytics/overview'),true);
 for(const route of ['/api/v1/requests','/api/v1/beneficiaries','/api/v1/duplicates','/api/v1/finance/overview'])assert.equal(isJudgeRoute('GET',route),true);
 for(const route of ['/api/v1/audit','/api/v1/ai/copilot','/api/v1/analytics/export'])assert.equal(isJudgeRoute('GET',route),false);
 assert.equal(isJudgeRoute('POST','/api/v1/forecasts'),false);
 assert.equal(isPublic('POST','/api/v1/health'),false);assert.equal(isPublic('GET','/api/v1/health'),true);
});
test('malformed input rejected; password hash handled safely and weak key rejected',async()=>{
 assert.equal(validLogin({email:'bad',password:'12345678'}),false);
 assert.equal(validLogin({email:'a@example.com',password:'12345678',role:'ADMIN'}),false);
 assert.equal(validLogin({email:'a@example.com',password:'12345678'}),true);
 const h=await passwordHash('fictional-pass');assert.equal(await passwordMatches('fictional-pass',h),true);
 assert.equal(await passwordMatches('bad-password',h),false);assert.equal(await passwordMatches('x','corrupt'),false);
 assert.equal(validSecret('a'.repeat(40)),false);assert.equal(validSecret(secret),true);
});
