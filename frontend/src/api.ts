type PublicBuildEnv={VITE_API_ORIGIN?:string;VITE_PUBLIC_DEMO?:string;VITE_PUBLIC_API_PROXY?:string};
const env=(import.meta as ImportMeta&{env?:PublicBuildEnv}).env||{};
/** An optional hosted origin is public configuration, never credentials. Local Vite keeps same-origin proxying. */
export function validateApiOrigin(raw:unknown):string {
 if(raw===undefined||raw==='')return '';
 if(typeof raw!=='string')throw new Error('Invalid API origin configuration.');
 let u:URL;try{u=new URL(raw)}catch{throw new Error('Invalid API origin configuration.')}
 if(u.protocol!=='https:'||u.hostname==='localhost'||u.hostname==='[::1]'||/^127\./.test(u.hostname)||u.username||u.password||u.pathname!=='/'||u.search||u.hash||raw!==u.origin)throw new Error('Hosted API origin must be an exact HTTPS origin.');
 return u.origin;
}
export const publicDemoBuild=env.VITE_PUBLIC_DEMO==='true';
/** Only Vercel's explicitly enabled hosted build uses a fixed same-origin reverse proxy. */
export function resolveApiEndpoint(path:string,config:PublicBuildEnv):string {
 if(!path.startsWith('/')||path.startsWith('//')||path.includes('\\'))throw new Error('Invalid API request path.');
 const origin=validateApiOrigin(config.VITE_API_ORIGIN), hosted=config.VITE_PUBLIC_DEMO==='true', proxy=config.VITE_PUBLIC_API_PROXY==='true';
 if(hosted&&!origin)throw new Error('Hosted demo API origin is not configured.');
 if(proxy&&(!hosted||origin!=='https://khidmat-ai-pakistan-api.vercel.app'))throw new Error('Public API proxy requires the approved hosted backend.');
 return (proxy?'':origin)+'/api/v1'+path;
}
function endpoint(path:string){return resolveApiEndpoint(path,env)}
let token=sessionStorage.getItem('khidmat-session')||'';
export function setToken(value:string){token=value;value?sessionStorage.setItem('khidmat-session',value):sessionStorage.removeItem('khidmat-session')}
export function hasToken(){return !!token}
/** The hosted public function has a 30-second server limit. A stalled network must not hold
 * the Judge access card or sign-in controls indefinitely. Never auto-retry a login. */
export const PUBLIC_ACCESS_TIMEOUT_MS=35_000;
export function accessDeadlineFor(path:string,hosted:boolean):number|undefined {
 return hosted&&(path==='/public/demo'||path==='/auth/login')?PUBLIC_ACCESS_TIMEOUT_MS:undefined;
}
export class ApiDeadlineError extends Error {
 constructor(){super('Service response timed out. Please retry.');this.name='ApiDeadlineError';}
}
export async function api<T=any>(path:string,body?:unknown,method?:string,deadlineMs=accessDeadlineFor(path,publicDemoBuild)):Promise<T>{
 const deadline=deadlineMs===undefined?undefined:new AbortController();
 const timer=deadline?setTimeout(()=>deadline.abort(),deadlineMs):undefined;
 try{
  const res=await fetch(endpoint(path),{cache:'no-store',method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{}),...(deadline?{signal:deadline.signal}:{})});
  const isJson=/(^|\s|;)application\/(?:[\w.+-]+\+)?json(?:\s|;|$)/i.test(res.headers.get('content-type')||'');
  const data=isJson?await res.json().catch(()=>null):null;
  if(deadline?.signal.aborted)throw new ApiDeadlineError();
  if(!res.ok)throw new Error(Array.isArray(data?.message)?data.message.join(', '):typeof data?.message==='string'?data.message:('Request failed ('+res.status+')'));
  if(!isJson||data===null||typeof data!=='object')throw new Error('Unexpected API response. Check service connectivity.');
  return data as T;
 }catch(error){if(deadline?.signal.aborted)throw new ApiDeadlineError();throw error;}
 finally{if(timer!==undefined)clearTimeout(timer);}
}
export function rows(value:any):any[]{return Array.isArray(value)?value:Array.isArray(value?.items)?value.items:[]}
export function errorText(e:unknown){return e instanceof Error?e.message:'Unable to complete the request.'}
export async function apiText(path:string):Promise<string>{
 const res=await fetch(endpoint(path),{cache:'no-store',headers:token?{Authorization:'Bearer '+token}:{}});
 if(!res.ok)throw new Error('Export failed ('+res.status+')');
 if(!(res.headers.get('content-type')||'').includes('text/csv'))throw new Error('Unexpected export format');
 return await res.text();
}
