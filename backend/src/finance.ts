import { BadRequestException, ConflictException, Controller, ForbiddenException, Get, Post, Patch, Body, Param, Req } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { writeAudit, type AccountableActor } from './accountability';

const db=new PrismaClient();
const D=Prisma.Decimal;
D.set({precision:40});
type Tx=Prisma.TransactionClient;
const channels=['CASH','BANK','IN_KIND'] as const;
const include={fund:true,donor:true,campaign:true,location:true,reversal:{select:{id:true,reference:true,postedAt:true}},reversalOf:{select:{id:true,reference:true,kind:true}}} as const;
export const fundDefinitions=[
 {category:'GENERAL',name:'General welfare fund',purpose:null},
 {category:'FOOD',name:'Food assistance fund',purpose:null},
 {category:'RATION',name:'Ration assistance fund',purpose:null},
 {category:'MEDICAL',name:'Medical assistance fund',purpose:null},
 {category:'RESTRICTED',name:'Restricted welfare fund',purpose:'Emergency meals for registered centers'}
] as const;
const zero=()=>new D(0);
export function parseMoney(value:unknown,allowZero=false){
 if(typeof value!=='string'||!/^\d{1,16}(\.\d{1,2})?$/.test(value))throw new BadRequestException('Enter PKR as a decimal string with at most two decimal places');
 const amount=new D(value);
 if(amount.isNegative()||(!allowZero&&amount.isZero()))throw new BadRequestException('Amount must be positive');
 return amount;
}
const format=(v:Prisma.Decimal)=>v.toFixed(2);
function string(v:unknown,label:string,max=200,optional=false):string|null{
 if((v===undefined||v===null||v==='')&&optional)return null;
 if(typeof v!=='string'||!v.trim()||v.length>max)throw new BadRequestException(label+' is required or invalid');
 return v.trim();
}
function fields(b:any,allowed:string[]){
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!allowed.includes(k)))throw new BadRequestException('Invalid or unsupported finance fields');
}
const reader=(r:any):AccountableActor=>{if(!['ADMIN','DEMO_VIEWER'].includes(r.user?.role))throw new ForbiddenException('Finance access is restricted');return r.user};
const admin=(r:any):AccountableActor=>{if(r.user?.role!=='ADMIN')throw new ForbiddenException('Finance access is restricted to administrators');return r.user};
const ref=()=> 'KHI-FIN-'+randomBytes(10).toString('hex').toUpperCase();
const digest=(v:any)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function view(e:any){const {requestKey,requestFingerprint,amount,...rest}=e;return {...rest,campaign:e.campaign?{...e.campaign,targetAmount:format(e.campaign.targetAmount)}:null,amount:amount==null?null:format(amount),status:e.reversal?'REVERSED':'POSTED',receiptReference:e.reference}}
const judge=(u:AccountableActor)=>u.role==='DEMO_VIEWER';
const donorView=(d:any)=>({id:d.id,name:d.name,type:d.type,active:d.active,email:null,phone:null,notes:null,createdAt:d.createdAt,updatedAt:d.updatedAt});
const fundView=(f:any)=>({id:f.id,category:f.category,name:f.name,purpose:f.purpose});
const centerView=(l:any)=>l?{id:l.id,name:l.name,area:l.area}:null;
const campaignView=(c:any)=>({id:c.id,name:c.name,description:'Fictional demonstration campaign',fundId:c.fundId,locationId:c.locationId,targetAmount:format(c.targetAmount),active:c.active,createdAt:c.createdAt,fund:c.fund?fundView(c.fund):undefined,location:centerView(c.location)});
function entryView(e:any,u:AccountableActor){if(!judge(u))return view(e);const v=view(e);return {id:e.id,kind:e.kind,direction:e.direction,channel:e.channel,amount:v.amount,quantity:e.quantity,itemDescription:e.channel==='IN_KIND'?'Fictional in-kind item':null,description:'Fictional demonstration posting',purpose:e.fund?.purpose??null,reference:e.reference,receiptReference:e.reference,status:v.status,postedAt:e.postedAt,fundId:e.fundId,donorId:e.donorId,campaignId:e.campaignId,locationId:e.locationId,donor:e.donor?donorView(e.donor):null,fund:fundView(e.fund),campaign:e.campaign?campaignView(e.campaign):null,location:centerView(e.location),reversalOfId:e.reversalOfId,reversal:e.reversal,reversalOf:e.reversalOf,externalReference:null}}
function donorData(b:any,partial=false){
 fields(b,['type','name','email','phone','notes','active']);
 const data:any={};
 if(!partial||b.name!==undefined)data.name=string(b.name,'Donor name',120);
 if(!partial||b.type!==undefined){const t=b.type??'INDIVIDUAL';if(!['INDIVIDUAL','CORPORATE'].includes(t))throw new BadRequestException('Invalid donor type');data.type=t;}
 for(const [k,n,max] of [['email','Email',150],['phone','Phone',35],['notes','Notes',500]] as const){if(!partial||b[k]!==undefined)data[k]=string(b[k],n,max,true)}
 if(data.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))throw new BadRequestException('Invalid email');
 if(b.active!==undefined){if(typeof b.active!=='boolean')throw new BadRequestException('Invalid active flag');data.active=b.active}
 return data;
}
async function serial<T>(fn:(tx:Tx)=>Promise<T>):Promise<T>{
 for(let i=0;i<4;i++)try{return await db.$transaction(fn,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,maxWait:10000,timeout:15000})}catch(e:any){if(e?.code==='P2034'&&i<3)continue;if(e?.code==='P2034')throw new ConflictException('Concurrent finance activity; retry safely');if(e?.code==='P2002')throw new ConflictException('Duplicate posting or reversal; refresh before retrying');throw e;}
 throw new ConflictException('Concurrent finance activity');
}
async function replay(tx:Tx,organizationId:string,key:string|null,fingerprint:string){
 if(!key)return null;
 const e=await tx.financeEntry.findFirst({where:{organizationId,requestKey:key},include});
 if(!e)return null;
 if(e.requestFingerprint!==fingerprint)throw new ConflictException('Request ID already used with different fields');
 return view(e);
}
const moneySign=(e:{amount:Prisma.Decimal|null,direction:string})=>e.amount==null?zero():e.direction==='CREDIT'?e.amount:e.amount.negated();
async function available(tx:Tx,organizationId:string,fundId:string,channel:string){
 const groups=await tx.financeEntry.groupBy({by:['direction'],where:{organizationId,fundId,channel},_sum:{amount:true}});
 return groups.reduce((n,g)=>n.plus(g.direction==='CREDIT'?g._sum.amount??zero():(g._sum.amount??zero()).negated()),zero());
}
function normalizePosting(b:any,kind:'DONATION'|'EXPENSE'){
 fields(b,['fundId','donorId','campaignId','locationId','channel','amount','quantity','itemDescription','description','purpose','requestId','externalReference']);
 const channel=b.channel;if(!channels.includes(channel)||kind==='EXPENSE'&&channel==='IN_KIND')throw new BadRequestException('Invalid payment channel');
 const donorId=string(b.donorId,'Donor ID',100,true);
 if(kind==='EXPENSE'&&donorId)throw new BadRequestException('Expenses cannot specify a donor');
 let amount:Prisma.Decimal|null=null,quantity:number|null=null,itemDescription:string|null=null;
 if(channel==='IN_KIND'){
  if(b.amount!==undefined&&b.amount!==null&&b.amount!=='')throw new BadRequestException('In-kind gifts do not have a monetary amount');
  if(!Number.isSafeInteger(b.quantity)||b.quantity<1||b.quantity>1000000)throw new BadRequestException('Enter a positive in-kind quantity');
  quantity=b.quantity;itemDescription=string(b.itemDescription,'Item description',200);
 }else{
  if(b.quantity!=null&&b.quantity!==''||b.itemDescription!=null&&b.itemDescription!=='')throw new BadRequestException('Monetary entries cannot specify in-kind quantity/items');
  amount=parseMoney(b.amount);
 }
 return {fundId:string(b.fundId,'Fund ID',100)!,donorId,campaignId:string(b.campaignId,'Campaign ID',100,true),locationId:string(b.locationId,'Center ID',100,true),channel,amount,quantity,itemDescription,description:string(b.description,'Description',500)!,purpose:string(b.purpose,'Purpose',200,true),externalReference:string(b.externalReference,'Optional transaction reference',100,true),requestKey:string(b.requestId,'Request ID',100,true)};
}
async function scope(tx:Tx,u:AccountableActor,d:ReturnType<typeof normalizePosting>){
 const org=u.organizationId;
 const fund=await tx.financeFund.findFirst({where:{id:d.fundId,organizationId:org}});
 if(!fund)throw new BadRequestException('Invalid fund');
 if(fund.category==='RESTRICTED'&&d.purpose!==fund.purpose)throw new BadRequestException('Restricted fund purpose must match exactly');
 if(d.donorId&&!await tx.financeDonor.findFirst({where:{id:d.donorId,organizationId:org,active:true}}))throw new BadRequestException('Invalid donor');
 if(d.campaignId){const c=await tx.financeCampaign.findFirst({where:{id:d.campaignId,organizationId:org,active:true}});if(!c||c.fundId!==fund.id)throw new BadRequestException('Campaign must belong to selected fund');if(c.locationId){if(d.locationId&&d.locationId!==c.locationId)throw new BadRequestException('Campaign center mismatch');d.locationId=c.locationId}}
 if(d.locationId&&!await tx.location.findFirst({where:{id:d.locationId,organizationId:org}}))throw new BadRequestException('Invalid welfare center');
}
async function post(u:AccountableActor,b:any,kind:'DONATION'|'EXPENSE'){
 const d=normalizePosting(b,kind),fingerprint=digest({kind,...d,amount:d.amount?.toFixed(2)??null,requestKey:undefined});
 return serial(async tx=>{
  const seen=await replay(tx,u.organizationId,d.requestKey,fingerprint);if(seen)return seen;
  await scope(tx,u,d);
  if(kind==='EXPENSE'&&(await available(tx,u.organizationId,d.fundId,d.channel)).lt(d.amount!))throw new ConflictException('Insufficient fund/channel balance');
  const e=await tx.financeEntry.create({data:{organizationId:u.organizationId,...d,kind,direction:kind==='DONATION'?'CREDIT':'DEBIT',reference:ref(),actor:u.id,requestFingerprint:d.requestKey?fingerprint:null},include});
  await writeAudit(tx,u,'FINANCE_'+kind+'_POSTED',e.id);return view(e);
 });
}
async function reverse(u:AccountableActor,id:string,b:any,kind:'DONATION'|'EXPENSE'){
 fields(b,['reason','requestId']);const reason=string(b.reason,'Reversal reason',500)!,key=string(b.requestId,'Request ID',100,true);
 const fingerprint=digest({kind:'REVERSAL',originalKind:kind,id,reason});
 return serial(async tx=>{
  const seen=await replay(tx,u.organizationId,key,fingerprint);if(seen)return seen;
  const e=await tx.financeEntry.findFirst({where:{id,organizationId:u.organizationId,kind},include});
  if(!e)throw new BadRequestException('Posted entry unavailable');
  if(e.reversal)throw new ConflictException('Entry already reversed');
  if(kind==='DONATION'&&e.amount&&(await available(tx,u.organizationId,e.fundId,e.channel)).lt(e.amount))throw new ConflictException('Insufficient available fund/channel balance to reverse donation');
  const result=await tx.financeEntry.create({data:{organizationId:u.organizationId,fundId:e.fundId,donorId:e.donorId,campaignId:e.campaignId,locationId:e.locationId,kind:'REVERSAL',direction:e.direction==='CREDIT'?'DEBIT':'CREDIT',channel:e.channel,amount:e.amount,quantity:e.quantity,itemDescription:e.itemDescription,description:reason,purpose:e.purpose,reference:ref(),externalReference:e.externalReference,actor:u.id,reversalOfId:e.id,requestKey:key,requestFingerprint:key?fingerprint:null},include});
  await writeAudit(tx,u,'FINANCE_'+kind+'_REVERSED',e.id,{reason,detail:'Offsetting posted entry created'});return view(result);
 });
}
function summarize(entries:any[]){
 let donations=zero(),expenses=zero(),cash=zero(),bank=zero(),inKindCount=0;
 for(const e of entries){
  const origin=e.kind==='REVERSAL'?e.reversalOf?.kind:e.kind;
  if(e.channel==='IN_KIND'){inKindCount+=e.direction==='CREDIT'?1:-1;continue}
  const signed=moneySign(e);if(origin==='DONATION')donations=donations.plus(signed);if(origin==='EXPENSE')expenses=expenses.minus(signed);
  if(e.channel==='CASH')cash=cash.plus(signed);if(e.channel==='BANK')bank=bank.plus(signed);
 }
 return {donations:format(donations),expenses:format(expenses),balance:format(cash.plus(bank)),cash:format(cash),bank:format(bank),inKindCount};
}
export {summarize};
@Controller('api/v1/finance')
export class FinanceController {
 @Get('funds') async funds(@Req()r:any){const u=reader(r);const rows=await db.financeFund.findMany({where:{organizationId:u.organizationId},orderBy:{name:'asc'}});return judge(u)?rows.map(fundView):rows}
 @Get('donors') async donors(@Req()r:any){const u=reader(r);const rows=await db.financeDonor.findMany({where:{organizationId:u.organizationId},orderBy:{createdAt:'desc'},take:1000});return judge(u)?rows.map(donorView):rows}
 @Post('donors') async addDonor(@Req()r:any,@Body()b:any){const u=admin(r),data=donorData(b);return serial(async tx=>{const d=await tx.financeDonor.create({data:{organizationId:u.organizationId,...data}});await writeAudit(tx,u,'FINANCE_DONOR_CREATED',d.id);return d})}
 @Get('donors/:id') async donor(@Req()r:any,@Param('id')id:string){const u=reader(r);const d=await db.financeDonor.findFirst({where:{id,organizationId:u.organizationId}});if(!d)throw new BadRequestException('Donor unavailable');return {...(judge(u)?donorView(d):d),donations:(await db.financeEntry.findMany({where:{organizationId:u.organizationId,donorId:id,kind:'DONATION'},include,orderBy:{postedAt:'desc'}})).map(e=>entryView(e,u))}}
 @Patch('donors/:id') async changeDonor(@Req()r:any,@Param('id')id:string,@Body()b:any){const u=admin(r),data=donorData(b,true);if(!Object.keys(data).length)throw new BadRequestException('No donor changes');return serial(async tx=>{const result=await tx.financeDonor.updateMany({where:{id,organizationId:u.organizationId},data});if(!result.count)throw new BadRequestException('Donor unavailable');await writeAudit(tx,u,'FINANCE_DONOR_UPDATED',id);return tx.financeDonor.findFirst({where:{id,organizationId:u.organizationId}})})}
 @Get('campaigns') async campaigns(@Req()r:any){const u=reader(r);return (await db.financeCampaign.findMany({where:{organizationId:u.organizationId},include:{fund:true,location:true},orderBy:{createdAt:'desc'}})).map(c=>judge(u)?campaignView(c):({...c,targetAmount:format(c.targetAmount)}))}
 @Post('campaigns') async addCampaign(@Req()r:any,@Body()b:any){const u=admin(r);fields(b,['name','description','fundId','locationId','targetAmount','active']);const fundId=string(b.fundId,'Fund ID',100)!,locationId=string(b.locationId,'Center ID',100,true),name=string(b.name,'Campaign name',120)!,description=string(b.description,'Campaign description',500,true),targetAmount=parseMoney(b.targetAmount,true);if(b.active!==undefined&&typeof b.active!=='boolean')throw new BadRequestException('Invalid active flag');return serial(async tx=>{if(!await tx.financeFund.findFirst({where:{id:fundId,organizationId:u.organizationId}}))throw new BadRequestException('Invalid fund');if(locationId&&!await tx.location.findFirst({where:{id:locationId,organizationId:u.organizationId}}))throw new BadRequestException('Invalid center');const c=await tx.financeCampaign.create({data:{organizationId:u.organizationId,name,description,fundId,locationId,targetAmount,active:b.active??true},include:{fund:true,location:true}});await writeAudit(tx,u,'FINANCE_CAMPAIGN_CREATED',c.id);return {...c,targetAmount:format(c.targetAmount)}})}
 @Patch('campaigns/:id') async changeCampaign(@Req()r:any,@Param('id')id:string,@Body()b:any){const u=admin(r);fields(b,['name','description','targetAmount','active']);const data:any={};if(b.name!==undefined)data.name=string(b.name,'Campaign name',120);if(b.description!==undefined)data.description=string(b.description,'Campaign description',500,true);if(b.targetAmount!==undefined)data.targetAmount=parseMoney(b.targetAmount,true);if(b.active!==undefined){if(typeof b.active!=='boolean')throw new BadRequestException('Invalid active flag');data.active=b.active}if(!Object.keys(data).length)throw new BadRequestException('No campaign changes');return serial(async tx=>{const result=await tx.financeCampaign.updateMany({where:{id,organizationId:u.organizationId},data});if(!result.count)throw new BadRequestException('Campaign unavailable');await writeAudit(tx,u,'FINANCE_CAMPAIGN_UPDATED',id);const c=await tx.financeCampaign.findFirst({where:{id,organizationId:u.organizationId},include:{fund:true,location:true}});return c?{...c,targetAmount:format(c.targetAmount)}:null})}
 @Get('donations') async donations(@Req()r:any){return this.entries(reader(r),'DONATION')}
 @Post('donations') addDonation(@Req()r:any,@Body()b:any){return post(admin(r),b,'DONATION')}
 @Post('donations/:id/reverse') reverseDonation(@Req()r:any,@Param('id')id:string,@Body()b:any){return reverse(admin(r),id,b,'DONATION')}
 @Get('expenses') async expenses(@Req()r:any){return this.entries(reader(r),'EXPENSE')}
 @Post('expenses') addExpense(@Req()r:any,@Body()b:any){return post(admin(r),b,'EXPENSE')}
 @Post('expenses/:id/reverse') reverseExpense(@Req()r:any,@Param('id')id:string,@Body()b:any){return reverse(admin(r),id,b,'EXPENSE')}
 @Get('ledger') ledger(@Req()r:any){return this.entries(reader(r))}
 private async entries(u:AccountableActor,kind?:string){return (await db.financeEntry.findMany({where:{organizationId:u.organizationId,...(kind?{kind}:{})},include,orderBy:{postedAt:'desc'},take:1000})).map(e=>entryView(e,u))}
 @Get('overview') overview(@Req()r:any){const u=reader(r),organizationId=u.organizationId;return db.$transaction(async tx=>{
  const [entries,funds,camps,donorCount]=await Promise.all([tx.financeEntry.findMany({where:{organizationId},include:{reversalOf:{select:{kind:true}}}}),tx.financeFund.findMany({where:{organizationId},orderBy:{name:'asc'}}),tx.financeCampaign.findMany({where:{organizationId},include:{fund:true,location:true}}),tx.financeDonor.count({where:{organizationId}})]);
  const months=Array.from(new Set(entries.map(e=>new Date(e.postedAt.getTime()+5*3600000).toISOString().slice(0,7)))).sort();
  return {totals:summarize(entries),funds:funds.map(f=>({...(judge(u)?fundView(f):f),...summarize(entries.filter(e=>e.fundId===f.id))})),monthly:months.map(month=>({month,...summarize(entries.filter(e=>new Date(e.postedAt.getTime()+5*3600000).toISOString().slice(0,7)===month))})),campaigns:camps.map(c=>{const summary=summarize(entries.filter(e=>e.campaignId===c.id));return {...(judge(u)?campaignView(c):c),targetAmount:format(c.targetAmount),raised:summary.donations,expenses:summary.expenses,balance:summary.balance}}),donorCount};
 },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead})}
}
