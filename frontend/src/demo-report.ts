/** Strictly aggregate, fictional public portfolio report. No object expansion, names, identifiers, notes, or secrets. */
export function demoReport(snapshot:unknown, capturedAt:Date):string|null {
  if(!snapshot || typeof snapshot !== 'object' || !Number.isFinite(capturedAt.getTime()))return null;
  const data=snapshot as {overview?:Record<string,unknown>};
  const overview=data.overview;
  if(!overview || typeof overview!=='object')return null;
  const counters=[['Total requests','totalRequests'],['Beneficiaries','totalBeneficiaries'],['Pending review','pending'],['Approved','approved'],['Aid delivered','delivered'],['Potential duplicate cases','duplicateCases']] as const;
  const count=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
  if(!counters.every(([,key])=>count(overview[key])))return null;
  const types=['FOOD','RATION','MEDICAL'];
  const statuses=['PENDING','APPROVED','ALLOCATED','DELIVERED','REJECTED'];
  function group(value:unknown,keys:string[],key:'type'|'status'){
    if(!Array.isArray(value)||value.length!==keys.length)return null;
    const result=new Map<string,number>();
    for(const entry of value){
      if(!entry || typeof entry!=='object' || !keys.includes(entry[key]) || result.has(entry[key]) || !count(entry.count))return null;
      result.set(entry[key],entry.count);
    }
    return keys.map(label=>[label,result.get(label)!] as const);
  }
  const byType=group(overview.byType,types,'type'),byStatus=group(overview.byStatus,statuses,'status');
  if(!byType||!byStatus||byType.reduce((n,[,v])=>n+v,0)!==overview.totalRequests||byStatus.reduce((n,[,v])=>n+v,0)!==overview.totalRequests)return null;
  const rows:(string|number)[][]=[
    ['Khidmat AI','Fictional read-only portfolio demo'],
    ['Retrieved UTC',capturedAt.toISOString()],['Section','Metric','Count'],
    ...counters.map(([label,key])=>['Overview',label,overview[key] as number]),
    ...byType.map(([label,value])=>['Assistance category',label,value]),
    ...byStatus.map(([label,value])=>['Request status',label,value]),
  ];
  return rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
