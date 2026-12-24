import 'reflect-metadata';
import { config } from 'dotenv';
config(); config({path:'.env.gemini'});
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Module, Controller, Get, Post, Patch, Body, Param, Req, Query, BadRequestException, UnauthorizedException, ForbiddenException, NotFoundException, ConflictException, ServiceUnavailableException, CanActivate, ExecutionContext, ValidationPipe, Header } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';
import { IsString, IsOptional, IsInt, Min, Max, IsIn, MaxLength, MinLength } from 'class-validator';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import {JUDGE_ORG,JUDGE_EMAIL,JUDGE_PASSWORD,judgeEnabled,isJudgeRoute,isPublic,authToken,claims,validLogin,passwordMatches,scopedUser,requireLocalConfig,requestLog,RedactedExceptionFilter,publicDemoMode,hostedPublicOrigin} from './security';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import {FinanceController} from './finance';
import {assertHostedRuntime,hostedReadOnly,judgeBeneficiary,judgeRequest,judgeDuplicate} from './hosted-demo';
import {writeAudit,decideRequest,decideDuplicate,reserveInventory,recordReservation} from './accountability';
import { assertDemoTenant, extractDemoVision, generateDemoCopilot } from './ai-hardening';
import { aggregateCenters, parseFilters, parseBuffer, citizenTimeline, csvCell, copilotIntent } from './phase2';
const db=new PrismaClient();
const ORG='khidmat-demo';
const types=['FOOD','RATION','MEDICAL'];
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const secret=()=>randomBytes(24).toString('hex');
const pass=(id:string,nonce?:string|null)=>createHmac('sha256',process.env.JWT_SECRET!).update('aid-pass:'+id+(nonce?':'+nonce:'')).digest('hex');
const passExpiry=()=>new Date(Date.now()+48*3600000);
const normalized=(s:string)=>s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');
const include={beneficiary:true,location:true} as const;
type Actor={id:string;name:string;email:string;role:string;organizationId:string};
const view=(r:any)=>{const {trackingHash,...rest}=r;return rest};
const safeUser=(u:any)=>({id:u.id,name:u.name,email:u.email,role:u.role,organizationId:u.organizationId});
function role(u:Actor,...roles:string[]){if(!roles.includes(u.role))throw new ForbiddenException('Insufficient role');}
function requestView(r:any,actor:Actor){const v=view(r);if(actor.role==='DISTRIBUTION'){delete v.notes;delete v.decisionReason;if(v.beneficiary){const {phone,...beneficiary}=v.beneficiary;v.beneficiary=beneficiary;}}return v;}
function requiredString(v:any,label:string,max=300){if(typeof v!=='string'||!v.trim()||v.length>max)throw new BadRequestException(label+' is required or invalid');return v.trim();}
function num(v:any,min:number,max:number){if(!Number.isInteger(v)||v<min||v>max)throw new BadRequestException('Invalid number');return v;}
function validType(t:any){if(!types.includes(t))throw new BadRequestException('Invalid assistance category');return t as string;}
const audit=writeAudit;
export function similarity(a:string,b:string){let x=normalized(a),y=normalized(b);if(!x||!y)return 0;const row=Array.from({length:y.length+1},(_,i)=>i);for(let i=1;i<=x.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=y.length;j++){const old=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(x[i-1]===y[j-1]?0:1));prev=old;}}return 1-row[y.length]/Math.max(x.length,y.length);}
export function duplicateEvidence(a:any,b:any){let score=0;const reasons:string[]=[];const phone=normalized(a.phone||'');if(phone&&phone===normalized(b.phone||'')){score+=55;reasons.push('Matching contact');}const s=similarity(a.name,b.name);if(s>=.85){score+=35;reasons.push('Similar name');}if(normalized(a.locality)===normalized(b.locality)){score+=15;reasons.push('Same locality');}if(a.householdSize===b.householdSize){score+=10;reasons.push('Same household size');}return {score:Math.min(score,100),reasons};}
class LoginDto{@IsString() @MaxLength(150) email!:string;@IsString() @MinLength(8) @MaxLength(200) password!:string;}
class RequestDto{
 @IsString() @MinLength(2) @MaxLength(100) name!:string;
 @IsOptional() @IsString() @MaxLength(35) phone?:string;
 @IsString() @MinLength(2) @MaxLength(120) locality!:string;
 @IsInt() @Min(1) @Max(50) householdSize!:number;
 @IsString() @MaxLength(100) locationId!:string;
 @IsIn(types) type!:string;
 @IsInt() @Min(1) @Max(1000) quantity!:number;
 @IsOptional() @IsString() @MaxLength(500) notes?:string;
}
function validateRepairRequest(d:RequestDto){ if(!d||typeof d!=='object'||typeof d.name!=='string'||d.name.trim().length<2||d.name.length>100||typeof d.locality!=='string'||d.locality.trim().length<2||d.locality.length>120||typeof d.locationId!=='string'||!d.locationId.trim()||d.locationId.length>100||!Number.isInteger(d.householdSize)||d.householdSize<1||d.householdSize>50||!Number.isInteger(d.quantity)||d.quantity<1||d.quantity>1000||!['FOOD','RATION','MEDICAL'].includes(d.type)||(d.phone!=null&&(typeof d.phone!=='string'||d.phone.length>35))||(d.notes!=null&&(typeof d.notes!=='string'||d.notes.length>500)))throw new BadRequestException('Invalid assistance request fields'); }
async function createRequest(d:RequestDto,u:Actor,tx:any=db){
 validateRepairRequest(d);
 const org=u.organizationId;
 const loc=await tx.location.findFirst({where:{organizationId:org,id:d.locationId}});
 if(!loc)throw new BadRequestException('Choose a valid welfare center');
 const trackingSecret=secret();
 const beneficiary=await tx.beneficiary.create({data:{organizationId:org,name:d.name.trim(),phone:d.phone?.trim()||null,locality:d.locality.trim(),householdSize:d.householdSize}});
 const candidates=await tx.beneficiary.findMany({where:{organizationId:org,id:{not:beneficiary.id}},take:500});
 for(const candidate of candidates){const result=duplicateEvidence(beneficiary,candidate);if(result.score>=50)await tx.duplicate.create({data:{organizationId:org,beneficiaryId:beneficiary.id,candidateId:candidate.id,...result}});}
 const request=await tx.request.create({data:{organizationId:org,reference:'KHI-'+randomBytes(6).toString('hex').toUpperCase(),trackingHash:hash(trackingSecret),beneficiaryId:beneficiary.id,locationId:d.locationId,type:d.type,quantity:d.quantity,notes:d.notes},include});
 await audit(tx,u,'REQUEST_CREATED',request.id);return {...view(request),trackingSecret};
}
function tomorrow(){const local=new Date(Date.now()+5*3600000);return new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()+1));}
export function predictMeals(recent:number[],sameWeekday:number[],bufferPercent:number){const mean=(a:number[])=>a.reduce((sum,x)=>sum+x,0)/a.length;if(!recent.length)return null;const baseline=sameWeekday.length>=2?0.7*mean(recent)+0.3*mean(sameWeekday):mean(recent);return Math.ceil(baseline*(1+bufferPercent/100));}
async function forecast(org:string,bufferPercent:number){
 const date=tomorrow(),locations=await db.location.findMany({where:{organizationId:org}});
 return Promise.all(locations.map(async location=>{
 const history=await db.demand.findMany({where:{organizationId:org,locationId:location.id,date:{lt:date}},orderBy:{date:'desc'},take:28});
 const recent=history.slice(0,7);const same=history.filter(h=>h.date.getUTCDay()===date.getUTCDay());
 const expected=predictMeals(recent.map(h=>h.demand),same.map(h=>h.demand),bufferPercent);
 const available=(await db.inventory.aggregate({where:{organizationId:org,locationId:location.id,type:'FOOD'},_sum:{quantity:true}}))._sum.quantity||0;
 return {id:location.id,location,locationId:location.id,date,expected,available,shortage:expected===null?null:Math.max(0,expected-available),bufferPercent,confidence:recent.length>=7?'NORMAL':recent.length?'LOW':'INSUFFICIENT',history:history.reverse().map(h=>({date:h.date,demand:h.demand,fulfilled:h.fulfilled})),method:expected===null?'Insufficient recorded data':same.length>=2?'70% recent 7 observations + 30% same weekday + planning buffer':'Recent up to 7 observations + planning buffer'};
 }));
}
async function overview(organizationId:string){
 const [groups,totalBeneficiaries,duplicateCases]=await Promise.all([
 db.request.groupBy({by:['type','status'],where:{organizationId},_count:{_all:true}}),
 db.beneficiary.count({where:{organizationId}}),
 db.duplicate.count({where:{organizationId,status:'NEEDS_REVIEW'}})]);
 const count=(status:string)=>groups.filter(x=>x.status===status).reduce((n,x)=>n+x._count._all,0);
 return {totalRequests:groups.reduce((n,x)=>n+x._count._all,0),totalBeneficiaries,pending:count('PENDING'),approved:count('APPROVED'),delivered:count('DELIVERED'),duplicateCases,byType:types.map(type=>({type,count:groups.filter(x=>x.type===type).reduce((n,x)=>n+x._count._all,0)})),byStatus:['PENDING','APPROVED','ALLOCATED','DELIVERED','REJECTED'].map(status=>({status,count:count(status)}))};
}
async function demandMap(organizationId:string,query:Record<string,unknown>={}){
 const f=parseFilters(query);
 const requestWhere:Prisma.RequestWhereInput={organizationId,...(f.type?{type:f.type}:{}),...(f.from||f.toExclusive?{createdAt:{gte:f.from,lt:f.toExclusive}}:{})};
 const [centers,requests,stock]=await Promise.all([
   db.location.findMany({where:{organizationId},select:{id:true,name:true,area:true,latitude:true,longitude:true},orderBy:{name:'asc'}}),
   db.request.groupBy({by:['locationId','type','status'],where:requestWhere,_sum:{quantity:true},_count:{_all:true}}),
   db.inventory.groupBy({by:['locationId','type'],where:{organizationId,...(f.type?{type:f.type}:{})},_sum:{quantity:true}})
 ]);
 return aggregateCenters(centers,requests.map(x=>({locationId:x.locationId,type:x.type,status:x.status,quantity:x._sum.quantity??0,_count:x._count._all})),stock.map(x=>({locationId:x.locationId,type:x.type,quantity:x._sum.quantity??0})),f.type);
}
async function commandCenter(organizationId:string){
 const [summary,centers,forecasts,recentActivity]=await Promise.all([
 overview(organizationId), demandMap(organizationId), forecast(organizationId,10),
 db.audit.findMany({where:{organizationId,action:{in:['REQUEST_CREATED','REQUEST_PENDING','REQUEST_APPROVED','REQUEST_REJECTED','DUPLICATE_SAME','DUPLICATE_DIFFERENT','DUPLICATE_NEEDS_REVIEW','ALLOCATED','DELIVERED','DEMO_DATA_INITIALIZED']}},select:{id:true,action:true,createdAt:true},orderBy:{createdAt:'desc'},take:12})]);
 const stockAlerts=centers.flatMap(c=>c.byType.filter(t=>t.shortage>0).map(t=>({locationId:c.id,name:c.name,type:t.type,openQuantity:t.openQuantity,stock:t.stock,shortage:t.shortage}))).sort((a,b)=>b.shortage-a.shortage);
 const forecastAlerts=forecasts.filter(f=>f.shortage!==null&&f.shortage>0).map(f=>({locationId:f.locationId,name:f.location.name,type:'FOOD',expected:f.expected,available:f.available,shortage:f.shortage,date:f.date,confidence:f.confidence}));
 return {overview:summary,centers,stockAlerts,forecastAlerts,forecasts,recentActivity};
}
async function copilot(actor:Actor,question:unknown){
 assertDemoTenant(actor);copilotIntent(question);
 if(!process.env.GEMINI_API_KEY)throw new ServiceUnavailableException('Gemini key is not configured; operational copilot is unavailable.');
 const [summary,centers,forecasts]=await Promise.all([overview(actor.organizationId),demandMap(actor.organizationId),forecast(actor.organizationId,10)]);
 const facts={overview:summary,centers:centers.slice(0,50).map((x,i)=>({center:'Center '+(i+1),byType:x.byType})),forecasts:forecasts.filter(x=>centers.slice(0,50).some(c=>c.id===x.locationId)).map(x=>({center:'Center '+(centers.findIndex(c=>c.id===x.locationId)+1),date:x.date,expected:x.expected,available:x.available,shortage:x.shortage,confidence:x.confidence,method:x.method})),omittedCenters:Math.max(0,centers.length-50)};
 const result=await generateDemoCopilot(actor,question,facts);
 return {answer:result.answer,source:'GEMINI',generatedAt:new Date(),facts:result.facts,centerLabels:centers.slice(0,50).map((c,i)=>({center:'Center '+(i+1),name:c.name}))};
}
class AuthGuard implements CanActivate{async canActivate(c:ExecutionContext){
 const req=c.switchToHttp().getRequest();
 if(isPublic(req.method,req.path))return true;
 const token=typeof req.headers.authorization==='string'?req.headers.authorization.match(/^Bearer ([^\s]+)$/)?.[1]:undefined;
 const payload=token?claims(token,process.env.JWT_SECRET!):null;
 if(!payload||publicDemoMode()&&payload.org!==JUDGE_ORG)throw new UnauthorizedException('Invalid session');
 const u=await db.user.findFirst({where:{id:payload.id,organizationId:payload.org,active:true}});
 if(!scopedUser(u,payload))throw new UnauthorizedException('Invalid session');
 if(u.role==='DEMO_VIEWER'&&!isJudgeRoute(req.method,req.path))throw new ForbiddenException('Judge demo is read-only; this resource is restricted');
 req.user=safeUser(u);return true;
}}
@Controller('api/v1')
class Api {
 @Get('health') async health(){await db.$queryRaw`SELECT 1`;return {status:'ok',database:'connected',geminiConfigured:!!process.env.GEMINI_API_KEY};}
 @Get('public/demo') async demo(){if(!judgeEnabled())return {enabled:false,publicDemo:publicDemoMode()};const u=await db.user.findUnique({where:{email:JUDGE_EMAIL}});return u?.organizationId===JUDGE_ORG&&u.role==='DEMO_VIEWER'&&u.active?{enabled:true,email:JUDGE_EMAIL,password:JUDGE_PASSWORD,publicDemo:publicDemoMode()}:{enabled:false,publicDemo:publicDemoMode()};}
 @Post('auth/login') async login(@Body() b:LoginDto){if(!validLogin(b))throw new BadRequestException('Invalid email or password format');if(publicDemoMode()&&b.email.trim().toLowerCase()!==JUDGE_EMAIL)throw new UnauthorizedException('Invalid email or password');const u=await db.user.findUnique({where:{email:b.email.trim().toLowerCase()}});const ok=await passwordMatches(b.password,u?.passwordHash);if(!ok||!u||!scopedUser(u,{org:u.organizationId,version:u.sessionVersion}))throw new UnauthorizedException('Invalid email or password');const token=authToken(u,process.env.JWT_SECRET!);return {token,accessToken:token,user:safeUser(u)};}
 @Get('auth/me') me(@Req() r:any){return r.user;}
 @Post('auth/revoke-all') async revokeAll(@Req()r:any,@Body()b:any){
  role(r.user,'ADMIN','INTAKE','VERIFIER','DISTRIBUTION');
  const password=typeof b?.password==='string'&&Object.keys(b).every(k=>k==='password')&&b.password.length>=8&&b.password.length<=200?b.password:null;
  if(!password)throw new BadRequestException('Current password is required');
  const user=await db.user.findFirst({where:{id:r.user.id,organizationId:r.user.organizationId,active:true}});
  if(!user||!await passwordMatches(password,user.passwordHash))throw new UnauthorizedException('Invalid current password');
  return db.$transaction(async tx=>{
   const changed=await tx.user.updateMany({where:{id:user.id,organizationId:r.user.organizationId,active:true,sessionVersion:user.sessionVersion},data:{sessionVersion:{increment:1}}});
   if(changed.count!==1)throw new ConflictException('Session changed; sign in again');
   await audit(tx,r.user,'SESSIONS_REVOKED',user.id);return {status:'REVOKED'};
  });
 }

 @Get('locations') locations(@Req()r:any){return db.location.findMany({where:{organizationId:r.user.organizationId}});}
 @Get('public/locations') publicLocations(){return db.location.findMany({where:{organizationId:publicDemoMode()?JUDGE_ORG:ORG},select:{id:true,name:true,area:true,latitude:true,longitude:true}});}
 @Get('beneficiaries') async beneficiaries(@Req()r:any){role(r.user,'ADMIN','INTAKE','VERIFIER','DEMO_VIEWER');const rows=await db.beneficiary.findMany({where:{organizationId:r.user.organizationId},orderBy:{createdAt:'desc'},take:500});return r.user.role==='DEMO_VIEWER'?rows.map(judgeBeneficiary):rows;}
 @Get('requests') async requests(@Req()r:any){return (await db.request.findMany({where:{organizationId:r.user.organizationId},include,orderBy:{createdAt:'desc'},take:500})).map(row=>r.user.role==='DEMO_VIEWER'?judgeRequest(row):requestView(row,r.user));}
 @Post('requests') create(@Req()r:any,@Body() d:RequestDto){role(r.user,'ADMIN','INTAKE');validateRepairRequest(d);return db.$transaction(tx=>createRequest(d,r.user,tx));}
 @Post('public/apply') apply(@Body() d:RequestDto){if(publicDemoMode())throw new ForbiddenException('Public demo cannot accept applications');validateRepairRequest(d);return db.$transaction(async tx=>{const r=await createRequest(d,{id:'public',name:'Public applicant',email:'',role:'INTAKE',organizationId:ORG},tx);return {reference:r.reference,trackingSecret:r.trackingSecret};});}
 @Post('public/track') async track(@Body() b:any){if(publicDemoMode())throw new ForbiddenException('Public demo cannot accept private tracking credentials');const ref=requiredString(b?.reference,'Reference',50),key=requiredString(b?.trackingSecret,'Tracking secret',100);const r=await db.request.findFirst({where:{reference:ref,organizationId:ORG,trackingHash:hash(key)},include:{location:true,allocation:{include:{inventory:{include:{location:true}}}}}});if(!r)throw new NotFoundException('Application not found');
 const location={name:(r.allocation?.inventory.location||r.location).name,area:(r.allocation?.inventory.location||r.location).area};
 const events=await db.audit.findMany({where:{organizationId:r.organizationId,target:r.id,action:{in:['REQUEST_CREATED','REQUEST_PENDING','REQUEST_APPROVED','REQUEST_REJECTED','ALLOCATED','DELIVERED']}},select:{action:true,createdAt:true},orderBy:[{createdAt:'asc'},{id:'asc'}]});
 return {reference:r.reference,type:r.type,status:r.status,quantity:r.quantity,location,createdAt:r.createdAt,passToken:r.status==='ALLOCATED'&&r.allocation&&(!r.allocation.tokenExpiresAt||r.allocation.tokenExpiresAt>new Date())?pass(r.id,r.allocation.tokenNonce):undefined,passExpiresAt:r.allocation?.tokenExpiresAt??null,timeline:citizenTimeline(r.createdAt,r.status,events),receipt:r.status==='DELIVERED'&&r.allocation?.deliveredAt?{reference:r.reference,type:r.type,quantity:r.quantity,deliveredAt:r.allocation.deliveredAt,location}:null};}
 @Patch('requests/:id/status') async status(@Req()r:any,@Param('id')id:string,@Body() b:any){role(r.user,'ADMIN','VERIFIER');if(!['APPROVED','REJECTED','PENDING'].includes(b?.status))throw new BadRequestException('Invalid status');return db.$transaction(async tx=>{await decideRequest(tx,r.user,id,b.status,b.reason);return view(await tx.request.findFirst({where:{id,organizationId:r.user.organizationId},include}));});}
 @Get('duplicates') async duplicates(@Req()r:any){role(r.user,'ADMIN','VERIFIER','DEMO_VIEWER');const rows=await db.duplicate.findMany({where:{organizationId:r.user.organizationId},include:{beneficiary:true,candidate:true},orderBy:{score:'desc'}});return r.user.role==='DEMO_VIEWER'?rows.map(judgeDuplicate):rows;}
 @Post('duplicates/:id/review') async review(@Req()r:any,@Param('id')id:string,@Body()b:any){role(r.user,'ADMIN','VERIFIER');if(!['SAME','DIFFERENT','NEEDS_REVIEW'].includes(b?.decision))throw new BadRequestException('Invalid decision');return db.$transaction(async tx=>{await decideDuplicate(tx,r.user,id,b.decision,b.reason);return tx.duplicate.findFirst({where:{id,organizationId:r.user.organizationId},include:{beneficiary:true,candidate:true}});});}
 @Get('forecasts') forecasts(@Req()r:any,@Query('bufferPercent')buffer:unknown){return forecast(r.user.organizationId,parseBuffer(buffer));}
 @Post('forecasts/generate') generate(@Req()r:any,@Body()b:any){role(r.user,'ADMIN','VERIFIER');return forecast(r.user.organizationId,num(b?.bufferPercent??10,0,100));}
 @Get('inventory') inventory(@Req()r:any){return db.inventory.findMany({where:{organizationId:r.user.organizationId},include:{location:true}});}
 @Get('inventory/movements') movements(@Req()r:any){role(r.user,'ADMIN','DISTRIBUTION','DEMO_VIEWER');return db.stockMovement.findMany({where:{organizationId:r.user.organizationId},orderBy:{createdAt:'desc'},take:200,select:{id:true,inventoryId:true,allocationId:true,kind:true,quantityDelta:true,quantityBefore:true,quantityAfter:true,createdAt:true,inventory:{select:{name:true,type:true,location:{select:{name:true}}}}}});}
 @Get('requests/:id/recommendations') async recommendations(@Req()r:any,@Param('id')id:string){role(r.user,'ADMIN','DISTRIBUTION');const req=await db.request.findFirst({where:{id,organizationId:r.user.organizationId,status:'APPROVED'},include:{location:true}});if(!req)throw new NotFoundException('Approved request not found');const items=await db.inventory.findMany({where:{organizationId:r.user.organizationId,type:req.type,quantity:{gte:req.quantity}},include:{location:true}});const distance=(l:{latitude:number,longitude:number})=>Math.hypot((l.latitude-req.location.latitude)*111,(l.longitude-req.location.longitude)*111*Math.cos(req.location.latitude*Math.PI/180));return items.map(item=>({...item,distanceKm:Math.round(distance(item.location)*10)/10,reason:item.locationId===req.locationId?'Requested center; eligible stock':'Nearest eligible center with stock'})).sort((a,b)=>a.distanceKm-b.distanceKm);}
 @Post('requests/:id/allocate') async allocate(@Req()r:any,@Param('id')id:string,@Body()b:any){role(r.user,'ADMIN','DISTRIBUTION');return db.$transaction(async tx=>{const req=await tx.request.findFirst({where:{id,organizationId:r.user.organizationId,status:'APPROVED'}});if(!req)throw new ConflictException('Approved request unavailable');const reserved=await tx.request.updateMany({where:{id,organizationId:r.user.organizationId,status:'APPROVED'},data:{status:'ALLOCATED'}});if(!reserved.count)throw new ConflictException('Already allocated');const inventoryId=requiredString(b?.inventoryId,'Inventory ID');const stock=await reserveInventory(tx,r.user,inventoryId,req.type,req.quantity);const tokenNonce=secret();const allocation=await tx.allocation.create({data:{organizationId:r.user.organizationId,requestId:id,inventoryId:b.inventoryId,quantity:req.quantity,token:hash(pass(id,tokenNonce)),tokenNonce,tokenExpiresAt:passExpiry()}});await recordReservation(tx,r.user,inventoryId,allocation.id,req.quantity,stock);await audit(tx,r.user,'ALLOCATED',id,{previousStatus:'APPROVED',nextStatus:'ALLOCATED'});return {id:allocation.id,requestId:allocation.requestId,quantity:allocation.quantity,status:'ALLOCATED'};});}
 @Post('requests/:id/pass/reissue') async reissue(@Req()r:any,@Param('id')id:string,@Body()b:any){
 role(r.user,'ADMIN','DISTRIBUTION');const reason=requiredString(b?.reason,'Reissue reason',500);
 return db.$transaction(async tx=>{
 const a=await tx.allocation.findFirst({where:{organizationId:r.user.organizationId,requestId:id,deliveredAt:null,request:{status:'ALLOCATED'}}});
 if(!a)throw new ConflictException('No undelivered allocated pass');
 const tokenNonce=secret(),tokenExpiresAt=passExpiry();
 const changed=await tx.allocation.updateMany({where:{id:a.id,organizationId:r.user.organizationId,token:a.token,deliveredAt:null},data:{token:hash(pass(id,tokenNonce)),tokenNonce,tokenExpiresAt}});
 if(changed.count!==1)throw new ConflictException('Pass changed; refresh and retry');
 await audit(tx,r.user,'PASS_REISSUED',id,{reason});return {status:'REISSUED',passExpiresAt:tokenExpiresAt};
 });
 }
 @Post('distributions/verify') async verify(@Req()r:any,@Body()b:any){role(r.user,'ADMIN','DISTRIBUTION');const token=requiredString(b?.token,'Aid pass',100);return db.$transaction(async tx=>{const a=await tx.allocation.findFirst({where:{organizationId:r.user.organizationId,token:hash(token)}});if(!a)throw new NotFoundException('Invalid pass');const updated=await tx.allocation.updateMany({where:{id:a.id,organizationId:r.user.organizationId,token:hash(token),deliveredAt:null,OR:[{tokenExpiresAt:null},{tokenExpiresAt:{gt:new Date()}}]},data:{deliveredAt:new Date()}});if(!updated.count)throw new ConflictException('Pass redeemed, expired or replaced');const request=await tx.request.updateMany({where:{id:a.requestId,organizationId:r.user.organizationId,status:'ALLOCATED'},data:{status:'DELIVERED'}});if(request.count!==1)throw new ConflictException('Aid request is not allocated');await audit(tx,r.user,'DELIVERED',a.requestId,{previousStatus:'ALLOCATED',nextStatus:'DELIVERED'});return {status:'DELIVERED',requestId:a.requestId};});}
 @Get('audit') audits(@Req()r:any){role(r.user,'ADMIN');return db.audit.findMany({where:{organizationId:r.user.organizationId},orderBy:{createdAt:'desc'},take:100});}
 @Get('analytics/overview') overview(@Req()r:any){return overview(r.user.organizationId);}
 @Get('analytics/demand-map') map(@Req()r:any,@Query()query:Record<string,unknown>){return demandMap(r.user.organizationId,query);}
 @Get('analytics/command-center') commandCenter(@Req()r:any){return commandCenter(r.user.organizationId);}
 @Get('analytics/export')
 @Header('Content-Type','text/csv; charset=utf-8')
 @Header('Content-Disposition','attachment; filename="khidmat-center-overview.csv"')
 async exportAnalytics(@Req()r:any,@Query()query:Record<string,unknown>){
 role(r.user,'ADMIN');
 const centers=await demandMap(r.user.organizationId,query);
 const header=['Center','Area','Category','Request count','Requested quantity','Open quantity','Current stock','Shortage'];
 const rows=centers.flatMap(center=>center.byType.map(x=>[center.name,center.area,x.type,x.count,x.requestedQuantity,x.openQuantity,x.stock,x.shortage]));
 return [header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
 }
 @Post('ai/copilot') async copilot(@Req()r:any,@Body()b:any){role(r.user,'ADMIN','INTAKE','VERIFIER','DISTRIBUTION');return copilot(r.user,b?.question);}
 @Post('ai/intake/extract') async extract(@Req()r:any,@Body()b:any){role(r.user,'ADMIN','INTAKE');const cleaned=await extractDemoVision(r.user,b?.mimeType,b?.imageBase64);const draft=await db.intake.create({data:{organizationId:r.user.organizationId,fields:cleaned}});return {id:draft.id,fields:cleaned,warnings:Object.keys(cleaned).filter(k=>cleaned[k as keyof typeof cleaned]===null).map(k=>k+' missing or unreadable')};}
 @Post('ai/intake/:id/confirm') async confirm(@Req()r:any,@Param('id')id:string,@Body()d:RequestDto){role(r.user,'ADMIN','INTAKE');assertDemoTenant(r.user);validateRepairRequest(d);return db.$transaction(async tx=>{const draft=await tx.intake.updateMany({where:{id,organizationId:r.user.organizationId,confirmed:false},data:{confirmed:true}});if(!draft.count)throw new ConflictException('Draft unavailable');return createRequest(d,r.user,tx);});}
}
@Module({controllers:[Api,FinanceController]}) class AppModule{}
export async function createApplication(){
 requireLocalConfig();await db.$connect();await assertHostedRuntime(db);
 const app=await NestFactory.create<NestExpressApplication>(AppModule,{bodyParser:false,logger:['error','warn']});
 app.use(requestLog);app.use(helmet());
 app.enableCors({origin:publicDemoMode()?[hostedPublicOrigin()]:['http://127.0.0.1:5340','http://localhost:5340','http://127.0.0.1:5360','http://localhost:5360','http://127.0.0.1:5370','http://localhost:5370','http://127.0.0.1:5371','http://localhost:5371'],methods:['GET','POST','PATCH'],allowedHeaders:['Content-Type','Authorization']});
 const limiter=(limit:number)=>rateLimit({windowMs:60000,limit,standardHeaders:'draft-8',legacyHeaders:false,message:{statusCode:429,message:'Too many requests; please retry shortly'}});
 app.use('/api/v1',limiter(240));app.use('/api/v1/public',limiter(25));app.use('/api/v1/auth/login',limiter(12));app.use('/api/v1/auth/revoke-all',limiter(6));app.use('/api/v1/ai',limiter(12));app.use(hostedReadOnly);app.useBodyParser('json',{limit:publicDemoMode()?'4kb':'6mb'});
 app.useGlobalGuards(new AuthGuard());app.useGlobalFilters(new RedactedExceptionFilter());
 app.useGlobalPipes(new ValidationPipe({transform:true,whitelist:true,forbidNonWhitelisted:true}));
 return app;
}
async function main(){const port=requireLocalConfig();const app=await createApplication();app.enableShutdownHooks();await app.listen(port,publicDemoMode()?'0.0.0.0':'127.0.0.1');
}
if(require.main===module)main().catch(()=>{console.error('Backend startup failed; check secure configuration and database connectivity.');process.exit(1)});
