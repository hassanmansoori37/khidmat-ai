import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('.',import.meta.url));
const origin=process.env.QA_FRONTEND_URL??'http://127.0.0.1:5340';
const {DEMO_PASSWORD}=parseEnv(await readFile(new URL('../backend/.env',import.meta.url),'utf8'));
const profile=root+'.edge-qa-'+Date.now();
const edge='C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const port=9537;
const browser=spawn(edge,['--headless','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
const delay=(ms)=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
let tabs;for(let i=0;i<60;i++){try{tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(tabs?.some(t=>t.type==='page'))break}catch{}await delay(500)}
assert(tabs?.length,'browser debug endpoint unavailable');
socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise((res,rej)=>{socket.addEventListener('open',res,{once:true});socket.addEventListener('error',rej,{once:true})});
let seq=0;const pending=new Map();
socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const {res,rej}=pending.get(m.id);pending.delete(m.id);m.error?rej(new Error(m.error.message)):res(m.result)}});
const cmd=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});socket.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(pending.has(id)){pending.delete(id);rej(new Error(method+' timeout'))}},12000).unref()});
const evalJs=async(expression)=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser expression failed');return r.result.value};
await cmd('Page.enable');
const snapDir=root+'browser-evidence';await mkdir(snapDir,{recursive:true});
const results=[];
async function route(path,width,height){
 await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
 await cmd('Page.navigate',{url:origin+path});
 for(let i=0;i<30;i++){await delay(350);if(await evalJs('document.readyState==="complete" && document.body?.innerText.trim().length>100'))break}
 await delay(600);
 const m=await evalJs('({path:location.pathname,title:document.title,textLength:document.body?.innerText.trim().length||0,scroll:document.documentElement.scrollWidth,viewport:window.innerWidth,error:/Something went wrong|This site can.t be reached|Failed to load resource/i.test(document.body?.innerText||"")})');
 assert.equal(m.path,path,'unexpected redirect');assert(m.textLength>100,'page empty');assert(m.scroll<=m.viewport+2,'horizontal overflow');assert(!m.error,'visible error page');
 const capture=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 await writeFile(snapDir+'/'+(path==='/'?'home':path.replaceAll('/','-').slice(1))+'-'+width+'.png',Buffer.from(capture.data,'base64'));
}
async function check(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS',name)}catch(e){results.push({name,status:'FAIL',reason:e.message});console.log('FAIL',name,e.message)}}
for(const [width,height] of [[1440,900],[390,844]])for(const path of ['/','/apply','/track','/privacy','/login'])await check('Public '+path+' '+width,()=>route(path,width,height));
await check('Admin real UI login',async()=>{
 await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await cmd('Page.navigate',{url:origin+'/login'});await delay(1500);
 const email=JSON.stringify('admin@khidmat.example'),pw=JSON.stringify(DEMO_PASSWORD);
 await evalJs(`(()=>{const form=document.querySelector('form');const fields=form?.querySelectorAll('input');const email=form?.querySelector('input[type=email]')||fields?.[0],pass=form?.querySelector('input[type=password]');if(!email||!pass)throw Error('Missing sign-in inputs');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(email,${email});email.dispatchEvent(new Event('input',{bubbles:true}));set.call(pass,${pw});pass.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
 await delay(100);
 await evalJs('document.querySelector("form").requestSubmit()');
 let signed=false;for(let i=0;i<40;i++){await delay(500);signed=await evalJs('location.pathname.startsWith("/staff")');if(signed)break}
 assert(signed,'Admin UI did not enter staff dashboard');
});
for(const [width,height] of [[1440,900],[390,844]])for(const path of ['/staff','/staff/requests','/staff/beneficiaries','/staff/vision','/staff/verify','/staff/predict','/staff/inventory','/staff/distribution','/staff/map','/staff/audit'])await check('Staff '+path+' '+width,()=>route(path,width,height));
console.log(JSON.stringify(results,null,2));if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
}finally{socket?.close();browser.kill();}

