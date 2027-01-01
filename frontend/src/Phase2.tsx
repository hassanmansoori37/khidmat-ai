import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  MapPin, RefreshCw, Download, Filter, AlertCircle, CheckCircle2, Sparkles, Send,
  Clock, PackageCheck, ClipboardList, Users, TrendingUp, Bell, ArrowRight, ScanLine,
  SearchCheck, Layers3, ShieldCheck, BarChart3, CalendarDays, ChevronRight, Package, Info,
  X, CircleHelp, LocateFixed, MessageSquare, Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, rows, errorText, apiText, publicDemoBuild } from './api';
import {PublicCenterSearch,PublicNearbyCenters} from './PublicCenterLocator';
import {filterRecordedCenters} from './public-center-locator';
import {useLanguage} from './Language';
import {useIntelText,localIntelDate} from './intelligence-copy';
import './intelligence-next.css';
import {demoReport} from './demo-report';

const MapView = lazy(() => import('./MapView'));
const Chart = lazy(() => import('./ChartView'));
const pretty = (x: any) => String(x ?? '—').replaceAll('_', ' ').toLowerCase().replace(/^./, s => s.toUpperCase());
const num = (x: any) => x ?? '—';

function useLive(path: string, interval = 0) {
  const sequence = useRef(0), [data, setData] = useState<any>(null), [error, setError] = useState(''), [busy, setBusy] = useState(true), [updated, setUpdated] = useState<Date | null>(null);
  const reload = async () => {
    const id = ++sequence.current;
    setBusy(true); setError('');
    try {
      const result = await api(path);
      if (id !== sequence.current) return;
      setData(result); setUpdated(new Date());
    } catch (e) {
      if (id === sequence.current) setError(errorText(e));
    } finally {
      if (id === sequence.current) setBusy(false);
    }
  };
  useEffect(() => {
    setData(null); setUpdated(null); void reload();
    const timer = interval ? window.setInterval(reload, interval) : 0;
    return () => { sequence.current++; window.clearInterval(timer); };
  }, [path, interval]);
  return { data, error, busy, updated, reload };
}

function ErrorBox({ text }: { text: string }) {
  return text ? <div role="alert" className="notice error intel-error"><AlertCircle size={18} /><span>{text}</span></div> : null;
}

function Head({ eyebrow, title, description, children }: { eyebrow: string, title: string, description: string, children?: React.ReactNode }) {
  const ui=useIntelText();return <div className="page-title intel-heading">
    <div><div className="eyebrow intel-eyebrow"><span />{ui(eyebrow)}</div><h1>{ui(title)}</h1><p>{ui(description)}</p></div>
    {children}
  </div>;
}

function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function csvQuote(v: unknown) {
  let text = String(v ?? '');
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function ReceiptDownload({ receipt, label = 'Download delivery receipt' }: { receipt: any, label?: string }) {
  return <button className="btn secondary" onClick={() => download([
    ['Reference', 'Assistance', 'Quantity', 'Delivered at', 'Pickup center'],
    [receipt.reference, receipt.type, receipt.quantity, receipt.deliveredAt, receipt.location?.name]
  ].map(row => row.map(csvQuote).join(',')).join('\r\n'), 'khidmat-delivery-receipt.csv', 'text/csv;charset=utf-8')}><Download size={17} />{label}</button>;
}

function Freshness({ updated, busy, error, waiting }: { updated: Date | null, busy: boolean, error: string, waiting: string }) {
  const {t,urdu}=useLanguage(),ui=useIntelText();return <div className="intel-freshness" role="status">
    <span className={'intel-status-dot ' + (error ? 'is-error' : busy ? 'is-pending' : updated ? 'is-live' : 'is-pending')} />
    <span>{error ? (updated ? t('Refresh failed. Last recorded snapshot retained.','تازہ نہیں ہو سکا؛ آخری ریکارڈ محفوظ ہے۔') : t('Unable to load data.','ڈیٹا لوڈ نہیں ہو سکا۔')) : busy ? t('Refreshing live records…','تازہ ریکارڈ لوڈ ہو رہا ہے…') : updated ? t('Last updated ','آخری تازہ کاری ') + localIntelDate(updated,urdu,'time') : ui(waiting)}</span>
    <span className="intel-divider" /><span>{t("Auto-refresh every 30 sec","ہر ۳۰ سیکنڈ میں خودکار تازہ کاری")}</span>
  </div>;
}
function PanelHead({ icon: Icon, title, hint, children }: { icon: typeof Activity, title: string, hint?: string, children?: React.ReactNode }) {
  const ui=useIntelText();return <div className="intel-panel-head">
    <div className="intel-panel-title"><span className="intel-panel-icon"><Icon size={18} /></span><div><h3>{ui(title)}</h3>{hint && <p>{ui(hint)}</p>}</div></div>
    {children}
  </div>;
}
function ChartLoading() {
  const {t}=useLanguage();return <div className="intel-chart-loading" role="status" aria-label={t("Loading chart","چارٹ لوڈ ہو رہا ہے")}><div /><div /><div /><div /><div /><span>{t("Loading chart…","چارٹ لوڈ ہو رہا ہے…")}</span></div>;
}
function EmptyData({ text }: { text: string }) {
  const ui=useIntelText();return <div className="intel-empty"><Info size={18} /><p>{ui(text)}</p></div>;
}

export function CommandCenter({readOnly=false}:{readOnly?:boolean}) {
  const {t,urdu}=useLanguage(),ui=useIntelText();
  const q = useLive('/analytics/command-center', 30000), d = q.data?.overview || {}, alerts = rows(q.data?.stockAlerts), forecastAlerts = rows(q.data?.forecastAlerts), activity = rows(q.data?.recentActivity), forecasts = rows(q.data?.forecasts);
  const [showAlerts, setShowAlerts] = useState(false);
  // The public report is a deliberate, strict allowlist of fresh aggregate counters. No raw records.
  const publicReport = readOnly && publicDemoBuild && q.updated && !q.busy && !q.error ? demoReport(q.data,q.updated) : null;
  // Exclude unknown estimates from sums; center-specific deficits are not offset by another center's surplus.
  const knownForecasts=forecasts.filter(f=>typeof f.expected==='number'&&Number.isFinite(f.expected)&&typeof f.shortage==='number'&&Number.isFinite(f.shortage));
  const projectedShortages=knownForecasts.filter(f=>f.shortage>0);
  const totalMealShortage=knownForecasts.reduce((sum,f)=>sum+f.shortage,0);
  const metrics = [
    { Icon: ClipboardList, label: 'Total requests', value: d.totalRequests, description: 'Recorded aid applications', tone: 'emerald' },
    { Icon: Users, label: 'Beneficiaries', value: d.totalBeneficiaries, description: 'Households and individuals', tone: 'blue' },
    { Icon: Clock, label: 'Pending review', value: d.pending, description: 'Awaiting staff assessment', tone: 'amber' },
    { Icon: PackageCheck, label: 'Aid delivered', value: d.delivered, description: 'Recorded distributions', tone: 'teal' }
  ];
  return <div className="intel-page intel-dashboard">
    <Head eyebrow="OPERATIONS OVERVIEW" title="Welfare at a glance" description="Monitor the full assistance journey — from incoming requests to accountable delivery.">
      <div className="intel-actions">
        <button className="btn secondary" onClick={() => setShowAlerts(!showAlerts)} aria-expanded={showAlerts} aria-controls="intel-alerts"><Bell size={17} /> {ui("Notifications")} {q.data && <span className="intel-count">{alerts.length + forecastAlerts.length}</span>}</button>
        {readOnly&&publicDemoBuild&&<button disabled={!publicReport} className="btn secondary" onClick={()=>{if(publicReport)download(publicReport,'khidmat-fictional-welfare-summary.csv','text/csv;charset=utf-8')}}><Download size={17}/>{t('Export summary CSV','خلاصہ CSV ڈاؤن لوڈ کریں')}</button>}
        <button disabled={q.busy} className="btn secondary" onClick={q.reload}><RefreshCw size={17} className={q.busy ? 'intel-spin' : ''} />{ui(q.busy ? 'Refreshing…' : 'Refresh now')}</button>
      </div>
    </Head>
    <ErrorBox text={q.error} />
    <Freshness updated={q.updated} busy={q.busy} error={q.error} waiting="Awaiting live data" />
    {readOnly&&publicDemoBuild&&<p className="intel-method-note"><ShieldCheck size={16}/>{t("The summary CSV contains fictional aggregate counts only. Refresh successfully before exporting; no personal records are included. CSV column labels are in English.","خلاصہ CSV میں صرف فرضی مجموعی اعداد ہیں۔ ڈاؤن لوڈ سے پہلے کامیاب تازہ کاری کریں؛ ذاتی ریکارڈ شامل نہیں۔ CSV کے کالم انگریزی میں ہیں۔")}</p>}
    {showAlerts && <section id="intel-alerts" className="panel notification-panel intel-notifications">
      <PanelHead icon={Bell} title="Operational notifications" hint="Stock pressure now and forecast shortages tomorrow"><button className="btn secondary small" onClick={() => setShowAlerts(false)}>{ui("Close")}</button></PanelHead>
      <div className="intel-notification-grid">
        <div>
          <h4 className="intel-section-label">{t("Open-request stock shortage","زیر التوا درخواستوں کے لیے ذخیرے کی کمی")}</h4>
          {alerts.length ? alerts.map((a, i) => <div className="alert-row intel-alert" key={i}><span className="intel-alert-icon"><AlertCircle size={18} /></span><div><b>{a.name} · {ui(pretty(a.type))}</b><p>{num(a.shortage)} {ui('shortage')} · {num(a.stock)} {ui('stock')} · {num(a.openQuantity)} {ui('open demand')}</p></div><Link to="/staff/map" className="btn secondary small">{ui("View")}</Link></div>) : <EmptyData text={q.error ? 'Could not load stock alerts.' : q.busy ? 'Checking alerts…' : 'No open-request shortage alerts returned.'} />}
        </div>
        <div>
          <h4 className="intel-section-label">{t("Forecast shortage (tomorrow)","کل کی متوقع کمی")}</h4>
          {forecastAlerts.length ? forecastAlerts.map((a, i) => <div className="alert-row intel-alert" key={'forecast' + i}><span className="intel-alert-icon"><AlertCircle size={18} /></span><div><b>{a.name} · {ui('expected meals')}</b><p>{num(a.shortage)} {ui('meals short')} · {num(a.expected)} {ui('expected')} · {num(a.available)} {ui('available')}</p></div><Link to="/staff/predict" className="btn secondary small">{ui("Forecast")}</Link></div>) : <EmptyData text={q.error ? 'Could not load forecast alerts.' : q.busy ? 'Checking forecasts…' : 'No forecast shortage alerts returned.'} />}
        </div>
      </div>
    </section>}
    <section className="intel-banner">
      <div className="intel-banner-content"><div className="intel-banner-kicker"><span /><span>{ui("KHIDMAT INTELLIGENCE ENGINE")}</span></div><h2>{t("Right aid. Right person. Right time.","درست امداد۔ درست فرد۔ درست وقت۔")}</h2><p>{t("Turn recorded welfare demand into coordinated action — review cases, prepare distribution and protect beneficiary dignity.","درج شدہ طلب کو منظم کارروائی میں بدلیں؛ درخواستوں کا جائزہ لیں، تقسیم تیار کریں اور مستحقین کے وقار کی حفاظت کریں۔")}</p><Link className="btn white" to={readOnly?'/staff/map':'/staff/requests'}>{ui(readOnly?'Explore welfare map':'Review requests')} <ArrowRight size={17} /></Link></div>
      <div className="intel-banner-art" aria-hidden="true">
        <div className="intel-banner-orbit orbit-outer"/><div className="intel-banner-orbit orbit-inner"/><div className="intel-banner-orbit orbit-middle"/>
        <span className="intel-banner-satellite satellite-top"><ClipboardList size={21}/></span><span className="intel-banner-satellite satellite-bottom"><MapPin size={21}/></span>
        <span className="intel-banner-center"><PackageCheck size={49} strokeWidth={1.45}/></span>
        <span className="intel-banner-satellite satellite-right"><Sparkles size={21}/></span>
      </div>
    </section>
    <section className="intel-kpis" aria-label={t("Live welfare records","تازہ فلاحی ریکارڈ")}>
      {metrics.map(({ Icon, label, value, description, tone }) => <article className={'panel stat intel-kpi tone-' + tone} key={label}>
        <div className="intel-kpi-header"><span className="intel-kpi-label">{ui(label)}</span><span className="intel-kpi-icon"><Icon size={20} strokeWidth={1.8} /></span></div>
        {q.busy && !q.data ? <div className="intel-number-skeleton" /> : <strong>{num(value)}</strong>}
        <p>{ui(description)}</p><span className="intel-kpi-rule" />
      </article>)}
    </section>
    <div className="intel-chart-grid">
      <section className="panel intel-panel"><PanelHead icon={BarChart3} title="Assistance by category" hint="Recorded requests by type of aid" /><Suspense fallback={<ChartLoading />}><Chart data={rows(d.byType).map(x => ({ ...x, type: ui(pretty(x.type)) }))} x="type" y="count" /></Suspense></section>
      <section className="panel intel-panel"><PanelHead icon={Activity} title="Request pipeline" hint="Current status across all recorded requests" /><Suspense fallback={<ChartLoading />}><Chart data={rows(d.byStatus).map(x => ({ ...x, status: ui(pretty(x.status)) }))} x="status" y="count" /></Suspense></section>
    </div>
    <div className="intel-insights-grid">
      <section className="panel intel-panel">
        <PanelHead icon={AlertCircle} title="Open-request stock shortages" hint="Categories where open demand exceeds current stock"><span className="intel-count">{q.data ? alerts.length : '—'}</span></PanelHead>
        {alerts.length ? alerts.slice(0, 6).map((a, i) => <div className="alert-row intel-alert" key={i}><span className="intel-alert-icon"><AlertCircle size={17} /></span><div><b>{a.name} · {ui(pretty(a.type))}</b><p>{num(a.stock)} {ui('in stock')} · {num(a.openQuantity)} {ui('open demand')}</p></div><span className="intel-risk-badge">{num(a.shortage)} {ui('units short')}</span></div>) : <EmptyData text={q.error ? 'Unable to load shortages.' : q.busy ? 'Loading…' : 'No open-request shortages returned.'} />}
        <Link className="intel-text-link" to="/staff/map">{ui("See demand map")} <ArrowRight size={16} /></Link>
      </section>
      <section className="panel intel-panel">
        <PanelHead icon={Clock} title="Recent recorded activity" hint="Latest actions in the welfare audit trail">{!readOnly&&<Link className="intel-text-link" to="/staff/audit">{ui("Audit")} <ChevronRight size={15}/></Link>}</PanelHead>
        {activity.length ? <div className="intel-feed">{activity.slice(0, 8).map((a, i) => <div className="intel-feed-item" key={a.id || i}><span className="intel-feed-icon">{/delivered|approved/i.test(a.action) ? <CheckCircle2 size={16} /> : <Activity size={16} />}</span><div><b>{ui(pretty(a.action))}</b><p>{localIntelDate(a.createdAt,urdu)}</p></div></div>)}</div> : <EmptyData text={q.error ? 'Unable to load recent activity.' : q.busy ? 'Loading…' : 'No recent activity returned.'} />}
      </section>
    </div>
    <section className="panel intel-panel">
      <PanelHead icon={CalendarDays} title="Tomorrow's forecast snapshot" hint="Expected meals against current food stock"><Link to="/staff/predict" className="btn secondary small">{ui("Open forecast")} <ArrowRight size={15}/></Link></PanelHead>
      {forecasts.length ? <>
        <div className="intel-plan-summary" aria-label={ui('Forecast plan summary')}>
          <div><small>{ui('Centers with an estimate')}</small><strong>{knownForecasts.length}<span> / {forecasts.length}</span></strong></div>
          <div><small>{ui('Centers with projected shortage')}</small><strong>{projectedShortages.length}</strong></div>
          <div className={totalMealShortage>0?'has-risk':''}><small>{ui('Projected meals short')}</small><strong>{knownForecasts.length?totalMealShortage:'—'}</strong></div>
        </div>
        <p className="intel-method-note"><Info size={16}/>{ui('An estimate, not a promise of demand. Shortages are added per center; surplus at one center does not erase a shortage at another.')}</p>
        {knownForecasts.length<forecasts.length&&<p className="intel-method-note intel-method-warning"><AlertCircle size={16}/>{ui('Insufficient history at some centers; their missing estimates are not counted as zero.')}</p>}
        <div className="intel-forecast-grid">{forecasts.map((f,i)=>{
         const coverage=f.confidence==='NORMAL'?'Normal history coverage':f.confidence==='LOW'?'Limited history coverage':'Insufficient history';
         const known=typeof f.expected==='number'&&Number.isFinite(f.expected);
         return <article className="intel-forecast-card" key={f.id||i}><div className="intel-card-title"><MapPin size={17}/><h3>{f.location?.name||f.locationId}</h3></div>
          <p className="intel-forecast-date">{localIntelDate(f.date,urdu,'date')} · {ui(coverage)}</p>
          <div className="intel-forecast-numbers"><div><small>{ui('Expected meals')}</small><strong>{num(f.expected)}</strong></div><div><small>{ui('Current stock')}</small><strong>{num(f.available)}</strong></div></div>
          <div className={'intel-forecast-footer '+(f.shortage>0?'has-risk':!known?'is-unknown':'')}><span>{ui('Shortage')}</span><b>{num(f.shortage)}</b></div>
          <details className="intel-forecast-evidence"><summary>{ui('Forecast evidence')}</summary>
            <p>{ui(f.method||'Insufficient recorded data')}</p><dl><div><dt>{ui('Recorded observations')}</dt><dd>{rows(f.history).length}</dd></div><div><dt>{ui('Planning buffer')}</dt><dd>{typeof f.bufferPercent==='number'?f.bufferPercent+'%':'—'}</dd></div></dl>
          </details>
         </article>})}</div></> : <EmptyData text={q.error?'Unable to load forecasts.':q.busy?'Loading forecasts…':'No forecasts returned.'} />}
    </section>
    <section className="intel-tools">
      <div className="intel-tools-head"><div className="eyebrow">{ui("INTELLIGENCE ENGINE")}</div><h3>{t("Choose your next action","اگلی کارروائی منتخب کریں")}</h3></div>
      <div className="intel-tools-grid">
        {[
          { path: 'vision', title: 'Vision', desc: 'Digitize fictional forms and review extracted fields.', Icon: ScanLine, tone: 'emerald' },
          { path: 'verify', title: 'Verify', desc: 'Investigate duplicate signals with human oversight.', Icon: SearchCheck, tone: 'blue' },
          { path: 'predict', title: 'Predict', desc: 'Forecast tomorrow’s meals by welfare center.', Icon: TrendingUp, tone: 'amber' },
          { path: 'copilot', title: 'Copilot', desc: 'Ask questions about aggregate operational data.', Icon: Sparkles, tone: 'teal' }
        ].filter(({path})=>!readOnly||['verify','predict'].includes(path)).map(({ path, title, desc, Icon, tone }) => <Link key={path} className={'panel intel-tool-card tone-' + tone} to={'/staff/' + path}><span className="intel-kpi-icon"><Icon size={22} /></span><h3>{ui("Khidmat "+title)}</h3><p>{ui(desc)}</p><span className="intel-text-link">{ui("Open tool")} <ArrowRight size={15} /></span></Link>)}
      </div>
    </section>
  </div>;
}

export function DemandMapPage({ role }: { role?: string }) {
  const {t,urdu}=useLanguage(),ui=useIntelText();
  const [type, setType] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [query, setQuery] = useState(''), [selectedId, setSelectedId] = useState<string | null>(null), [exportError, setExportError] = useState(''), [filterError,setFilterError]=useState(''), [exporting, setExporting] = useState(false), q = useLive('/analytics/demand-map' + query, 30000);
  const detailsRef = useRef<HTMLElement | null>(null), focusCounter=useRef(0);
  const publicLocator=publicDemoBuild&&role==='DEMO_VIEWER';
  const [centerQuery,setCenterQuery]=useState(''),[zoomRequest,setZoomRequest]=useState<{id:string;number:number}|null>(null);
  const allCenters=rows(q.data), centers=publicLocator?filterRecordedCenters(allCenters,centerQuery):allCenters, selected=centers.find(c=>c.id===selectedId);
  function changeCenterQuery(text:string){setCenterQuery(text.slice(0,80));setSelectedId(null);setZoomRequest(null)}
  function selectCenter(id: string, reveal = false, zoom = false) {
    if(!centers.some(c=>c.id===id))return;
    setSelectedId(id);if(zoom)setZoomRequest({id,number:++focusCounter.current});
    if(reveal) requestAnimationFrame(()=>{detailsRef.current?.focus({preventScroll:true});detailsRef.current?.scrollIntoView({block:'nearest',behavior:'auto'});});
  }
  const areaCounts = Array.from(centers.reduce((a:Map<string,number>,c:any)=>{const key=c.area||ui('Area unspecified');a.set(key,(a.get(key)||0)+Number(c.count||0));return a;},new Map<string,number>()).entries()) as [string,number][];
  function filter() {
    if(from&&to&&from>to){setFilterError(ui('From date must not be after to date.'));return;}
    setFilterError('');
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    setSelectedId(null);setZoomRequest(null);setCenterQuery(''); setQuery(params.size ? '?' + params.toString() : '');
  }
  function resetFilters(){setType('');setFrom('');setTo('');setQuery('');setSelectedId(null);setZoomRequest(null);setCenterQuery('');setFilterError('')}
  async function exportCsv() {
    setExporting(true); setExportError('');
    try { download(await apiText('/analytics/export' + query), 'khidmat-aggregate-demand.csv', 'text/csv;charset=utf-8'); }
    catch (e) { setExportError(errorText(e)); }
    finally { setExporting(false); }
  }
  const applied = new URLSearchParams(query);
  return <div className="intel-page intel-map-page">
    <Head eyebrow="GEOGRAPHIC INTELLIGENCE" title="Karachi welfare demand" description="Center-level demand and shortage hotspots. No beneficiary coordinates.">
      {role === 'ADMIN' && <button className="btn secondary" disabled={exporting} onClick={exportCsv}><Download size={17} />{exporting ? t('Exporting…','برآمد ہو رہا ہے…') : t('Export aggregate CSV','مجموعی CSV برآمد کریں')}</button>}
    </Head>
    <ErrorBox text={q.error || exportError || filterError} /><Freshness updated={q.updated} busy={q.busy} error={q.error} waiting="Awaiting map data" />
    <section className="intel-map-metrics" aria-label={ui('Filtered center totals')}>
      {[
        { Icon: MapPin, label: 'Welfare centers', value: centers.length, note: 'In the filtered view', tone: 'emerald' },
        { Icon: ClipboardList, label: 'Recorded requests', value: centers.reduce((sum, c) => sum + Number(c.count || 0), 0), note: 'Across visible centers', tone: 'blue' },
        { Icon: AlertCircle, label: 'Centers with shortage', value: centers.filter(c => Number(c.shortage) > 0).length, note: 'Open demand above stock', tone: 'amber' }
      ].map(({ Icon, label, value, note, tone }) => <div className={'panel intel-map-stat tone-' + tone} key={label}><span className="intel-kpi-icon"><Icon size={20}/></span><div><small>{ui(label)}</small><strong>{q.data ? value : '—'}</strong><p>{ui(note)}</p></div></div>)}
    </section>
    <section className="panel intel-panel intel-filter-panel">
      <PanelHead icon={Filter} title="Explore demand" hint="Filter requests by category and recorded date; stock is current." />
      <form className="map-filters intel-map-filters" onSubmit={e => { e.preventDefault(); filter(); }}>
        <label>{t("Aid category","امداد کی قسم")}<select value={type} onChange={e => setType(e.target.value)}><option value="">{t("All categories","تمام اقسام")}</option>{['FOOD', 'RATION', 'MEDICAL'].map(x => <option key={x} value={x}>{ui(pretty(x))}</option>)}</select></label>
        <label>{t("From date","ابتدائی تاریخ")}<input type="date" value={from} onChange={e => setFrom(e.target.value)} max={to || undefined} /></label>
        <label>{t("To date","آخری تاریخ")}<input type="date" value={to} onChange={e => setTo(e.target.value)} min={from || undefined} /></label>
        <button className="btn primary"><Filter size={16} /> {t("Apply filters","فلٹر لاگو کریں")}</button><button type="button" className="btn secondary" disabled={q.busy} onClick={q.reload}><RefreshCw size={16} className={q.busy ? 'intel-spin' : ''} />{t("Refresh","تازہ کریں")}</button>
      </form>
      {publicLocator&&<PublicCenterSearch query={centerQuery} centers={centers} disabled={!q.data||!!q.error} onQuery={changeCenterQuery} onSelect={id=>selectCenter(id,true,true)}/>}
      <div className="intel-active-filter"><span className="intel-active-dot"/><b>{t("Showing:","دکھائی جا رہی ہیں:")}</b> {applied.get('type') ? ui(pretty(applied.get('type'))) : t('All categories','تمام اقسام')}{applied.get('from')&&<span>· {ui('From:')} <bdi>{applied.get('from')}</bdi></span>}{applied.get('to')&&<span>· {ui('To:')} <bdi>{applied.get('to')}</bdi></span>}{(query||centerQuery)&&<button className="btn secondary small" type="button" onClick={resetFilters}><X size={15}/>{ui('Reset filters')}</button>}</div>
    </section>
    {publicLocator&&!q.error&&<PublicNearbyCenters centers={centers} onSelect={id=>selectCenter(id,true,true)}/>}
    <div className="intel-map-workspace">
      <section className="panel intel-panel intel-map-panel">
        <PanelHead icon={LocateFixed} title="Pressure map" hint="Select a labeled center to inspect its demand.">
          <span className="map-legend"><i className="legend-low" /> {t("No shortage","کمی نہیں")} <i className="legend-high" /> {ui("Shortage")}</span>
        </PanelHead>
        <Suspense fallback={<div className="intel-map-loading" role="status">{t("Loading map…","نقشہ لوڈ ہو رہا ہے…")}</div>}><MapView centers={centers} selectedId={selectedId} zoomRequest={zoomRequest} onCenter={c => selectCenter(c.id,window.matchMedia('(max-width: 900px)').matches)} /></Suspense>
        <p className="intel-map-note"><Info size={16}/> {ui('Marker size reflects aggregate center request count. These are center-level pressure markers, not a continuous heatmap or household locations. If map tiles fail, the center table remains available.')}</p>
      </section>
      <section ref={detailsRef} tabIndex={-1} aria-label={ui("Center details")} className="panel intel-panel intel-center-panel">
        <PanelHead icon={MapPin} title="Center details" hint="Current category-level records" />
        {selected ? <div className="intel-selected-center">
          <div className="intel-selected-head"><div><span className="eyebrow">{t("SELECTED CENTER","منتخب مرکز")}</span><h3>{selected.name}</h3><p>{selected.area} · {selected.count} {ui('requests')}</p></div><button className="btn secondary small" aria-label={t("Close details","تفصیلات بند کریں")} onClick={() => setSelectedId(null)}><X size={15}/> {t("Close details","تفصیلات بند کریں")}</button></div>
          {rows(selected.byType).map((r, i) => <article className="intel-center-category" key={i}><h4>{ui(pretty(r.type))}</h4><dl><div><dt>{ui("Requested")}</dt><dd>{num(r.requestedQuantity)}</dd></div><div><dt>{ui("Outstanding")}</dt><dd>{num(r.openQuantity)}</dd></div><div><dt>{ui("Stock")}</dt><dd>{num(r.stock)}</dd></div><div><dt>{ui("Shortage")}</dt><dd className={r.shortage > 0 ? 'red' : 'green'}>{num(r.shortage)}</dd></div></dl></article>)}
        </div> : <div className="intel-center-list">
          <p className="intel-center-intro">{ui('Choose a marker or select a welfare center below.')}</p>
          {centers.length ? centers.map((c, i) => <button type="button" className="intel-center-choice" key={c.id || i} onClick={() => setSelectedId(c.id)}><span className={'intel-center-pin ' + (Number(c.shortage) > 0 ? 'has-risk' : '')}><MapPin size={19}/></span><span className="intel-center-text"><b><span className="intel-center-list-index">{i+1}</span> {c.name}</b><small>{c.area} · {num(c.count)} {ui('requests')}</small><span className={Number(c.shortage) > 0 ? 'intel-risk-badge' : 'intel-ok-badge'}>{ui(Number(c.shortage)>0?'Shortage recorded':'No shortage recorded')}</span></span><ChevronRight size={17}/></button>) : <EmptyData text={q.busy ? 'Loading center data…' : 'No centers returned.'} />}
        </div>}
      </section>
    </div>
    <section className="panel intel-panel intel-stock-explanation">
      <PanelHead icon={Info} title="How stock pressure is calculated" hint="Only pending and approved requests count as open demand. Stock is current. A surplus in one aid category cannot offset another category’s shortage."/>
      <div className="intel-category-deficits" aria-label={ui('Total short units by aid category')}>
       {(applied.get('type')?[applied.get('type')!]:['FOOD','RATION','MEDICAL']).map(type=>{
        const facts=centers.flatMap(c=>rows(c.byType).filter(r=>r.type===type));
        const shortage=facts.reduce((sum,r)=>sum+Number(r.shortage||0),0);
        return <div key={type} className={shortage>0?'has-risk':''}><span>{ui(pretty(type))}</span><strong>{q.data?shortage:'—'}</strong><small>{ui('units short')}</small></div>
       })}
      </div>
      <p className="intel-method-note">{ui('Category shortage = max(0, open demand − current stock).')} {ui('Categories have different units; do not add meals, ration kits and medical referrals together.')}</p>
    </section>
    <section className="panel intel-panel"><PanelHead icon={Layers3} title="Area-wise demand" hint="Recorded requests grouped by area" />
      <div className="intel-area-grid">{areaCounts.map(([area, count]) => <article className="intel-area-card" key={area}><span className="intel-area-icon"><MapPin size={18}/></span><div><h3>{area}</h3><p>{ui('Recorded requests across centers')}</p></div><strong>{String(count)}</strong></article>)}</div>
      {!areaCounts.length && <EmptyData text={q.busy ? 'Loading area data…' : 'No area totals returned.'} />}
    </section>
    <section className="panel intel-panel"><PanelHead icon={ClipboardList} title="Center demand breakdown" hint="Inspect each center’s requested assistance and current stock" />
      <div className="table-wrap intel-table"><table><thead><tr><th>{ui("Center")}</th><th>{ui("Area")}</th><th>{ui("Requests")}</th><th>{ui("Category details")}</th></tr></thead><tbody>{centers.map((c, i) => <tr key={c.id || i}><td><div className="intel-table-center"><span className={'intel-center-pin ' + (Number(c.shortage) > 0 ? 'has-risk' : '')}><MapPin size={15}/></span><b>{c.name}</b></div></td><td>{c.area}</td><td><strong>{num(c.count)}</strong></td><td><button className="btn secondary small" onClick={() => selectCenter(c.id, true)}>{t("Inspect stock / shortage","ذخیرہ اور کمی دیکھیں")} <ChevronRight size={15}/></button></td></tr>)}</tbody></table></div>
      {!centers.length && <EmptyData text={q.busy ? 'Loading center data…' : 'No centers returned.'} />}
    </section>
  </div>;
}

type Exchange = { question: string, response?: any, error?: string, pending?: boolean };
export function Copilot() {
  const {t,urdu}=useLanguage(),ui=useIntelText();
  const [question, setQuestion] = useState(''), [exchanges, setExchanges] = useState<Exchange[]>([]), [busy, setBusy] = useState(false);
  const lastRef = useRef<HTMLDivElement | null>(null);
  const currentResponse = [...exchanges].reverse().find(x => x.response)?.response;
  const latest = exchanges[exchanges.length - 1];
  async function ask(q: string) {
    const trimmed = q.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setExchanges(prev => [...prev.slice(-7), { question: trimmed, pending: true }]);
    try {
      const response = await api('/ai/copilot', { question: trimmed });
      setExchanges(prev => prev.map((x, i) => i === prev.length - 1 ? { ...x, response, pending: false } : x));
    } catch (e) {
      setExchanges(prev => prev.map((x, i) => i === prev.length - 1 ? { ...x, error: errorText(e), pending: false } : x));
    } finally { setBusy(false); }
  }
  useEffect(() => { if (exchanges.length) lastRef.current?.scrollIntoView({ behavior: 'instant', block: 'nearest' }); }, [exchanges.length, busy]);
  const prompts = [
    { text: 'Which centers face stock shortages?', Icon: Package, label: 'Inventory & stock' },
    { text: 'What does tomorrow’s meal forecast show?', Icon: CalendarDays, label: 'Demand forecasting' },
    { text: 'How many requests need review?', Icon: ClipboardList, label: 'Request operations' }
  ];
  return <div className="intel-page intel-copilot">
    <Head eyebrow="KHIDMAT INTELLIGENCE ENGINE" title="Khidmat Copilot" description="Gemini-assisted aggregate operations guidance. No beneficiary identifiers or individual records."><span className="intel-readonly-chip"><ShieldCheck size={16}/> {t("Read-only AI assistant","صرف مشاہدے کا اے آئی معاون")}</span></Head>
    <div className="intel-copilot-layout">
      <section className="panel intel-chat">
        <header className="intel-chat-header"><div className="intel-chat-brand"><span className="intel-chat-avatar"><Sparkles size={23}/></span><div><h3>{ui("Khidmat Copilot")}</h3><p>{t("Aggregate insights · Gemini assisted","مجموعی بصیرت · جیمنائی کی مدد سے")}</p></div></div><span className="intel-chat-tag"><span/> {ui('Operations')}</span></header>
        <div className="intel-chat-body">
          {!exchanges.length ? <div className="intel-chat-empty">
            <div className="intel-chat-emblem"><Sparkles size={31} strokeWidth={1.7}/></div>
            <div className="eyebrow">{ui('A MORE INFORMED RESPONSE')}</div>
            <h2>{ui('What would you like to understand?')}</h2>
            <p>{ui('Ask a question about your current operational data or choose one of these areas to explore.')}</p>
            <div className="intel-prompt-list">{prompts.map(({ text, Icon, label }) => <button type="button" key={text} className="intel-prompt" disabled={busy} onClick={() => { setQuestion(text); void ask(text); }}><span className="intel-prompt-icon"><Icon size={21}/></span><span><small>{ui(label)}</small><b>{ui(text)}</b></span><ArrowRight size={17}/></button>)}</div>
            <p className="intel-chat-privacy"><ShieldCheck size={16}/> {ui('Advice supports human decisions; it cannot approve or allocate aid.')}</p>
          </div> : <div className="intel-chat-log" role="log" aria-live="polite">
            {exchanges.map((x, i) => <div className="intel-exchange" key={i}>
              <div className="intel-user-message"><span>{t("Staff question","عملے کا سوال")}</span><p>{x.question}</p></div>
              <div className="intel-assistant-message"><span className="intel-chat-avatar"><Sparkles size={19}/></span><div className="intel-assistant-bubble"><div className="intel-assistant-label">Khidmat Copilot {x.response && <span className="engine-tag">{x.response.source || ui('Response')}</span>}</div>
                {x.pending && <div className="intel-copilot-thinking" role="status"><span/><span/><span/><p>{t("Generating guidance…","رہنمائی تیار ہو رہی ہے…")}</p></div>}
                {x.error && <ErrorBox text={x.error}/>}
                {x.response && <article><h3>{t("Operational guidance","عملی رہنمائی")}</h3><p className="copilot-answer">{x.response.answer}</p><small>{ui('Generated')} {localIntelDate(x.response.generatedAt,urdu)} · {ui('Verify recommendations before action.')}</small></article>}
              </div></div>
            </div>)}
            <div ref={lastRef}/>
          </div>}
        </div>
        <div className="intel-chat-compose">
          {exchanges.length > 0 && <div className="intel-compact-prompts">{prompts.map(({ text }) => <button type="button" key={text} className="btn secondary small" disabled={busy} onClick={() => { setQuestion(text); void ask(text); }}>{ui(text)}</button>)}</div>}
          <form onSubmit={e => { e.preventDefault(); void ask(question); }}>
            <label htmlFor="intel-question">{t("Operational question","عملی سوال")}</label>
            <textarea id="intel-question" required maxLength={300} value={question} onChange={e => setQuestion(e.target.value)} placeholder={t("Ask about demand, forecasts, requests or stock","طلب، پیش گوئی، درخواستیں یا ذخیرہ کے بارے میں پوچھیں")} rows={3}/>
            <div className="intel-compose-footer"><small>{question.length}/300 · {ui('Each question uses current aggregate facts')}</small><button disabled={busy || !question.trim()} className="btn primary"><Send size={17}/>{busy ? t('Generating guidance…','رہنمائی تیار ہو رہی ہے…') : t('Ask Copilot','کوپائلٹ سے سوال کریں')}</button></div>
          </form>
        </div>
      </section>
      <aside className="intel-copilot-context">
        <section className="panel intel-panel intel-context-card">
          <PanelHead icon={ShieldCheck} title="Responsible AI" hint="Human decisions remain central"/>
          <div className="intel-context-rules"><div><CheckCircle2 size={18}/><span><b>{ui('Aggregate facts only')}</b><small>{ui('No names, individual records or beneficiary identifiers.')}</small></span></div><div><CheckCircle2 size={18}/><span><b>Read-only by design</b><small>It cannot approve requests or allocate aid.</small></span></div><div><CheckCircle2 size={18}/><span><b>Evidence before action</b><small>Review recorded facts and verify recommendations.</small></span></div></div>
        </section>
        {currentResponse ? <section className="panel intel-panel intel-facts-card">
          <PanelHead icon={BarChart3} title="Recorded facts used" hint={latest?.response ? 'For the latest successful response' : 'For the previous successful response'}/>
          {currentResponse.facts?.overview && <div className="intel-fact-grid">{[{label:'Total requests', value:currentResponse.facts.overview.totalRequests},{label:'Pending',value:currentResponse.facts.overview.pending},{label:'Delivered',value:currentResponse.facts.overview.delivered}].map(({label,value}) => <div key={label}><small>{ui(label)}</small><strong>{num(value)}</strong></div>)}</div>}
          {rows(currentResponse.centerLabels).length > 0 && <details open className="intel-fact-details"><summary>{ui('Center references (local labels)')}</summary>{rows(currentResponse.centerLabels).map((c, i) => <p key={i}><b>{c.center}</b> · {c.name}</p>)}</details>}
          {currentResponse.facts?.overview && <>
            {rows(currentResponse.facts.forecasts).length > 0 && <details open className="intel-fact-details"><summary>{ui('Forecast facts')}</summary>{rows(currentResponse.facts.forecasts).map((f, i) => <p key={i}><b>{f.center}</b>: {num(f.expected)} {ui('expected meals')} · {num(f.available)} {ui('available')} · {num(f.shortage)} {ui('projected shortage')}</p>)}</details>}
            {rows(currentResponse.facts.centers).length > 0 && <details className="intel-fact-details"><summary>{ui('Center stock and demand')}</summary>{rows(currentResponse.facts.centers).map((c, i) => <div className="intel-facts-center" key={i}><b>{c.center}</b>{rows(c.byType).map((r,j)=><p key={j}>{ui(pretty(r.type))}: {num(r.openQuantity)} {ui('open')} · {num(r.stock)} {ui('stock')} · {num(r.shortage)} {ui('shortage')}</p>)}</div>)}</details>}
          </>}
        </section> : <section className="panel intel-panel intel-context-card"><PanelHead icon={CircleHelp} title="Recorded facts used" hint="Evidence appears after a successful response"/><div className="intel-context-placeholder"><BarChart3 size={29}/><p>{ui('Ask Copilot to retrieve current aggregate facts. If the AI provider is unavailable, the application displays its error instead of inventing guidance.')}</p></div></section>}
      </aside>
    </div>
  </div>;
}
