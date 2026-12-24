import {useEffect,useMemo,useRef,useState} from 'react';
import {MapContainer,TileLayer,CircleMarker,Popup,Tooltip} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export default function MapView({centers,onCenter}:{centers:any[],onCenter:(c:any)=>void}){
 const [status,setStatus]=useState<'loading'|'available'|'partial'|'unavailable'>('loading');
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
 const statusText={loading:'Loading OpenStreetMap basemap. Center coordinates remain available.',available:'OpenStreetMap basemap loaded.',partial:'Some basemap tiles are unavailable. Center locations remain visible on the neutral grid.',unavailable:'Basemap unavailable. Showing actual center coordinates on a neutral reference grid; this is not a street map.'}[status];
 return <div className="demand-map-shell">
  <p className={'basemap-status '+status} role="status" aria-live="polite"><span/>{statusText}</p>
  <MapContainer className="demand-map-grid" center={[24.86,67.06]} zoom={11} scrollWheelZoom={false} style={{height:430,width:'100%',borderRadius:13,margin:'10px 0'}}>
   <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" eventHandlers={tileEvents}/>
   {centers.map((d,i)=>{
    if(d.latitude===null||d.latitude===undefined||d.longitude===null||d.longitude===undefined||d.latitude===''||d.longitude==='')return null;
    const lat=Number(d.latitude),lon=Number(d.longitude),count=Math.max(0,Number(d.count)||0),shortage=Number(d.shortage||0),color=shortage>0?'#dc2626':'#059669';
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
    return <CircleMarker key={d.id||i} center={[lat,lon]} radius={Math.min(35,8+Math.sqrt(count)*3)} pathOptions={{color,weight:2,fillColor:color,fillOpacity:.62}} eventHandlers={{click:()=>onCenter(d)}}>
     <Tooltip permanent direction="auto" offset={[0,0]} className="center-map-label">{d.name} · {count}</Tooltip>
     <Popup><div className="intel-map-popup"><b>{d.name}</b><p>{count} requests · {shortage>0?'Shortage recorded':'No shortage recorded'}</p><button className="btn secondary small" onClick={()=>onCenter(d)}>Inspect center details</button></div></Popup>
    </CircleMarker>
   })}
  </MapContainer>
  <p className="map-reference-note">Grid lines are a neutral visual reference only. Select a labeled center or use its detail button in the table.</p>
 </div>
}
