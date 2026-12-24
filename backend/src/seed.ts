import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {randomBytes,createHash,scryptSync} from 'node:crypto';
const db=new PrismaClient();const org='khidmat-demo';
async function seed(){
 if(await db.location.count({where:{organizationId:org}})){console.log('Seed already exists; left unchanged');return;}
 const password=process.env.DEMO_PASSWORD;if(!password)throw new Error('DEMO_PASSWORD missing');
 await db.$transaction(async tx=>{
 for(const [role,name] of [['ADMIN','Command Center Admin'],['INTAKE','Intake Officer'],['VERIFIER','Verification Officer'],['DISTRIBUTION','Distribution Officer']]){const salt=randomBytes(16).toString('hex');await tx.user.create({data:{organizationId:org,email:role.toLowerCase()+'@khidmat.example',name,role,passwordHash:salt+':'+scryptSync(password,salt,64).toString('hex')}});}
 const tenantSalt=randomBytes(16).toString('hex'); await tx.user.create({data:{organizationId:'relief-demo-trust',email:'isolation@khidmat.example',name:'Isolation Test Admin',role:'ADMIN',passwordHash:tenantSalt+':'+scryptSync(password,tenantSalt,64).toString('hex')}});
 const locs=await Promise.all([['Gulshan Community Center','Gulshan-e-Iqbal',24.9215,67.092],['Korangi Welfare Center','Korangi',24.837,67.13],['Lyari Relief Center','Lyari',24.867,66.999]].map(([name,area,lat,lon])=>tx.location.create({data:{organizationId:org,name:String(name),area:String(area),latitude:Number(lat),longitude:Number(lon)}})));
 for(let i=0;i<locs.length;i++){const l=locs[i];for(let d=14;d>=1;d--){const now=new Date(Date.now()+5*3600000);const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-d));const demand=100+17*i+(14-d)*10;await tx.demand.create({data:{organizationId:org,locationId:l.id,date,demand,fulfilled:demand-4}});}for(const [name,type,quantity] of [['Prepared meals','FOOD',140+i*15],['Family ration kits','RATION',60+i*10],['Medical referral slots','MEDICAL',25+i*4]])await tx.inventory.create({data:{organizationId:org,locationId:l.id,name:String(name),type:String(type),quantity:Number(quantity)}});}
 const names=['Amina Demo','Bilal Demo','Saira Demo','Naveed Demo','Farah Demo','Kamal Demo','Hina Demo','Usman Demo','Mariam Demo','Zain Demo','Sadia Demo','Imran Demo','Nadia Demo','Salman Demo','Mehwish Demo','Faizan Demo','Azra Demo','Tariq Demo','Sana Demo','Haris Demo','Aisha Demo','Ali Demo','Noreen Demo','Omar Demo','Zara Demo','Asad Demo','Samina Demo','Raza Demo','Ameena Demo','Bilal Demo'];const ben=[];
 for(let i=0;i<names.length;i++){const l=locs[i%3];ben.push(await tx.beneficiary.create({data:{organizationId:org,name:names[i],locality:l.area,householdSize:2+i%6,phone:i===0||i===28?'DEMO-CONTACT-001':i===1||i===29?'DEMO-CONTACT-002':null}}));}
 for(let i=0;i<36;i++){const b=ben[i%30],l=locs[i%3],type=i<18?'FOOD':i<30?'RATION':'MEDICAL';await tx.request.create({data:{organizationId:org,reference:'KHI-DEMO-'+String(i+1).padStart(3,'0'),trackingHash:createHash('sha256').update(randomBytes(24)).digest('hex'),beneficiaryId:b.id,locationId:l.id,type,quantity:1+i%6,status:i%3===0?'APPROVED':'PENDING',notes:'Fictional demonstration request'}});}
 for(const [a,b,score,reasons] of [[0,28,90,['Matching contact','Similar name']],[1,29,90,['Matching contact','Similar name']],[3,9,50,['Potential near-match; human review required']]] as const)await tx.duplicate.create({data:{organizationId:org,beneficiaryId:ben[a].id,candidateId:ben[b].id,score,reasons:[...reasons]}});
 await tx.audit.create({data:{organizationId:org,actor:'seed',action:'DEMO_DATA_INITIALIZED',target:'fictional dataset'}});
 });console.log('Fictional data seeded: 3 locations, 30 beneficiaries, 36 requests, 42 historical observations, 9 inventory records, 4 staff users.');
}
seed().catch(()=>{console.error('Seed failed');process.exitCode=1}).finally(()=>db.$disconnect());
