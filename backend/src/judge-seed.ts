import 'dotenv/config';
import {PrismaClient,Prisma} from '@prisma/client';
import {randomBytes,createHash} from 'node:crypto';
import {JUDGE_ORG,JUDGE_EMAIL,JUDGE_PASSWORD,passwordHash,requireLocalConfig,judgeEnabled,publicDemoMode} from './security';
import {assertOnlyJudgeRows} from './hosted-demo';
import {fundDefinitions} from './finance';
import {reserveInventory,recordReservation,writeAudit} from './accountability';
const db=new PrismaClient();
const org=JUDGE_ORG, actor={organizationId:org,id:'fictional-fixture-seed',name:'Fictional fixture setup',role:'SYSTEM'};
async function seedJudge(){
 requireLocalConfig();
 if(!judgeEnabled())throw new Error('Judge demo disabled');
 if(publicDemoMode()){
  if(process.env.KHIDMAT_DEMO_BOOTSTRAP!=='true')throw new Error('Explicit one-time public demo bootstrap required');
  const ssl=await db.$queryRaw<{ssl:boolean}[]>`SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()`;
  if(ssl[0]?.ssl!==true)throw new Error('TLS connection required for public demonstration bootstrap');
  await assertOnlyJudgeRows(db);
 }
 const existing=await db.user.findUnique({where:{email:JUDGE_EMAIL}});
 if(existing&&(existing.organizationId!==org||existing.role!=='DEMO_VIEWER'))throw new Error('Reserved demo email collision');
 if(publicDemoMode()&&existing&&!await db.audit.findFirst({where:{organizationId:org,action:'JUDGE_FIXTURE_INITIALIZED'}}))throw new Error('Public demo must be freshly bootstrapped, not imported from another database');
 if(!existing&&await db.location.count({where:{organizationId:org}}))throw new Error('Judge organization already has data; refusing reseed');
 const pw=existing?null:await passwordHash(JUDGE_PASSWORD);
 await db.$transaction(async tx=>{
   if(!existing){
     await tx.user.create({data:{email:JUDGE_EMAIL,organizationId:org,name:'Hackathon Judge (read-only)',role:'DEMO_VIEWER',passwordHash:pw!}});
     const areas=[['Gulshan Learning Center','Gulshan-e-Iqbal',24.9215,67.092],['Korangi Outreach Center','Korangi',24.837,67.13],['Lyari Food Center','Lyari',24.867,66.999]] as const;
     for(const [i,[name,area,latitude,longitude]] of areas.entries()){
       const location=await tx.location.create({data:{organizationId:org,name,area,latitude,longitude}});
       for(const [type,label,quantity] of [['FOOD','Meals',105+i*20],['RATION','Ration kits',28+i*4],['MEDICAL','Referral slots',12+i*3]] as const)await tx.inventory.create({data:{organizationId:org,locationId:location.id,name:label,type,quantity}});
       for(let day=14;day>=1;day--){const at=new Date();at.setUTCDate(at.getUTCDate()-day);at.setUTCHours(0,0,0,0);await tx.demand.create({data:{organizationId:org,locationId:location.id,date:at,demand:110+i*23+(14-day)*4,fulfilled:100+i*23+(14-day)*4}});}
       for(let j=0;j<6;j++){
         const b=await tx.beneficiary.create({data:{organizationId:org,name:'Fictional judge fixture '+(i*6+j+1),locality:area,householdSize:2+j}});
         const type=['FOOD','RATION','MEDICAL'][j%3],quantity=j+1,status=j===5?'DELIVERED':j%2===0?'PENDING':'APPROVED';
         const request=await tx.request.create({data:{organizationId:org,beneficiaryId:b.id,locationId:location.id,type,quantity,reference:'JUDGE-'+randomBytes(7).toString('hex').toUpperCase(),trackingHash:createHash('sha256').update(randomBytes(32)).digest('hex'),status}});
         if(status==='DELIVERED'){
           const inv=await tx.inventory.findFirstOrThrow({where:{organizationId:org,locationId:location.id,type}});
           const stock=await reserveInventory(tx,actor,inv.id,type,quantity);
           const allocation=await tx.allocation.create({data:{organizationId:org,requestId:request.id,inventoryId:inv.id,quantity,token:createHash('sha256').update(randomBytes(32)).digest('hex'),tokenNonce:randomBytes(24).toString('hex'),tokenExpiresAt:new Date(0),deliveredAt:new Date()}});
           await recordReservation(tx,actor,inv.id,allocation.id,quantity,stock);
         }
       }
     }
   }
   if(!await tx.duplicate.count({where:{organizationId:org}})){
     const places=await tx.location.findMany({where:{organizationId:org}});
     for(const place of places){const pair=await tx.beneficiary.findMany({where:{organizationId:org,locality:place.area},orderBy:{name:'asc'},take:2});if(pair.length===2)await tx.duplicate.create({data:{organizationId:org,beneficiaryId:pair[0].id,candidateId:pair[1].id,score:50,reasons:['Similar name','Same locality']}});}
   }
   if(!await tx.financeFund.count({where:{organizationId:org}})){
     if(await tx.financeEntry.count({where:{organizationId:org}})||await tx.financeDonor.count({where:{organizationId:org}})||await tx.financeCampaign.count({where:{organizationId:org}}))throw new Error('Incomplete finance fixture; refusing to overwrite');
     const funds=await Promise.all(fundDefinitions.map(f=>tx.financeFund.create({data:{organizationId:org,...f}})));
     const fund=(category:string)=>funds.find(f=>f.category===category)!;
     const d1=await tx.financeDonor.create({data:{organizationId:org,type:'CORPORATE',name:'Fictional Hope Foundation'}});
     const d2=await tx.financeDonor.create({data:{organizationId:org,type:'INDIVIDUAL',name:'Fictional Demo Supporter'}});
     const loc=await tx.location.findFirst({where:{organizationId:org}});
     const c1=await tx.financeCampaign.create({data:{organizationId:org,name:'Fictional Community Meals',fundId:fund('FOOD').id,targetAmount:new Prisma.Decimal('50000.00'),locationId:loc?.id}});
     const c2=await tx.financeCampaign.create({data:{organizationId:org,name:'Fictional Ration Support',fundId:fund('RATION').id,targetAmount:new Prisma.Decimal('40000.00')}});
     const rows=[{category:'FOOD',amount:'25000.50',kind:'DONATION',channel:'BANK',donorId:d1.id,campaignId:c1.id,locationId:loc?.id},
      {category:'FOOD',amount:'3250.25',kind:'EXPENSE',channel:'BANK',campaignId:c1.id,locationId:loc?.id},
      {category:'RATION',amount:'12000.00',kind:'DONATION',channel:'CASH',donorId:d2.id,campaignId:c2.id},
      {category:'RATION',amount:'1000.10',kind:'EXPENSE',channel:'CASH',campaignId:c2.id},
      {category:'MEDICAL',amount:'5500.75',kind:'DONATION',channel:'BANK'},
      {category:'GENERAL',amount:'10000.00',kind:'DONATION',channel:'CASH'},
      {category:'RESTRICTED',amount:'4000.00',kind:'DONATION',channel:'BANK',purpose:fund('RESTRICTED').purpose}];
     for(const row of rows){const {category,amount,kind,...fields}=row;const e=await tx.financeEntry.create({data:{organizationId:org,fundId:fund(category).id,amount:new Prisma.Decimal(amount),kind,direction:kind==='DONATION'?'CREDIT':'DEBIT',description:'Fictional demonstration posting',actor:actor.id,reference:'JUDGE-FIN-'+randomBytes(10).toString('hex'),...fields}});await writeAudit(tx,actor,'FINANCE_'+kind+'_POSTED',e.id);}
     const item=await tx.financeEntry.create({data:{organizationId:org,fundId:fund('RATION').id,donorId:d1.id,campaignId:c2.id,kind:'DONATION',direction:'CREDIT',channel:'IN_KIND',quantity:20,itemDescription:'Fictional ration packs',description:'Fictional in-kind gift (not physical stock)',reference:'JUDGE-FIN-'+randomBytes(10).toString('hex'),actor:actor.id}});await writeAudit(tx,actor,'FINANCE_DONATION_POSTED',item.id);
   }
   if(!await tx.audit.count({where:{organizationId:org,action:'JUDGE_FIXTURE_INITIALIZED'}}))await writeAudit(tx,actor,'JUDGE_FIXTURE_INITIALIZED','fictional-preview');
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:30000});
 console.log('Fictional read-only judge organization and finance fixtures initialized (existing records unchanged).');
}
seedJudge().catch(()=>{console.error('Judge seed failed; no credentials or database details printed');process.exitCode=1}).finally(()=>db.$disconnect());
