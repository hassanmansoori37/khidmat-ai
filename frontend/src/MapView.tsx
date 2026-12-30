import {useEffect,useMemo,useRef,useState} from 'react';
import {MapContainer,TileLayer,CircleMarker,Popup,Tooltip,useMap,ZoomControl} from 'react-leaflet';
import {latLngBounds,type CircleMarker as LeafletCircle} from 'leaflet';
import {LocateFixed,MapPin} from 'lucide-react';
import {useIntelText} from './intelligence-copy';
import {useLanguage} from './Language';
import 'leaflet/dist/leaflet.css';
import './intelligence-next.css';

type Positioned={record:any;id:string;position:[number,number];count:number;shortage:number;index:number};
export function centerPosition(record:any):[number,number]|null {
 if(record.latitude===null||record.latitude===undefined||record.longitude===null||record.longitude===undefined||record.latitude===''||record.longitude==='')return null;
 const lat=Number(record.latitude),lon=Number(record.longitude);
 return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?[lat,lon]:null;
}
function FitCenters({positions,version}:{positions:[number,number][],version:number}){
 const map=useMap();
 // Counts and filters can update every 30s without resetting the user's pan/zoom.
 const coordinateKey=JSON.stringify(positions);
 useEffect(()=>{
  if(!positions.length)return;
  if(positions.length===1){map.setView(positions[0],13,{animate:false});return}
  const narrow=map.getSize().x<500;
  map.fitBounds(latLngBounds(positions),{paddingTopLeft:narrow?[70,65]:[45,55],paddingBottomRight:narrow?[70,42]:[45,42],maxZoom:13,animate:false});
 },[map,coordinateKey,version]);
 return null;
}
function AccessibleCenter({center,selected,onCenter}:{center:Positioned;selected:boolean;onCenter:(c:any)=>void}){
 const ui=useIntelText(),{t}=useLanguage(), ref=useRef<LeafletCircle|null>(null);
 const label=`${center.record.name} · ${center.count} ${ui('requests')} · ${ui(center.shortage>0?'Shortage recorded':'No shortage recorded')}`;
 // CircleMarker SVG is normally accessible by mouse only. Keep an equivalent
 // actual center list, and allow keyboard users to activate the visible marker.
 useEffect(()=>{
  const layer=ref.current;
  if(!layer)return;
  let element:HTMLElement|SVGElement|undefined;
  const keyboard=(e:Event)=>{const k=e as KeyboardEvent;if(k.key==='Enter'||k.key===' '){k.preventDefault();k.stopPropagation();onCenter(center.record);layer.openPopup()}};
  const detach=()=>{element?.removeEventListener('keydown',keyboard);element=undefined};
  // React-Leaflet setStyle updates colors, but does not apply a className
  // that is passed after SVG initialization. Attach semantics to the real
  // path whether it already exists or is created on the layer add event.
  const attach=()=>{
   detach();
   const path=layer.getElement() as HTMLElement|SVGElement|undefined;if(!path)return;
   element=path;
   path.classList.add('intel-center-marker');
   path.classList.toggle('is-selected',selected);
   path.setAttribute('tabindex','0');
   path.setAttribute('role','button');
   path.setAttribute('aria-label',label);
   path.setAttribute('aria-pressed',String(selected));
   path.addEventListener('keydown',keyboard);
  };
  layer.on('add',attach);layer.on('remove',detach);attach();
  return()=>{layer.off('add',attach);layer.off('remove',detach);detach()};
 },[center.record,label,selected,onCenter]);
 const risk=center.shortage>0,color=risk?'#be123c':'#047857';
 const radius=Math.min(31,10+Math.sqrt(center.count)*2.6);
 return <CircleMarker ref={ref} center={center.position} radius={selected?radius+3:radius}
   pathOptions={{color,weight:selected?4:2,fillColor:color,fillOpacity:selected ? .9 : .68,className:'intel-center-marker'+(selected?' is-selected':'')}}
   eventHandlers={{click:()=>onCenter(center.record)}}>
   <Tooltip permanent direction="top" offset={[0,-radius-3]} className={'center-map-label intel-map-label '+(risk?'has-risk':'')+(selected?' is-selected':'')}>
    <div className="intel-map-label-inner"><span className="intel-map-index" aria-hidden="true">{center.index+1}</span><span className="intel-map-label-name" dir="auto">{center.record.name}</span><b className="intel-map-label-count">{center.count}</b></div>
   </Tooltip>
   <Popup><div className="intel-map-popup"><b dir="auto">{center.record.name}</b><p>{center.count} {ui('requests')} · {ui(risk?'Shortage recorded':'No shortage recorded')}</p><button className="btn secondary small" onClick={()=>onCenter(center.record)}>{ui('Inspect center details')}</button></div></Popup>
 </CircleMarker>;
}
function ZoomRequestedCenter({position,version}:{position:[number,number]|null;version:number|undefined}){
 const map=useMap(),coordinates=position?position.join(','):'';
 useEffect(()=>{if(position&&version!==undefined)map.setView(position,Math.max(14,map.getZoom()),{animate:false})},[map,coordinates,version]);return null;
}
export default function MapView({centers,onCenter,selectedId,zoomRequest}:{centers:any[],onCenter:(c:any)=>void;selectedId?:string|null;zoomRequest?:{id:string;number:number}|null}){
 const ui=useIntelText(),{t}=useLanguage();
 const [status,setStatus]=useState<'loading'|'available'|'partial'|'unavailable'>('loading'),[fitVersion,setFitVersion]=useState(0);
 const counts=useRef({loaded:0,failed:0}),timeout=useRef<number|undefined>(undefined);
 const clearTimer=()=>{if(timeout.current!==undefined)window.clearTimeout(timeout.current)};
 const current=()=>counts.current.loaded?(counts.current.failed?'partial':'available'):'unavailable';
 const start=()=>{clearTimer();counts.current={loaded:0,failed:0};setStatus('loading');timeout.current=window.setTimeout(()=>setStatus(current()),6500)};
 useEffect(()=>{start();return clearTimer},[]);
 const tileEvents=useMemo(()=>({
  loading:start,
  tileload:()=>{counts.current.loaded++;setStatus(current())},
  tileerror:()=>{counts.current.failed++;setStatus(current())},
  load:()=>{clearTimer();setStatus(current())}
 }),[]);
 const positioned=centers.flatMap((record,index)=>{
  const position=centerPosition(record);if(!position)return [];
  return [{record,position,index,id:String(record.id??index),count:Math.max(0,Number(record.count)||0),shortage:Math.max(0,Number(record.shortage)||0)}];
 });
 const statusText={loading:'Loading OpenStreetMap basemap. Center coordinates remain available.',available:'OpenStreetMap basemap loaded.',partial:'Some basemap tiles are unavailable. Center locations remain visible on the neutral grid.',unavailable:'Basemap unavailable. Showing actual center coordinates on a neutral reference grid; this is not a street map.'}[status];
 return <div className="demand-map-shell">
  <div className="intel-map-status-tools"><p className={'basemap-status '+status} role="status" aria-live="polite"><span/>{ui(statusText)}</p>
   <button type="button" className="btn secondary small intel-map-fit" disabled={!positioned.length} onClick={()=>setFitVersion(v=>v+1)}><LocateFixed size={16}/>{ui('Fit visible centers')}</button>
  </div>
  {!positioned.length&&<p className="intel-method-note"><MapPin size={16}/>{ui('No valid center coordinates are available. The center list and table remain available.')}</p>}
  <div aria-label={ui('Welfare center coordinates')} role="region">
  <MapContainer className="demand-map-grid" center={[24.86,67.06]} zoom={11} zoomControl={false} scrollWheelZoom={false} style={{height:430,width:'100%',borderRadius:13,margin:'10px 0'}}>
   <ZoomControl zoomInTitle={t('Zoom in','نقشہ بڑا کریں')} zoomOutTitle={t('Zoom out','نقشہ چھوٹا کریں')}/>
   <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" eventHandlers={tileEvents}/>
   <FitCenters positions={positioned.map(d=>d.position)} version={fitVersion}/>
   <ZoomRequestedCenter position={positioned.find(c=>c.id===zoomRequest?.id)?.position||null} version={zoomRequest?.number}/>
   {positioned.map(d=><AccessibleCenter key={d.id} center={d} selected={d.record.id===selectedId} onCenter={onCenter}/>)}
  </MapContainer>
  </div>
  <p className="map-reference-note">{ui('Grid lines are a neutral visual reference only. Select a labeled center or use its detail button in the table.')}</p>
 </div>
}
