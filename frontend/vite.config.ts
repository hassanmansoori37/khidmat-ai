import {defineConfig, loadEnv, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Keep the established local previews on loopback. Hosted builds are explicitly fictional-only.
const processEnv=(globalThis as typeof globalThis & {process?:{env?:Record<string,string|undefined>}}).process?.env;
const apiPort=processEnv?.KHIDMAT_API_PORT==='5371'?5371:processEnv?.KHIDMAT_API_PORT==='5361'?5361:5341;
const proxy={'/api':{target:'http://127.0.0.1:'+apiPort,changeOrigin:true}};

function exactHttpsOrigin(value: string|undefined) {
 if (!value) throw new Error('Public demo build requires VITE_API_ORIGIN with the approved HTTPS API origin.');
 let url: URL;
 try {url=new URL(value);} catch {throw new Error('Invalid public demo API origin.');}
 if(url.protocol!=='https:'||url.origin!==value||url.username||url.password||url.hostname==='localhost'||url.hostname==='[::1]'||/^127\./.test(url.hostname))throw new Error('VITE_API_ORIGIN must be one exact non-loopback HTTPS origin with no credentials, path, slash, query or fragment.');
 return url.origin;
}
function publicDemoCsp(apiOrigin:string):Plugin {
 const content=["default-src 'self'","script-src 'self'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https://tile.openstreetmap.org","font-src 'self'",`connect-src 'self' ${apiOrigin}`,"object-src 'none'","base-uri 'self'","form-action 'self'","frame-src 'none'"].join('; ');
 // Meta CSP is build-specific, so connect-src can pin the actual external API. Vercel separately sets frame denial headers.
 return {name:'khidmat-public-demo-csp',transformIndexHtml(){return [{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content},injectTo:'head-prepend'}]}};
}
export default defineConfig(({command,mode})=>{
 const env=loadEnv(mode,'.','VITE_');
 const hosted=env.VITE_PUBLIC_DEMO==='true';
 if(command==='build'&&(processEnv?.VERCEL==='1'||processEnv?.KHIDMAT_REQUIRE_PUBLIC_DEMO==='1')&&!hosted)throw new Error('Vercel builds require VITE_PUBLIC_DEMO=true. The private local workflow is not a hosted target.');
 if(env.VITE_PUBLIC_DEMO!==undefined&&!['true','false'].includes(env.VITE_PUBLIC_DEMO))throw new Error('Invalid VITE_PUBLIC_DEMO flag.');
 if(env.VITE_API_ORIGIN&&!hosted)throw new Error('External API origin allowed only for fictional public demo mode.');
 const useProxy=env.VITE_PUBLIC_API_PROXY==='true';
 if(env.VITE_PUBLIC_API_PROXY!==undefined&&!['true','false'].includes(env.VITE_PUBLIC_API_PROXY))throw new Error('Invalid public API proxy flag.');
 if(useProxy&&(!hosted||env.VITE_API_ORIGIN!=='https://khidmat-ai-pakistan-api.vercel.app'))throw new Error('Public API proxy requires approved hosted backend.');
 const hostedPlugin=hosted?publicDemoCsp(exactHttpsOrigin(env.VITE_API_ORIGIN)):null;
 return {plugins:[react(),tailwind(),hostedPlugin],server:{host:'127.0.0.1',port:5340,strictPort:true,proxy},preview:{host:'127.0.0.1',port:5340,strictPort:true,proxy}};
});
