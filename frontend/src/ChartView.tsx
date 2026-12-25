import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,LineChart,Line,Cell} from 'recharts';
import {BarChart3} from 'lucide-react';
import {useIntelText,intelPretty} from './intelligence-copy';
import './intelligence-next.css';

const colors=['#059669','#0F766E','#2563EB','#7C3AED','#B45309'];
// Do not shorten exact data in the accessible/visible values list. A short SVG
// tick is permissible on crowded charts; the accompanying list is authoritative.
const tick=(v:any)=>typeof v==='string'&&v.length>18?v.slice(0,16)+'…':v;
export default function Chart({data,x,y,kind='bar'}:{data:any[];x:string;y:string;kind?:'bar'|'line'}){
 const ui=useIntelText();
 if(!data.length)return <div className="empty intel-empty-chart"><BarChart3 size={25}/><h3>{ui('No chart data available')}</h3></div>;
 const label=(item:any)=>String(item[x]??ui('Unknown'));
 const value=(item:any)=>String(item[y]??ui('Not available'));
 const summary=ui(kind==='bar'?'Bar chart':'Line chart')+'. '+data.map(d=>label(d)+': '+value(d)).join('; ');
 const seriesName=ui(y==='count'?'Recorded count':intelPretty(y));
 const plot=<div className="chart intel-rechart" aria-label={summary} role="img" dir="ltr">
  <ResponsiveContainer width="100%" height="100%">
   {kind==='bar'?<BarChart data={data} margin={{top:12,right:8,left:-12,bottom:8}} barCategoryGap="26%">
    <CartesianGrid stroke="#DDE6ED" strokeDasharray="3 4" vertical={false}/>
    <XAxis dataKey={x} tick={{fontSize:11,fill:'#475569'}} tickLine={false} axisLine={false} tickFormatter={tick} interval={0}/>
    <YAxis allowDecimals={false} tick={{fontSize:11,fill:'#64748B'}} tickLine={false} axisLine={false}/>
    <Tooltip cursor={{fill:'#F1F5F9'}} contentStyle={{background:'#fff',border:'1px solid #DCE6E7',borderRadius:10,boxShadow:'0 12px 28px #0F172A15',fontSize:12}} itemStyle={{color:'#047857'}}/>
    <Bar dataKey={y} name={seriesName} fill="#059669" radius={[6,6,0,0]} maxBarSize={46} isAnimationActive={false}>{data.map((entry,i)=><Cell key={String(entry[x]??i)} fill={colors[i%colors.length]}/>)}</Bar>
   </BarChart>:<LineChart data={data} margin={{top:12,right:8,left:-12,bottom:8}}>
    <CartesianGrid stroke="#DDE6ED" strokeDasharray="3 4" vertical={false}/>
    <XAxis dataKey={x} tick={{fontSize:11,fill:'#475569'}} tickLine={false} axisLine={false} tickFormatter={tick} interval="preserveStartEnd" minTickGap={20}/>
    <YAxis allowDecimals={false} tick={{fontSize:11,fill:'#64748B'}} tickLine={false} axisLine={false}/>
    <Tooltip contentStyle={{background:'#fff',border:'1px solid #DCE6E7',borderRadius:10,boxShadow:'0 12px 28px #0F172A15',fontSize:12}} itemStyle={{color:'#047857'}}/>
    <Line type="monotone" dataKey={y} name={seriesName} stroke="#059669" strokeWidth={2.7} dot={{r:3,fill:'#059669',stroke:'#fff',strokeWidth:1.5}} activeDot={{r:5,fill:'#047857'}} isAnimationActive={false}/>
   </LineChart>}
  </ResponsiveContainer>
 </div>;
 return <figure className="intel-chart-figure">
  {plot}
  {kind==='bar'&&data.length<=8?<dl className="intel-chart-values" aria-label={ui('Exact chart values')}>{data.map((item,i)=><div key={i}><dt><i aria-hidden="true" style={{background:colors[i%colors.length]}}/><span>{label(item)}</span></dt><dd>{value(item)}</dd></div>)}</dl>
   :<details className="intel-chart-exact"><summary>{ui('Exact chart values')}</summary><dl className="intel-chart-values">{data.map((item,i)=><div key={i}><dt>{label(item)}</dt><dd>{value(item)}</dd></div>)}</dl></details>}
 </figure>;
}
