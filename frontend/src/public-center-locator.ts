export type PublicCenter={id:string;name:string;area?:string;latitude?:unknown;longitude?:unknown};
const normalized=(v:unknown)=>String(v??'').normalize('NFKC').toLowerCase().trim();
export function filterRecordedCenters<T extends PublicCenter>(rows:T[],query:string):T[]{
 const term=normalized(query.slice(0,80));if(!term)return rows;
 return rows.filter(c=>normalized(c.name).includes(term)||normalized(c.area).includes(term));
}
export function recordedPosition(center:PublicCenter):[number,number]|null{
 const read=(x:unknown,limit:number)=>{if((typeof x!=='number'&&typeof x!=='string')||(typeof x==='string'&&!x.trim()))return null;const n=Number(x);return Number.isFinite(n)&&Math.abs(n)<=limit?n:null};
 const lat=read(center.latitude,90),lon=read(center.longitude,180);return lat===null||lon===null?null:[lat,lon];
}
export function nearbyRecordedCenters<T extends PublicCenter>(rows:T[],referenceId:string){
 const origin=rows.find(c=>c.id===referenceId);const a=origin&&recordedPosition(origin);if(!a)return [];
 const rad=(v:number)=>v*Math.PI/180;
 return rows.flatMap(center=>{const b=recordedPosition(center);if(center.id===referenceId||!b)return [];const y=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return [{center,km:12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,y))))}]}).sort((x,y)=>x.km-y.km||x.center.id.localeCompare(y.center.id)).slice(0,5);
}
