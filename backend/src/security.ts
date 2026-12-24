import {approvedProxyConfig} from './verified-postgres';
import {randomBytes, randomUUID, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {HttpException, ArgumentsHost, Catch, ExceptionFilter} from '@nestjs/common';
import jwt from 'jsonwebtoken';
const derive=promisify(scrypt);
export const JUDGE_ORG='khidmat-judge-demo';
export const JUDGE_EMAIL='judge@khidmat.example';
// Deliberately public read-only fictional account, NEVER a privileged credential.
export const JUDGE_PASSWORD='Judge-Demo-View-2026';
export const ROLES=['ADMIN','INTAKE','VERIFIER','DISTRIBUTION','DEMO_VIEWER'];
export const ISSUER='khidmat-local-api', AUDIENCE='khidmat-staff';
const publicRoutes=new Set(['GET /api/v1/health','GET /api/v1/public/locations','GET /api/v1/public/demo','POST /api/v1/auth/login','POST /api/v1/public/apply','POST /api/v1/public/track']);
const judgeRoutes=new Set(['/api/v1/auth/me','/api/v1/locations','/api/v1/analytics/overview','/api/v1/analytics/demand-map','/api/v1/analytics/command-center','/api/v1/forecasts','/api/v1/inventory']);
export const isPublic=(method:string,path:string)=>publicRoutes.has(method+' '+path);
for(const path of ['/requests','/beneficiaries','/duplicates','/inventory/movements','/finance/overview','/finance/funds','/finance/donors','/finance/campaigns','/finance/donations','/finance/expenses','/finance/ledger'])judgeRoutes.add('/api/v1'+path);
export const isJudgeRoute=(method:string,path:string)=>method==='GET'&&(judgeRoutes.has(path)||/^\/api\/v1\/finance\/donors\/[A-Za-z0-9_-]{1,100}$/.test(path));
export function publicDemoMode(){return process.env.KHIDMAT_PUBLIC_DEMO==='true'}
const hostedPublic=new Set(['GET /api/v1/health','GET /api/v1/public/locations','GET /api/v1/public/demo','POST /api/v1/auth/login']);
export const hostedRouteAllowed=(method:string,path:string)=>hostedPublic.has(method+' '+path)||isJudgeRoute(method,path);
export function hostedPublicOrigin(){
 const origin=process.env.KHIDMAT_PUBLIC_ORIGIN||'';
 let u:URL;try{u=new URL(origin)}catch{throw new Error('Public demo HTTPS origin required')}
 if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password||['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw new Error('Exact public HTTPS origin required');
 return origin;
}
export function judgeEnabled(){return (publicDemoMode()||process.env.NODE_ENV!=='production')&&process.env.KHIDMAT_JUDGE_DEMO!=='disabled';}
export function validSecret(value:unknown):value is string{return typeof value==='string'&&value.length>=32&&new Set(value).size>=10&&!/^(change.?me|replace.?me|example|password|secret|your.?secret)/i.test(value);}
export function authToken(user:{id:string;organizationId:string;sessionVersion:number;role:string},secret:string){
 return jwt.sign({sub:user.id,org:user.organizationId,sv:user.sessionVersion},secret,{algorithm:'HS256',issuer:ISSUER,audience:AUDIENCE,jwtid:randomUUID(),expiresIn:user.role==='DEMO_VIEWER'?'30m':'2h'});
}
export function claims(token:string,secret:string){if(token.length>4096)return null;try{
 const p=jwt.verify(token,secret,{algorithms:['HS256'],issuer:ISSUER,audience:AUDIENCE,clockTolerance:5});
 return typeof p==='object'&&typeof p.sub==='string'&&typeof p.org==='string'&&Number.isSafeInteger(p.sv)&&typeof p.jti==='string'&&typeof p.exp==='number'?{id:p.sub,org:p.org,version:p.sv}:null;
}catch{return null;}}
export function validLogin(b:unknown):b is {email:string;password:string}{
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 const v=b as Record<string,unknown>;
 return Object.keys(v).every(k=>k==='email'||k==='password')&&typeof v.email==='string'&&v.email.length<=150&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())&&typeof v.password==='string'&&v.password.length>=8&&v.password.length<=200;
}
export async function passwordMatches(password:string,stored:unknown){
 const valid=typeof stored==='string'&&/^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(stored);
 const [salt,hash]=valid?(stored as string).split(':'):['0'.repeat(32),'0'.repeat(128)];
 const derived=await derive(password,salt,64) as Buffer;
 return valid&&timingSafeEqual(derived,Buffer.from(hash,'hex'));
}
export async function passwordHash(password:string){const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,64) as Buffer;return salt+':'+key.toString('hex');}
export function scopedUser<T extends {organizationId:string;role:string;active:boolean;sessionVersion:number}>(u:T|null, payload:{org:string;version:number}):u is T{
 return !!u&&u.active&&(!publicDemoMode()||u.role==='DEMO_VIEWER'&&u.organizationId===JUDGE_ORG)&&u.organizationId===payload.org&&u.sessionVersion===payload.version&&ROLES.includes(u.role)&&((u.role==='DEMO_VIEWER')===(u.organizationId===JUDGE_ORG))&&(u.role!=='DEMO_VIEWER'||judgeEnabled());
}
export function requireLocalConfig(){
 if(!validSecret(process.env.JWT_SECRET))throw new Error('JWT_SECRET must be a strong private random value');
 const port=Number(process.env.PORT||5341);if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid API port');
 const db=new URL(process.env.DATABASE_URL||'');
 if(!['postgres:','postgresql:'].includes(db.protocol)||!db.username||!db.password||db.searchParams.has('host'))throw new Error('Authenticated PostgreSQL connection required');
 if(publicDemoMode()){
  if(process.env.NODE_ENV!=='production'||process.env.KHIDMAT_JUDGE_DEMO==='disabled')throw new Error('Explicit production public demo configuration required');
  hostedPublicOrigin();
  if(process.env.GEMINI_API_KEY)throw new Error('Public demo must not configure a model key');
  const host=process.env.KHIDMAT_DEMO_DB_HOST||'';
  if(!host||host!==db.hostname||db.pathname!=='/khidmat_public_demo')throw new Error('Dedicated approved public-demo database required');
  const allowed=new Set(['sslmode','sslaccept','sslcert','sslrootcert','schema','connection_limit','pool_timeout','connect_timeout','socket_timeout','pgbouncer','statement_cache_size','application_name','channel_binding']);
  if([...db.searchParams.keys()].some(k=>!allowed.has(k)||db.searchParams.getAll(k).length!==1)||db.searchParams.get('sslmode')!=='require'||db.searchParams.get('sslaccept')!=='strict'||(db.searchParams.get('schema')??'public')!=='public')throw new Error('Public demo requires verified PostgreSQL TLS and approved connection options');
  if(process.env.KHIDMAT_NEON_PROXY_TLS==='true')approvedProxyConfig(db);
 }else{
  if(process.env.NODE_ENV==='production'&&process.env.KHIDMAT_LOCAL_PRODUCTION!=='true')throw new Error('Hosted production is not enabled');
  if(!['127.0.0.1','localhost','[::1]'].includes(db.hostname))throw new Error('Only authenticated loopback PostgreSQL is allowed in local release');
 }
 return port;
}
export function requestLog(req:any,res:any,next:()=>void){
 const id=randomUUID(), start=Date.now();res.setHeader('X-Request-Id',id);res.setHeader('Cache-Control','no-store');
 res.on('finish',()=>{if(process.env.KHIDMAT_REQUEST_LOG==='true')console.log(JSON.stringify({event:'http',requestId:id,method:req.method,status:res.statusCode,durationMs:Date.now()-start}));});
 next();
}
@Catch()
export class RedactedExceptionFilter implements ExceptionFilter{
 catch(error:unknown,host:ArgumentsHost){
  const res=host.switchToHttp().getResponse();
  let status=500,message:unknown='Unexpected server error. Contact support with the request ID.';
  if(error instanceof HttpException){status=error.getStatus();const payload=error.getResponse();if(status<500||status===503)message=typeof payload==='string'?payload:(payload as any).message||'Request could not be completed';}
  else if((error as any)?.code==='P2002') {status=409;message='Record already exists';}
  else if((error as any)?.code==='P2003') {status=409;message='Related record is unavailable';}
  else if((error as any)?.code==='P2025') {status=404;message='Record not found';}
  else if((error as any)?.code==='P2034') {status=409;message='Concurrent update; please retry';}
  if(status>=500)console.error(JSON.stringify({event:'api_error',status,requestId:res.getHeader('X-Request-Id')}));
  if(!res.headersSent)res.status(status).json({statusCode:status,message,requestId:res.getHeader('X-Request-Id')});
 }
}
