/** Finance currency is handled in decimal strings and bigint minor units only. */
export function validMoney(value:string):boolean {
  return /^\d{1,16}(?:\.\d{1,2})?$/.test(value)&&!/^0+(?:\.0{1,2})?$/.test(value);
}
export function moneyDisplay(value:unknown):string {
  if(typeof value!=='string'&&typeof value!=='number')return '—';
  const s=String(value),m=/^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if(!m)return '—';
  return 'PKR '+m[1]+m[2].replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+(m[3]||'').padEnd(2,'0');
}
function minor(value:unknown):bigint|null{
  if(typeof value!=='string')return null;
  const m=/^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if(!m)return null;
  const n=BigInt(m[2])*100n+BigInt((m[3]||'').padEnd(2,'0'));
  return m[1]? -n : n;
}
export function campaignProgress(raised:unknown,target:unknown):{percent:string;meter:number}|null{
  const r=minor(raised),t=minor(target);
  if(r===null||t===null||t<=0n)return null;
  const percentage=((r<0n?0n:r)*100n+t/2n)/t;
  return {percent:String(percentage),meter:Number(percentage>100n?100n:percentage)};
}
export function csvCell(value:unknown):string {
  let text=String(value??'');
  // Strict numeric strings are server-verified amounts, not formula expressions.
  // Untrusted leading formula characters are prefixed to prevent evaluation.
  if(!/^-?\d+(?:\.\d{1,2})?$/.test(text)&&/^[\s\u0000-\u001f]*[=+@-]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function financeCsv(rows:unknown[][]):string {return rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n'}

/** Ratios represent the magnitude of actual signed net amounts on one common scale. */
export function monthlyBarRatios(records:{donations:string;expenses:string}[]):{negative:boolean|null;percent:number|null}[][]{
  const values=records.map(r=>[minor(r.donations),minor(r.expenses)]);
  const magnitude=(n:bigint)=>n<0n?-n:n;
  let max=0n;
  for(const pair of values)for(const n of pair)if(n!==null&&magnitude(n)>max)max=magnitude(n);
  return values.map(pair=>pair.map(n=>n===null?{negative:null,percent:null}:{negative:n<0n,percent:max===0n?0:Number((magnitude(n)*10000n)/max)/100}));
}
