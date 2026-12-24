import 'dotenv/config';
import {PrismaClient,Prisma} from '@prisma/client';
import {writeAudit} from './accountability';
import {fundDefinitions} from './finance';
const db=new PrismaClient();
const org='khidmat-demo';
async function seed(){
 if(!await db.user.findFirst({where:{organizationId:org,role:'ADMIN'}}))throw Error('Fictional demo foundation missing');
 await db.$transaction(async tx=>{
  if(await tx.financeFund.count({where:{organizationId:org}})||await tx.financeEntry.count({where:{organizationId:org}})||await tx.financeDonor.count({where:{organizationId:org}})||await tx.financeCampaign.count({where:{organizationId:org}})){console.log('Fictional finance seed already initialized; left unchanged');return}
  const u=await tx.user.findFirstOrThrow({where:{organizationId:org,role:'ADMIN'}});
  const funds=await Promise.all(fundDefinitions.map(f=>tx.financeFund.create({data:{organizationId:org,...f}})));
  const fund=(category:string)=>funds.find(f=>f.category===category)!;
  const d1=await tx.financeDonor.create({data:{organizationId:org,name:'Fictional Hope Foundation',type:'CORPORATE',notes:'Synthetic demonstration donor'}});
  const d2=await tx.financeDonor.create({data:{organizationId:org,name:'Demo Supporter',type:'INDIVIDUAL',notes:'Synthetic demonstration donor'}});
  const loc=await tx.location.findFirst({where:{organizationId:org}});
  const c1=await tx.financeCampaign.create({data:{organizationId:org,name:'Community meals demonstration',description:'Fictional food support goal',fundId:fund('FOOD').id,targetAmount:new Prisma.Decimal('50000.00'),locationId:loc?.id}});
  const c2=await tx.financeCampaign.create({data:{organizationId:org,name:'Ration support demonstration',description:'Fictional ration support goal',fundId:fund('RATION').id,targetAmount:new Prisma.Decimal('40000.00')}});
  const rows=[{category:'FOOD',amount:'25000.50',kind:'DONATION',channel:'BANK',donorId:d1.id,campaignId:c1.id,locationId:loc?.id,description:'Fictional meal contribution'},
   {category:'FOOD',amount:'3250.25',kind:'EXPENSE',channel:'BANK',campaignId:c1.id,locationId:loc?.id,description:'Fictional meal preparation'},
   {category:'RATION',amount:'12000.00',kind:'DONATION',channel:'CASH',donorId:d2.id,campaignId:c2.id,description:'Fictional ration contribution'},
   {category:'RATION',amount:'1000.10',kind:'EXPENSE',channel:'CASH',campaignId:c2.id,description:'Fictional ration packing'},
   {category:'MEDICAL',amount:'5500.75',kind:'DONATION',channel:'BANK',description:'Fictional anonymous contribution'},
   {category:'GENERAL',amount:'10000.00',kind:'DONATION',channel:'CASH',description:'Fictional unrestricted contribution'},
   {category:'RESTRICTED',amount:'4000.00',kind:'DONATION',channel:'BANK',purpose:fund('RESTRICTED').purpose,description:'Fictional restricted contribution'}];
  for(const [i,row] of rows.entries()){const {category,amount,kind,...fields}=row;const e=await tx.financeEntry.create({data:{organizationId:org,fundId:fund(category).id,amount:new Prisma.Decimal(amount),kind,direction:kind==='DONATION'?'CREDIT':'DEBIT',actor:u.id,reference:'KHI-FIN-DEMO-'+String(i+1).padStart(3,'0'),...fields}});await writeAudit(tx,u,'FINANCE_'+kind+'_POSTED',e.id,{detail:'Fictional demo seed'})}
  const e=await tx.financeEntry.create({data:{organizationId:org,fundId:fund('RATION').id,donorId:d1.id,campaignId:c2.id,kind:'DONATION',direction:'CREDIT',channel:'IN_KIND',quantity:20,itemDescription:'Fictional ration packs',description:'Fictional in-kind gift; no physical stock mutation',reference:'KHI-FIN-DEMO-008',actor:u.id}});await writeAudit(tx,u,'FINANCE_DONATION_POSTED',e.id,{detail:'Fictional demo seed'});
  console.log('Fictional finance seed initialized: 5 funds, 2 donors, 2 campaigns, 8 posted events.');
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:15000});
}
seed().catch(()=>{console.error('Finance seed failed; no new finance records committed');process.exitCode=1}).finally(()=>db.$disconnect());
