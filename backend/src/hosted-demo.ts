import type {PrismaClient} from '@prisma/client';
import {JUDGE_ORG,JUDGE_EMAIL,hostedRouteAllowed,publicDemoMode} from './security';
const tables=['User','Location','Beneficiary','Request','Duplicate','Demand','Inventory','Allocation','Intake','Audit','StockMovement','FinanceFund','FinanceDonor','FinanceCampaign','FinanceEntry'];
/** Before bootstrap/runtime, reject any rows outside reserved fictional organization. Static table names only. */
export async function assertOnlyJudgeRows(db:PrismaClient){
 for(const name of tables){
  const result=await db.$queryRawUnsafe<{count:bigint}[]>('SELECT count(*) AS count FROM "'+name+'" WHERE "organizationId"<>$1',JUDGE_ORG);
  if(result[0]?.count!==0n)throw new Error('Public demo database contains non-judge data');
 }
}
export async function assertHostedRuntime(db:PrismaClient){
 if(!publicDemoMode())return;
 if(process.env.KHIDMAT_DEMO_BOOTSTRAP==='true')throw new Error('Bootstrap credentials cannot run public runtime');
 const ssl=await db.$queryRaw<{ssl:boolean}[]>`SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()`;
 if(ssl.length!==1||ssl[0].ssl!==true)throw new Error('Verified PostgreSQL TLS session required');
 const role=await db.$queryRaw<{safe:boolean}[]>`SELECT NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls) AND NOT has_schema_privilege(current_user,'public','CREATE') AND NOT has_database_privilege(current_user,current_database(),'CREATE') AS safe FROM pg_roles WHERE rolname=current_user`;
 if(role.length!==1||role[0].safe!==true)throw new Error('Public demo runtime role must be unprivileged');
 const perms=await db.$queryRaw<{unsafe:boolean}[]>`SELECT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f') AND has_table_privilege(current_user,c.oid,'INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER')) AS unsafe`;
 if(perms.length!==1||perms[0].unsafe!==false)throw new Error('Public demo runtime database must be read-only');
 await assertOnlyJudgeRows(db);
 const [users,locations,beneficiaries,requests,funds,entries,privateB,privateD,privateR,intakes,marker]=await Promise.all([
 db.user.findMany({select:{email:true,organizationId:true,role:true,active:true}}),db.location.count(),db.beneficiary.count(),db.request.count(),db.financeFund.count(),db.financeEntry.count(),
 db.beneficiary.count({where:{phone:{not:null}}}),db.financeDonor.count({where:{OR:[{email:{not:null}},{phone:{not:null}},{notes:{not:null}}]}}),db.request.count({where:{notes:{not:null}}}),db.intake.count(),db.audit.count({where:{organizationId:JUDGE_ORG,action:'JUDGE_FIXTURE_INITIALIZED'}})
 ]);
 if(users.length!==1||users[0].organizationId!==JUDGE_ORG||users[0].role!=='DEMO_VIEWER'||users[0].email!==JUDGE_EMAIL||!users[0].active||!locations||!beneficiaries||!requests||!funds||!entries||privateB||privateD||privateR||intakes||marker!==1)throw new Error('Dedicated synthetic judge fixture incomplete or contains unsupported personal fields');
 // Known fixture labels guard against importing real people under the reserved organization identifier.
 const [people,donors,campaigns,centers,stock,fundLabels,privateExternal,jRefs,jFinanceRefs]=await Promise.all([
 db.beneficiary.findMany({select:{name:true}}),db.financeDonor.findMany({select:{name:true}}),
 db.financeCampaign.findMany({select:{name:true}}),db.location.findMany({select:{name:true,area:true}}),
 db.inventory.findMany({select:{name:true}}),db.financeFund.findMany({select:{category:true,name:true,purpose:true}}),
 db.financeEntry.count({where:{externalReference:{not:null}}}),db.request.findMany({select:{reference:true}}),db.financeEntry.findMany({select:{reference:true}})
 ]);
 const places=new Map([['Gulshan Learning Center','Gulshan-e-Iqbal'],['Korangi Outreach Center','Korangi'],['Lyari Food Center','Lyari']]);
 const fundNames=new Map([['GENERAL','General welfare fund'],['FOOD','Food assistance fund'],['RATION','Ration assistance fund'],['MEDICAL','Medical assistance fund'],['RESTRICTED','Restricted welfare fund']]);
 if(people.length!==18||people.some(x=>!/^Fictional judge fixture (?:[1-9]|1[0-8])$/.test(x.name))||new Set(people.map(x=>x.name)).size!==18
 ||donors.length!==2||donors.some(x=>!['Fictional Hope Foundation','Fictional Demo Supporter'].includes(x.name))
 ||campaigns.length!==2||campaigns.some(x=>!['Fictional Community Meals','Fictional Ration Support'].includes(x.name))
 ||centers.length!==3||centers.some(x=>places.get(x.name)!==x.area)||stock.length!==9||stock.some(x=>!['Meals','Ration kits','Referral slots'].includes(x.name))
 ||fundLabels.length!==5||fundLabels.some(x=>fundNames.get(x.category)!==x.name||x.purpose!==(x.category==='RESTRICTED'?'Emergency meals for registered centers':null))
 ||privateExternal||jRefs.some(x=>!/^JUDGE-[0-9A-F]{14}$/.test(x.reference))||jFinanceRefs.some(x=>!/^JUDGE-FIN-[0-9a-f]{20}$/.test(x.reference)))
 throw new Error('Public demo is not the approved fictional fixture');

}
export function hostedReadOnly(req:any,res:any,next:()=>void){
 if(publicDemoMode()&&!hostedRouteAllowed(req.method,req.path)){
  res.status(403).json({statusCode:403,message:'Public demonstration is read-only. Do not submit real information.'});return;
 }next();
}
export function judgeBeneficiary(row:any){return {id:row.id,name:row.name,locality:row.locality,householdSize:row.householdSize,phone:null,createdAt:row.createdAt}}
export function judgeRequest(row:any){return {id:row.id,reference:row.reference,type:row.type,quantity:row.quantity,status:row.status,notes:null,decisionReason:null,createdAt:row.createdAt,updatedAt:row.updatedAt,beneficiary:judgeBeneficiary(row.beneficiary),location:{id:row.location.id,name:row.location.name,area:row.location.area}}}
export function judgeDuplicate(row:any){return {id:row.id,score:row.score,status:row.status,reasons:(row.reasons||[]).filter((x:string)=>['Matching contact','Similar name','Same locality','Same household size'].includes(x)),beneficiary:judgeBeneficiary(row.beneficiary),candidate:judgeBeneficiary(row.candidate),reviewer:null,decisionReason:null}}
