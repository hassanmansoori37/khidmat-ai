'use strict';
// Dedicated hosted-only Vercel adapter. Do not use with a private staff database.
let initialization;
function routeUrl(raw) {
  if(typeof raw!=='string'||raw.length>2048)throw Error('Invalid route');
  const url=new URL(raw,'https://internal.invalid');
  const routes=url.searchParams.getAll('__khidmatRoute');
  let path;
  if(url.pathname.startsWith('/api/v1/')){
    path=url.pathname.slice('/api/v1/'.length);
    if(routes.length&&(routes.length!==1||routes[0]!==path))throw Error('Ambiguous route');
  }else if(url.pathname==='/api/index'&&routes.length===1)path=routes[0];
  else throw Error('Invalid route');
  if(!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(path))throw Error('Invalid route');
  url.searchParams.delete('__khidmatRoute');
  const search=url.searchParams.toString();
  return '/api/v1/'+path+(search?'?'+search:'');
}
function respond(res,status,message) {
  res.statusCode=status;
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.end(JSON.stringify({statusCode:status,message}));
}
async function handler(req,res){
  if(process.env.KHIDMAT_PUBLIC_DEMO!=='true'||process.env.NODE_ENV!=='production'||process.env.KHIDMAT_DEMO_BOOTSTRAP==='true')
    return respond(res,503,'Public demo unavailable');
  try{
    req.url=routeUrl(req.url);
    if(req.query&&typeof req.query==='object') delete req.query.__khidmatRoute;
  }catch{return respond(res,404,'Route unavailable')}
  // Public login has only 2 fields. Refuse oversized bodies before reaching Nest.
  if(req.method==='POST'&&Number(req.headers['content-length']||0)>4096)return respond(res,413,'Request too large');
  try{
    initialization??=(async()=>{const {createApplication}=require('../dist/main.js');const app=await createApplication();await app.init();return app.getHttpAdapter().getInstance()})();
    const express=await initialization;
    return express(req,res);
  }catch{
    return respond(res,503,'Public demo unavailable');
  }
}
module.exports=handler;
module.exports.routeUrl=routeUrl;
