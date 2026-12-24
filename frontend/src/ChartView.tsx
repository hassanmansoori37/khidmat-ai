import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Cell } from 'recharts';
import { BarChart3 } from 'lucide-react';

const colors = ['#059669','#0F766E','#2563EB','#7C3AED','#B45309'];
const tick = (v: any) => typeof v === 'string' && v.length > 15 ? v.slice(0, 13) + '…' : v;
export default function Chart({ data, x, y, kind = 'bar' }: { data: any[], x: string, y: string, kind?: 'bar' | 'line' }) {
  if (!data.length) return <div className="empty intel-empty-chart"><BarChart3 size={25}/><h3>No chart data available</h3></div>;
  return <div className="chart intel-rechart" aria-label={(kind === 'bar' ? 'Bar chart. ' : 'Line chart. ') + data.map(d => String(d[x] ?? 'Unknown') + ': ' + String(d[y] ?? 'Not available')).join('; ')} role="img">
    <ResponsiveContainer width="100%" height="100%">
      {kind === 'bar' ? <BarChart data={data} margin={{top: 12,right: 5,left: -18,bottom: 0}} barCategoryGap="26%">
        <CartesianGrid stroke="#DDE6ED" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey={x} tick={{fontSize: 10, fill: '#475569'}} tickLine={false} axisLine={false} tickFormatter={tick} interval={0}/>
        <YAxis allowDecimals={false} tick={{fontSize: 10,fill:'#64748B'}} tickLine={false} axisLine={false}/>
        <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{background:'#fff',border:'1px solid #DCE6E7',borderRadius:10,boxShadow:'0 12px 28px #0F172A15',fontSize:12}} itemStyle={{color:'#047857'}} />
        <Bar dataKey={y} fill="#059669" radius={[6,6,0,0]} maxBarSize={46} isAnimationActive={false}>{data.map((entry, i) => <Cell key={String(entry[x] ?? i)} fill={colors[i % colors.length]}/>)}</Bar>
      </BarChart> : <LineChart data={data} margin={{top: 12,right: 8,left: -18,bottom: 0}}>
        <CartesianGrid stroke="#DDE6ED" strokeDasharray="3 4" vertical={false}/>
        <XAxis dataKey={x} tick={{fontSize:10,fill:'#475569'}} tickLine={false} axisLine={false} tickFormatter={tick}/>
        <YAxis allowDecimals={false} tick={{fontSize:10,fill:'#64748B'}} tickLine={false} axisLine={false}/>
        <Tooltip contentStyle={{background:'#fff',border:'1px solid #DCE6E7',borderRadius:10,boxShadow:'0 12px 28px #0F172A15',fontSize:12}} itemStyle={{color:'#047857'}}/>
        <Line type="monotone" dataKey={y} stroke="#059669" strokeWidth={2.7} dot={{r:3,fill:'#059669',stroke:'#fff',strokeWidth:1.5}} activeDot={{r:5,fill:'#047857'}} isAnimationActive={false}/>
      </LineChart>}
    </ResponsiveContainer>
  </div>;
}
