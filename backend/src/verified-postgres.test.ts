import {test} from 'node:test';
import assert from 'node:assert/strict';
import {approvedProxyConfig,assertDirectProof,assertVerifiedPostgresTLS,APPROVED_NEON_DIRECT_HOST} from './verified-postgres';
const host=APPROVED_NEON_DIRECT_HOST;
const url='postgresql://demo:private-fictional@'+host+'/khidmat_public_demo?sslmode=require&sslaccept=strict';
function config(fn:()=>unknown){
 const previous={...process.env};
 try{Object.assign(process.env,{NODE_ENV:'production',KHIDMAT_PUBLIC_DEMO:'true',KHIDMAT_NEON_PROXY_TLS:'true',KHIDMAT_DEMO_DB_HOST:host,DATABASE_URL:url});delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;return fn();}
 finally{for(const k of Object.keys(process.env))if(!(k in previous))delete process.env[k];Object.assign(process.env,previous);}
}
test('Neon direct certificate proof configuration is exact and opt-in',()=>config(()=>{
 const c=approvedProxyConfig(new URL(url));assert.equal(c.ssl.rejectUnauthorized,true);assert.equal(c.ssl.servername,host);
 for(const bad of [url.replace(host,'unknown.neon.tech'),url.replace(host,host.replace('.c-7','-pooler.c-7')),url.replace('khidmat_public_demo','otherdb'),url.replace('strict','accept_invalid_certs'),url+'&sslcert=untrusted',url.replace(host,host+':5433'),url+'&host=somewhere'])assert.throws(()=>approvedProxyConfig(new URL(bad)));
 process.env.KHIDMAT_NEON_PROXY_TLS='false';assert.throws(()=>approvedProxyConfig(new URL(url)));
}));
test('TLS evidence fails for plaintext, unauthorized and mismatched authenticated identity',()=>{
 const expected={database:'khidmat_public_demo',user:'demo'};
 const row={database:expected.database,role:'demo',ssl:false};
 assert.doesNotThrow(()=>assertDirectProof({encrypted:true,authorized:true},[row],expected));
 for(const socket of [{encrypted:false,authorized:true},{encrypted:true,authorized:false},null])assert.throws(()=>assertDirectProof(socket,[row],expected));
 for(const rows of [[],[row,row],[{...row,role:'owner'}],[{...row,database:'other'}]])assert.throws(()=>assertDirectProof({encrypted:true,authorized:true},rows,expected));
});
test('ordinary strict TLS succeeds; no proxy proof silently downgrades missing or wrong identity',async()=>{
 const prev=process.env.DATABASE_URL;process.env.DATABASE_URL=url;
 try{
 const rows=(r:unknown)=>({$queryRaw:async()=>r} as any);
 await assertVerifiedPostgresTLS(rows([{ssl:true,database:'khidmat_public_demo',role:'demo'}]));
 await assert.rejects(()=>assertVerifiedPostgresTLS(rows([])));
 await assert.rejects(()=>assertVerifiedPostgresTLS(rows([{ssl:true,database:'khidmat_public_demo',role:'owner'}])));
 await assert.rejects(()=>assertVerifiedPostgresTLS(rows([{ssl:false,database:'khidmat_public_demo',role:'demo'}])));
 }finally{if(prev===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=prev;}
});
